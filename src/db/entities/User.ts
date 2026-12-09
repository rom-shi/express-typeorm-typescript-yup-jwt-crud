import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import Book from './Book';
import { UserRolesENUM } from '../../types/models';

export { UserRolesENUM };

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'enum',
    enum: UserRolesENUM,
    default: UserRolesENUM.user,
    nullable: false,
  })
  role: UserRolesENUM;

  @Column({
    type: 'varchar',
    length: 100,
    default: '',
    nullable: false,
  })
  name: string;

  @Column({
    type: 'varchar',
    length: 120,
    nullable: false,
    unique: true,
  })
  email: string;

  @Column({
    type: 'varchar',
    nullable: false,
    select: false,
  })
  password: string;

  @Column({
    type: 'varchar',
    nullable: true,
    default: null,
  })
  photo: string | null;

  @Column({
    type: 'jsonb',
    default: () => "'[]'::jsonb",
    nullable: false,
  })
  cartBooks: string[];

  @Column({
    type: 'jsonb',
    default: () => "'[]'::jsonb",
    nullable: false,
  })
  favoriteBooks: string[];

  @Column({
    type: 'jsonb',
    default: () => "'[]'::jsonb",
    nullable: false,
  })
  ratedBooks: string[];

  @Column({
    type: 'jsonb',
    default: () => "'{}'::jsonb",
    nullable: false,
  })
  userRatings: Record<string, number>;

  @Column({
    type: 'jsonb',
    default: () => "'[]'::jsonb",
    nullable: false,
  })
  myComments: number[];

  @Column({
    type: 'int',
    default: 0,
    nullable: false,
  })
  tokenVersion: number;

  @Column({
    type: 'varchar',
    nullable: true,
    default: null,
    select: false,
  })
  refreshTokenHash: string | null;

  @OneToMany(() => Book, (book) => book.user)
  public books: Book[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

export default User;
