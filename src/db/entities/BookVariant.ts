import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
  Index,
  BeforeInsert,
} from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import Book from './Book';

export type CoverType = 'hard' | 'paper';

@Entity('book_variants')
@Unique(['bookId', 'coverType'])
export class BookVariant {
  @PrimaryColumn({ type: 'uuid' })
  variantId: string;

  @Column({
    type: 'varchar',
    length: 64,
    unique: true,
  })
  sku: string;

  @Index()
  @Column({ type: 'uuid' })
  bookId: string;

  @Column({
    type: 'varchar',
    length: 16,
  })
  coverType: CoverType;

  @Column({
    type: 'float',
    default: 0,
  })
  price: number;

  @Column({
    type: 'boolean',
    default: true,
  })
  available: boolean;

  @Column({
    type: 'int',
    default: 25,
  })
  stockCount: number;

  @ManyToOne(() => Book, (book) => book.variants, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'bookId', referencedColumnName: 'bookId' })
  book: Book;

  @BeforeInsert()
  ensureId(): void {
    if (!this.variantId) {
      this.variantId = uuidv4();
    }
  }
}

export default BookVariant;
