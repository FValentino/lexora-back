import test from "node:test";
import assert from "node:assert/strict";
import {
    RESOURCE_NOT_FOUND,
    canRead,
    canReadCase,
    canReadModel,
    canReadSource,
    canWrite,
    canWriteCase,
    canWriteModel,
    canWriteSource,
    isAdmin,
    readOutcome,
    writeOutcome,
} from "./authorization.service.js";

const admin = { userId: "admin-id", isPlatformAdmin: true };
const owner = { userId: "owner-id", isPlatformAdmin: false };
const other = { userId: "other-id", isPlatformAdmin: false };

const institution = { visibility: "institution" as const, ownerId: owner.userId };
const privateOwned = { visibility: "private" as const, ownerId: owner.userId };

test("isAdmin reflects the platform admin flag", () => {
    assert.equal(isAdmin(admin), true);
    assert.equal(isAdmin(owner), false);
});

test("institution resources are readable by any authenticated user", () => {
    assert.equal(canRead(other, institution), true);
    assert.equal(canRead(owner, institution), true);
});

test("private resources are readable only by the owner or an admin", () => {
    assert.equal(canRead(owner, privateOwned), true);
    assert.equal(canRead(other, privateOwned), false);
    assert.equal(canRead(admin, privateOwned), true);
});

test("writes are limited to the owner or an admin", () => {
    assert.equal(canWrite(owner, institution), true);
    assert.equal(canWrite(other, institution), false);
    assert.equal(canWrite(owner, privateOwned), true);
    assert.equal(canWrite(other, privateOwned), false);
    assert.equal(canWrite(admin, privateOwned), true);
});

test("model and source aliases share the same rules", () => {
    assert.equal(canReadModel, canRead);
    assert.equal(canWriteModel, canWrite);
    assert.equal(canReadSource, canRead);
    assert.equal(canWriteSource, canWrite);
});

test("case reads require owner or collaborator membership", () => {
    assert.equal(canReadCase(owner, "owner"), true);
    assert.equal(canReadCase(owner, "collaborator"), true);
    assert.equal(canReadCase(owner, null), false);
    assert.equal(canReadCase(admin, null), false);
});

test("only the case owner can manage membership", () => {
    assert.equal(canWriteCase(owner, "owner"), true);
    assert.equal(canWriteCase(owner, "collaborator"), false);
    assert.equal(canWriteCase(owner, null), false);
});

test("private denial maps to the not-found marker", () => {
    assert.equal(readOutcome(other, privateOwned), RESOURCE_NOT_FOUND);
    assert.equal(writeOutcome(other, privateOwned), RESOURCE_NOT_FOUND);
    assert.equal(readOutcome(owner, privateOwned), "allow");
});
