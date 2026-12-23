import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  type AuthenticatedRequest,
  JwtAuthGuard,
} from '../../auth/jwt-auth.guard.js';
import {
  CreateAddressDto,
  UpdateAddressDto,
  UpdateAvatarDto,
  UpdateProfileDto,
} from './dto/user.dto.js';
import { UsersService } from './users.service.js';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ==================== 2.8. User Profile ====================

  @Get('me')
  getMe(@Req() req: AuthenticatedRequest) {
    return this.usersService.getMe(req.user.id);
  }

  @Put('me')
  updateMePut(@Req() req: AuthenticatedRequest, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(req.user.id, dto);
  }

  @Patch('me')
  updateMePatch(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(req.user.id, dto);
  }

  @Patch('me/avatar')
  updateAvatar(@Req() req: AuthenticatedRequest, @Body() dto: UpdateAvatarDto) {
    return this.usersService.updateAvatar(req.user.id, dto);
  }

  // ==================== 2.9. User Addresses ====================

  @Get('me/addresses')
  listAddresses(@Req() req: AuthenticatedRequest) {
    return this.usersService.listAddresses(req.user.id);
  }

  @Get('me/addresses/:id')
  getAddressById(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.usersService.getAddressById(req.user.id, id);
  }

  @Post('me/addresses')
  createAddress(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateAddressDto,
  ) {
    return this.usersService.createAddress(req.user.id, dto);
  }

  @Patch('me/addresses/:id')
  updateAddress(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateAddressDto,
  ) {
    return this.usersService.updateAddress(req.user.id, id, dto);
  }

  @Delete('me/addresses/:id')
  async removeAddress(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    await this.usersService.removeAddress(req.user.id, id);
    return { deleted: true };
  }

  @Patch('me/addresses/:id/default')
  setDefaultAddress(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.usersService.setDefaultAddress(req.user.id, id);
  }

  // ==================== 2.10. Favorites ====================

  @Get('me/favorites')
  listFavorites(
    @Req() req: AuthenticatedRequest,
    @Query() query: { page?: string; limit?: string },
  ) {
    return this.usersService.listFavorites(req.user.id, query);
  }

  @Post('me/favorites/:productId')
  addFavorite(
    @Req() req: AuthenticatedRequest,
    @Param('productId') productId: string,
  ) {
    return this.usersService.addFavorite(req.user.id, productId);
  }

  @Delete('me/favorites/:productId')
  async removeFavorite(
    @Req() req: AuthenticatedRequest,
    @Param('productId') productId: string,
  ) {
    await this.usersService.removeFavorite(req.user.id, productId);
    return { deleted: true };
  }
}