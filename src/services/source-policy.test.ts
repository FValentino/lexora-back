import test from "node:test";
import assert from "node:assert/strict";
import { decideSourceWrite, sourceIsReadable, visibleSourceMatches } from "./source-policy.js";

const admin = { userId: "admin-id", isPlatformAdmin: true };
const owner = { userId: "owner-id", isPlatformAdmin: false };
const other = { userId: "other-id", isPlatformAdmin: false };

const institutionOwnedByOwner = {
    visibility: "institution",
    createdBy: owner.userId,
    url: "https://example.com/legal",
};

const privateOwnedByOwner = {
    visibility: "private",
    createdBy: owner.userId,
    url: "https://example.com/legal",
};

test("institution sources are readable but not writable by non-owners", () => {
    assert.equal(sourceIsReadable(other, institutionOwnedByOwner), true);
    assert.equal(decideSourceWrite(other, institutionOwnedByOwner), "forbidden");
});

test("private sources owned by someone else are hidden as not found", () => {
    assert.equal(sourceIsReadable(other, privateOwnedByOwner), false);
    assert.equal(decideSourceWrite(other, privateOwnedByOwner), "not_found");
});

test("owners and admins can write", () => {
    assert.equal(decideSourceWrite(owner, institutionOwnedByOwner), "allow");
    assert.equal(decideSourceWrite(owner, privateOwnedByOwner), "allow");
    assert.equal(decideSourceWrite(admin, privateOwnedByOwner), "allow");
});

test("dedupe only matches sources the caller can see", () => {
    const normalized = "https://example.com/legal";

    assert.equal(visibleSourceMatches(other, institutionOwnedByOwner, normalized), true);
    assert.equal(visibleSourceMatches(other, privateOwnedByOwner, normalized), false);
    assert.equal(visibleSourceMatches(admin, privateOwnedByOwner, normalized), true);
});

test("dedupe normalizes trailing slashes and fragments", () => {
    const source = {
        visibility: "institution",
        createdBy: owner.userId,
        url: "https://example.com/legal/#section",
    };

    assert.equal(
        visibleSourceMatches(other, source, "https://example.com/legal"),
        true
    );
});

test("dedupe ignores malformed URLs instead of throwing", () => {
    const source = {
        visibility: "institution",
        createdBy: owner.userId,
        url: "not a url",
    };

    assert.equal(visibleSourceMatches(other, source, "https://example.com/legal"), false);
});
