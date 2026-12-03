import test from "node:test";
import assert from "node:assert/strict";
import { assertCategoryHierarchy, buildCategoryTree, categoryDepthWithParent } from "./category-tree.js";

const categories = [
    { id: "root", parentId: null },
    { id: "child", parentId: "root" },
    { id: "leaf", parentId: "child" },
];

test("category trees preserve parent-child relationships", () => {
    const tree = buildCategoryTree(categories);

    assert.equal(tree[0]?.id, "root");
    assert.equal(tree[0]?.children[0]?.id, "child");
    assert.equal(tree[0]?.children[0]?.children[0]?.id, "leaf");
});

test("category hierarchy rejects cycles and excessive depth", () => {
    assert.throws(
        () => assertCategoryHierarchy([{ id: "a", parentId: "b" }, { id: "b", parentId: "a" }]),
        { message: "CATEGORY_CYCLE_DETECTED" },
    );
    assert.throws(
        () => assertCategoryHierarchy([...categories, { id: "fourth", parentId: "leaf" }]),
        { message: "MAX_DEPTH_EXCEEDED" },
    );
});

test("adding a category checks parent existence and resulting depth", () => {
    assert.equal(categoryDepthWithParent("child", categories), 3);
    assert.throws(
        () => categoryDepthWithParent("missing", categories),
        { message: "CATEGORY_PARENT_NOT_FOUND" },
    );
    assert.throws(
        () => categoryDepthWithParent("leaf", categories),
        { message: "MAX_DEPTH_EXCEEDED" },
    );
});
