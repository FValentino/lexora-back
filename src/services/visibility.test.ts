import test from "node:test";
import assert from "node:assert/strict";
import { buildVisibilityClause } from "./visibility.js";

const admin = { userId: "admin-id", isPlatformAdmin: true };
const member = { userId: "member-id", isPlatformAdmin: false };

test("admins get an unfiltered clause", () => {
    const fragment = buildVisibilityClause(admin, "m");

    assert.equal(fragment.sql, "TRUE");
    assert.deepEqual(fragment.params, []);
});

test("non-admins see institution rows plus their own private rows", () => {
    const fragment = buildVisibilityClause(member, "m");

    assert.equal(
        fragment.sql,
        "(m.visibility = 'institution' OR m.created_by = $1)"
    );
    assert.deepEqual(fragment.params, [member.userId]);
});

test("user input stays in params and is never concatenated", () => {
    const fragment = buildVisibilityClause(member, "s");

    assert.equal(fragment.sql.includes(member.userId), false);
    assert.deepEqual(fragment.params, [member.userId]);
});

test("placeholder index follows the start index", () => {
    const fragment = buildVisibilityClause(member, "s", 2);

    assert.equal(
        fragment.sql,
        "(s.visibility = 'institution' OR s.created_by = $2)"
    );
    assert.deepEqual(fragment.params, [member.userId]);
});

test("unsafe identifiers are rejected", () => {
    assert.throws(() => buildVisibilityClause(member, "m; DROP TABLE users"));
    assert.throws(() => buildVisibilityClause(member, "m", 1, "created_by; --"));
});
