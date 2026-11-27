import { BadRequestException, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import ExcelJS from 'exceljs';
import { PrismaService } from '../../database/prisma.service.js';
import type { MultipartFile } from '../../common/utils/upload-image.util.js';
import { districtSelect, StoreLocationsService, storeWriteError } from './store-locations.service.js';
import { saveStoreSchema, storeTypeLabels, type SaveStore } from './store-locations.schemas.js';

export const storeWorkbookLimit = 10 * 1024 * 1024;
export const storeWorkbookMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const maxRows = 2000;
const headers = [
  'Type', 'Title', 'Slug', 'Division', 'District', 'Address', 'Phone',
  'Opening Hours', 'Map URL', 'Map Embed URL', 'Latitude', 'Longitude',
  'Sort Order', 'Active', 'Store ID', 'Showroom Code', 'Email',
];
const normalize = (value: string) => value.trim().toLowerCase();
const districtKey = (division: string, name: string) => `${normalize(division)}|${normalize(name)}`;
const typeKeys = new Map(Object.entries(storeTypeLabels).flatMap(([value, label]) =>
  [[normalize(value), value] as const, [normalize(label), value] as const]));
type WorkbookRow = { row: number; cells: string[] };
export type StoreWorkbookFile = MultipartFile & { originalname: string };

@Injectable()
export class StoreWorkbookService {
  constructor(private readonly db: PrismaService, private readonly stores: StoreLocationsService) {}

  async download(includeStores: boolean) {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Nestt Admin';
    const sheet = workbook.addWorksheet('Store Locations');
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    sheet.columns = headers.map((header) => ({ header, width: Math.max(16, header.length + 4) }));
    sheet.getRow(1).font = { bold: true };
    for (const column of [3, 7, 15, 16]) sheet.getColumn(column).numFmt = '@';

    if (includeStores) {
      const stores = await this.stores.list();
      for (const store of stores) {
        sheet.addRow([
          storeTypeLabels[store.type], store.title, store.slug, store.district.division.name,
          store.district.name, store.location, store.number, store.openCloseRange,
          store.mapUrl, store.mapEmbedUrl, store.latitude, store.longitude, store.sortOrder,
          store.isActive, store.id, store.showroomCode, store.email,
        ]);
      }
    }
    return Buffer.from(await workbook.xlsx.writeBuffer());
  }

  private async read(file?: StoreWorkbookFile): Promise<WorkbookRow[]> {
    if (!file?.size || file.size > storeWorkbookLimit || !/\.xlsx$/i.test(file.originalname)) {
      throw new BadRequestException('Choose a non-empty .xlsx workbook up to 10 MB.');
    }
    const workbook = new ExcelJS.Workbook();
    try {
      const { buffer, byteOffset, byteLength } = file.buffer;
      await workbook.xlsx.load(buffer.slice(byteOffset, byteOffset + byteLength));
    } catch {
      throw new BadRequestException('This file could not be read as an .xlsx workbook.');
    }
    const sheet = workbook.getWorksheet('Store Locations');
    if (!sheet || headers.some((header, index) => sheet.getRow(1).getCell(index + 1).text.trim() !== header)) {
      throw new BadRequestException('Use the Store Locations workbook with its original column headers.');
    }
    if (sheet.rowCount > maxRows + 1) {
      throw new BadRequestException(`A workbook can contain at most ${maxRows} store rows.`);
    }
    const rows: WorkbookRow[] = [];
    sheet.eachRow((row, index) => {
      if (index === 1) return;
      const cells = headers.map((_, column) => row.getCell(column + 1).text.trim());
      if (cells.some(Boolean)) rows.push({ row: index, cells });
    });
    if (!rows.length) throw new BadRequestException('The workbook has no store rows.');
    return rows;
  }

  private async validate(rows: WorkbookRow[], db: Prisma.TransactionClient) {
    const [districts, existing] = await Promise.all([
      db.district.findMany({ select: districtSelect }),
      db.storeLocation.findMany({ select: { id: true, slug: true, showroomCode: true } }),
    ]);
    const districtsByName = new Map(districts.map((district) => [districtKey(district.division.name, district.name), district.id]));
    const storesById = new Map(existing.map((store) => [store.id, store]));
    const storesBySlug = new Map(existing.map((store) => [store.slug, store]));
    const storesByCode = new Map(existing.filter((store) => store.showroomCode).map((store) => [store.showroomCode, store]));
    const seenIds = new Set<string>();
    const seenSlugs = new Set<string>();
    const seenCodes = new Set<string>();
    const errors: { row: number; message: string }[] = [];
    const changes: { row: number; id?: string; data: SaveStore }[] = [];

    for (const { row, cells } of rows) {
      const [type, title, slug, division, district, location, number, openCloseRange, mapUrl, mapEmbedUrl,
        latitude, longitude, sortOrder, active, storeId, showroomCode, email] = cells;
      const districtId = districtsByName.get(districtKey(division, district));
      const store = storeId ? storesById.get(storeId) : storesBySlug.get(slug);
      const activeValue = normalize(active);
      if (!districtId || (storeId && !store) || !['', 'true', 'false'].includes(activeValue)) {
        const message = !districtId ? 'Division and district did not match an existing district.'
          : storeId && !store ? 'Store ID was not found.' : 'Active must be TRUE or FALSE.';
        errors.push({ row, message });
        continue;
      }
      const parsed = saveStoreSchema.safeParse({
        type: typeKeys.get(normalize(type)), title, slug, showroomCode: showroomCode.toUpperCase(), email,
        districtId, location, number, openCloseRange, mapUrl, mapEmbedUrl,
        latitude: latitude ? Number(latitude) : null, longitude: longitude ? Number(longitude) : null,
        sortOrder: sortOrder ? Number(sortOrder) : 0, isActive: activeValue !== 'false',
      });
      if (!parsed.success) {
        errors.push({ row, message: parsed.error.issues.map(({ path, message }) => `${path.join('.')}: ${message}`).join(' · ') });
        continue;
      }
      const data = parsed.data;
      const slugOwner = storesBySlug.get(data.slug);
      const codeOwner = storesByCode.get(data.showroomCode);
      if (
        seenSlugs.has(data.slug) || (slugOwner && slugOwner.id !== store?.id) ||
        (store && seenIds.has(store.id)) ||
        (data.showroomCode && seenCodes.has(data.showroomCode)) || (codeOwner && codeOwner.id !== store?.id)
      ) {
        errors.push({ row, message: 'Store ID, slug or showroom code conflicts with another store or workbook row.' });
        continue;
      }
      seenSlugs.add(data.slug);
      if (store) seenIds.add(store.id);
      if (data.showroomCode) seenCodes.add(data.showroomCode);
      changes.push({ row, id: store?.id, data });
    }
    return { errors, changes };
  }

  async preview(file?: StoreWorkbookFile) {
    const rows = await this.read(file);
    const { errors, changes } = await this.validate(rows, this.db);
    const update = changes.filter((change) => change.id).length;
    return {
      total: rows.length, create: changes.length - update, update, errors,
      rows: changes.map(({ row, id, data }) => ({
        row, title: data.title, slug: data.slug, action: id ? 'update' : 'create',
      })),
    };
  }

  async apply(file?: StoreWorkbookFile) {
    const rows = await this.read(file);
    return this.db.$transaction(async (tx) => {
      const { errors, changes } = await this.validate(rows, tx);
      if (errors.length) {
        throw new BadRequestException(`Row ${errors[0].row}: ${errors[0].message}`);
      }
      const additions = changes.filter(({ id }) => !id).map(({ data }) => data);
      for (const { id, data } of changes) {
        if (id) await tx.storeLocation.update({ where: { id }, data });
      }
      if (additions.length) await tx.storeLocation.createMany({ data: additions });
      return { total: changes.length, created: additions.length, updated: changes.length - additions.length };
    }, { timeout: 60_000 }).catch(storeWriteError);
  }
}
