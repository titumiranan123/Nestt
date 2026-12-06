import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { Readable } from 'node:stream';
import { MediaUploadKind, Prisma } from '@prisma/client';
import type { MediaUpload } from '@prisma/client';
import {
  paginationOffset,
  paginationResult,
} from '../../common/utils/pagination.js';
import { PrismaService } from '../../database/prisma.service.js';
import { validateImage } from '../../common/utils/upload-image.util.js';
import type { MultipartFile } from '../../common/utils/upload-image.util.js';
import { modelFilename, modelMediaTypes, validateModelUpload } from './model-upload.js';
import type { ModelMultipartFile } from './model-upload.js';
import { IMAGE_LIMIT, VIDEO_CHUNK_SIZE } from './uploads.schemas.js';
import type {
  ImageUploadInput,
  MediaListQuery,
  VideoUploadInput,
} from './uploads.schemas.js';

const imageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const incompleteUploadTtl = 24 * 60 * 60 * 1000;
const mediaPageSize = 12;

@Injectable()
export class UploadsService {
  constructor(private readonly db: PrismaService) {}

  async list(ownerId: string, { kind, page }: MediaListQuery) {
    const where = { ownerId, kind, completedAt: { not: null } };
    const [uploads, total] = await this.db.$transaction([
      this.db.mediaUpload.findMany({
        where,
        orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
        skip: paginationOffset(page, mediaPageSize),
        take: mediaPageSize,
        select: { id: true, name: true, size: true },
      }),
      this.db.mediaUpload.count({ where }),
    ]);

    return paginationResult(
      uploads.map((upload) => ({ ...upload, ...this.result(upload.id) })),
      total,
      page,
      mediaPageSize,
      { pageSizeKey: 'pageSize' },
    );
  }

  async remove(ownerId: string, id: string) {
    const where: Prisma.MediaUploadWhereInput = {
      id,
      ownerId,
      kind: { in: [MediaUploadKind.IMAGE, MediaUploadKind.VIDEO] },
      completedAt: { not: null },
    };

    await this.db.$transaction(async (tx) => {
      const select = { id: true } as const;
      const upload = await tx.mediaUpload.findFirst({
        where,
        select,
      });
      if (!upload) throw new NotFoundException('Media was not found.');

      const { path } = this.result(upload.id);
      const references = [
        { endsWith: path },
        { endsWith: `${path}/` },
        { contains: `${path}?` },
        { contains: `${path}#` },
      ].map((filter) => ({ ...filter, mode: 'insensitive' as const }));
      const uses = await Promise.all([
        tx.roomScene.findFirst({ where: { OR: references.map((thumbnailUrl) => ({ thumbnailUrl })) }, select }),
        tx.collection.findFirst({
          where: { OR: references.map((thumbnail) => ({ thumbnail })) },
          select,
        }),
        tx.bundleCategory.findFirst({
          where: { OR: references.map((imageUrl) => ({ imageUrl })) },
          select,
        }),
        tx.bundleMedia.findFirst({
          where: {
            bundle: { deletedAt: null },
            OR: references.map((url) => ({ url })),
          },
          select,
        }),
        tx.productMedia.findFirst({
          where: {
            variant: { deletedAt: null, product: { deletedAt: null } },
            OR: references.flatMap((filter) => [
              { url: filter },
              { videoUrl: filter },
              { videoThumbnailUrl: filter },
            ]),
          },
          select,
        }),
      ]);
      if (uses.some(Boolean)) {
        throw new ConflictException(
          'Remove this file from the room, product, collection, or bundle using it before deleting it.',
        );
      }

      const { count } = await tx.mediaUpload.deleteMany({ where });
      if (!count) throw new NotFoundException('Media was not found.');
    });
  }

  async uploadImage(
    ownerId: string,
    input: ImageUploadInput,
    incoming?: MultipartFile,
  ) {
    const file = validateImage(incoming, imageTypes);
    if (file.size > IMAGE_LIMIT)
      throw new PayloadTooLargeException('Images must be 10 MB or smaller.');
    const { id, batchId, name, position, primary } = input;
    await this.db.$transaction(async (tx) => {
      const { count } = await tx.mediaUpload.createMany({
        data: {
          id,
          ownerId,
          batchId,
          name,
          position,
          isPrimary: primary,
          kind: MediaUploadKind.IMAGE,
          mimeType: file.mimetype,
          size: file.size,
          completedAt: new Date(),
        },
        skipDuplicates: true,
      });
      if (count) {
        await tx.mediaUploadChunk.create({
          data: { uploadId: id, index: 0, bytes: file.buffer },
        });
        return;
      }
      const existing = await tx.mediaUpload.findFirst({
        where: {
          id,
          ownerId,
          kind: MediaUploadKind.IMAGE,
          batchId,
          name,
          position,
          isPrimary: primary,
          size: file.size,
          mimeType: file.mimetype,
        },
        select: { id: true },
      });
      if (!existing)
        throw new ConflictException(
          'The image upload conflicts with an existing upload.',
        );
    });
    return this.result(id);
  }

