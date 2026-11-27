import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { RoleEnum } from '@prisma/client';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import type { AuthRequest } from '../../common/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../../common/guards/permissions.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { ApiPolicy } from '../../common/api-policy/api-policy.js';
import { InvalidatePublicCache } from '../../common/api-policy/public-cache.js';
import {
  bundleItemsSchema,
  bundleMediaSchema,
  catalogQuerySchema,
  collectionBundleCategoriesSchema,
  collectionBundlesSchema,
  collectionProductsSchema,
  createBundleCategorySchema,
  createBundleSchema,
  createCollectionSchema,
  updateBundleCategorySchema,
  reorderBundleCategorySchema,
  updateBundleSchema,
  updateCollectionSchema,
} from './catalog-groups.schemas.js';
import type {
  BundleItems,
  BundleMedia,
  CatalogQuery,
  CollectionBundleCategories,
  CollectionBundles,
  CollectionProducts,
  CreateBundle,
  CreateBundleCategory,
  CreateCollection,
  UpdateBundle,
  UpdateBundleCategory,
  UpdateCollection,
} from './catalog-groups.schemas.js';
import { CatalogGroupsService } from './catalog-groups.service.js';

const staffRoles = [
  RoleEnum.ADMIN,
  RoleEnum.SUPER_ADMIN,
  RoleEnum.MANAGER,
  RoleEnum.SUPPORT,
] as const;

@Controller('admin/collections')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(...staffRoles)
export class CollectionsAdminController {
  constructor(private readonly service: CatalogGroupsService) {}

  @Get()
  @RequirePermissions('products:read')
  list(@Query(new ZodValidationPipe(catalogQuerySchema)) query: CatalogQuery) {
    return this.service.listCollections(query);
  }

  @Post()
  @RequirePermissions('products:create')
  create(
    @Req() req: AuthRequest,
    @Body(new ZodValidationPipe(createCollectionSchema))
    input: CreateCollection,
  ) {
    return this.service.createCollection(input, req.authUserId);
  }

  @Get('slug/:slug')
  @RequirePermissions('products:read')
  bySlug(@Param('slug') slug: string) {
    return this.service.getCollection({ slug });
  }

  @Get(':id')
  @RequirePermissions('products:read')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.getCollection({ id });
  }

  @Patch(':id')
  @RequirePermissions('products:update')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateCollectionSchema))
    input: UpdateCollection,
  ) {
    return this.service.updateCollection(id, input);
  }

  @Patch(':id/toggle')
  @RequirePermissions('products:update')
  toggle(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.toggleCollection(id);
  }

  @Delete(':id')
  @RequirePermissions('products:delete')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.deleteCollection(id);
  }

  @Get(':id/products')
  @RequirePermissions('products:read')
  products(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.collectionProducts(id);
  }

  @Post(':id/products')
  @RequirePermissions('products:update')
  setProducts(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(collectionProductsSchema))
    input: CollectionProducts,
  ) {
    return this.service.setCollectionProducts(id, input);
  }

  @Delete(':id/products/:productId')
  @RequirePermissions('products:update')
  removeProduct(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('productId', ParseUUIDPipe) productId: string,
  ) {
    return this.service.removeCollectionProduct(id, productId);
  }

  @Get(':id/bundles')
  @RequirePermissions('products:read')
  bundles(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.collectionBundles(id);
  }

  @Post(':id/bundles')
  @RequirePermissions('products:update')
  setBundles(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(collectionBundlesSchema))
    input: CollectionBundles,
  ) {
    return this.service.setCollectionBundles(id, input);
  }

  @Delete(':id/bundles/:bundleId')
  @RequirePermissions('products:update')
  removeBundle(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('bundleId', ParseUUIDPipe) bundleId: string,
  ) {
    return this.service.removeCollectionBundle(id, bundleId);
  }

  @Get(':id/bundle-categories')
  @RequirePermissions('products:read')
  bundleCategories(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.collectionBundleCategories(id);
  }

  @Post(':id/bundle-categories')
  @RequirePermissions('products:update')
  setBundleCategories(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(collectionBundleCategoriesSchema))
    input: CollectionBundleCategories,
  ) {
    return this.service.setCollectionBundleCategories(id, input);
  }

  @Delete(':id/bundle-categories/:categoryId')
  @RequirePermissions('products:update')
  removeBundleCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
  ) {
    return this.service.removeCollectionBundleCategory(id, categoryId);
  }
}

@Controller('admin/bundles')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(...staffRoles)
export class BundlesAdminController {
  constructor(private readonly service: CatalogGroupsService) {}

