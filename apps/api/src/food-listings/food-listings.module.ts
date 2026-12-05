import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { FoodListingsController } from './food-listings.controller';
import { FoodListingsService } from './food-listings.service';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [FoodListingsController],
  providers: [FoodListingsService],
})
export class FoodListingsModule {}
