const validEnvironments = new Set(['development', 'test', 'production']);

export interface AppEnvironment {
  NODE_ENV: 'development' | 'test' | 'production';
  PORT: number;
  DATABASE_URL?: string;
  JWT_SECRET: string;
  FRONTEND_URL: string;
}

export function validateEnvironment(config: Record<string, unknown>): AppEnvironment {
  const nodeEnv = String(config.NODE_ENV ?? 'development');
  if (!validEnvironments.has(nodeEnv)) {
    throw new Error('NODE_ENV must be development, test, or production');
  }

  const rawPort = config.PORT ?? 3000;
  const port = typeof rawPort === 'number' ? rawPort : Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  const rawDatabaseUrl = config.DATABASE_URL;
  let databaseUrl: string | undefined;
  if (rawDatabaseUrl !== undefined && rawDatabaseUrl !== '') {
    if (typeof rawDatabaseUrl !== 'string') {
      throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL');
    }
    let parsed: URL;
    try {
      parsed = new URL(rawDatabaseUrl);
    } catch {
      throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL');
    }
    if (parsed.protocol !== 'postgresql:' && parsed.protocol !== 'postgres:') {
      throw new Error('DATABASE_URL must use the postgresql:// or postgres:// protocol');
    }
    databaseUrl = rawDatabaseUrl;
  } else if (nodeEnv !== 'test') {
    throw new Error('DATABASE_URL is required outside the test environment');
  }

  const jwtSecret = config.JWT_SECRET;
  if (typeof jwtSecret !== 'string' || jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }

  const frontendUrl = config.FRONTEND_URL ?? (nodeEnv === 'production' ? undefined : 'http://localhost:5173');
  if (typeof frontendUrl !== 'string' || frontendUrl.trim().length === 0) {
    throw new Error('FRONTEND_URL must contain one or more valid frontend origins');
  }
  const frontendOrigins = frontendUrl.split(',').map((origin) => origin.trim());
  try {
    for (const origin of frontendOrigins) {
      const parsedOrigin = new URL(origin);
      if (
        (parsedOrigin.protocol !== 'http:' && parsedOrigin.protocol !== 'https:') ||
        parsedOrigin.origin !== (origin.endsWith('/') ? origin.slice(0, -1) : origin)
      ) {
        throw new Error('Invalid frontend origin');
      }
    }
  } catch {
    throw new Error('FRONTEND_URL must contain comma-separated http(s) origins');
  }

  return {
    FRONTEND_URL: frontendOrigins.join(','),
    JWT_SECRET: jwtSecret,
    NODE_ENV: nodeEnv as AppEnvironment['NODE_ENV'],
    PORT: port,
    ...(databaseUrl ? { DATABASE_URL: databaseUrl } : {}),
  };
}
