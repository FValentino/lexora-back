import test from "node:test";
import assert from "node:assert/strict";
import { MAX_LIMIT, parsePagination, parsePositiveInteger } from "./pagination.js";

test("negative and zero values fall back to defaults", () => {
    assert.deepEqual(parsePagination({ page: "-1", limit: "0" }), { page: 1, limit: 10 });
    assert.deepEqual(parsePagination({ page: 0, limit: -3 }), { page: 1, limit: 10 });
});

test("non-numeric values fall back to defaults", () => {
    assert.deepEqual(parsePagination({ page: "abc", limit: "abc" }), { page: 1, limit: 10 });
    assert.deepEqual(parsePagination({ page: "1.5", limit: "2.9" }), { page: 1, limit: 10 });
});

test("valid values pass through and limits are capped", () => {
    assert.deepEqual(parsePagination({ page: "2", limit: "25" }), { page: 2, limit: 25 });
    assert.deepEqual(parsePagination({ limit: "1000" }), { page: 1, limit: MAX_LIMIT });
});

test("parsePositiveInteger honours the fallback", () => {
    assert.equal(parsePositiveInteger(undefined, 7), 7);
    assert.equal(parsePositiveInteger("", 7), 7);
    assert.equal(parsePositiveInteger("7", 1), 7);
});
