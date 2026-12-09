import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1732550000000 implements MigrationInterface {
  name = 'InitialSchema1732550000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "public"."users_role_enum" AS ENUM('user', 'admin');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "users" (
        "id" SERIAL NOT NULL,
        "role" "public"."users_role_enum" NOT NULL DEFAULT 'user',
        "name" character varying(100) NOT NULL DEFAULT '',
        "email" character varying(120) NOT NULL,
        "password" character varying NOT NULL,
        "photo" character varying,
        "cartBooks" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "favoriteBooks" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "ratedBooks" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "userRatings" jsonb NOT NULL DEFAULT '{}'::jsonb,
        "myComments" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "tokenVersion" integer NOT NULL DEFAULT 0,
        "refreshTokenHash" character varying,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      ALTER TABLE "users"
      ADD COLUMN IF NOT EXISTS "userRatings" jsonb NOT NULL DEFAULT '{}'::jsonb
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "genres" (
        "genreId" uuid NOT NULL,
        "genre" character varying(100) NOT NULL,
        CONSTRAINT "UQ_genres_genre" UNIQUE ("genre"),
        CONSTRAINT "PK_genres_genreId" PRIMARY KEY ("genreId")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "books" (
        "bookId" uuid NOT NULL,
        "photo" character varying,
        "author" character varying(200) NOT NULL DEFAULT '',
        "title" character varying(255) NOT NULL,
        "description" text NOT NULL DEFAULT '',
        "rating" double precision NOT NULL DEFAULT 0,
        "ratingCount" integer NOT NULL DEFAULT 0,
        "available" boolean NOT NULL DEFAULT true,
        "hardcover" boolean NOT NULL DEFAULT true,
        "paperback" boolean NOT NULL DEFAULT false,
        "hardPrice" double precision NOT NULL DEFAULT 0,
        "paperPrice" double precision NOT NULL DEFAULT 0,
        "news" boolean NOT NULL DEFAULT false,
        "bestsaller" boolean NOT NULL DEFAULT false,
        "date" character varying(32) NOT NULL DEFAULT '',
        "sortDate" integer NOT NULL DEFAULT 0,
        "userId" integer,
        CONSTRAINT "PK_books_bookId" PRIMARY KEY ("bookId"),
        CONSTRAINT "FK_books_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "book_genres" (
        "bookId" uuid NOT NULL,
        "genreId" uuid NOT NULL,
        CONSTRAINT "PK_book_genres" PRIMARY KEY ("bookId", "genreId"),
        CONSTRAINT "FK_book_genres_book" FOREIGN KEY ("bookId") REFERENCES "books"("bookId") ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT "FK_book_genres_genre" FOREIGN KEY ("genreId") REFERENCES "genres"("genreId") ON DELETE CASCADE ON UPDATE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "book_variants" (
        "variantId" uuid NOT NULL,
        "sku" character varying(64) NOT NULL,
        "bookId" uuid NOT NULL,
        "coverType" character varying(16) NOT NULL,
        "price" double precision NOT NULL DEFAULT 0,
        "available" boolean NOT NULL DEFAULT true,
        "stockCount" integer NOT NULL DEFAULT 25,
        CONSTRAINT "UQ_book_variants_sku" UNIQUE ("sku"),
        CONSTRAINT "UQ_book_variants_book_cover" UNIQUE ("bookId", "coverType"),
        CONSTRAINT "PK_book_variants_variantId" PRIMARY KEY ("variantId"),
        CONSTRAINT "FK_book_variants_book" FOREIGN KEY ("bookId") REFERENCES "books"("bookId") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "book_ratings" (
        "id" SERIAL NOT NULL,
        "userId" integer NOT NULL,
        "bookId" uuid NOT NULL,
        "rate" integer NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_book_ratings_user_book" UNIQUE ("userId", "bookId"),
        CONSTRAINT "PK_book_ratings_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_book_ratings_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_book_ratings_book" FOREIGN KEY ("bookId") REFERENCES "books"("bookId") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "cart_items" (
        "id" SERIAL NOT NULL,
        "userId" integer NOT NULL,
        "variantId" uuid NOT NULL,
        "quantity" integer NOT NULL DEFAULT 1,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_cart_items_user_variant" UNIQUE ("userId", "variantId"),
        CONSTRAINT "PK_cart_items_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_cart_items_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_cart_items_variant" FOREIGN KEY ("variantId") REFERENCES "book_variants"("variantId") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "comments" (
        "commentId" uuid NOT NULL,
        "bookId" uuid NOT NULL,
        "userId" integer,
        "author" character varying(120) NOT NULL DEFAULT 'Reader',
        "photo" character varying,
        "text" text NOT NULL,
        "timer" character varying(64) NOT NULL,
        "edited" boolean NOT NULL DEFAULT false,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_comments_commentId" PRIMARY KEY ("commentId"),
        CONSTRAINT "FK_comments_book" FOREIGN KEY ("bookId") REFERENCES "books"("bookId") ON DELETE CASCADE,
        CONSTRAINT "FK_comments_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`
      ALTER TABLE "comments"
      ADD COLUMN IF NOT EXISTS "edited" boolean NOT NULL DEFAULT false
    `);

    await queryRunner.query(`
      ALTER TABLE "comments"
      ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS "comments" CASCADE');
    await queryRunner.query('DROP TABLE IF EXISTS "cart_items" CASCADE');
    await queryRunner.query('DROP TABLE IF EXISTS "book_ratings" CASCADE');
    await queryRunner.query('DROP TABLE IF EXISTS "book_variants" CASCADE');
    await queryRunner.query('DROP TABLE IF EXISTS "book_genres" CASCADE');
    await queryRunner.query('DROP TABLE IF EXISTS "books" CASCADE');
    await queryRunner.query('DROP TABLE IF EXISTS "genres" CASCADE');
    await queryRunner.query('DROP TABLE IF EXISTS "users" CASCADE');
    await queryRunner.query('DROP TYPE IF EXISTS "public"."users_role_enum"');
  }
}
