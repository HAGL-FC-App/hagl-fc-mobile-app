import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminJwtGuard } from '../../auth/admin-jwt.guard.js';
import {
  CreateProductCategoryDto,
  CreateProductDto,
  CreateProductImageDto,
  CreateProductVariantDto,
  UpdateProductCategoryDto,
  UpdateProductDto,
  UpdateProductVariantDto,
} from './dto/product.dto.js';
import {
  type AdminProductListQuery,
  type ProductListQuery,
  ProductsService,
} from './products.service.js';

// ==================== PDF 2.11: /categories ====================

@Controller('categories')
export class CategoriesController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  list() {
    return this.productsService.listCategories();
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.productsService.findPublicCategoryById(id);
  }
}

@Controller('admin/categories')
@UseGuards(AdminJwtGuard)
export class AdminCategoriesController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  list() {
    return this.productsService.listAdminCategories();
  }

  @Post()
  create(@Body() dto: CreateProductCategoryDto) {
    return this.productsService.createCategory(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateProductCategoryDto) {
    return this.productsService.updateCategory(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.productsService.removeCategory(id);
    return { deleted: true };
  }
}

// ==================== PDF 2.12: /products (+ alias categories cũ) ====================

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  // Đặt static route 'categories' trước ':id' để không bị nuốt route
  @Get('categories')
  listCategories() {
    return this.productsService.listCategories();
  }

  @Get('categories/:id')
  findCategoryById(@Param('id') id: string) {
    return this.productsService.findPublicCategoryById(id);
  }

  @Get()
  list(@Query() query: ProductListQuery) {
    return this.productsService.listPublic(query);
  }

  @Get(':id/variants')
  getVariants(@Param('id') id: string) {
    return this.productsService.getPublicVariants(id);
  }

  @Get(':id/images')
  getImages(@Param('id') id: string) {
    return this.productsService.getPublicImages(id);
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.productsService.findPublicById(id);
  }
}

@Controller('admin/products')
@UseGuards(AdminJwtGuard)
export class AdminProductsController {
  constructor(private readonly productsService: ProductsService) {}

  // Giữ tương thích Admin Web Portal (+ mở rộng PATCH/DELETE & hiển thị cả INACTIVE)
  @Get('categories')
  listCategories() {
    return this.productsService.listAdminCategories();
  }

  @Post('categories')
  createCategory(@Body() dto: CreateProductCategoryDto) {
    return this.productsService.createCategory(dto);
  }

  @Patch('categories/:id')
  updateCategory(
    @Param('id') id: string,
    @Body() dto: UpdateProductCategoryDto,
  ) {
    return this.productsService.updateCategory(id, dto);
  }

  @Delete('categories/:id')
  async removeCategory(@Param('id') id: string) {
    await this.productsService.removeCategory(id);
    return { deleted: true };
  }

  @Get()
  list(@Query() query: AdminProductListQuery) {
    return this.productsService.listAdmin(query);
  }

  @Post()
  create(@Body() dto: CreateProductDto) {
    return this.productsService.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.productsService.update(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.productsService.remove(id);
    return { deleted: true };
  }

  @Post(':id/variants')
  addVariant(
    @Param('id') id: string,
    @Body() dto: CreateProductVariantDto,
  ) {
    return this.productsService.addVariant(id, dto);
  }

  @Patch(':id/variants/:variantId')
  updateVariant(
    @Param('id') id: string,
    @Param('variantId') variantId: string,
    @Body() dto: UpdateProductVariantDto,
  ) {
    return this.productsService.updateVariant(id, variantId, dto);
  }

  @Delete(':id/variants/:variantId')
  async removeVariant(
    @Param('id') id: string,
    @Param('variantId') variantId: string,
  ) {
    await this.productsService.removeVariant(id, variantId);
    return { deleted: true };
  }

  @Post(':id/images')
  addImage(@Param('id') id: string, @Body() dto: CreateProductImageDto) {
    return this.productsService.addImage(id, dto);
  }

  @Delete(':id/images/:imageId')
  async removeImage(
    @Param('id') id: string,
    @Param('imageId') imageId: string,
  ) {
    await this.productsService.removeImage(id, imageId);
    return { deleted: true };
  }
}