import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import type { MultipartFile } from '../../common/utils/upload-image.util.js';

export type ModelMultipartFile = MultipartFile & { originalname: string };

export const MODEL_LIMIT = 20 * 1024 * 1024;
export const modelMediaTypes = {
  glb: 'model/gltf-binary',
  usdz: 'model/vnd.usdz+zip',
} as const;

export const modelFilename = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(glb|usdz)$/i;

function isGlb(bytes: Buffer): boolean {
  if (bytes.length < 24 || bytes.readUInt32LE(0) !== 0x46546c67 ||
    bytes.readUInt32LE(4) !== 2 || bytes.readUInt32LE(8) !== bytes.length ||
    bytes.readUInt32LE(16) !== 0x4e4f534a) return false;

  const jsonLength = bytes.readUInt32LE(12);
  if (!jsonLength || jsonLength % 4 || jsonLength > bytes.length - 20) return false;

  try {
    const document = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength)) as {
      asset?: { version?: string };
      buffers?: { uri?: string }[];
      images?: { uri?: string }[];
    };
    return document.asset?.version === '2.0' &&
      [...(document.buffers ?? []), ...(document.images ?? [])].every(
        ({ uri }) => uri === undefined || uri.startsWith('data:'),
      );
  } catch {
    return false;
  }
}

function isUsdz(bytes: Buffer): boolean {
  if (bytes.length < 64 || bytes.readUInt32LE(0) !== 0x04034b50 ||
    (bytes.readUInt16LE(6) & 1) !== 0 || bytes.readUInt16LE(8) !== 0) return false;

  const nameEnd = 30 + bytes.readUInt16LE(26);
  const sceneStart = nameEnd + bytes.readUInt16LE(28);
  const endOfArchive = bytes.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  return sceneStart < endOfArchive && sceneStart % 64 === 0 &&
    endOfArchive + 22 <= bytes.length &&
    /\.usd[ac]?$/i.test(bytes.toString('utf8', 30, nameEnd));
}

export function validateModelUpload(file?: ModelMultipartFile) {
  if (!file) throw new BadRequestException('Choose a GLB or USDZ file.');
  if (file.size > MODEL_LIMIT) {
    throw new PayloadTooLargeException('3D model files must be 20 MB or smaller.');
  }

  const extension = file.originalname.split('.').pop()?.toLowerCase();
  if (extension === 'glb' && isGlb(file.buffer)) return { file, extension } as const;
  if (extension === 'usdz' && isUsdz(file.buffer)) return { file, extension } as const;
  throw new BadRequestException('Upload a valid GLB with embedded resources or a USDZ package.');
}
