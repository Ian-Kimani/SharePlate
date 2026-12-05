import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateFoodListingDto } from './dto/create-food-listing.dto';
import { UpdateFoodListingDto } from './dto/update-food-listing.dto';
import { FoodListingQueryDto } from './dto/food-listing-query.dto';
import { FoodListingsService } from './food-listings.service';

@ApiTags('Food listings')
@Controller('food-listings')
export class FoodListingsController {
  constructor(private readonly foodListingsService: FoodListingsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a food listing as a donor' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() input: CreateFoodListingDto) {
    return this.foodListingsService.create(user.id, user.role, input);
  }

  @Get()
  @ApiOperation({ summary: 'Discover eligible public listings with filters and pagination' })
  discover(@Query() query: FoodListingQueryDto) {
    return this.foodListingsService.discover(query);
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List the authenticated donor’s own listings, including private pickup instructions' })
  findMine(@CurrentUser() user: AuthenticatedUser) {
    return this.foodListingsService.findMine(user.id, user.role);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get public food listing details without private pickup instructions' })
  findPublic(@Param('id') id: string) {
    return this.foodListingsService.findPublicById(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update an owned listing' })
  update(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: UpdateFoodListingDto,
  ) {
    return this.foodListingsService.update(id, user.id, user.role, input);
  }

  @Post(':id/pause')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Pause an available listing' })
  pause(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.foodListingsService.pause(id, user.id, user.role);
  }

  @Post(':id/publish')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Republish an eligible paused listing' })
  publish(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.foodListingsService.publish(id, user.id, user.role);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancel an owned listing without deleting history' })
  cancel(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.foodListingsService.cancel(id, user.id, user.role);
  }
}
