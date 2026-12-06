import { MiddlewareConsumer, Module, type NestModule } from '@nestjs/common';
import { NotificationModule } from './common/notifications/notification.service.js';
import { AuditModule } from './common/audit/audit.module.js';
import { AuditMiddleware } from './common/audit/audit.middleware.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { ConfigModule } from './config/config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { CategoriesModule } from './modules/categories/categories.module.js';
import { CatalogGroupsModule } from './modules/catalog-groups/catalog-groups.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { SeoModule } from './modules/seo/seo.module.js';
import { AttributesModule } from './modules/attributes/attributes.module.js';
import { InvoicesModule } from './modules/invoices/invoices.module.js';
import { BlogsModule } from './modules/blogs/blogs.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { ProductsModule } from './modules/products/products.module.js';
import { CartModule } from './modules/cart/cart.module.js';
import { ARModule } from './modules/ar/ar.module.js';
import { AddressesModule } from './modules/addresses/addresses.module.js';
import { WishlistModule } from './modules/wishlist/wishlist.module.js';
import { InventoryModule } from './modules/inventory/inventory.module.js';
import { UploadsModule } from './modules/uploads/uploads.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { CouponsModule } from './modules/coupons/coupons.module.js';
import { AdminToolsModule } from './modules/admin-tools/admin-tools.module.js';
import { StoreLocationsModule } from './modules/store-locations/store-locations.module.js';
import { RoomScenesModule } from './modules/room-scenes/room-scenes.module.js';
import { LookSectionModule } from './modules/look-section/look-section.module.js';
import { HeroAdsModule } from './modules/hero-ads/hero-ads.module.js';
import { NavigationModule } from './modules/navigation/navigation.module.js';
import { ApiPolicyModule } from './common/api-policy/api-policy.module.js';

@Module({
  imports: [
    ConfigModule,
    ApiPolicyModule,
    DatabaseModule,
    AuditModule,
    NotificationModule,
    DashboardModule,
    ReportsModule,
    CouponsModule,
    AdminToolsModule,
    StoreLocationsModule,
    HeroAdsModule,
    LookSectionModule,
    RoomScenesModule,
    AuthModule,
    CategoriesModule,
    NavigationModule,
    CatalogGroupsModule,
    OrdersModule,
    PaymentsModule,
    SeoModule,
    AttributesModule,
    InvoicesModule,
    BlogsModule,
    UsersModule,
    ProductsModule,
    InventoryModule,
    UploadsModule,
    CartModule,
    ARModule,
    AddressesModule,
    WishlistModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) { consumer.apply(AuditMiddleware).forRoutes('*path'); }
}
