import jwt from "jsonwebtoken";

const SESSION_TTL = "1d";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export interface SessionClaims {
    userId: string;
    email: string;
    isPlatformAdmin: boolean;
    sessionVersion: number;
}

export type SessionPayload = SessionClaims;

export interface SessionCookieOptions {
    httpOnly: true;
    secure: boolean;
    sameSite: "lax";
    maxAge: number;
}

export interface SessionCookieClearOptions {
    httpOnly: true;
    secure: boolean;
    sameSite: "lax";
}

export function signSession(claims: SessionClaims, secret: string): string {
    return jwt.sign(
        {
            sub: claims.userId,
            email: claims.email,
            isPlatformAdmin: claims.isPlatformAdmin,
            sessionVersion: claims.sessionVersion,
        },
        secret,
        { expiresIn: SESSION_TTL },
    );
}

export function verifySession(token: string, secret: string): SessionPayload | null {
    try {
        const decoded = jwt.verify(token, secret, { algorithms: ["HS256"] });

        if (typeof decoded === "string") {
            return null;
        }

        if (typeof decoded.sub !== "string" || typeof decoded.isPlatformAdmin !== "boolean") {
            return null;
        }

        const sessionVersion = typeof decoded.sessionVersion === "number"
            ? decoded.sessionVersion
            : 0;

        return {
            userId: decoded.sub,
            email: typeof decoded.email === "string" ? decoded.email : "",
            isPlatformAdmin: decoded.isPlatformAdmin,
            sessionVersion,
        };
    } catch {
        return null;
    }
}

export function sessionVersionMatches(tokenVersion: number, currentVersion: number): boolean {
    return tokenVersion === currentVersion;
}

export function sessionCookieOptions(secure: boolean): SessionCookieOptions {
    return {
        httpOnly: true,
        secure,
        sameSite: "lax",
        maxAge: SESSION_TTL_MS,
    };
}

export function sessionCookieClearOptions(secure: boolean): SessionCookieClearOptions {
    return {
        httpOnly: true,
        secure,
        sameSite: "lax",
    };
}
