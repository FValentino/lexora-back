export function canDeactivateUser(actorId: string, targetId: string): boolean {
    return actorId !== targetId;
}
