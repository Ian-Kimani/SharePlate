import { Controller, Get, Param, Patch, Post, Body, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ReservationsService } from './reservations.service';

@ApiTags('Reservations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Post()
  @ApiOperation({ summary: 'Reserve available food as a recipient' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() input: CreateReservationDto) {
    return this.reservationsService.create(user.id, user.role, input);
  }

  @Get('mine')
  @ApiOperation({ summary: 'List the authenticated recipient’s reservations' })
  findMine(@CurrentUser() user: AuthenticatedUser) {
    return this.reservationsService.findMine(user.id, user.role);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a reservation visible to its recipient, listing donor, or administrator' })
  findById(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.reservationsService.findById(id, user.id, user.role);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel a confirmed reservation and release its inventory once' })
  cancel(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.reservationsService.cancel(id, user.id, user.role);
  }

  @Patch(':id/collect')
  @ApiOperation({ summary: 'Record collection as the listing donor or administrator' })
  collect(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.reservationsService.collect(id, user.id, user.role);
  }

  @Patch(':id/no-show')
  @ApiOperation({ summary: 'Mark a reservation NO_SHOW after the collection deadline' })
  noShow(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.reservationsService.markNoShow(id, user.id, user.role);
  }
}
