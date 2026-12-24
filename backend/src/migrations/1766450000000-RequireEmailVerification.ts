import { MigrationInterface, QueryRunner } from 'typeorm';

export class RequireEmailVerification1766450000000 implements MigrationInterface {
  name = 'RequireEmailVerification1766450000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Preserve existing users' verification status.
    // Only change the default for newly created credentials.
    await queryRunner.query(`
      ALTER TABLE "user_credentials"
      ALTER COLUMN "emailVerified" SET DEFAULT false
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Restore the previous default without changing existing rows.
    await queryRunner.query(`
      ALTER TABLE "user_credentials"
      ALTER COLUMN "emailVerified" SET DEFAULT true
    `);
  }
}