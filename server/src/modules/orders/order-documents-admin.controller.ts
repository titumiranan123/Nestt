import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { RoleEnum } from '@prisma/client';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { RequirePermissions } from '../../common/decorators/permissions.decorator.js';
import {
  JwtAuthGuard,
  type AuthRequest,
} from '../../common/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../../common/guards/permissions.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { MailService } from '../../providers/mail/mail.service.js';
import { InvoicesService } from '../invoices/invoices.service.js';
import { vendorOrderSchema, type VendorOrder } from './dto/order.schemas.js';
import { OrdersService } from './orders.service.js';
import { ApiPolicy } from '../../common/api-policy/api-policy.js';

@Controller('admin/orders')
@ApiPolicy('authenticated', 'order-read')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN, RoleEnum.MANAGER, RoleEnum.SUPPORT)
export class OrderDocumentsAdminController {
  constructor(
    private readonly orders: OrdersService,
    private readonly invoices: InvoicesService,
    private readonly mail: MailService,
  ) {}

  @Get(':id/invoice')
  @RequirePermissions('orders:download')
  async download(@Param('id', ParseUUIDPipe) id: string) {
    const invoice = await this.invoices.createStaffInvoicePdf(id);
    return new StreamableFile(invoice.buffer, {
      type: 'application/pdf',
      disposition: `attachment; filename="${invoice.filename}"`,
    });
  }

  @Post(':id/vendor-email')
  @ApiPolicy('authenticated', 'order-write')
  @RequirePermissions('orders:update', 'orders:download')
  async sendToVendor(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: AuthRequest,
    @Body(new ZodValidationPipe(vendorOrderSchema)) input: VendorOrder,
  ) {
    const order = await this.orders.getById(id);
    if (order.status === 'CANCELLED')
      throw new BadRequestException(
        'A cancelled order cannot be sent to a vendor.',
      );
    const items = order.items.filter((item) => input.itemIds.includes(item.id));
    if (items.length !== input.itemIds.length)
      throw new BadRequestException('Select items that belong to this order.');
    const reference = `Vendor order email · ${input.requestId}`;
    if (
      order.remarks.some(
        (remark) => remark.isInternal && remark.note?.startsWith(reference),
      )
    )
      return { sent: true };
    const itemList = items.map(
      (item) =>
        `${item.quantity} × ${[item.productName, item.variantName, item.sku].filter(Boolean).join(' · ')}`,
    );
    await this.mail.sendVendorOrder({
      recipient: input.recipient,
      subject: `Nestt order ${order.orderCode}`,
      message: [`Order ${order.orderCode}`, ...itemList, input.message]
        .filter(Boolean)
        .join('\n'),
      requestId: input.requestId,
      invoice: input.includeInvoice
        ? await this.invoices.createStaffInvoicePdf(id)
        : undefined,
    });
    await this.orders.addRemark(id, req.authUserId, {
      isInternal: true,
      note: `${reference}\nSent to ${input.recipient} · ${items.length} item(s)`,
    });
    return { sent: true };
  }
}
