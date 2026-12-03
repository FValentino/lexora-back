import test from "node:test";
import assert from "node:assert/strict";
import { createCategorySchema } from "./categories.schema.js";
import {
    createModelSchema,
    reviewModelSchema,
    updateModelVisibilitySchema,
} from "./models.schema.js";

test("model creation validates required content and visibility", () => {
    const model = {
        title: "Test model",
        slug: "test-model",
        summary: "Summary",
        purpose: "Purpose",
        contentMd: "Content",
        visibility: "private",
    };

    assert.equal(createModelSchema.safeParse(model).success, true);
    assert.equal(createModelSchema.safeParse({ ...model, visibility: "public" }).success, false);
    assert.equal(createModelSchema.safeParse({ ...model, contentMd: "" }).success, false);
});

test("category and model status inputs only accept supported values", () => {
    assert.equal(
        createCategorySchema.safeParse({
            name: "Civil",
            slug: "civil",
            kind: "rama",
        }).success,
        true,
    );
    assert.equal(
        createCategorySchema.safeParse({
            name: "Civil",
            slug: "civil",
            kind: "invalid",
        }).success,
        false,
    );
    assert.equal(updateModelVisibilitySchema.safeParse({ visibility: "private" }).success, true);
    assert.equal(updateModelVisibilitySchema.safeParse({ visibility: "public" }).success, false);
    assert.equal(reviewModelSchema.safeParse({ status: "revisado" }).success, true);
    assert.equal(reviewModelSchema.safeParse({ status: "invalid" }).success, false);
});
