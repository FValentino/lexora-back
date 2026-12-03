import test from "node:test";
import assert from "node:assert/strict";
import { createSourceSchema, updateSourceSchema } from "./sources.schema.js";

test("source creation validates type, title, and optional URL", () => {
    const source = {
        type: "legislacion",
        title: "Código Civil",
        url: "https://example.com/codigo",
    };

    assert.equal(createSourceSchema.safeParse(source).success, true);
    assert.equal(createSourceSchema.safeParse({ ...source, type: "invalid" }).success, false);
    assert.equal(createSourceSchema.safeParse({ ...source, url: "not a URL" }).success, false);
});

test("source updates accept clearing a URL but reject unsupported fields", () => {
    assert.equal(updateSourceSchema.safeParse({ url: null }).success, true);
    assert.equal(updateSourceSchema.safeParse({ type: "invalid" }).success, false);
});
