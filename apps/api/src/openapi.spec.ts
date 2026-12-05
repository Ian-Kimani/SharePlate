import { INestApplication, RequestMethod } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from './app.module';
import { createOpenApiDocument } from './openapi';

describe('OpenAPI document', () => {
  let app: INestApplication;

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
    await app.init();
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  it('generates a versioned document containing health routes', () => {
    const document = createOpenApiDocument(app);

    expect(document.info.title).toBe('SharePlate API');
    expect(document.info.version).toBe('1.0.0');
    expect(document.paths['/health']).toBeDefined();
    expect(document.paths['/health/ready']).toBeDefined();
  });
});
