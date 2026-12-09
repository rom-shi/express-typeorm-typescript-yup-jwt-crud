import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  BeforeInsert,
} from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import Book from './Book';
import User from './User';

@Entity('comments')
export class Comment {
  @PrimaryColumn({ type: 'uuid' })
  commentId: string;

  @Column({ type: 'uuid' })
  bookId: string;

  @ManyToOne(() => Book, (book) => book.comments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'bookId' })
  book: Book;

  @Column({ type: 'int', nullable: true })
  userId: number | null;

  @ManyToOne(() => User, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'userId' })
  user: User | null;

  @Column({
    type: 'varchar',
    length: 120,
    default: 'Reader',
  })
  author: string;

  @Column({
    type: 'varchar',
    nullable: true,
  })
  photo: string | null;

  @Column({
    type: 'text',
    nullable: false,
  })
  text: string;

  @Column({
    type: 'varchar',
    length: 64,
    nullable: false,
  })
  timer: string;

  @Column({
    type: 'boolean',
    default: false,
    nullable: false,
  })
  edited: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @BeforeInsert()
  ensureId(): void {
    if (!this.commentId) {
      this.commentId = uuidv4();
    }
  }
}

export default Comment;
