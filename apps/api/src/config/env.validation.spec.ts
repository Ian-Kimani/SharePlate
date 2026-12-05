import { validateEnvironment } from './env.validation';

const testDatabaseUrl = 'postgresql://shareplate:shareplate@localhost:5432/shareplate_test';

describe('validateEnvironment', () => {
  it('applies safe test defaults without requiring a database connection', () => {
    expect(validateEnvironment({ NODE_ENV: 'test' })).toEqual({
      NODE_ENV: 'test',
      PORT: 3000,
    });
  });

  it('parses a valid port and PostgreSQL URL', () => {
    expect(
      validateEnvironment({
        NODE_ENV: 'development',
        PORT: '4100',
        DATABASE_URL: testDatabaseUrl,
      }),
    ).toEqual({
      NODE_ENV: 'development',
      PORT: 4100,
      DATABASE_URL: testDatabaseUrl,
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
    expect(() => validateEnvironment({ NODE_ENV: 'staging' })).toThrow(
      'NODE_ENV must be development, test, or production',
    );
  });

  it('requires a database URL outside test', () => {
    expect(() => validateEnvironment({ NODE_ENV: 'development' })).toThrow(
      'DATABASE_URL is required outside the test environment',
    );
  });

  it('rejects non-PostgreSQL database URLs', () => {
    expect(() =>
      validateEnvironment({
        NODE_ENV: 'test',
        DATABASE_URL: 'mysql://localhost/shareplate',
      }),
    ).toThrow('DATABASE_URL must use the postgresql:// or postgres:// protocol');
  });
});
