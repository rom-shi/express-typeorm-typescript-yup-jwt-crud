import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToMany,
  ManyToOne,
  OneToMany,
  JoinTable,
  BeforeInsert,
} from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import User from './User';
import Genre from './Genre';
import Comment from './Comment';
import BookVariant from './BookVariant';

@Entity('books')
export class Book {
  @PrimaryColumn({ type: 'uuid' })
  bookId: string;

  @Column({
    type: 'varchar',
    nullable: true,
  })
  photo: string | null;

  @Column({
    type: 'varchar',
    length: 200,
    default: '',
  })
  author: string;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: false,
  })
  title: string;

  @Column({
    type: 'text',
    default: '',
  })
  description: string;

  @Column({
    type: 'float',
    default: 0,
  })
  rating: number;

  @Column({
    type: 'int',
    default: 0,
  })
  ratingCount: number;

  @Column({
    type: 'boolean',
    default: true,
  })
  available: boolean;

  @Column({
    type: 'boolean',
    default: true,
  })
  hardcover: boolean;

  @Column({
    type: 'boolean',
    default: false,
  })
  paperback: boolean;

  @Column({
    type: 'float',
    default: 0,
  })
  hardPrice: number;

  @Column({
    type: 'float',
    default: 0,
  })
  paperPrice: number;

  @Column({
    type: 'boolean',
    default: false,
  })
  news: boolean;

  @Column({
    type: 'boolean',
    default: false,
  })
  bestsaller: boolean;

  @Column({
    type: 'varchar',
    length: 32,
    default: '',
  })
  date: string;

  @Column({
    type: 'int',
    default: 0,
  })
  sortDate: number;

  @ManyToMany(() => Genre, (genre) => genre.books, {
    cascade: true,
  })
  @JoinTable({
    name: 'book_genres',
    joinColumn: { name: 'bookId', referencedColumnName: 'bookId' },
    inverseJoinColumn: { name: 'genreId', referencedColumnName: 'genreId' },
  })
  genres: Genre[];

  @OneToMany(() => Comment, (comment) => comment.book)
  comments: Comment[];

  @OneToMany(() => BookVariant, (variant) => variant.book)
  variants: BookVariant[];

  @ManyToOne(() => User, (user) => user.books, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  public user: User | null;

  @BeforeInsert()
  ensureId(): void {
    if (!this.bookId) {
      this.bookId = uuidv4();
    }
  }
}

export default Book;
