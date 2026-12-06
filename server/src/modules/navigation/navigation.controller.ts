import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { RoleEnum } from '@prisma/client';
import { ApiPolicy } from '../../common/api-policy/api-policy.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../../common/guards/permissions.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import {
  itemCreateSchema,
  itemUpdateSchema,
  menuCreateSchema,
  menuUpdateSchema,
  reorderSchema,
  type ItemCreate,
  type ItemUpdate,
  type MenuCreate,
  type MenuUpdate,
} from './navigation.schemas.js';
import { NavigationService } from './navigation.service.js';

@Controller('admin/navigation-menus')
@ApiPolicy('authenticated')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(RoleEnum.SUPER_ADMIN, RoleEnum.ADMIN, RoleEnum.MANAGER, RoleEnum.SUPPORT)
export class NavigationAdminController {
  constructor(private readonly navigation: NavigationService) {}
  @Get() @RequirePermissions('website:read') list() {
    return this.navigation.list();
  }
  @Get(':menuId') @RequirePermissions('website:read') get(
    @Param('menuId', ParseUUIDPipe) menuId: string,
  ) {
    return this.navigation.get(menuId);
  }
  @Get(':menuId/preview') @RequirePermissions('website:read') preview(
    @Param('menuId', ParseUUIDPipe) menuId: string,
  ) {
    return this.navigation.preview(menuId);
  }
  @Post() @RequirePermissions('website:create') create(
    @Body(new ZodValidationPipe(menuCreateSchema)) body: MenuCreate,
  ) {
    return this.navigation.createMenu(body);
  }
  @Put(':menuId') @RequirePermissions('website:update') update(
    @Param('menuId', ParseUUIDPipe) menuId: string,
    @Body(new ZodValidationPipe(menuUpdateSchema)) body: MenuUpdate,
  ) {
    return this.navigation.updateMenu(menuId, body);
  }
  @Delete(':menuId') @RequirePermissions('website:delete') delete(
    @Param('menuId', ParseUUIDPipe) menuId: string,
  ) {
    return this.navigation.deleteMenu(menuId);
  }
  @Post(':menuId/items') @RequirePermissions('website:create') createItem(
    @Param('menuId', ParseUUIDPipe) menuId: string,
    @Body(new ZodValidationPipe(itemCreateSchema)) body: ItemCreate,
  ) {
    return this.navigation.createItem(menuId, body);
  }
  @Put(':menuId/items/:itemId')
  @RequirePermissions('website:update')
  updateItem(
    @Param('menuId', ParseUUIDPipe) menuId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Body(new ZodValidationPipe(itemUpdateSchema)) body: ItemUpdate,
  ) {
    return this.navigation.updateItem(menuId, itemId, body);
  }
  @Patch(':menuId/items/:itemId/reorder')
  @RequirePermissions('website:update')
  reorder(
    @Param('menuId', ParseUUIDPipe) menuId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Body(new ZodValidationPipe(reorderSchema))
    body: { targetId: string; position: 'before' | 'after' },
  ) {
    return this.navigation.reorder(
      menuId,
      itemId,
      body.targetId,
      body.position,
    );
  }
  @Delete(':menuId/items/:itemId')
  @RequirePermissions('website:delete')
  deleteItem(
    @Param('menuId', ParseUUIDPipe) menuId: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
  ) {
    return this.navigation.deleteItem(menuId, itemId);
  }
}

@Controller('public/navigation-menus')
@ApiPolicy('public', 'public-read')
export class NavigationPublicController {
  constructor(private readonly navigation: NavigationService) {}
  @Get(':location') get(@Param('location') location: string) {
    return this.navigation.publicMenu(location);
  }
}
