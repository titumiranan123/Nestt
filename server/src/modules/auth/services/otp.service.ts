import {
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ChallengePurpose } from '../challenge-purpose.js';
import { AppConfigService } from '../../../config/app.config.js';
import { RedisAuthStore } from '../redis-auth-store.service.js';
import { AuthCrypto } from './auth-crypto.service.js';
import { MailService } from '../../../providers/mail/mail.service.js';
import { SmsService } from '../../../providers/sms/sms.service.js';
import { RateLimitExceeded } from '../../../common/api-policy/rate-limit.exception.js';

@Injectable()
export class OtpService {
  constructor(
    private readonly redis: RedisAuthStore,
    private readonly crypto: AuthCrypto,
    private readonly mail: MailService,
    private readonly sms: SmsService,
    private readonly config: AppConfigService,
  ) {}

  hash(purpose: ChallengePurpose, target: string, code: string): string {
    return this.crypto.codeHash(purpose, target, code);
  }

  assertPhoneDelivery() {
    this.sms.assertAvailable();
  }

  async enforceLimit(
    action: string,
    target: string,
    ip: string,
    verify = false,
  ): Promise<void> {
    const targetKey = this.crypto.tokenHash(`${action}:${target}`);
    const ipKey = this.crypto.tokenHash(`${action}:ip:${ip}`);
    const ipWait = await this.redis.hitLimit(`ip:${ipKey}`, verify ? 30 : 40, 3600);
    if (ipWait) throw new RateLimitExceeded(ipWait);
    const targetWait = await this.redis.hitLimit(`target:${targetKey}`, verify ? 10 : 5, verify ? 600 : 3600);
    if (targetWait) throw new RateLimitExceeded(targetWait);
    if (verify) return;

    // Count send attempts before the account lookup for uniform public responses.
    const recipientKey = this.crypto.tokenHash(target);
    const recipientWait = await this.redis.hitLimit(`recipient:${recipientKey}`, 10, 3600);
    if (recipientWait) throw new RateLimitExceeded(recipientWait);
  }

  async checkPasswordBackoff(action: string, target: string, ip: string) {
    const key = this.crypto.tokenHash(`${action}\0${target}\0${ip}`);
    const wait = await this.redis.passwordBackoff(key, 'check');
    if (wait) throw new RateLimitExceeded(wait);
    return key;
  }

  async recordPasswordFailure(key: string) {
    await this.redis.passwordBackoff(key, 'failure');
  }

  clearPasswordBackoff(key: string) {
    return this.redis.clearPasswordBackoff(key);
  }

  async sendChallenge(
    purpose: ChallengePurpose,
    target: string,
    userId?: string,
    smsRecipient = target,
  ): Promise<void> {
    const code = this.crypto.newCode();
    const codeHash = this.crypto.codeHash(purpose, target, code);
    const record = await this.redis.issueChallenge(
      purpose,
      target,
      codeHash,
      userId,
    );
    try {
      if (
        purpose === ChallengePurpose.PHONE_LOGIN ||
        purpose === ChallengePurpose.CUSTOMER_PHONE_SIGNUP ||
        purpose === ChallengePurpose.CUSTOMER_PHONE_LOGIN ||
        purpose === ChallengePurpose.RESET_PHONE_PASSWORD ||
        purpose === ChallengePurpose.LINK_PHONE ||
        purpose === ChallengePurpose.CHECKOUT_PHONE
      ) {
        await this.sms.sendVerificationCode(smsRecipient, code);
      } else {
        const subject =
          purpose === ChallengePurpose.RESET_PASSWORD
            ? 'Reset your Nestt password'
            : 'Verify your Nestt email';
        const page = purpose === ChallengePurpose.VERIFY_EMAIL
          ? '/verify-email'
          : purpose === ChallengePurpose.RESET_PASSWORD
            ? '/reset-password'
            : undefined;
        const link = page ? `${this.config.values.APP_BASE_URL.replace(/\/+$/, '')}${page}` : undefined;
        await this.mail.sendVerificationEmail(target, subject, code, link);
      }
    } catch (error) {
      await this.redis.deleteChallenge(
        purpose,
        target,
        userId,
        record.id,
      );
      throw error;
    }
  }

  isPublicMailFailure(error: unknown): boolean {
    return error instanceof ServiceUnavailableException;
  }
}
