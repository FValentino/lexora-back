export type Visibility = "institution" | "private";

export type CaseMemberRole = "owner" | "collaborator";

export interface Principal {
    userId: string;
    isPlatformAdmin: boolean;
}

export interface VisibilityResource {
    visibility: Visibility;
    ownerId: string;
}

export const RESOURCE_NOT_FOUND = "RESOURCE_NOT_FOUND" as const;

export type ResourceNotFound = typeof RESOURCE_NOT_FOUND;

export function isAdmin(principal: Principal): boolean {
    return principal.isPlatformAdmin;
}

export function canRead(principal: Principal, resource: VisibilityResource): boolean {
    if (isAdmin(principal)) {
        return true;
    }

    if (resource.visibility === "institution") {
        return true;
    }

    return resource.ownerId === principal.userId;
}

export function canWrite(principal: Principal, resource: VisibilityResource): boolean {
    if (isAdmin(principal)) {
        return true;
    }

    return resource.ownerId === principal.userId;
}

export function canReadCase(_principal: Principal, role: CaseMemberRole | null): boolean {
    // Admins do not get an implicit pass: case files stay private to their members.
    return role === "owner" || role === "collaborator";
}

export function canWriteCase(_principal: Principal, role: CaseMemberRole | null): boolean {
    return role === "owner";
}

export function readOutcome(principal: Principal, resource: VisibilityResource): "allow" | ResourceNotFound {
    return canRead(principal, resource) ? "allow" : RESOURCE_NOT_FOUND;
}

export function writeOutcome(principal: Principal, resource: VisibilityResource): "allow" | ResourceNotFound {
    return canWrite(principal, resource) ? "allow" : RESOURCE_NOT_FOUND;
}

export const canReadModel = canRead;
export const canWriteModel = canWrite;
export const canReadSource = canRead;
export const canWriteSource = canWrite;
