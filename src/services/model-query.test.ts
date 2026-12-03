import test from "node:test";
import assert from "node:assert/strict";
import { buildModelListSql, sourceVisibilityForModel } from "./model-query.js";

const admin = { userId: "admin-id", isPlatformAdmin: true };
const member = { userId: "member-id", isPlatformAdmin: false };

const baseFilters = { page: 1, limit: 10 };

test("admins get an unfiltered model list", () => {
    const sql = buildModelListSql(admin, baseFilters);

    assert.equal(sql.count.text.includes("WHERE TRUE"), true);
    assert.deepEqual(sql.count.values, []);
    assert.deepEqual(sql.list.values, [10, 0]);
});

test("members only see institution models plus their own private models", () => {
    const sql = buildModelListSql(member, baseFilters);

    assert.equal(
        sql.count.text.includes("(m.visibility = 'institution' OR m.created_by = $1)"),
        true
    );
    assert.deepEqual(sql.count.values, [member.userId]);
});

test("filters keep insertion order in placeholders and values", () => {
    const sql = buildModelListSql(member, {
        page: 1,
        limit: 10,
        reviewStatus: "revisado",
        jurisdictionId: "jurisdiction-id",
        categoryId: "category-id",
        visibility: "private",
        sort: "relevance",
        q: "contrato",
    });

    assert.equal(sql.count.text.includes("m.status = $2"), true);
    assert.equal(sql.count.text.includes("m.jurisdiction_id = $3"), true);
    assert.equal(sql.count.text.includes("WHERE id = $4"), true);
    assert.equal(sql.count.text.includes("plainto_tsquery('spanish', $5)"), true);
    assert.deepEqual(sql.count.values, [
        member.userId,
        "revisado",
        "jurisdiction-id",
        "category-id",
        "contrato",
    ]);
    assert.equal(sql.count.text.includes("m.search_vector @@ plainto_tsquery('spanish', $5)"), true);
    assert.equal(sql.list.text.includes("ts_rank(m.search_vector, plainto_tsquery('spanish', $5))"), true);
    assert.deepEqual(sql.loggedFilters, {
        categoryId: "category-id",
        jurisdictionId: "jurisdiction-id",
        status: "revisado",
        visibility: "private",
        sort: "relevance",
    });
});

test("accented and unaccented queries use the same Spanish text-search configuration", () => {
    const accented = buildModelListSql(member, { ...baseFilters, q: "acción" });
    const unaccented = buildModelListSql(member, { ...baseFilters, q: "accion" });

    assert.equal(accented.count.text, unaccented.count.text);
    assert.deepEqual(accented.count.values, [member.userId, "acción"]);
    assert.deepEqual(unaccented.count.values, [member.userId, "accion"]);
});

test("list values append limit and offset after filters", () => {
    const sql = buildModelListSql(member, {
        page: 3,
        limit: 20,
        reviewStatus: "borrador",
    });

    assert.equal(sql.list.text.includes("LIMIT $3"), true);
    assert.equal(sql.list.text.includes("OFFSET $4"), true);
    assert.deepEqual(sql.list.values, [member.userId, "borrador", 20, 40]);
});

test("visibility filters narrow the list without extra params", () => {
    const sql = buildModelListSql(member, { ...baseFilters, visibility: "private" });

    assert.equal(sql.count.text.includes("m.visibility = 'private'"), true);
    assert.deepEqual(sql.count.values, [member.userId]);
});

test("model source visibility starts at parameter 2", () => {
    const fragment = sourceVisibilityForModel(member);

    assert.equal(
        fragment.clause,
        "(s.visibility = 'institution' OR s.created_by = $2)"
    );
    assert.deepEqual(fragment.params, [member.userId]);
});
