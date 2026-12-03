import bcrypt from "bcrypt";
import { AppDataSource } from "../config/data-source.js";
import { User } from "../entities/User.js";
import { ILike } from "typeorm";
import { canDeactivateUser } from "./user-policy.js";

interface CreateUserData {
    full_name: string;
    email: string;
    password: string;
    role?: "user" | "admin";
    jurisdictionId?: string | null;
}

interface GetUsersParams {
    page: number;
    limit: number;
    search?: string;
    active?: boolean;
}

const userRepository = AppDataSource.getRepository(User);

function toUserResponse(user: User) {
    return {
        id: user.id,
        full_name: user.fullName,
        email: user.email,
        is_platform_admin: user.isPlatformAdmin,
        is_active: user.isActive,
    };
}

export async function createUser(data: CreateUserData) {
    const { full_name, email, password, role = "user", jurisdictionId } = data;
    const passwordHash = await bcrypt.hash(password, 12);

    try {
        const user = userRepository.create({
            fullName: full_name,
            email: email.toLowerCase(),
            passwordHash,
            isPlatformAdmin: role === "admin",
            isActive: true,
            jurisdictionId: jurisdictionId ?? null,
        });

        const savedUser = await userRepository.save(user);

        return {
            ...toUserResponse(savedUser),
            created_at: savedUser.createdAt,
        };
    } catch (error: any) {
        if (error.driverError?.code === "23505") {
            throw new Error("El email ya está registrado");
        }
        throw error;
    }
}

export async function activateUser(userId: string) {
    return updateUserStatus(userId, true);
}

export async function deactivateUser(userId: string, actorId: string) {
    return updateUserStatus(userId, false, actorId);
}

export async function updateUserStatus(userId: string, isActive: boolean, actorId?: string) {
    if (!isActive && (!actorId || !canDeactivateUser(actorId, userId))) {
        throw new Error("CANNOT_DEACTIVATE_SELF");
    }

    const update = userRepository
        .createQueryBuilder()
        .update(User)
        .set(isActive
            ? { isActive: true }
            : {
                isActive: false,
                sessionVersion: () => "session_version + 1",
            })
        .where("id = :userId", { userId });
    const result = await update.execute();

    if (!result.affected) {
        throw new Error("Usuario no encontrado");
    }

    const user = await userRepository.findOneBy({ id: userId });

    return toUserResponse(user!);
}

export async function getUsers({ page, limit, search, active }: GetUsersParams) {
    const where: any = {};

    if (active !== undefined) where.isActive = active;

    const conditions = search
        ? [
            { ...where, email: ILike(`%${search}%`) },
            { ...where, fullName: ILike(`%${search}%`) }
        ]
        : where;

    const [users, total] = await userRepository.findAndCount({
        where: conditions,
        select: {
            id: true,
            email: true,
            fullName: true,
            isPlatformAdmin: true,
            isActive: true,
            createdAt: true
        },
        order: { fullName: "ASC" },
        take: limit,
        skip: (page - 1) * limit
    });

    return {
        items: users.map(user => ({
            id: user.id,
            email: user.email,
            full_name: user.fullName,
            is_platform_admin: user.isPlatformAdmin,
            is_active: user.isActive,
            created_at: user.createdAt
        })),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
    };
}
