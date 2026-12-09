import 'reflect-metadata';
import path from 'path';
import { DataSource, DataSourceOptions } from 'typeorm';
import { User } from './entities/User';
import { Book } from './entities/Book';
import { BookVariant } from './entities/BookVariant';
import { BookRating } from './entities/BookRating';
import { CartItem } from './entities/CartItem';
import { UserFavorite } from './entities/UserFavorite';
import { Genre } from './entities/Genre';
import { Comment } from './entities/Comment';
import config from '../config';

const entities = [
  User,
  Book,
  BookVariant,
  BookRating,
  CartItem,
  UserFavorite,
  Genre,
  Comment,
];
const migrations = [path.join(__dirname, 'migrations', '*{.ts,.js}')];

const baseOptions: DataSourceOptions = config.db.url
  ? {
      type: 'postgres',
      url: config.db.url,
      ssl: config.db.ssl ? { rejectUnauthorized: false } : false,
      synchronize: config.db.synchronize,
      logging: false,
      entities,
      migrations,
      subscribers: [],
    }
  : {
      type: config.db.type,
      host: config.db.host,
      port: config.db.port,
      username: config.db.username,
      password: config.db.password,
      database: config.db.database,
      ssl: config.db.ssl ? { rejectUnauthorized: false } : false,
      synchronize: config.db.synchronize,
      logging: false,
      entities,
      migrations,
      subscribers: [],
    };

export const AppDataSource = new DataSource(baseOptions);

const cleanupLegacyBookTablesIfNeeded = async (): Promise<void> => {
  if (!config.db.synchronize) {
    return;
  }

  const probeSource = new DataSource({
    ...baseOptions,
    synchronize: false,
    entities: [],
    migrations: [],
  });

  try {
    await probeSource.initialize();
    const rows = (await probeSource.query(
      "SELECT to_regclass('public.books_genres_genres') AS reg",
    )) as Array<{ reg: string | null }>;
    if (rows[0]?.reg) {
      await probeSource.query(
        'DROP TABLE IF EXISTS books_genres_genres, book_genres, comments, books, genres CASCADE',
      );
      console.info('Cleaned up legacy integer-PK book/genre tables');
    }
  } finally {
    if (probeSource.isInitialized) {
      await probeSource.destroy();
    }
  }
};

export const connect = async (): Promise<DataSource> => {
  if (AppDataSource.isInitialized) {
    return AppDataSource;
  }
  await cleanupLegacyBookTablesIfNeeded();
  const connection = await AppDataSource.initialize();
  await connection.query(`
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
  console.info('PostgreSQL Data Source has been initialized');
  return connection;
};
