import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    JoinColumn,
    ManyToOne,
    OneToMany,
} from "typeorm";

@Entity({ name: "categories", schema: "public" })
export class Category {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column({ name: "parent_id", type: "uuid", nullable: true })
    parentId!: string | null;

    @ManyToOne(() => Category, (category) => category.children, { nullable: true })
    @JoinColumn({ name: "parent_id" })
    parent!: Category | null;

    @OneToMany(() => Category, (category) => category.parent)
    children!: Category[];

    @Column({ type: "varchar", length: 150 })
    name!: string;

    @Column({ type: "varchar", length: 150, unique: true })
    slug!: string;

    @Column({ type: "varchar", length: 20 })
    kind!: "rama" | "tramite" | "tipo";

    @CreateDateColumn({ name: "created_at", type: "timestamptz" })
    createdAt!: Date;
}