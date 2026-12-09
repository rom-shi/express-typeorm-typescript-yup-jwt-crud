import { In } from 'typeorm';
import { AppDataSource, connect } from './data-source';
import { bookBase, commentBase, genreBase, variantBase } from './index';
import { initGenres } from './seeds/genre-seed';
import { initBooks } from './seeds/book-seed';
import { initComments } from './seeds/comment-seed';
import { buildVariantId, buildVariantSku, parseDateSortKey } from '../utils/bookMapper';

const seed = async (): Promise<void> => {
  await connect();

  console.info(`Seeding ${initGenres.length} genres...`);
  for (const item of initGenres) {
    const existingByName = await genreBase.findOne({ where: { genre: item.genre } });
    if (existingByName && existingByName.genreId !== item.genreId) {
      await genreBase.delete({ genreId: existingByName.genreId });
    }
    await genreBase.save(
      genreBase.create({
        genreId: item.genreId,
        genre: item.genre,
      }),
    );
  }

  console.info(`Seeding ${initBooks.length} books and ${initBooks.length * 2} SKU variants...`);
  for (const item of initBooks) {
    const uniqueGenreIds = Array.from(
      new Set(item.genre.map((id) => id.replace(/^s(?=[0-9a-f]{8}-)/i, ''))),
    );
    const genres =
      uniqueGenreIds.length > 0
        ? await genreBase.find({ where: { genreId: In(uniqueGenreIds) } })
        : [];

    const isBookAvailable = Boolean(item.available);

    await bookBase.save(
      bookBase.create({
        bookId: item.bookId,
        photo: item.photo,
        author: item.author,
        title: item.title,
        description: item.description,
        rating: item.rating,
        ratingCount: item.ratingCount,
        available: isBookAvailable,
        hardcover: isBookAvailable,
        paperback: isBookAvailable,
        hardPrice: item.hardPrice,
        paperPrice: item.paperPrice,
        news: item.news,
        bestsaller: item.bestsaller,
        date: item.date,
        sortDate: parseDateSortKey(item.date),
        genres,
      }),
    );

    await variantBase.save([
      variantBase.create({
        variantId: buildVariantId(item.bookId, 'hard'),
        sku: buildVariantSku(item.bookId, 'hard'),
        bookId: item.bookId,
        coverType: 'hard',
        price: item.hardPrice,
        available: isBookAvailable && item.hardPrice > 0,
        stockCount: isBookAvailable ? 25 : 0,
      }),
      variantBase.create({
        variantId: buildVariantId(item.bookId, 'paper'),
        sku: buildVariantSku(item.bookId, 'paper'),
        bookId: item.bookId,
        coverType: 'paper',
        price: item.paperPrice,
        available: isBookAvailable && item.paperPrice > 0,
        stockCount: isBookAvailable ? 35 : 0,
      }),
    ]);
  }

  console.info(`Seeding ${initComments.length} starter comments...`);
  for (const item of initComments) {
    await commentBase.save(
      commentBase.create({
        commentId: item.commentId,
        bookId: item.bookId,
        userId: null,
        author: item.author,
        photo: item.photo,
        text: item.text,
        timer: item.timer,
      }),
    );
  }

  console.info('Database seeded successfully!');
  await AppDataSource.destroy();
};

seed().catch((error) => {
  console.error('Failed to seed database:', error);
  process.exit(1);
});
