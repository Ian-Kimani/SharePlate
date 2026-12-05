import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';

const SAFE_ORGANIZATION_SELECT = {
  id: true,
  name: true,
  description: true,
  organizationType: true,
  contactEmail: true,
  contactPhone: true,
  pickupArea: true,
  latitude: true,
  longitude: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(ownerId: string, role: UserRole, input: CreateOrganizationDto) {
    if (role !== UserRole.DONOR) {
      throw new ForbiddenException('Only donor accounts can own an organization');
    }
    if ((input.latitude === undefined) !== (input.longitude === undefined)) {
      throw new ConflictException('Latitude and longitude must be provided together');
    }

    try {
      return await this.prisma.organization.create({
        data: {
          ownerId,
          name: input.name.trim(),
          organizationType: input.organizationType,
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.contactEmail !== undefined ? { contactEmail: input.contactEmail.trim().toLowerCase() } : {}),
          ...(input.contactPhone !== undefined ? { contactPhone: input.contactPhone } : {}),
          ...(input.pickupArea !== undefined ? { pickupArea: input.pickupArea } : {}),
          ...(input.latitude !== undefined ? { latitude: input.latitude } : {}),
          ...(input.longitude !== undefined ? { longitude: input.longitude } : {}),
        },
        select: SAFE_ORGANIZATION_SELECT,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('This account already owns an organization');
      }
      throw error;
    }
  }

  async getMine(ownerId: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { ownerId },
      select: SAFE_ORGANIZATION_SELECT,
    });
    if (!organization) throw new NotFoundException('Organization not found');
    return organization;
  }

  async updateMine(ownerId: string, role: UserRole, input: UpdateOrganizationDto) {
    if (role !== UserRole.DONOR) {
      throw new ForbiddenException('Only donor accounts can manage an organization');
    }
    const existing = await this.prisma.organization.findUnique({
      where: { ownerId },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Organization not found');
    if ((input.latitude === undefined) !== (input.longitude === undefined) &&
        (input.latitude !== undefined || input.longitude !== undefined)) {
      throw new ConflictException('Latitude and longitude must be updated together');
    }

    return this.prisma.organization.update({
      where: { ownerId },
      data: {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.organizationType !== undefined ? { organizationType: input.organizationType } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.contactEmail !== undefined ? { contactEmail: input.contactEmail.trim().toLowerCase() } : {}),
        ...(input.contactPhone !== undefined ? { contactPhone: input.contactPhone } : {}),
        ...(input.pickupArea !== undefined ? { pickupArea: input.pickupArea } : {}),
        ...(input.latitude !== undefined ? { latitude: input.latitude } : {}),
        ...(input.longitude !== undefined ? { longitude: input.longitude } : {}),
      },
      select: SAFE_ORGANIZATION_SELECT,
    });
  }
}
