import test from "node:test";
import assert from "node:assert/strict";
import { updateUserStatusSchema } from "./users.schema.js";

test("user status updates require an explicit boolean", () => {
    assert.deepEqual(updateUserStatusSchema.parse({ is_active: true }), { is_active: true });
    assert.deepEqual(updateUserStatusSchema.parse({ is_active: false }), { is_active: false });
    assert.equal(updateUserStatusSchema.safeParse({ is_active: "false" }).success, false);
    assert.equal(updateUserStatusSchema.safeParse({}).success, false);
});
