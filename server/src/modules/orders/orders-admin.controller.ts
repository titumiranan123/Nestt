import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { Readable } from 'node:stream';
import type { AuthRequest } from '../../common/guards/jwt-auth.guard.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import { RoleEnum } from '@prisma/client';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { PermissionsGuard } from '../../common/guards/permissions.guard.js';
import {
  createOrderRemarkSchema,
  createAdminOrderSchema,
  createOfflineOrderSchema,
  offlineProductSearchSchema,
  listOrdersSchema,
  exportOrdersSchema,
  editAdminOrderSchema,
  orderCourierSchema,
  quoteAdminOrderSchema,
  deliveryAreaSchema,
  updateDeliveryAreaSchema,
  deliveryZoneConfigSchema,
  updateOrderStatusSchema,
  updatePaymentStatusSchema,
  updateReturnStatusSchema,
} from './dto/order.schemas.js';
import type {
  CreateOrderRemark,
  CreateAdminOrder,
  CreateOfflineOrder,
  ListOrders,
  ExportOrders,
  EditAdminOrder,
  OrderCourier,
  QuoteAdminOrder,
  DeliveryAreaInput,
  UpdateDeliveryAreaInput,
  DeliveryZoneConfigInput,
  UpdateOrderStatus,
  UpdatePaymentStatus,
  UpdateReturnStatus,
} from './dto/order.schemas.js';
import { OrdersService } from './orders.service.js';
import { ApiPolicy } from '../../common/api-policy/api-policy.js';
import { InvalidatePublicCache } from '../../common/api-policy/public-cache.js';

