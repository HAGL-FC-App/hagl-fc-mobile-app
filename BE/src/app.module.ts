import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { NewsModule } from './modules/news/news.module.js';
import { AuthModule } from './auth/auth.module.js';
import { MatchesModule } from './modules/matches/matches.module.js';
import { CompetitionsModule } from './modules/competitions/competitions.module.js';
import { ClubModule } from './modules/club/club.module.js';
import { HomeModule } from './modules/home/home.module.js';
import { ProductsModule } from './modules/products/products.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { UsersModule } from './modules/users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    NewsModule,
    MatchesModule,
    CompetitionsModule,
    ClubModule,
    HomeModule,
    ProductsModule,
    OrdersModule,
    UsersModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
