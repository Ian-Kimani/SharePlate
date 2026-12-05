import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AllergenInfoStatus, ListingStatus, Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFoodListingDto } from './dto/create-food-listing.dto';
import { UpdateFoodListingDto } from './dto/update-food-listing.dto';
import { FoodListingQueryDto } from './dto/food-listing-query.dto';

const PUBLIC_LISTING_SELECT = {
  id: true,
  title: true,
  description: true,
  imageUrl: true,
  quantityAvailable: true,
  quantityUnit: true,
  preparedAt: true,
  bestBeforeAt: true,
  collectionDeadline: true,
  pickupArea: true,
  storageInstructions: true,
  allergenInfoStatus: true,
  allergens: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  donor: { select: { name: true } },
  organization: { select: { name: true, organizationType: true } },
  category: { select: { id: true, name: true } },
} satisfies Prisma.FoodListingSelect;

const DISCOVERY_LISTING_SELECT = {
  ...PUBLIC_LISTING_SELECT,
  pickupLatitude: true,
  pickupLongitude: true,
} satisfies Prisma.FoodListingSelect;

const OWNER_LISTING_SELECT = {
  ...PUBLIC_LISTING_SELECT,
  privatePickupInstructions: true,
  pickupLatitude: true,
  pickupLongitude: true,
} satisfies Prisma.FoodListingSelect;

@Injectable()
export class FoodListingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(donorId: string, role: UserRole, input: CreateFoodListingDto) {
    this.assertDonor(role);
    this.assertValidListingInput(input);

    const category = await this.prisma.category.findUnique({
      where: { id: input.categoryId },
      select: { id: true, isActive: true },
    });
    if (!category || !category.isActive) {
      throw new BadRequestException('Select an active food category');
    }

    if (input.organizationId) {
      const organization = await this.prisma.organization.findFirst({
        where: { id: input.organizationId, ownerId: donorId },
        select: { id: true },
      });
      if (!organization) throw new ForbiddenException('You can only use your own organization');
    }

