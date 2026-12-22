import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AdminJwtGuard } from '../../auth/admin-jwt.guard.js';
import type { AdminRequest } from '../../auth/admin-jwt.guard.js';
import {
  CreateNewsDto,
  SetFeaturedDto,
  UpdateNewsDto,
} from './dto/news.dto.js';
import {
  CreateNewsCategoryDto,
  UpdateNewsCategoryDto,
} from './dto/news-category.dto.js';
import { NewsService } from './news.service.js';

@Controller('news')
export class NewsController {
  constructor(private readonly newsService: NewsService) {}

  @Get('categories')
  listCategories() {
    return this.newsService.listPublicCategories();
  }

  @Get('slug/:slug')
  getBySlug(@Param('slug') slug: string) {
    return this.newsService.findPublic(slug, true);
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.newsService.findPublic(id);
  }

  @Get()
  list(
    @Query()
    query: {
      page?: string;
      limit?: string;
      categoryId?: string;
      featured?: string;
      search?: string;
    },
  ) {
    return this.newsService.listPublic(query);
  }
}

@Controller('admin/news')
@UseGuards(AdminJwtGuard)
export class AdminNewsController {
  constructor(private readonly newsService: NewsService) {}

  @Get('categories')
  listCategories() {
    return this.newsService.listPublicCategories();
  }

  @Post('categories')
  createCategory(@Body() dto: CreateNewsCategoryDto) {
    return this.newsService.createCategory(dto);
  }

  @Patch('categories/:id')
  updateCategory(
    @Param('id') id: string,
    @Body() dto: UpdateNewsCategoryDto,
  ) {
    return this.newsService.updateCategory(id, dto);
  }

  @Delete('categories/:id')
  async removeCategory(@Param('id') id: string) {
    await this.newsService.removeCategory(id);
    return { deleted: true };
  }

  @Get()
  list(@Query() query: { page?: string; limit?: string }) {
    return this.newsService.listAdmin(query);
  }

  @Post()
  create(@Body() dto: CreateNewsDto, @Req() request: AdminRequest) {
    return this.newsService.create(dto, request.user.id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateNewsDto) {
    return this.newsService.update(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.newsService.remove(id);
    return { deleted: true };
  }

  @Patch(':id/publish')
  publish(@Param('id') id: string) {
    return this.newsService.setPublished(id, true);
  }

  @Patch(':id/unpublish')
  unpublish(@Param('id') id: string) {
    return this.newsService.setPublished(id, false);
  }

  @Patch(':id/feature')
  feature(@Param('id') id: string, @Body() dto: SetFeaturedDto) {
    return this.newsService.setFeatured(id, dto.isFeatured);
  }
}
