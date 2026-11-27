import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service.js';
import type { SaveStore } from './store-locations.schemas.js';

export const districtSelect = {
  id: true,
  name: true,
  division: { select: { id: true, name: true } },
} as const;

const publicSelect = {
  id: true,
  type: true,
  title: true,
  district: { select: { id: true, name: true } },
  location: true,
  number: true,
  openCloseRange: true,
  mapUrl: true,
  mapEmbedUrl: true,
  latitude: true,
  longitude: true,
} as const;

const adminSelect = {
  ...publicSelect,
  district: { select: districtSelect },
  slug: true,
  showroomCode: true,
  email: true,
  sortOrder: true,
  isActive: true,
} as const;

const orderBy = [{ sortOrder: 'asc' }, { title: 'asc' }, { id: 'asc' }] satisfies Prisma.StoreLocationOrderByWithRelationInput[];

function serializeCoordinates<T extends { latitude: Prisma.Decimal | null; longitude: Prisma.Decimal | null }>(store: T) {
  return {
    ...store,
    latitude: store.latitude?.toNumber() ?? null,
    longitude: store.longitude?.toNumber() ?? null,
  };
}

export function storeWriteError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') throw new ConflictException('A store with this slug or showroom code already exists.');
    if (error.code === 'P2003') throw new BadRequestException('Select an existing district.');
    if (error.code === 'P2025') throw new NotFoundException('Store location not found.');
  }
  throw error;
}

@Injectable()
export class StoreLocationsService {
  constructor(private readonly db: PrismaService) {}

  async list() {
    const stores = await this.db.storeLocation.findMany({ select: adminSelect, orderBy });
    return stores.map(serializeCoordinates);
  }

  async listPublic() {
    const stores = await this.db.storeLocation.findMany({ where: { isActive: true }, select: publicSelect, orderBy });
    return stores.map(serializeCoordinates);
  }

  districts() {
    return this.db.district.findMany({ select: districtSelect, orderBy: [{ name: 'asc' }, { id: 'asc' }] });
  }

  create(data: SaveStore) {
    return this.db.storeLocation.create({ data, select: adminSelect }).then(serializeCoordinates).catch(storeWriteError);
  }

  update(id: string, data: SaveStore) {
    return this.db.storeLocation.update({ where: { id }, data, select: adminSelect }).then(serializeCoordinates).catch(storeWriteError);
  }

  async remove(id: string) {
    await this.db.storeLocation.delete({ where: { id }, select: { id: true } }).catch(storeWriteError);
  }
}
