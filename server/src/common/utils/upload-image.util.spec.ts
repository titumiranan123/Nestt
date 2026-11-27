import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { validateImage } from './upload-image.util.js';

const jpeg = Buffer.from('ffd8ff', 'hex');
const png = Buffer.from('89504e470d0a1a0a', 'hex');
const webp = Buffer.from('RIFF\x00\x00\x00\x00WEBP');
const gif = Buffer.from('GIF89a');
const imageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

describe('validateImage', () => {
  it.each([
    { buffer: jpeg, mimetype: 'image/png', detected: 'image/jpeg' },
    { buffer: png, mimetype: 'image/jpeg', detected: 'image/png' },
    {
      buffer: webp,
      mimetype: 'application/octet-stream',
      detected: 'image/webp',
    },
    { buffer: gif, mimetype: 'image/gif', detected: 'image/gif' },
  ])(
    'returns $detected for image bytes reported as $mimetype',
    ({ buffer, mimetype, detected }) => {
      const file = { buffer, mimetype, size: buffer.length };

      expect(validateImage(file, imageTypes)).toEqual({
        ...file,
        mimetype: detected,
      });
    },
  );

  it('rejects a valid signature outside the endpoint allowlist', () => {
    const file = { buffer: gif, mimetype: 'image/png', size: gif.length };

    expect(() => validateImage(file, ['image/jpeg', 'image/png'])).toThrow(
      BadRequestException,
    );
  });

  it.each([Buffer.from('<svg/>'), Buffer.from('c74946383961', 'hex')])(
    'rejects bytes without a supported signature even when marked as an image',
    (buffer) => {
      const file = { buffer, mimetype: 'image/gif', size: buffer.length };

      expect(() => validateImage(file, imageTypes)).toThrow(
        BadRequestException,
      );
    },
  );
});
