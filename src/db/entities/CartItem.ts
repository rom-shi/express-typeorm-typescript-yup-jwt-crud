import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
  Index,
} from 'typeorm';
import User from './User';
import BookVariant from './BookVariant';

@Entity('cart_items')
@Unique(['userId', 'variantId'])
export class CartItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ type: 'int' })
  userId: number;

  @Index()
  @Column({ type: 'uuid' })
  variantId: string;

  @Column({
    type: 'int',
    default: 1,
  })
  quantity: number;

  @ManyToOne(() => User, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'userId', referencedColumnName: 'id' })
  user: User;

  @ManyToOne(() => BookVariant, {
    eager: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'variantId', referencedColumnName: 'variantId' })
  variant: BookVariant;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

export default CartItem;
