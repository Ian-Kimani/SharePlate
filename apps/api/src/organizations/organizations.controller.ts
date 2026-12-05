import { Body, Controller, Get, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { OrganizationsService } from './organizations.service';

@ApiTags('Organizations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post()
  @ApiOperation({ summary: 'Create an organization owned by the authenticated donor' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() input: CreateOrganizationDto) {
    return this.organizationsService.create(user.id, user.role, input);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get the organization owned by the authenticated user' })
  getMine(@CurrentUser() user: AuthenticatedUser) {
    return this.organizationsService.getMine(user.id);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update the organization owned by the authenticated donor' })
  updateMine(@CurrentUser() user: AuthenticatedUser, @Body() input: UpdateOrganizationDto) {
    return this.organizationsService.updateMine(user.id, user.role, input);
  }
}
