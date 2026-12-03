import type { Request, Response } from "express";
import { getCategories, createCategory, updateCategory } from "../services/categories.service.js";
import { sendError } from "../utils/api-error.js";



export async function getCategoriesController(req: Request, res: Response) {
    try {
        const parentId = req.query.parentId;
        const tree = req.query.tree === "true";

        if (parentId !== undefined && typeof parentId !== "string") {
            return sendError(res, 400, "INVALID_PARENT_ID", "parentId inválido");
        }

        const categories = await getCategories(parentId, tree);

        return res.status(200).json({
            items: categories
        });
    } catch (error) {
        console.error("Error al obtener categorías:", error);
        return sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error al obtener las categorías");
    }
}



export async function createCategoryController(req: Request, res: Response) {
    try {
        const category = await createCategory(req.body);

        return res.status(201).json(category);
    } catch (error: any) {
        if (error.message === "MAX_DEPTH_EXCEEDED") {
            return sendError(res, 422, "MAX_DEPTH_EXCEEDED", "Categories cannot exceed 3 levels of depth");
        }

        if (error.message === "CATEGORY_PARENT_NOT_FOUND") {
            return sendError(res, 422, "CATEGORY_PARENT_NOT_FOUND", "La categoría padre no existe");
        }

        if (error.message === "CATEGORY_SLUG_ALREADY_EXISTS") {
            return sendError(res, 409, "CATEGORY_SLUG_ALREADY_EXISTS", "Ya existe una categoría con ese slug");
        }

        console.error("Error al crear categoría:", error);
        return sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error al crear la categoría");
    }
}


export async function updateCategoryController(req: Request, res: Response) {
    try {
        const categoryId = req.params.categoryId;

        if (typeof categoryId !== "string") {
            return sendError(res, 400, "INVALID_CATEGORY_ID", "ID de categoría inválido");
        }

        const category = await updateCategory(categoryId, req.body);

        return res.status(200).json(category);
    } catch (error: any) {
        if (error.message === "CATEGORY_NOT_FOUND") {
            return sendError(res, 404, "CATEGORY_NOT_FOUND", "Categoría no encontrada");
        }

        if (error.message === "CATEGORY_NAME_ALREADY_EXISTS") {
            return sendError(res, 409, "CATEGORY_NAME_ALREADY_EXISTS", "Ya existe una categoría hermana con ese nombre");
        }

        console.error("Error al editar categoría:", error);
        return sendError(res, 500, "INTERNAL_SERVER_ERROR", "Error al editar la categoría");
    }
}
