import { Module } from '@nestjs/common';
import { AdminJwtGuard } from '../../auth/admin-jwt.guard.js';
import { AuthModule } from '../../auth/auth.module.js';
import {
  AdminCategoriesController,
  AdminProductsController,
  CategoriesController,
  ProductsController,
} from './products.controller.js';
import { ProductsService } from './products.service.js';

@Module({
  imports: [AuthModule],
  controllers: [
    CategoriesController,
    AdminCategoriesController,
    ProductsController,
    AdminProductsController,
  ],
  providers: [ProductsService, AdminJwtGuard],
  exports: [ProductsService],
})
export class ProductsModule {}