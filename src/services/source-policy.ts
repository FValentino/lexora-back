import type { Principal, Visibility, VisibilityResource } from "./authorization.service.js";
import { canRead, canWrite } from "./authorization.service.js";
import { normalizeUrl } from "./source-sql.js";

export type SourceWriteDecision = "allow" | "not_found" | "forbidden";

export interface SourcePolicyRow {
    visibility: string;
    createdBy: string;
    url?: string | null;
}

function toResource(source: SourcePolicyRow): VisibilityResource {
    const visibility: Visibility = source.visibility === "private" ? "private" : "institution";

    return { visibility, ownerId: source.createdBy };
}

export function decideSourceWrite(principal: Principal, source: SourcePolicyRow): SourceWriteDecision {
    const resource = toResource(source);

    if (!canRead(principal, resource)) {
        return "not_found";
    }

    if (!canWrite(principal, resource)) {
        return "forbidden";
    }

    return "allow";
}

export function sourceIsReadable(principal: Principal, source: SourcePolicyRow): boolean {
    return canRead(principal, toResource(source));
}

export function visibleSourceMatches(
    principal: Principal,
    source: SourcePolicyRow,
    normalizedUrl: string
): boolean {
    if (!source.url || !sourceIsReadable(principal, source)) {
        return false;
    }

    try {
        return normalizeUrl(source.url) === normalizedUrl;
    } catch {
        return false;
    }
}