@Controller('admin/orders')
@ApiPolicy('authenticated', 'order-read')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN, RoleEnum.MANAGER, RoleEnum.SUPPORT)
export class OrdersAdminController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  @RequirePermissions('orders:read')
  list(@Query(new ZodValidationPipe(listOrdersSchema)) query: ListOrders) {
    return this.orders.listAll(query);
  }

  @Get('export')
  @RequirePermissions('orders:export')
  @Header('Cache-Control', 'private, no-store')
  exportOrders(@Query(new ZodValidationPipe(exportOrdersSchema)) query: ExportOrders) {
    return new StreamableFile(Readable.from(this.orders.exportCsv(query)), {
      type: 'text/csv; charset=utf-8',
      disposition: 'attachment; filename="nestt-orders.csv"',
    });
  }

  @Post()
  @ApiPolicy('authenticated', 'order-write')
  @InvalidatePublicCache('catalog')
  @RequirePermissions('orders:create')
  create(
    @Req() req: AuthRequest,
    @Body(new ZodValidationPipe(createAdminOrderSchema)) body: CreateAdminOrder,
  ) {
    return this.orders.createAdmin(req.authUserId, body);
  }

  @Post('quote')
  @ApiPolicy('authenticated', 'order-quote')
  @RequirePermissions('orders:create')
  quote(@Body(new ZodValidationPipe(quoteAdminOrderSchema)) body: QuoteAdminOrder) {
    return this.orders.quoteAdmin(body);
  }

  @Get('offline')
  @RequirePermissions('orders:read')
  listOffline(@Query(new ZodValidationPipe(listOrdersSchema)) query: ListOrders) {
    return this.orders.listAll({ ...query, orderSource: 'POS' });
  }

  @Post('offline')
  @ApiPolicy('authenticated', 'order-write')
  @InvalidatePublicCache('catalog')
  @RequirePermissions('orders:create')
  createOffline(
    @Req() req: AuthRequest,
    @Body(new ZodValidationPipe(createOfflineOrderSchema)) body: CreateOfflineOrder,
  ) {
    return this.orders.createAdmin(req.authUserId, body);
  }

  @Post('offline/quote')
  @ApiPolicy('authenticated', 'order-quote')
  @HttpCode(200)
  @RequirePermissions('orders:create')
  quoteOffline(@Body(new ZodValidationPipe(quoteAdminOrderSchema)) body: QuoteAdminOrder) {
    return this.orders.quoteAdmin(body);
  }

  @Get('offline/export')
  @RequirePermissions('orders:export')
  @Header('Cache-Control', 'private, no-store')
  exportOffline(@Query(new ZodValidationPipe(exportOrdersSchema)) query: ExportOrders) {
    const csv = this.orders.exportCsv({ ...query, orderSource: 'POS' });
    return new StreamableFile(Readable.from(csv), {
      type: 'text/csv; charset=utf-8',
      disposition: 'attachment; filename="nestt-offline-orders.csv"',
    });
  }

  @Get('offline/products')
  @RequirePermissions('orders:create')
  searchOfflineProducts(
    @Query(new ZodValidationPipe(offlineProductSearchSchema)) query: { search: string },
  ) {
    return this.orders.searchOfflineProducts(query.search);
  }

  @Get('offline/delivery-areas')
  @RequirePermissions('orders:create')
  listOfflineDeliveryAreas() {
    return this.orders.listDeliveryAreas();
  }

  @Get('delivery-areas')
  @RequirePermissions('orders:read')
  listDeliveryAreas() {
    return this.orders.listDeliveryAreas();
  }

  @Put('delivery-areas')
  @ApiPolicy('authenticated', 'order-write')
  @InvalidatePublicCache('delivery')
  @RequirePermissions('orders:update')
  saveDeliveryArea(
    @Body(new ZodValidationPipe(deliveryAreaSchema)) body: DeliveryAreaInput,
  ) {
    return this.orders.saveDeliveryArea(body);
  }

  @Patch('delivery-areas/:thanaId')
  @ApiPolicy('authenticated', 'order-write')
  @InvalidatePublicCache('delivery')
  @RequirePermissions('orders:update')
  updateDeliveryArea(
    @Param('thanaId', ParseUUIDPipe) thanaId: string,
    @Body(new ZodValidationPipe(updateDeliveryAreaSchema))
    body: UpdateDeliveryAreaInput,
  ) {
    return this.orders.updateDeliveryArea(thanaId, body);
  }

  @Delete('delivery-areas/:thanaId')
  @ApiPolicy('authenticated', 'order-write')
  @InvalidatePublicCache('delivery')
  @RequirePermissions('orders:update')
  deleteDeliveryArea(@Param('thanaId', ParseUUIDPipe) thanaId: string) {
    return this.orders.deleteDeliveryArea(thanaId);
  }

  @Get('delivery-zones')
  @RequirePermissions('orders:read')
  listDeliveryZoneConfigs() {
    return this.orders.listDeliveryZoneConfigs();
  }

  @Put('delivery-zones')
  @ApiPolicy('authenticated', 'order-write')
  @InvalidatePublicCache('delivery')
  @RequirePermissions('orders:update')
  saveDeliveryZoneConfig(
    @Body(new ZodValidationPipe(deliveryZoneConfigSchema))
    body: DeliveryZoneConfigInput,
  ) {
    return this.orders.saveDeliveryZoneConfig(body);
  }

  @Get(':id')
  @RequirePermissions('orders:read')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.orders.getById(id);
  }

  @Patch(':id')
  @ApiPolicy('authenticated', 'order-write')
  @RequirePermissions('orders:update')
  edit(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(editAdminOrderSchema)) body: EditAdminOrder,
  ) {
    return this.orders.editAdmin(id, body);
  }

  @Patch(':id/courier')
  @ApiPolicy('authenticated', 'order-write')
  @RequirePermissions('orders:update')
  saveCourier(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(orderCourierSchema)) body: OrderCourier,
  ) {
    return this.orders.saveCourier(id, body);
  }

  @Delete(':id')
  @ApiPolicy('authenticated', 'order-write')
  @InvalidatePublicCache('catalog')
  @HttpCode(204)
  @RequirePermissions('orders:delete')
  delete(@Param('id', ParseUUIDPipe) id: string) {
    return this.orders.deleteCancelledAdminOrder(id);
  }

  @Patch(':id/status')
  @ApiPolicy('authenticated', 'order-write')
  @InvalidatePublicCache('catalog')
  @RequirePermissions('orders:update')
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthRequest,
    @Body(new ZodValidationPipe(updateOrderStatusSchema))
    body: UpdateOrderStatus,
  ) {
    return this.orders.updateStatus(id, req.authUserId, body);
  }

  @Patch(':id/payment')
  @ApiPolicy('authenticated', 'order-write')
  @InvalidatePublicCache('catalog')
  @RequirePermissions('orders:update')
  updatePayment(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthRequest,
    @Body(new ZodValidationPipe(updatePaymentStatusSchema))
    body: UpdatePaymentStatus,
  ) {
    return this.orders.updatePaymentStatus(id, req.authUserId, body);
  }

  @Post(':id/remarks')
  @ApiPolicy('authenticated', 'order-write')
  @RequirePermissions('orders:update')
  addRemark(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthRequest,
    @Body(new ZodValidationPipe(createOrderRemarkSchema))
    body: CreateOrderRemark,
  ) {
    return this.orders.addRemark(id, req.authUserId, body);
  }

  @Patch('returns/:returnId')
  @ApiPolicy('authenticated', 'order-write')
  @InvalidatePublicCache('catalog')
  @RequirePermissions('orders:update')
  updateReturn(
    @Param('returnId', ParseUUIDPipe) returnId: string,
    @Body(new ZodValidationPipe(updateReturnStatusSchema))
    body: UpdateReturnStatus,
  ) {
    return this.orders.updateReturnStatus(returnId, body);
  }
}
