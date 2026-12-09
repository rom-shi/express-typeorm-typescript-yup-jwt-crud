import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Unique,
  Index,
} from 'typeorm';
import User from './User';
import Book from './Book';

@Entity('user_favorites')
@Unique(['userId', 'bookId'])
export class UserFavorite {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ type: 'int' })
  userId: number;

  @Index()
  @Column({ type: 'uuid' })
  bookId: string;

  @ManyToOne(() => User, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'userId', referencedColumnName: 'id' })
  user: User;

  @ManyToOne(() => Book, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'bookId', referencedColumnName: 'bookId' })
  book: Book;

  @CreateDateColumn()
  createdAt: Date;
}

export default UserFavorite;
