import { INestApplication, RequestMethod, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Identity and organization API (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const emailPrefix = `shareplate-e2e-${randomUUID()}`;
  const createdUserIds: string[] = [];
  let donorToken = '';
  let recipientToken = '';
  let donorEmail = '';

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET ??= 'test-only-secret-that-is-at-least-32-characters';
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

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
  });

  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await prisma.organization.deleteMany({ where: { ownerId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await app.close();
  });

  it('registers a donor and returns a safe profile plus bearer token', async () => {
    donorEmail = `${emailPrefix}-donor@example.test`;
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'Demo Donor',
        email: donorEmail,
        password: 'secure-demo-password',
        role: 'DONOR',
      })
      .expect(201);

    donorToken = response.body.accessToken as string;
    createdUserIds.push(response.body.user.id as string);
    expect(donorToken).toBeTruthy();
    expect(response.body.user).toMatchObject({ email: donorEmail, role: 'DONOR' });
    expect(response.body.user.passwordHash).toBeUndefined();
  });

  it('normalizes email and rejects duplicate registration', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'Duplicate Donor',
        email: donorEmail.toUpperCase(),
        password: 'secure-demo-password',
        role: 'DONOR',
      })
      .expect(409);
  });

  it('does not allow public registration as administrator', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'Attempted Admin',
        email: `${emailPrefix}-admin@example.test`,
        password: 'secure-demo-password',
        role: 'ADMIN',
      })
      .expect(400);
  });

  it('authenticates, returns the current user, and permits profile updates', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: donorEmail, password: 'secure-demo-password' })
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.email).toBe(donorEmail);
        expect(body.passwordHash).toBeUndefined();
      });

    await request(app.getHttpServer())
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ name: 'Updated Donor' })
      .expect(200)
      .expect(({ body }) => expect(body.name).toBe('Updated Donor'));
  });

  it('rejects invalid credentials and unauthenticated profile access', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: donorEmail, password: 'wrong-password-123' })
      .expect(401);

    await request(app.getHttpServer()).get('/api/v1/users/me').expect(401);
  });

  it('allows a donor to create one organization and prevents duplicate ownership', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/organizations')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        name: 'Demo Community Kitchen',
        organizationType: 'COMMUNITY_GROUP',
        pickupArea: 'Central demo area',
      })
      .expect(201);

    expect(response.body.name).toBe('Demo Community Kitchen');
    expect(response.body.ownerId).toBeUndefined();

    await request(app.getHttpServer())
      .get('/api/v1/organizations/me')
      .set('Authorization', `Bearer ${donorToken}`)
      .expect(200)
      .expect(({ body }) => expect(body.id).toBe(response.body.id));

    await request(app.getHttpServer())
      .patch('/api/v1/organizations/me')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ name: 'Updated Community Kitchen' })
      .expect(200)
      .expect(({ body }) => expect(body.name).toBe('Updated Community Kitchen'));

    await request(app.getHttpServer())
      .post('/api/v1/organizations')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ name: 'Second Organization', organizationType: 'OTHER' })
      .expect(409);
  });

  it('prevents recipient accounts from creating organizations', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        name: 'Demo Recipient',
        email: `${emailPrefix}-recipient@example.test`,
        password: 'secure-demo-password',
        role: 'RECIPIENT',
      })
      .expect(201);

    recipientToken = response.body.accessToken as string;
    createdUserIds.push(response.body.user.id as string);

    await request(app.getHttpServer())
      .post('/api/v1/organizations')
      .set('Authorization', `Bearer ${recipientToken}`)
      .send({ name: 'Not Allowed', organizationType: 'OTHER' })
      .expect(403);
  });
});
