import { ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { AuthRepository } from './auth.repository.js';
import { ChallengePurpose } from './challenge-purpose.js';
import type { PrismaService } from '../../database/prisma.service.js';
import type { RedisAuthStore } from './redis-auth-store.service.js';

function setup() {
  const tx = { user: { findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn() } };
  const db = { ...tx, $transaction: vi.fn((run) => run(tx)) };
  const redis = { consumeChallenge: vi.fn(), revokeUserSessions: vi.fn() };
  const repo = new AuthRepository(db as unknown as PrismaService, redis as unknown as RedisAuthStore);
  return { repo, tx, db, redis };
}
const unique = () => new Prisma.PrismaClientKnownRequestError('duplicate', { code: 'P2002', clientVersion: 'test' });

describe('AuthRepository with Redis challenges', () => {
  it('looks up accounts and creates email users', async () => {
    const { repo, tx } = setup();
    await repo.userByEmail('a@example.com'); await repo.userByPhone('+15551234567'); await repo.userById('u');
    await repo.createEmailUser('a@example.com', 'hash'); await repo.updatePendingPassword('u', 'new');
    expect(tx.user.findUnique).toHaveBeenCalledTimes(3);
    expect(tx.user.create).toHaveBeenCalledWith({ data: { name: 'a', email: 'a@example.com', passwordHash: 'hash' } });
    expect(tx.user.updateMany).toHaveBeenCalledWith({ where: { id: 'u', emailVerifiedAt: null }, data: { passwordHash: 'new' } });
  });
  it('does not consume verification codes for missing, verified or changed-password accounts', async () => {
    const { repo, tx, redis } = setup();
    tx.user.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'u', emailVerifiedAt: new Date(), passwordHash: 'p' }).mockResolvedValueOnce({ id: 'u', emailVerifiedAt: null, passwordHash: 'other' });
    for (let i = 0; i < 3; i++) expect(await repo.verifyEmail('a@example.com', 'code', 'p')).toBeNull();
    expect(redis.consumeChallenge).not.toHaveBeenCalled(); expect(tx.user.update).not.toHaveBeenCalled();
  });
  it('checks the challenge belongs to the pending user before verifying', async () => {
    const { repo, tx, redis } = setup();
    tx.user.findUnique.mockResolvedValue({ id: 'u', emailVerifiedAt: null, passwordHash: 'p' });
    redis.consumeChallenge.mockResolvedValueOnce(null).mockResolvedValueOnce({ userId: 'other' }).mockResolvedValueOnce({ userId: 'u' });
    expect(await repo.verifyEmail('a@example.com', 'code', 'p')).toBeNull();
    expect(await repo.verifyEmail('a@example.com', 'code', 'p')).toBeNull();
    await repo.verifyEmail('a@example.com', 'code', 'p');
    expect(redis.consumeChallenge).toHaveBeenCalledWith(ChallengePurpose.VERIFY_EMAIL, 'a@example.com', 'code', 'u');
    expect(tx.user.update).toHaveBeenCalledOnce();
    expect(tx.user.update).toHaveBeenCalledWith({ where: { id: 'u' }, data: { emailVerifiedAt: expect.any(Date), isEmailVerified: true } });
  });
  it('rejects phone login without a valid challenge and finds or creates a user with one', async () => {
    const { repo, tx, redis } = setup();
    redis.consumeChallenge.mockResolvedValueOnce(null).mockResolvedValue({ id: 'c' });
    expect(await repo.completePhoneLogin('+15551234567', 'bad')).toBeNull();
    expect(tx.user.findUnique).not.toHaveBeenCalled();
    tx.user.findUnique.mockResolvedValueOnce({ id: 'existing' }).mockResolvedValueOnce(null);
    tx.user.create.mockResolvedValue({ id: 'new' });
    expect(await repo.completePhoneLogin('+15551234567', 'good')).toMatchObject({ id: 'existing' });
    expect(await repo.completePhoneLogin('+15551234567', 'good')).toMatchObject({ id: 'new' });
    expect(redis.consumeChallenge).toHaveBeenCalledWith(ChallengePurpose.PHONE_LOGIN, '+15551234567', 'good');
    expect(tx.user.create).toHaveBeenCalledWith({ data: { name: 'Customer', phone: '+15551234567', phoneVerifiedAt: expect.any(Date), isPhoneVerified: true } });
  });
  it('returns the winning account when concurrent phone creation conflicts', async () => {
    const { repo, tx, redis } = setup(); redis.consumeChallenge.mockResolvedValue({ id: 'c' });
    tx.user.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'winner' }); tx.user.create.mockRejectedValue(unique());
    expect(await repo.completePhoneLogin('+15551234567', 'code')).toMatchObject({ id: 'winner' });
  });
  it.each(['email', 'phone'] as const)('links %s only after a matching user challenge', async (kind) => {
    const { repo, tx, redis } = setup(); tx.user.findUnique.mockResolvedValue({ id: 'u', email: null, phone: null });
    redis.consumeChallenge.mockResolvedValueOnce(null).mockResolvedValueOnce({ userId: 'u' }); tx.user.update.mockResolvedValue({ id: 'u' });
    const run = () => kind === 'email' ? repo.linkEmail('u', 'a@example.com', 'code', 'hash') : repo.linkPhone('u', '+15551234567', 'code');
    expect(await run()).toBeNull(); expect(tx.user.update).not.toHaveBeenCalled(); expect(await run()).toMatchObject({ id: 'u' });
    expect(redis.consumeChallenge).toHaveBeenCalledWith(kind === 'email' ? ChallengePurpose.LINK_EMAIL : ChallengePurpose.LINK_PHONE, kind === 'email' ? 'a@example.com' : '+15551234567', 'code', 'u');
    expect(tx.user.update).toHaveBeenCalledOnce();
  });
  it('rejects a conflicting linked address and maps uniqueness errors', async () => {
    const { repo, tx, redis } = setup();
    tx.user.findUnique.mockResolvedValueOnce({ id: 'u', email: 'other@example.com' }).mockResolvedValueOnce({ id: 'u', email: null });
    await expect(repo.linkEmail('u', 'a@example.com', 'code', 'hash')).rejects.toBeInstanceOf(ConflictException);
    redis.consumeChallenge.mockResolvedValue({ userId: 'u' }); tx.user.update.mockRejectedValue(unique());
    await expect(repo.linkEmail('u', 'a@example.com', 'code', 'hash')).rejects.toThrow('Email already in use');
  });
  it('changes passwords and revokes sessions only for a matching reset challenge', async () => {
    const { repo, tx, redis } = setup(); tx.user.findUnique.mockResolvedValue({ id: 'u' });
    redis.consumeChallenge.mockResolvedValueOnce(null).mockResolvedValueOnce({ userId: 'other' }).mockResolvedValueOnce({ userId: 'u' });
    expect(await repo.resetPassword('a@example.com', 'bad', 'new')).toBe(false);
    expect(await repo.resetPassword('a@example.com', 'bad', 'new')).toBe(false);
    expect(tx.user.update).not.toHaveBeenCalled(); expect(redis.revokeUserSessions).not.toHaveBeenCalled();
    expect(await repo.resetPassword('a@example.com', 'good', 'new')).toBe(true);
    expect(tx.user.update).toHaveBeenCalledWith({ where: { id: 'u' }, data: { passwordHash: 'new', authVersion: { increment: 1 } } });
    expect(redis.revokeUserSessions).toHaveBeenCalledWith('u');
  });
});
