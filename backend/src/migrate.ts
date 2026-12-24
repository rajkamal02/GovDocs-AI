import { DataSource } from 'typeorm';
import { config } from './config';
import { ENTITIES } from './entities';
import { CreateUserCredentials1766360000000 } from './migrations/1766360000000-CreateUserCredentials';
import { AddEmailVerificationAndAuthTokens1766440000000 } from './migrations/1766440000000-AddEmailVerificationAndAuthTokens';
import { RequireEmailVerification1766450000000 } from './migrations/1766450000000-RequireEmailVerification';

async function main() {
  if (config.db.type !== 'postgres' || !config.db.url) {
    throw new Error('Migration refused: PostgreSQL DATABASE_URL is required.');
  }

  if (process.env.DB_SYNC !== 'false') {
    throw new Error('Migration refused: set DB_SYNC=false explicitly.');
  }

  const parsedUrl = new URL(config.db.url);
  const isLocal = ['localhost', '127.0.0.1', '::1'].includes(parsedUrl.hostname);

  if (!isLocal && process.env.ALLOW_REMOTE_MIGRATIONS !== 'true') {
    throw new Error('Migration refused: remote database blocked. Explicit approval flag required.');
  }

  const dataSource = new DataSource({
    type: 'postgres',
    url: config.db.url,
    ssl: config.db.ssl ? { rejectUnauthorized: false } : false,
    entities: ENTITIES,
    migrations: [
      CreateUserCredentials1766360000000,
      AddEmailVerificationAndAuthTokens1766440000000,
      RequireEmailVerification1766450000000,
    ],
    migrationsTableName: 'typeorm_migrations',
    synchronize: false,
    migrationsRun: false,
  });

  try {
    await dataSource.initialize();
    console.log('[migration] Connected to permitted PostgreSQL database.');

    const results = await dataSource.runMigrations({ transaction: 'all' });

    if (results.length === 0) {
      console.log('[migration] No pending migrations.');
    } else {
      for (const migration of results) {
        console.log(`[migration] Applied: ${migration.name}`);
      }
    }
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

main().catch((error) => {
  console.error('[migration] FAILED:', error.message);
  process.exitCode = 1;
});
