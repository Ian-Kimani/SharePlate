import { INestApplication, RequestMethod, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Food listing lifecycle API (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const prefix = `sp-list-${randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const createdUserIds: string[] = [];
  let donorToken = '';
  let recipientToken = '';
  let listingId = '';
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
  });

  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await prisma.foodListing.deleteMany({ where: { donorId: { in: createdUserIds } } });
      await prisma.organization.deleteMany({ where: { ownerId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await app.close();
  });

  it('registers donor and recipient test accounts', async () => {
    const donor = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'Listing Donor',
        email: `${prefix}-donor@example.test`,
        password: 'secure-listing-password',
        role: 'DONOR',
      })
      .expect(201);
    donorToken = donor.body.accessToken as string;
    createdUserIds.push(donor.body.user.id as string);

    const recipient = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'Listing Recipient',
        email: `${prefix}-recipient@example.test`,
        password: 'secure-listing-password',
        role: 'RECIPIENT',
      })
      .expect(201);
    recipientToken = recipient.body.accessToken as string;
    createdUserIds.push(recipient.body.user.id as string);
  });

  it('creates a listing and keeps exact pickup instructions private', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/food-listings')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        title: 'Fresh vegetables box',
        description: 'A box of fresh seasonal vegetables.',
        categoryId,
        quantityAvailable: 8,
        quantityUnit: 'boxes',
        collectionDeadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        pickupArea: 'Githurai, Nairobi',
        privatePickupInstructions: 'Use the side entrance and ask for the store manager.',
        allergenInfoStatus: 'UNKNOWN',
      })
      .expect(201);

    listingId = response.body.id as string;
    expect(response.body.status).toBe('AVAILABLE');
    expect(response.body.privatePickupInstructions).toContain('side entrance');

    const publicView = await request(app.getHttpServer())
      .get(`/api/v1/food-listings/${listingId}`)
      .expect(200);
    expect(publicView.body.pickupArea).toBe('Githurai, Nairobi');
    expect(publicView.body.privatePickupInstructions).toBeUndefined();

    const ownerView = await request(app.getHttpServer())
      .get('/api/v1/food-listings/mine')
      .set('Authorization', `Bearer ${donorToken}`)
      .expect(200);
    expect(ownerView.body[0].privatePickupInstructions).toContain('side entrance');
  });

  it('rejects invalid quantity and recipient listing creation', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/food-listings')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        title: 'Invalid listing',
        description: 'Invalid quantity test',
        categoryId,
        quantityAvailable: 0,
        quantityUnit: 'bags',
        collectionDeadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        pickupArea: 'Nairobi',
        privatePickupInstructions: 'Private directions',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/food-listings')
      .set('Authorization', `Bearer ${recipientToken}`)
      .send({
        title: 'Recipient listing',
        description: 'Should not be allowed',
        categoryId,
        quantityAvailable: 1,
        quantityUnit: 'portion',
        collectionDeadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        pickupArea: 'Nairobi',
        privatePickupInstructions: 'Private directions',
      })
      .expect(403);
  });

  it('allows the owner to edit, pause, republish, and cancel a listing', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/food-listings/${listingId}`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ title: 'Updated vegetables box' })
      .expect(200)
      .expect(({ body }) => expect(body.title).toBe('Updated vegetables box'));

    await request(app.getHttpServer())
      .post(`/api/v1/food-listings/${listingId}/pause`)
      .set('Authorization', `Bearer ${donorToken}`)
      .expect(201)
      .expect(({ body }) => expect(body.status).toBe('PAUSED'));

    await request(app.getHttpServer()).get(`/api/v1/food-listings/${listingId}`).expect(404);

    await request(app.getHttpServer())
      .post(`/api/v1/food-listings/${listingId}/publish`)
      .set('Authorization', `Bearer ${donorToken}`)
      .expect(201)
      .expect(({ body }) => expect(body.status).toBe('AVAILABLE'));

    await request(app.getHttpServer())
      .delete(`/api/v1/food-listings/${listingId}`)
      .set('Authorization', `Bearer ${donorToken}`)
      .expect(200)
      .expect(({ body }) => expect(body.status).toBe('CANCELLED'));

    await request(app.getHttpServer()).get(`/api/v1/food-listings/${listingId}`).expect(404);
  });

  it('does not allow another user to edit the listing', async () => {
    await request(app.getHttpServer())
      .patch(`/api/v1/food-listings/${listingId}`)
      .set('Authorization', `Bearer ${recipientToken}`)
      .send({ title: 'Attempted takeover' })
      .expect(404);
  });
});
