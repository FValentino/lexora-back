
import { AppDataSource } from "../config/data-source.js";
import { Category } from "../entities/Category.js";
import { assertCategoryHierarchy, buildCategoryTree, categoryDepthWithParent } from "./category-tree.js";

interface CreateCategoryData {
    name: string;
    slug: string;
    kind: "rama" | "tramite" | "tipo";
    parentId?: string | null;
}

interface UpdateCategoryData {
    name?: string;
    position?: number;
}

const categoryRepository = AppDataSource.getRepository(Category);


export async function getCategories(parentId?: string, tree: boolean = false) {
    const categories = await categoryRepository.find({
        order: {
            name: "ASC"
        }
    });

    if (tree) {
        return buildCategoryTree(categories);
    }

    if (parentId) {
        return categories.filter(category => category.parentId === parentId);
    }

    return categories;
}


export async function createCategory(data: CreateCategoryData) {
    const hierarchy = await categoryRepository.find({
        select: { id: true, parentId: true },
    });
    assertCategoryHierarchy(hierarchy);

    categoryDepthWithParent(data.parentId ?? null, hierarchy);

    try {
        const category = categoryRepository.create({
            name: data.name,
            slug: data.slug,
            kind: data.kind,
            parentId: data.parentId ?? null
        });

        return await categoryRepository.save(category);
    } catch (error: any) {
        if (error.driverError?.code === "23505") {
            throw new Error("CATEGORY_SLUG_ALREADY_EXISTS");
        }

        if (error.driverError?.code === "23503") {
            throw new Error("CATEGORY_PARENT_NOT_FOUND");
        }

        throw error;
    }
}



export async function updateCategory(categoryId: string, data: UpdateCategoryData) {
    const category = await categoryRepository.findOneBy({
        id: categoryId
    });

    if (!category) {
        throw new Error("CATEGORY_NOT_FOUND");
    }

    if (data.name !== undefined) {
        category.name = data.name;
    }

    try {
        return await categoryRepository.save(category);
    } catch (error: any) {
        if (error.driverError?.code === "23505") {
            throw new Error("CATEGORY_NAME_ALREADY_EXISTS");
        }

        throw error;
    }
}