  @Get()
  @RequirePermissions('products:read')
  list(@Query(new ZodValidationPipe(catalogQuerySchema)) query: CatalogQuery) {
    return this.service.listBundles(query);
  }

  @Post()
  @RequirePermissions('products:create')
  create(@Body(new ZodValidationPipe(createBundleSchema)) input: CreateBundle) {
    return this.service.createBundle(input);
  }

  @Get('slug/:slug')
  @RequirePermissions('products:read')
  bySlug(@Param('slug') slug: string) {
    return this.service.getBundle({ slug, deletedAt: null });
  }

  @Get(':id')
  @RequirePermissions('products:read')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.getBundle({ id, deletedAt: null });
  }

  @Patch(':id')
  @RequirePermissions('products:update')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateBundleSchema)) input: UpdateBundle,
  ) {
    return this.service.updateBundle(id, input);
  }

  @Patch(':id/toggle-active')
  @RequirePermissions('products:update')
  toggleActive(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.toggleBundle(id, 'isActive');
  }

  @Patch(':id/toggle-published')
  @RequirePermissions('products:update')
  togglePublished(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.toggleBundle(id, 'isPublished');
  }

  @Patch(':id/toggle-featured')
  @RequirePermissions('products:update')
  toggleFeatured(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.toggleBundle(id, 'isFeatured');
  }

  @Patch(':id/toggle-sale')
  @RequirePermissions('products:update')
  toggleSale(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.toggleBundle(id, 'isOnSale');
  }

  @Delete(':id')
  @RequirePermissions('products:delete')
  trash(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.trashBundle(id);
  }

  @Patch(':id/restore')
  @RequirePermissions('products:update')
  restore(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.restoreBundle(id);
  }

  @Delete(':id/permanent')
  @RequirePermissions('products:delete')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.deleteBundle(id);
  }

  @Post(':id/items')
  @RequirePermissions('products:update')
  setItems(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(bundleItemsSchema)) input: BundleItems,
  ) {
    return this.service.setBundleItems(id, input);
  }

  @Delete(':id/items/:variantId')
  @RequirePermissions('products:update')
  removeItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('variantId', ParseUUIDPipe) variantId: string,
  ) {
    return this.service.removeBundleItem(id, variantId);
  }

  @Post(':id/media')
  @RequirePermissions('products:update')
  setMedia(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(bundleMediaSchema)) input: BundleMedia,
  ) {
    return this.service.setBundleMedia(id, input);
  }

  @Delete(':id/media/:mediaId')
  @RequirePermissions('products:update')
  removeMedia(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('mediaId', ParseUUIDPipe) mediaId: string,
  ) {
    return this.service.removeBundleMedia(id, mediaId);
  }
}

@Controller('admin/bundle-categories')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(...staffRoles)
export class BundleCategoriesAdminController {
  constructor(private readonly service: CatalogGroupsService) {}

  @Patch(':id/reorder')
  @ApiPolicy('authenticated', 'order-write')
  @InvalidatePublicCache('catalog')
  @RequirePermissions('products:update')
  reorder(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodValidationPipe(reorderBundleCategorySchema)) input: { targetId: string; position: 'before' | 'after' }) {
    return this.service.reorderBundleCategory(id, input.targetId, input.position);
  }

  @Get()
  @RequirePermissions('products:read')
  list(@Query(new ZodValidationPipe(catalogQuerySchema)) query: CatalogQuery) {
    return this.service.listBundleCategories(query);
  }

  @Post()
  @RequirePermissions('products:create')
  create(
    @Body(new ZodValidationPipe(createBundleCategorySchema))
    input: CreateBundleCategory,
  ) {
    return this.service.createBundleCategory(input);
  }

  @Get('slug/:slug')
  @RequirePermissions('products:read')
  bySlug(@Param('slug') slug: string) {
    return this.service.getBundleCategory({ slug });
  }

  @Get(':id')
  @RequirePermissions('products:read')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.getBundleCategory({ id });
  }

  @Patch(':id')
  @RequirePermissions('products:update')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateBundleCategorySchema))
    input: UpdateBundleCategory,
  ) {
    return this.service.updateBundleCategory(id, input);
  }

  @Patch(':id/toggle')
  @RequirePermissions('products:update')
  toggle(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.toggleBundleCategory(id);
  }

  @Delete(':id')
  @RequirePermissions('products:delete')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.deleteBundleCategory(id);
  }
}

@Controller('admin/catalog-products')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(...staffRoles)
export class CatalogProductsAdminController {
  constructor(private readonly service: CatalogGroupsService) {}

  @Get()
  @RequirePermissions('products:read')
  list(@Query(new ZodValidationPipe(catalogQuerySchema)) query: CatalogQuery) {
    return this.service.listProducts(query);
  }
}