  async uploadModel(ownerId: string, id: string, incoming?: ModelMultipartFile) {
    const { file, extension } = validateModelUpload(incoming);
    const mimeType = modelMediaTypes[extension];
    await this.db.$transaction(async (tx) => {
      const { count } = await tx.mediaUpload.createMany({
        data: {
          id, ownerId, kind: MediaUploadKind.MODEL, mimeType,
          name: file.originalname.slice(0, 255), size: file.size, completedAt: new Date(),
        },
        skipDuplicates: true,
      });
      if (count) {
        await tx.mediaUploadChunk.create({ data: { uploadId: id, index: 0, bytes: file.buffer } });
        return;
      }

      const existing = await tx.mediaUpload.findFirst({
        where: { id, ownerId, kind: MediaUploadKind.MODEL, mimeType, size: file.size },
        select: { chunks: { where: { index: 0 }, select: { bytes: true } } },
      });
      const bytes = existing?.chunks[0]?.bytes;
      if (!bytes || !file.buffer.equals(bytes)) {
        throw new ConflictException('The model upload conflicts with an existing upload.');
      }
    });
    return { id, path: `/media/models/${id}.${extension}` };
  }

  async publishedModel(filename: string) {
    const match = modelFilename.exec(filename);
    if (!match) throw new NotFoundException('Model was not found.');
    const id = match[1];
    const extension = match[2].toLowerCase() as keyof typeof modelMediaTypes;
    const upload = await this.db.mediaUpload.findFirst({
      where: { id, kind: MediaUploadKind.MODEL, mimeType: modelMediaTypes[extension], completedAt: { not: null } },
    });
    if (!upload) throw new NotFoundException('Model was not found.');
    return upload;
  }

  async startVideo(ownerId: string, input: VideoUploadInput) {
    await this.db.mediaUpload.deleteMany({
      where: {
        ownerId,
        completedAt: null,
        updatedAt: { lt: new Date(Date.now() - incompleteUploadTtl) },
      },
    });
    const { id, name, size } = input;
    await this.db.mediaUpload.createMany({
      data: {
        id,
        ownerId,
        name,
        size,
        kind: MediaUploadKind.VIDEO,
        mimeType: 'video/mp4',
      },
      skipDuplicates: true,
    });
    const upload = await this.db.mediaUpload.findUniqueOrThrow({ where: { id } });
    if (
      upload.ownerId !== ownerId ||
      upload.kind !== MediaUploadKind.VIDEO ||
      upload.name !== name ||
      upload.size !== size
    ) {
      throw new ConflictException(
        'The video upload conflicts with an existing upload.',
      );
    }
    return { id };
  }

  async saveVideoChunk(
    ownerId: string,
    id: string,
    index: number,
    file?: MultipartFile,
  ) {
    await this.db.$transaction(async (tx) => {
      const upload = await this.lockVideo(tx, ownerId, id);
      const expectedSize = Math.min(
        VIDEO_CHUNK_SIZE,
        upload.size - index * VIDEO_CHUNK_SIZE,
      );
      if (
        !file ||
        index < 0 ||
        expectedSize <= 0 ||
        file.size !== expectedSize
      ) {
        throw new BadRequestException(
          'The video chunk index or size is invalid.',
        );
      }
      if (index === 0 && file.buffer.toString('ascii', 4, 8) !== 'ftyp') {
        throw new BadRequestException('Upload a valid MP4 video.');
      }
      if (!upload.completedAt) {
        await tx.mediaUploadChunk.upsert({
          where: { uploadId_index: { uploadId: id, index } },
          create: { uploadId: id, index, bytes: file.buffer },
          update: { bytes: file.buffer },
        });
      }
    });
  }

  async finishVideo(ownerId: string, id: string) {
    await this.db.$transaction(async (tx) => {
      const upload = await this.lockVideo(tx, ownerId, id);
      if (upload.completedAt) return;
      const chunks = await tx.mediaUploadChunk.count({
        where: { uploadId: id },
      });
      if (chunks !== Math.ceil(upload.size / VIDEO_CHUNK_SIZE)) {
        throw new ConflictException(
          'Upload all video chunks before publishing.',
        );
      }
      await tx.mediaUpload.update({
        where: { id },
        data: { completedAt: new Date() },
      });
    });
    return this.result(id);
  }

  async published(id: string) {
    const upload = await this.db.mediaUpload.findFirst({
      where: { id, completedAt: { not: null } },
    });
    if (!upload) throw new NotFoundException('Media was not found.');
    return upload;
  }

  stream(upload: MediaUpload, start: number, end: number): Readable {
    return Readable.from(this.readChunks(upload, start, end), {
      objectMode: false,
    });
  }

  private async *readChunks(upload: MediaUpload, start: number, end: number) {
    const chunkSize =
      upload.kind === MediaUploadKind.VIDEO ? VIDEO_CHUNK_SIZE : upload.size;
    const last = Math.floor(end / chunkSize);
    for (let index = Math.floor(start / chunkSize); index <= last; index += 1) {
      const { bytes } = await this.db.mediaUploadChunk.findUniqueOrThrow({
        where: { uploadId_index: { uploadId: upload.id, index } },
        select: { bytes: true },
      });
      const offset = index * chunkSize;
      yield Buffer.from(
        bytes.subarray(Math.max(start - offset, 0), end - offset + 1),
      );
    }
  }

  private async lockVideo(
    tx: Prisma.TransactionClient,
    ownerId: string,
    id: string,
  ) {
    try {
      // Serialize chunk writes and publication on the upload row.
      return await tx.mediaUpload.update({
        where: { id, ownerId, kind: MediaUploadKind.VIDEO },
        data: { updatedAt: new Date() },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Video upload was not found.');
      }
      throw error;
    }
  }

  private result(id: string) {
    return { id, path: `/media/${id}` };
  }
}
