import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserFavoritesTable1732560000000 implements MigrationInterface {
  name = 'AddUserFavoritesTable1732560000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "user_favorites" (
        "id" SERIAL NOT NULL,
        "userId" integer NOT NULL,
        "bookId" uuid NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_user_favorites_user_book" UNIQUE ("userId", "bookId"),
        CONSTRAINT "PK_user_favorites_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_user_favorites_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_user_favorites_book" FOREIGN KEY ("bookId") REFERENCES "books"("bookId") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_user_favorites_userId" ON "user_favorites" ("userId")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_user_favorites_bookId" ON "user_favorites" ("bookId")
    `);

    await queryRunner.query(`
      INSERT INTO "user_favorites" ("userId", "bookId")
      SELECT u."id", b."bookId"
      FROM "users" u
      CROSS JOIN LATERAL jsonb_array_elements_text(
        CASE
          WHEN jsonb_typeof(u."favoriteBooks") = 'array' THEN u."favoriteBooks"
          ELSE '[]'::jsonb
        END
      ) WITH ORDINALITY AS fav(book_id_text, ord)
      INNER JOIN "books" b ON b."bookId"::text = fav.book_id_text
      ORDER BY u."id", fav.ord
      ON CONFLICT ("userId", "bookId") DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_user_favorites_bookId"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_user_favorites_userId"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "user_favorites"`);
  }
}
