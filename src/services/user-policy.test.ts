import test from "node:test";
import assert from "node:assert/strict";
import { canDeactivateUser } from "./user-policy.js";

test("an actor cannot deactivate their own account", () => {
    assert.equal(canDeactivateUser("user-1", "user-1"), false);
});

test("an actor can deactivate another account", () => {
    assert.equal(canDeactivateUser("admin-1", "user-1"), true);
});
