import { INestApplication, RequestMethod, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Food discovery API (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const prefix = `shareplate-discovery-e2e-${randomUUID()}`;
  const createdUserIds: string[] = [];
  let donorToken = '';
  let produceCategoryId = '';
  let bakeryCategoryId = '';

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET ??= 'test-only-secret-that-is-at-least-32-characters';
    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1', {
      exclude: [
        { path: 'health', method: RequestMethod.GET },
        { path: 'health/ready', method: RequestMethod.GET },
      ],
    });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    prisma = app.get(PrismaService);
    await app.init();

    const [produce, bakery] = await Promise.all([
      prisma.category.findUnique({ where: { name: 'Produce' } }),
      prisma.category.findUnique({ where: { name: 'Bakery' } }),
    ]);
    if (!produce || !bakery) throw new Error('CI seed must create Produce and Bakery categories');
    produceCategoryId = produce.id;
    bakeryCategoryId = bakery.id;
  });

  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await prisma.foodListing.deleteMany({ where: { donorId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await app.close();
  });

  it('lists active categories for listing forms', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/categories').expect(200);
    expect(response.body.map((category: { name: string }) => category.name)).toContain('Produce');
  });

  it('creates a donor and representative listings', async () => {
    const donor = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'Discovery Donor',
        email: `${prefix}@example.test`,
        password: 'secure-discovery-password',
        role: 'DONOR',
      })
      .expect(201);
    donorToken = donor.body.accessToken as string;
    createdUserIds.push(donor.body.user.id as string);

    const listings = [
      {
        title: 'Banana and fruit box',
        description: 'Fresh banana and seasonal fruit for collection.',
        categoryId: produceCategoryId,
        quantityAvailable: 12,
        quantityUnit: 'boxes',
        allergens: ['milk'],
        allergenInfoStatus: 'DECLARED',
        pickupLatitude: -1.286389,
        pickupLongitude: 36.817223,
      },
      {
        title: 'Peanut muffins',
        description: 'Freshly baked muffins containing peanuts.',
        categoryId: bakeryCategoryId,
        quantityAvailable: 5,
        quantityUnit: 'packs',
        allergens: ['peanut'],
        allergenInfoStatus: 'DECLARED',
        pickupLatitude: -1.31,
        pickupLongitude: 36.85,
      },
      {
        title: 'Green vegetables',
        description: 'A selection of leafy greens.',
        categoryId: produceCategoryId,
        quantityAvailable: 3,
        quantityUnit: 'bags',
        allergenInfoStatus: 'UNKNOWN',
        pickupLatitude: -1.287,
        pickupLongitude: 36.818,
      },
    ];

    for (const listing of listings) {
      await request(app.getHttpServer())
        .post('/api/v1/food-listings')
        .set('Authorization', `Bearer ${donorToken}`)
        .send({
          ...listing,
          collectionDeadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          pickupArea: 'Central Nairobi',
          privatePickupInstructions: 'Private collection details.',
        })
        .expect(201);
    }
  });

  it('returns only eligible listings with stable pagination metadata', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/food-listings?page=1&limit=2&sort=newest')
      .expect(200);

    expect(response.body.data).toHaveLength(2);
    expect(response.body.meta).toMatchObject({ page: 1, limit: 2, total: 3, totalPages: 2 });
    expect(response.body.data[0].privatePickupInstructions).toBeUndefined();
    expect(response.body.data[0].pickupLatitude).toBeUndefined();
    expect(response.body.data[0].pickupLongitude).toBeUndefined();
  });

  it('filters by search text, category, and minimum quantity', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/food-listings?q=banana&categoryId=${produceCategoryId}&minQuantity=10`)
      .expect(200);

    expect(response.body.meta.total).toBe(1);
    expect(response.body.data[0].title).toBe('Banana and fruit box');
  });

  it('excludes unknown allergen data and declared allergen conflicts when exclusions are requested', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/food-listings?excludeAllergens=peanut')
      .expect(200);

    expect(response.body.meta.total).toBe(1);
    expect(response.body.data[0].title).toBe('Banana and fruit box');
  });

  it('supports optional distance ranking without exposing exact coordinates', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/food-listings?latitude=-1.286389&longitude=36.817223&sort=distance')
      .expect(200);

    expect(response.body.meta.total).toBe(3);
    expect(response.body.data[0].distanceKm).toBeLessThanOrEqual(response.body.data[1].distanceKm);
    expect(response.body.data[0].pickupLatitude).toBeUndefined();
  });

  it('rejects incomplete coordinate and radius query combinations', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/food-listings?latitude=-1.28')
      .expect(400);

    await request(app.getHttpServer())
      .get('/api/v1/food-listings?radiusKm=5')
      .expect(400);
  });
});
