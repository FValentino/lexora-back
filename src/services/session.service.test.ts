import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import {
    sessionCookieClearOptions,
    sessionCookieOptions,
    sessionVersionMatches,
    signSession,
    verifySession,
} from "./session.service.js";

const secret = "test-secret";
const claims = {
    userId: "user-id",
    email: "user@lexora.com",
    isPlatformAdmin: false,
    sessionVersion: 3,
};

test("signed sessions verify with the same secret", () => {
    const token = signSession(claims, secret);

    assert.deepEqual(verifySession(token, secret), claims);
});

test("tampered tokens are rejected", () => {
    const token = signSession(claims, secret);

    assert.equal(verifySession(`${token}x`, secret), null);
    assert.equal(verifySession(token, "another-secret"), null);
});

test("tokens signed with another algorithm are rejected", () => {
    const token = jwt.sign(
        { sub: claims.userId, isPlatformAdmin: false },
        secret,
        { algorithm: "HS512" },
    );

    assert.equal(verifySession(token, secret), null);
});

test("a missing session version is treated as version 0", () => {
    const token = jwt.sign(
        { sub: claims.userId, email: claims.email, isPlatformAdmin: claims.isPlatformAdmin },
        secret,
    );

    const payload = verifySession(token, secret);

    assert.equal(payload?.sessionVersion, 0);
});

test("session versions must match exactly", () => {
    assert.equal(sessionVersionMatches(0, 0), true);
    assert.equal(sessionVersionMatches(0, 1), false);
    assert.equal(sessionVersionMatches(3, 2), false);
});

test("session cookies are httpOnly and switch secure by environment", () => {
    const development = sessionCookieOptions(false);
    const production = sessionCookieOptions(true);

    assert.equal(development.httpOnly, true);
    assert.equal(development.secure, false);
    assert.equal(production.secure, true);
    assert.equal(production.sameSite, "lax");
    assert.equal(production.maxAge, 24 * 60 * 60 * 1000);
});

test("clearing the cookie omits maxAge", () => {
    const clearOptions = sessionCookieClearOptions(true);

    assert.equal("maxAge" in clearOptions, false);
    assert.equal(clearOptions.httpOnly, true);
    assert.equal(clearOptions.secure, true);
});