    return this.prisma.foodListing.create({
      data: {
        donorId,
        categoryId: input.categoryId,
        title: input.title.trim(),
        description: input.description.trim(),
        quantityAvailable: input.quantityAvailable,
        quantityUnit: input.quantityUnit.trim(),
        collectionDeadline: input.collectionDeadline,
        pickupArea: input.pickupArea.trim(),
        privatePickupInstructions: input.privatePickupInstructions.trim(),
        ...(input.organizationId ? { organizationId: input.organizationId } : {}),
        ...(input.imageUrl ? { imageUrl: input.imageUrl } : {}),
        ...(input.preparedAt ? { preparedAt: input.preparedAt } : {}),
        ...(input.bestBeforeAt ? { bestBeforeAt: input.bestBeforeAt } : {}),
        ...(input.storageInstructions ? { storageInstructions: input.storageInstructions } : {}),
        allergenInfoStatus: input.allergenInfoStatus ?? (input.allergens?.length ? AllergenInfoStatus.DECLARED : AllergenInfoStatus.NOT_PROVIDED),
        ...(input.allergens ? { allergens: this.normalizeAllergens(input.allergens) } : {}),
        ...(input.pickupLatitude !== undefined ? { pickupLatitude: input.pickupLatitude } : {}),
        ...(input.pickupLongitude !== undefined ? { pickupLongitude: input.pickupLongitude } : {}),
      },
      select: OWNER_LISTING_SELECT,
    });
  }


  async discover(query: FoodListingQueryDto) {
    const hasLatitude = query.latitude !== undefined;
    const hasLongitude = query.longitude !== undefined;
    if (hasLatitude !== hasLongitude) {
      throw new BadRequestException('Latitude and longitude must be provided together');
    }
    if (query.radiusKm !== undefined && !hasLatitude) {
      throw new BadRequestException('A radius filter requires latitude and longitude');
    }
    if (query.sort === 'distance' && !hasLatitude) {
      throw new BadRequestException('Distance sorting requires latitude and longitude');
    }

    const filters: Prisma.FoodListingWhereInput[] = [
      { status: ListingStatus.AVAILABLE },
      { collectionDeadline: { gt: new Date() } },
      { quantityAvailable: { gt: 0 } },
    ];
    if (query.q?.trim()) {
      filters.push({
        OR: [
          { title: { contains: query.q.trim(), mode: 'insensitive' } },
          { description: { contains: query.q.trim(), mode: 'insensitive' } },
        ],
      });
    }
    if (query.categoryId) filters.push({ categoryId: query.categoryId });
    if (query.minQuantity !== undefined) {
      filters.push({ quantityAvailable: { gte: query.minQuantity } });
    }

    const excludedAllergens = query.excludeAllergens
      ?.split(',')
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean) ?? [];
    if (excludedAllergens.length > 0) {
      filters.push(
        { allergenInfoStatus: AllergenInfoStatus.DECLARED },
        { NOT: { allergens: { hasSome: excludedAllergens } } },
      );
    }

    const where: Prisma.FoodListingWhereInput = { AND: filters };
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    if (hasLatitude && hasLongitude) {
      const candidates = await this.prisma.foodListing.findMany({
        where,
        select: DISCOVERY_LISTING_SELECT,
      });
      const ranked = candidates
        .map((listing) => {
          const { pickupLatitude, pickupLongitude, ...publicListing } = listing;
          const distanceKm =
            pickupLatitude !== null && pickupLongitude !== null
              ? Number(this.distanceKm(query.latitude!, query.longitude!, pickupLatitude, pickupLongitude).toFixed(1))
              : null;
          return { ...publicListing, distanceKm };
        })
        .filter((listing) =>
          query.radiusKm === undefined ||
          (listing.distanceKm !== null && listing.distanceKm <= query.radiusKm),
        )
        .sort((a, b) => {
          if (query.sort === 'distance') {
            return (a.distanceKm ?? Number.POSITIVE_INFINITY) - (b.distanceKm ?? Number.POSITIVE_INFINITY);
          }
          if (query.sort === 'deadline') {
            return a.collectionDeadline.getTime() - b.collectionDeadline.getTime();
          }
          return b.createdAt.getTime() - a.createdAt.getTime();
        });

      const total = ranked.length;
      return {
        data: ranked.slice((page - 1) * limit, page * limit),
        meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
      };
    }

    const [total, listings] = await Promise.all([
      this.prisma.foodListing.count({ where }),
      this.prisma.foodListing.findMany({
        where,
        orderBy: query.sort === 'deadline' ? { collectionDeadline: 'asc' } : { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: PUBLIC_LISTING_SELECT,
      }),
    ]);

    return {
      data: listings,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  private distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const radians = (degrees: number) => (degrees * Math.PI) / 180;
    const deltaLatitude = radians(lat2 - lat1);
    const deltaLongitude = radians(lon2 - lon1);
    const a =
      Math.sin(deltaLatitude / 2) ** 2 +
      Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(deltaLongitude / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  async findMine(donorId: string, role: UserRole) {
    this.assertDonor(role);
    return this.prisma.foodListing.findMany({
      where: { donorId },
      orderBy: { createdAt: 'desc' },
      select: OWNER_LISTING_SELECT,
    });
  }

  async findPublicById(id: string) {
    const listing = await this.prisma.foodListing.findUnique({
      where: { id },
      select: PUBLIC_LISTING_SELECT,
    });
    if (
      !listing ||
      new Set<ListingStatus>([ListingStatus.PAUSED, ListingStatus.CANCELLED, ListingStatus.EXPIRED]).has(listing.status) ||
      listing.collectionDeadline <= new Date()
    ) {
      throw new NotFoundException('Food listing not found');
    }
    return listing;
  }

  async update(id: string, donorId: string, role: UserRole, input: UpdateFoodListingDto) {
    this.assertDonor(role);
    const existing = await this.findOwnedEditableListing(id, donorId);
    this.assertValidListingInput(input, true);

    if (input.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: input.categoryId },
        select: { id: true, isActive: true },
      });
      if (!category || !category.isActive) throw new BadRequestException('Select an active food category');
    }
    if (input.organizationId) {
      const organization = await this.prisma.organization.findFirst({
        where: { id: input.organizationId, ownerId: donorId },
        select: { id: true },
      });
      if (!organization) throw new ForbiddenException('You can only use your own organization');
    }

    return this.prisma.foodListing.update({
      where: { id: existing.id },
      data: {
        ...(input.categoryId ? { categoryId: input.categoryId } : {}),
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(input.description !== undefined ? { description: input.description.trim() } : {}),
        ...(input.quantityAvailable !== undefined ? { quantityAvailable: input.quantityAvailable } : {}),
        ...(input.quantityUnit !== undefined ? { quantityUnit: input.quantityUnit.trim() } : {}),
        ...(input.collectionDeadline ? { collectionDeadline: input.collectionDeadline } : {}),
        ...(input.pickupArea !== undefined ? { pickupArea: input.pickupArea.trim() } : {}),
        ...(input.privatePickupInstructions !== undefined ? { privatePickupInstructions: input.privatePickupInstructions.trim() } : {}),
        ...(input.organizationId !== undefined ? { organizationId: input.organizationId || null } : {}),
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl || null } : {}),
        ...(input.preparedAt !== undefined ? { preparedAt: input.preparedAt || null } : {}),
        ...(input.bestBeforeAt !== undefined ? { bestBeforeAt: input.bestBeforeAt || null } : {}),
        ...(input.storageInstructions !== undefined ? { storageInstructions: input.storageInstructions || null } : {}),
        ...(input.allergenInfoStatus
          ? { allergenInfoStatus: input.allergenInfoStatus }
          : input.allergens !== undefined
            ? { allergenInfoStatus: this.normalizeAllergens(input.allergens).length ? AllergenInfoStatus.DECLARED : AllergenInfoStatus.NOT_PROVIDED }
            : {}),
        ...(input.allergens ? { allergens: this.normalizeAllergens(input.allergens) } : {}),
        ...(input.pickupLatitude !== undefined ? { pickupLatitude: input.pickupLatitude } : {}),
        ...(input.pickupLongitude !== undefined ? { pickupLongitude: input.pickupLongitude } : {}),
      },
      select: OWNER_LISTING_SELECT,
    });
  }

  async pause(id: string, donorId: string, role: UserRole) {
    this.assertDonor(role);
    const listing = await this.findOwnedEditableListing(id, donorId);
    if (listing.status !== ListingStatus.AVAILABLE) {
      throw new ConflictException('Only available listings can be paused');
    }
    return this.prisma.foodListing.update({
      where: { id },
      data: { status: ListingStatus.PAUSED },
      select: OWNER_LISTING_SELECT,
    });
  }

  async publish(id: string, donorId: string, role: UserRole) {
    this.assertDonor(role);
    const listing = await this.findOwnedEditableListing(id, donorId);
    if (listing.status !== ListingStatus.PAUSED) {
      throw new ConflictException('Only paused listings can be published');
    }
    if (listing.collectionDeadline <= new Date() || listing.quantityAvailable < 1) {
      throw new ConflictException('This listing is no longer eligible for publication');
    }
    return this.prisma.foodListing.update({
      where: { id },
      data: { status: ListingStatus.AVAILABLE },
      select: OWNER_LISTING_SELECT,
    });
  }

  async cancel(id: string, donorId: string, role: UserRole) {
    this.assertDonor(role);
    await this.findOwnedEditableListing(id, donorId);
    const confirmedReservations = await this.prisma.reservation.count({
      where: { listingId: id, status: 'CONFIRMED' },
    });
    if (confirmedReservations > 0) {
      throw new ConflictException('A listing with confirmed reservations cannot be cancelled');
    }
    return this.prisma.foodListing.update({
      where: { id },
      data: { status: ListingStatus.CANCELLED },
      select: OWNER_LISTING_SELECT,
    });
  }

  private async findOwnedEditableListing(id: string, donorId: string) {
    const listing = await this.prisma.foodListing.findFirst({
      where: { id, donorId },
      select: {
        id: true,
        status: true,
        quantityAvailable: true,
        collectionDeadline: true,
      },
    });
    if (!listing) throw new NotFoundException('Food listing not found');
    if (new Set<ListingStatus>([ListingStatus.CANCELLED, ListingStatus.EXPIRED, ListingStatus.COMPLETED]).has(listing.status)) {
      throw new ConflictException('This listing can no longer be changed');
    }
    return listing;
  }

  private assertDonor(role: UserRole): void {
    if (role !== UserRole.DONOR) throw new ForbiddenException('Only donor accounts can manage food listings');
  }

  private assertValidListingInput(input: CreateFoodListingDto | UpdateFoodListingDto, partial = false): void {
    if (!partial || input.collectionDeadline !== undefined) {
      if (!input.collectionDeadline || input.collectionDeadline <= new Date()) {
        throw new BadRequestException('Collection deadline must be in the future');
      }
    }
    if ((input.pickupLatitude === undefined) !== (input.pickupLongitude === undefined)) {
      throw new BadRequestException('Pickup latitude and longitude must be provided together');
    }
    if (input.title !== undefined && input.title.trim().length < 2) {
      throw new BadRequestException('Listing title must contain at least 2 characters');
    }
    if (input.description !== undefined && input.description.trim().length < 2) {
      throw new BadRequestException('Listing description must contain at least 2 characters');
    }
    if (input.quantityUnit !== undefined && input.quantityUnit.trim().length === 0) {
      throw new BadRequestException('Quantity unit is required');
    }
    if (input.pickupArea !== undefined && input.pickupArea.trim().length === 0) {
      throw new BadRequestException('Approximate pickup area is required');
    }
    if (
      input.privatePickupInstructions !== undefined &&
      input.privatePickupInstructions.trim().length === 0
    ) {
      throw new BadRequestException('Private pickup instructions are required');
    }
    if (
      input.bestBeforeAt &&
      input.preparedAt &&
      input.bestBeforeAt < input.preparedAt
    ) {
      throw new BadRequestException('Best-before date cannot be earlier than preparation date');
    }
    const normalizedAllergens = input.allergens
      ? this.normalizeAllergens(input.allergens)
      : undefined;
    if (
      input.allergenInfoStatus === AllergenInfoStatus.DECLARED &&
      (!normalizedAllergens || normalizedAllergens.length === 0)
    ) {
      throw new BadRequestException(
        'List declared allergens or mark allergen information as unknown/not provided',
      );
    }
    if (
      input.allergenInfoStatus &&
      input.allergenInfoStatus !== AllergenInfoStatus.DECLARED &&
      normalizedAllergens?.length
    ) {
      throw new BadRequestException(
        'Allergens can only be supplied when allergen information is marked DECLARED',
      );
    }
  }

  private normalizeAllergens(allergens: string[]): string[] {
    return [...new Set(allergens.map((item) => item.trim().toLowerCase()).filter(Boolean))];
  }
}
