import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AdminJwtGuard } from '../../auth/admin-jwt.guard.js';
import {
  type AuthenticatedRequest,
  JwtAuthGuard,
} from '../../auth/jwt-auth.guard.js';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto/order.dto.js';
import { type OrderListQuery, OrdersService } from './orders.service.js';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  list(@Req() req: AuthenticatedRequest, @Query() query: OrderListQuery) {
    return this.ordersService.listForUser(req.user.id, query);
  }

  @Get(':id')
  findById(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.ordersService.findByIdForUser(req.user.id, id);
  }

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(req.user.id, dto);
  }

  // Theo PDF 2.13
  @Patch(':id/cancel')
  cancelPatch(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.ordersService.cancel(req.user.id, id);
  }

  // Giữ tương thích với Mobile App hiện tại (POST /api/v1/orders/:id/cancel)
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancelPost(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.ordersService.cancel(req.user.id, id);
  }
}

@Controller('admin/orders')
@UseGuards(AdminJwtGuard)
export class AdminOrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  list(@Query() query: OrderListQuery) {
    return this.ordersService.listAdmin(query);
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.ordersService.findByIdAdmin(id);
  }

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.ordersService.updateStatus(id, dto.status);
  }
}