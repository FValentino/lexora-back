import type { Principal } from "./authorization.service.js";

export interface VisibilityFragment {
    sql: string;
    params: string[];
}

const SAFE_IDENTIFIER = /^[a-z_][a-z0-9_]*$/i;

function assertSafeIdentifier(value: string): void {
    if (!SAFE_IDENTIFIER.test(value)) {
        throw new Error(`Identificador SQL inválido: ${value}`);
    }
}

export function buildVisibilityClause(
    principal: Principal,
    tableAlias: string,
    startIndex = 1,
    ownerColumn = "created_by",
): VisibilityFragment {
    assertSafeIdentifier(tableAlias);
    assertSafeIdentifier(ownerColumn);

    if (principal.isPlatformAdmin) {
        return { sql: "TRUE", params: [] };
    }

    return {
        sql: `(${tableAlias}.visibility = 'institution' OR ${tableAlias}.${ownerColumn} = $${startIndex})`,
        params: [principal.userId],
    };
}
