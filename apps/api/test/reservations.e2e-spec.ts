import { INestApplication, RequestMethod, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Reservations API (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const prefix = `shareplate-reservation-e2e-${randomUUID()}`;
  const createdUserIds: string[] = [];
  let donorId = '';
  let donorToken = '';
  let recipientToken = '';
  let secondRecipientToken = '';
  let categoryId = '';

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

    const category = await prisma.category.findUnique({ where: { name: 'Produce' } });
    if (!category) throw new Error('CI seed must create the Produce category');
    categoryId = category.id;

    const donor = await register('donor', 'DONOR');
    donorId = donor.user.id;
    donorToken = donor.accessToken;
    const recipient = await register('recipient', 'RECIPIENT');
    recipientToken = recipient.accessToken;
    const secondRecipient = await register('recipient-two', 'RECIPIENT');
    secondRecipientToken = secondRecipient.accessToken;
  });

  async function register(label: string, role: 'DONOR' | 'RECIPIENT') {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: `Reservation ${label}`,
        email: `${prefix}-${label}@example.test`,
        password: 'secure-reservation-password',
        role,
      })
      .expect(201);
    createdUserIds.push(response.body.user.id as string);
    return {
      accessToken: response.body.accessToken as string,
      user: response.body.user as { id: string },
    };
  }

  async function createListing(quantity: number, suffix: string) {
    const response = await request(app.getHttpServer())
      .post('/api/v1/food-listings')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        title: `Reservation test food ${suffix}`,
        description: 'Surplus food for reservation tests.',
        categoryId,
        quantityAvailable: quantity,
        quantityUnit: 'portions',
        collectionDeadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        pickupArea: 'Test pickup area',
        privatePickupInstructions: 'Use the rear entrance and ring the bell.',
        allergenInfoStatus: 'UNKNOWN',
      })
      .expect(201);
    return response.body.id as string;
  }

  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await prisma.reservation.deleteMany({
        where: {
          OR: [
            { recipientId: { in: createdUserIds } },
            { listing: { donorId: { in: createdUserIds } } },
          ],
        },
      });
      await prisma.foodListing.deleteMany({ where: { donorId: { in: createdUserIds } } });
      await prisma.organization.deleteMany({ where: { ownerId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await app.close();
  });

  it('immediately confirms a reservation and reveals pickup instructions to its recipient', async () => {
    const listingId = await createListing(3, 'confirmed');
    await request(app.getHttpServer())
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${recipientToken}`)
      .send({ listingId, quantity: 2 })
      .expect(201)
      .expect(({ body }) => {
        expect(body.status).toBe('CONFIRMED');
        expect(body.quantity).toBe(2);
        expect(body.reservationCode).toBeTruthy();
        expect(body.listing.privatePickupInstructions).toContain('rear entrance');
      });

    const listing = await prisma.foodListing.findUnique({ where: { id: listingId } });
    expect(listing?.quantityAvailable).toBe(1);
  });

  it('rejects donors reserving their own listings', async () => {
    const listingId = await createListing(1, 'own-reservation');
    await request(app.getHttpServer())
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ listingId, quantity: 1 })
      .expect(403);
  });

  it('prevents concurrent requests from oversubscribing the last unit', async () => {
    const listingId = await createListing(1, 'last-unit');
    const attempts = await Promise.all([
      request(app.getHttpServer())
        .post('/api/v1/reservations')
        .set('Authorization', `Bearer ${recipientToken}`)
        .send({ listingId, quantity: 1 }),
      request(app.getHttpServer())
        .post('/api/v1/reservations')
        .set('Authorization', `Bearer ${secondRecipientToken}`)
        .send({ listingId, quantity: 1 }),
    ]);

    expect(attempts.map((result) => result.status).sort()).toEqual([201, 409]);
    const listing = await prisma.foodListing.findUnique({ where: { id: listingId } });
    const reservations = await prisma.reservation.findMany({ where: { listingId } });
    expect(listing?.quantityAvailable).toBe(0);
    expect(reservations).toHaveLength(1);
  });

  it('restores inventory exactly once when a recipient cancels', async () => {
    const listingId = await createListing(2, 'cancel');
    const created = await request(app.getHttpServer())
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${recipientToken}`)
      .send({ listingId, quantity: 1 })
      .expect(201);
    const reservationId = created.body.id as string;

    await request(app.getHttpServer())
      .patch(`/api/v1/reservations/${reservationId}/cancel`)
      .set('Authorization', `Bearer ${recipientToken}`)
      .expect(200)
      .expect(({ body }) => expect(body.status).toBe('CANCELLED'));

    await request(app.getHttpServer())
      .patch(`/api/v1/reservations/${reservationId}/cancel`)
      .set('Authorization', `Bearer ${recipientToken}`)
      .expect(409);

    const listing = await prisma.foodListing.findUnique({ where: { id: listingId } });
    expect(listing?.quantityAvailable).toBe(2);
  });

  it('allows only the listing donor to record collection', async () => {
    const listingId = await createListing(1, 'collect');
    const created = await request(app.getHttpServer())
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${recipientToken}`)
      .send({ listingId, quantity: 1 })
      .expect(201);
    const reservationId = created.body.id as string;

    await request(app.getHttpServer())
      .patch(`/api/v1/reservations/${reservationId}/collect`)
      .set('Authorization', `Bearer ${secondRecipientToken}`)
      .expect(404);

    await request(app.getHttpServer())
      .patch(`/api/v1/reservations/${reservationId}/collect`)
      .set('Authorization', `Bearer ${donorToken}`)
      .expect(200)
      .expect(({ body }) => expect(body.status).toBe('COLLECTED'));

    const listing = await prisma.foodListing.findUnique({ where: { id: listingId } });
    expect(listing?.status).toBe('COMPLETED');
  });

  it('allows a donor to mark NO_SHOW only after the collection deadline', async () => {
    const listingId = await createListing(1, 'no-show');
    const created = await request(app.getHttpServer())
      .post('/api/v1/reservations')
      .set('Authorization', `Bearer ${recipientToken}`)
      .send({ listingId, quantity: 1 })
      .expect(201);
    const reservationId = created.body.id as string;

    await request(app.getHttpServer())
      .patch(`/api/v1/reservations/${reservationId}/no-show`)
      .set('Authorization', `Bearer ${donorToken}`)
      .expect(400);

    await prisma.foodListing.update({
      where: { id: listingId },
      data: { collectionDeadline: new Date(Date.now() - 1000) },
    });

    await request(app.getHttpServer())
      .patch(`/api/v1/reservations/${reservationId}/no-show`)
      .set('Authorization', `Bearer ${donorToken}`)
      .expect(200)
      .expect(({ body }) => expect(body.status).toBe('NO_SHOW'));
  });
});
