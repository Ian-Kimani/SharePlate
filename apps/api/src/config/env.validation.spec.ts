import { validateEnvironment } from './env.validation';

const testDatabaseUrl = 'postgresql://shareplate:shareplate@localhost:5432/shareplate_test';
const testJwtSecret = 'test-only-secret-that-is-at-least-32-characters';

describe('validateEnvironment', () => {
  it('applies safe test defaults without requiring a database connection', () => {
    expect(validateEnvironment({ NODE_ENV: 'test', JWT_SECRET: testJwtSecret })).toEqual({
      NODE_ENV: 'test',
      PORT: 3000,
      JWT_SECRET: testJwtSecret,
      FRONTEND_URL: 'http://localhost:5173',
    });
  });

  it('parses a valid port and PostgreSQL URL', () => {
    expect(
      validateEnvironment({
        NODE_ENV: 'development',
        PORT: '4100',
        DATABASE_URL: testDatabaseUrl,
        JWT_SECRET: testJwtSecret,
      }),
    ).toEqual({
      NODE_ENV: 'development',
      PORT: 4100,
      DATABASE_URL: testDatabaseUrl,
      JWT_SECRET: testJwtSecret,
      FRONTEND_URL: 'http://localhost:5173',
    });
  });

  it('rejects invalid ports', () => {
    expect(() =>
      validateEnvironment({
        NODE_ENV: 'test',
        PORT: '70000',
      }),
    ).toThrow('PORT must be an integer between 1 and 65535');
  });

  it('rejects unsupported environments', () => {
    expect(() => validateEnvironment({ NODE_ENV: 'staging', JWT_SECRET: testJwtSecret })).toThrow(
      'NODE_ENV must be development, test, or production',
    );
  });

  it('requires a database URL outside test', () => {
    expect(() => validateEnvironment({ NODE_ENV: 'development', JWT_SECRET: testJwtSecret })).toThrow(
      'DATABASE_URL is required outside the test environment',
    );
  });

  it('rejects non-PostgreSQL database URLs', () => {
    expect(() =>
      validateEnvironment({
        NODE_ENV: 'test',
        DATABASE_URL: 'mysql://localhost/shareplate',
        JWT_SECRET: testJwtSecret,
      }),
    ).toThrow('DATABASE_URL must use the postgresql:// or postgres:// protocol');
  });
  it('rejects invalid frontend origins', () => {
    expect(() => validateEnvironment({ NODE_ENV: 'test', JWT_SECRET: testJwtSecret, FRONTEND_URL: 'javascript:alert(1)' })).toThrow(
      'FRONTEND_URL must contain comma-separated http(s) origins',
    );
  });

  it('rejects weak JWT secrets', () => {
    expect(() =>
      validateEnvironment({ NODE_ENV: 'test', JWT_SECRET: 'too-short' }),
    ).toThrow('JWT_SECRET must be at least 32 characters long');
  });
});
