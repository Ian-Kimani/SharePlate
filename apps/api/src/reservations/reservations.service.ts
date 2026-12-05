import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ListingStatus, Prisma, ReservationStatus, UserRole } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReservationDto } from './dto/create-reservation.dto';

const RESERVATION_SELECT = {
  id: true,
  listingId: true,
  recipientId: true,
  quantity: true,
  status: true,
  reservationCode: true,
  reservedAt: true,
  collectedAt: true,
  cancelledAt: true,
  noShowAt: true,
  createdAt: true,
  updatedAt: true,
  listing: {
    select: {
      id: true,
      title: true,
      description: true,
      quantityUnit: true,
      collectionDeadline: true,
      pickupArea: true,
      privatePickupInstructions: true,
      donor: { select: { id: true, name: true } },
      organization: { select: { name: true } },
    },
  },
} satisfies Prisma.ReservationSelect;

@Injectable()
export class ReservationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(recipientId: string, role: UserRole, input: CreateReservationDto) {
    if (role !== UserRole.RECIPIENT) {
      throw new ForbiddenException('Only recipient accounts can reserve food');
    }

    return this.prisma.$transaction(async (tx) => {
      const listing = await tx.foodListing.findUnique({
        where: { id: input.listingId },
        select: {
          id: true,
          donorId: true,
          status: true,
          collectionDeadline: true,
        },
      });
      if (!listing) throw new NotFoundException('Food listing not found');
      if (listing.donorId === recipientId) {
        throw new ForbiddenException('You cannot reserve your own food listing');
      }
      if (
        listing.status !== ListingStatus.AVAILABLE ||
        listing.collectionDeadline <= new Date()
      ) {
        throw new ConflictException('This listing is not accepting reservations');
      }

      const allocation = await tx.foodListing.updateMany({
        where: {
          id: input.listingId,
          status: ListingStatus.AVAILABLE,
          collectionDeadline: { gt: new Date() },
          quantityAvailable: { gte: input.quantity },
        },
        data: { quantityAvailable: { decrement: input.quantity } },
      });
      if (allocation.count !== 1) {
        throw new ConflictException('Requested quantity is no longer available');
      }

      const reservation = await tx.reservation.create({
        data: {
          listingId: input.listingId,
          recipientId,
          quantity: input.quantity,
          status: ReservationStatus.CONFIRMED,
          reservationCode: randomBytes(18).toString('base64url'),
        },
        select: RESERVATION_SELECT,
      });

      const remaining = await tx.foodListing.findUnique({
        where: { id: input.listingId },
        select: { quantityAvailable: true },
      });
      if (remaining?.quantityAvailable === 0) {
        await tx.foodListing.updateMany({
          where: { id: input.listingId, status: ListingStatus.AVAILABLE },
          data: { status: ListingStatus.FULLY_RESERVED },
        });
      }

      return reservation;
    });
  }

  async findMine(recipientId: string, role: UserRole) {
    if (role !== UserRole.RECIPIENT) {
      throw new ForbiddenException('Only recipient accounts can view their reservations');
    }
    const reservations = await this.prisma.reservation.findMany({
      where: { recipientId },
      orderBy: { reservedAt: 'desc' },
      select: RESERVATION_SELECT,
    });
    return reservations.map((reservation) => this.filterPickupInstructions(reservation, true));
  }

  async findById(id: string, userId: string, role: UserRole) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id },
      select: {
        ...RESERVATION_SELECT,
        listing: {
          select: {
            ...RESERVATION_SELECT.listing.select,
            donorId: true,
          },
        },
      },
    });
    if (!reservation) throw new NotFoundException('Reservation not found');

    const isRecipient = reservation.recipientId === userId;
    const { donorId, ...listing } = reservation.listing;
    const isDonor = donorId === userId;
    if (!isRecipient && !isDonor && role !== UserRole.ADMIN) {
      throw new NotFoundException('Reservation not found');
    }

    return this.filterPickupInstructions({ ...reservation, listing }, isRecipient);
  }

  async cancel(id: string, recipientId: string, role: UserRole) {
    if (role !== UserRole.RECIPIENT) {
      throw new ForbiddenException('Only the recipient can cancel this reservation');
    }

    return this.prisma.$transaction(async (tx) => {
      const reservation = await tx.reservation.findUnique({
        where: { id },
        select: { id: true, listingId: true, recipientId: true, quantity: true, status: true },
      });
      if (!reservation || reservation.recipientId !== recipientId) {
        throw new NotFoundException('Reservation not found');
      }
      if (reservation.status !== ReservationStatus.CONFIRMED) {
        throw new ConflictException('Only confirmed reservations can be cancelled');
      }

      const changed = await tx.reservation.updateMany({
        where: { id, recipientId, status: ReservationStatus.CONFIRMED },
        data: { status: ReservationStatus.CANCELLED, cancelledAt: new Date() },
      });
      if (changed.count !== 1) {
        throw new ConflictException('Reservation has already changed');
      }

      const listing = await tx.foodListing.update({
        where: { id: reservation.listingId },
        data: { quantityAvailable: { increment: reservation.quantity } },
        select: { id: true, status: true, collectionDeadline: true },
      });
      if (
        listing.status === ListingStatus.FULLY_RESERVED &&
        listing.collectionDeadline > new Date()
      ) {
        await tx.foodListing.update({
          where: { id: listing.id },
          data: { status: ListingStatus.AVAILABLE },
        });
      }

      return tx.reservation.findUniqueOrThrow({
        where: { id },
        select: {
          id: true,
          listingId: true,
          recipientId: true,
          quantity: true,
          status: true,
          reservationCode: true,
          reservedAt: true,
          cancelledAt: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    });
  }

  async collect(id: string, actorId: string, role: UserRole) {
    return this.recordOutcome(id, actorId, role, ReservationStatus.COLLECTED);
  }

  async markNoShow(id: string, actorId: string, role: UserRole) {
    return this.recordOutcome(id, actorId, role, ReservationStatus.NO_SHOW);
  }

  private async recordOutcome(
    id: string,
    actorId: string,
    role: UserRole,
    outcome: ReservationStatus.COLLECTED | ReservationStatus.NO_SHOW,
  ) {
    if (role !== UserRole.DONOR && role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only the listing donor or an administrator can record this outcome');
    }

    return this.prisma.$transaction(async (tx) => {
      const reservation = await tx.reservation.findUnique({
        where: { id },
        select: {
          id: true,
          listingId: true,
          status: true,
          listing: {
            select: {
              donorId: true,
              collectionDeadline: true,
              quantityAvailable: true,
              status: true,
            },
          },
        },
      });
      if (!reservation) throw new NotFoundException('Reservation not found');
      if (role !== UserRole.ADMIN && reservation.listing.donorId !== actorId) {
        throw new NotFoundException('Reservation not found');
      }
      if (reservation.status !== ReservationStatus.CONFIRMED) {
        throw new ConflictException('Only confirmed reservations can be updated');
      }
      if (
        outcome === ReservationStatus.NO_SHOW &&
        reservation.listing.collectionDeadline > new Date()
      ) {
        throw new BadRequestException('A reservation can only be marked NO_SHOW after the collection deadline');
      }

      const changed = await tx.reservation.updateMany({
        where: { id, status: ReservationStatus.CONFIRMED },
        data: {
          status: outcome,
          ...(outcome === ReservationStatus.COLLECTED
            ? { collectedAt: new Date() }
            : { noShowAt: new Date() }),
        },
      });
      if (changed.count !== 1) throw new ConflictException('Reservation has already changed');

      const remainingConfirmed = await tx.reservation.count({
        where: { listingId: reservation.listingId, status: ReservationStatus.CONFIRMED },
      });
      if (
        remainingConfirmed === 0 &&
        reservation.listing.quantityAvailable === 0 &&
        reservation.listing.status === ListingStatus.FULLY_RESERVED
      ) {
        const notCollected = await tx.reservation.count({
          where: {
            listingId: reservation.listingId,
            status: { notIn: [ReservationStatus.COLLECTED, ReservationStatus.CANCELLED] },
          },
        });
        const nextListingStatus = notCollected === 0
          ? ListingStatus.COMPLETED
          : ListingStatus.EXPIRED;
        await tx.foodListing.update({
          where: { id: reservation.listingId },
          data: { status: nextListingStatus },
        });
      }

      return tx.reservation.findUniqueOrThrow({
        where: { id },
        select: {
          id: true,
          listingId: true,
          recipientId: true,
          quantity: true,
          status: true,
          reservationCode: true,
          reservedAt: true,
          collectedAt: true,
          noShowAt: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    });
  }

  private filterPickupInstructions<T extends { status: ReservationStatus; listing: { privatePickupInstructions: string } }>(
    reservation: T,
    isRecipient: boolean,
  ): T {
    if (isRecipient && reservation.status !== ReservationStatus.CONFIRMED) {
      return {
        ...reservation,
        listing: { ...reservation.listing, privatePickupInstructions: '' },
      };
    }
    return reservation;
  }
}
