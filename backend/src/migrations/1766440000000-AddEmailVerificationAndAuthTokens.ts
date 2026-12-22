import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddEmailVerificationAndAuthTokens1766440000000 implements MigrationInterface {
  name = 'AddEmailVerificationAndAuthTokens1766440000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
      ADD COLUMN IF NOT EXISTS "authVersion" integer NOT NULL DEFAULT 0
    `);

    await queryRunner.query(`
      ALTER TABLE "user_credentials"
      ADD COLUMN IF NOT EXISTS "emailVerified" boolean NOT NULL DEFAULT true
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "auth_tokens" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "tokenHash" character varying NOT NULL,
        "userId" character varying NOT NULL,
        "purpose" character varying NOT NULL,
        "expiresAt" character varying NOT NULL,
        "usedAt" character varying,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_auth_tokens_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_auth_tokens_tokenHash"
      ON "auth_tokens" ("tokenHash")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_auth_tokens_user_purpose"
      ON "auth_tokens" ("userId", "purpose")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS "auth_tokens"');
    await queryRunner.query('ALTER TABLE "user_credentials" DROP COLUMN IF EXISTS "emailVerified"');
    await queryRunner.query('ALTER TABLE "users" DROP COLUMN IF EXISTS "authVersion"');
  }
}