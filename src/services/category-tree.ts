export interface CategoryParent {
    id: string;
    parentId: string | null;
}

export type CategoryTreeNode<T> = T & {
    children: CategoryTreeNode<T>[];
};

const MAX_CATEGORY_DEPTH = 3;

function getCategoryDepth(
    categoryId: string,
    categoriesById: Map<string, CategoryParent>,
): number {
    let currentId: string | null = categoryId;
    let depth = 0;
    const visited = new Set<string>();

    while (currentId !== null) {
        if (visited.has(currentId)) {
            throw new Error("CATEGORY_CYCLE_DETECTED");
        }

        visited.add(currentId);
        const category = categoriesById.get(currentId);

        if (!category) {
            throw new Error("CATEGORY_PARENT_NOT_FOUND");
        }

        depth++;
        currentId = category.parentId;
    }

    return depth;
}

export function assertCategoryHierarchy(categories: CategoryParent[]): void {
    const categoriesById = new Map(categories.map((category) => [category.id, category]));

    for (const category of categories) {
        if (getCategoryDepth(category.id, categoriesById) > MAX_CATEGORY_DEPTH) {
            throw new Error("MAX_DEPTH_EXCEEDED");
        }
    }
}

export function categoryDepthWithParent(
    parentId: string | null,
    categories: CategoryParent[],
): number {
    if (parentId === null) {
        return 1;
    }

    const categoriesById = new Map(categories.map((category) => [category.id, category]));
    const depth = getCategoryDepth(parentId, categoriesById) + 1;

    if (depth > MAX_CATEGORY_DEPTH) {
        throw new Error("MAX_DEPTH_EXCEEDED");
    }

    return depth;
}

export function buildCategoryTree<T extends CategoryParent>(
    categories: T[],
    parentId: string | null = null,
): CategoryTreeNode<T>[] {
    assertCategoryHierarchy(categories);

    const childrenByParent = new Map<string | null, T[]>();

    for (const category of categories) {
        const siblings = childrenByParent.get(category.parentId) ?? [];
        siblings.push(category);
        childrenByParent.set(category.parentId, siblings);
    }

    function build(parent: string | null): CategoryTreeNode<T>[] {
        return (childrenByParent.get(parent) ?? []).map((category) => ({
            ...category,
            children: build(category.id),
        }));
    }

    return build(parentId);
}
