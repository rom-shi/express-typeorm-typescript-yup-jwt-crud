import { Entity, PrimaryColumn, Column, ManyToMany, BeforeInsert } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import Book from './Book';

@Entity('genres')
export class Genre {
  @PrimaryColumn({ type: 'uuid' })
  genreId: string;

  @Column({
    type: 'varchar',
    length: 120,
    nullable: false,
  })
  genre: string;

  @ManyToMany(() => Book, (book) => book.genres)
  books: Book[];

  @BeforeInsert()
  ensureId(): void {
    if (!this.genreId) {
      this.genreId = uuidv4();
    }
  }
}

export default Genre;
