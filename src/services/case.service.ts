import { AppDataSource } from "../config/data-source.js";
import { CaseMember } from "../entities/CaseMember.js";
import type { CaseMemberRole } from "./authorization.service.js";

const caseMemberRepository = AppDataSource.getRepository(CaseMember);

interface CaseDetailRow {
    id: string;
    title: string;
    description: string | null;
    status: string;
    createdAt: Date;
    updatedAt: Date;
    ownerId: string;
    ownerEmail: string;
    ownerFullName: string;
    ownerIsPlatformAdmin: boolean;
    ownerActive: boolean;
    ownerCreatedAt: Date;
    memberCount: number;
}

interface CaseMemberRow {
    userId: string;
    role: CaseMemberRole;
    addedAt: Date;
    userEmail: string;
    userFullName: string;
    userIsPlatformAdmin: boolean;
    userActive: boolean;
    userCreatedAt: Date;
}

interface DocumentTableRow {
    tableName: string | null;
}

interface DocumentCountRow {
    count: number;
}

function toUser(row: {
    email: string;
    fullName: string;
    isPlatformAdmin: boolean;
    active: boolean;
    createdAt: Date;
}) {
    return {
        email: row.email,
        fullName: row.fullName,
        isPlatformAdmin: row.isPlatformAdmin,
        active: row.active,
        createdAt: row.createdAt,
    };
}

export async function getCaseMembershipRole(caseId: string, userId: string): Promise<CaseMemberRole | null> {
    const membership = await caseMemberRepository.findOneBy({
        caseId,
        userId
    });

    return membership ? membership.memberRole : null;
}

export async function isCaseMember(caseId: string, userId: string): Promise<boolean> {
    return (await getCaseMembershipRole(caseId, userId)) !== null;
}

export async function getCaseDetail(caseId: string) {
    const caseRows = (await AppDataSource.query(
        `
        SELECT
            c.id,
            c.title,
            c.description,
            c.status,
            c.created_at AS "createdAt",
            c.updated_at AS "updatedAt",
            c.created_by AS "ownerId",
            owner.email AS "ownerEmail",
            owner.full_name AS "ownerFullName",
            owner.is_platform_admin AS "ownerIsPlatformAdmin",
            owner.is_active AS "ownerActive",
            owner.created_at AS "ownerCreatedAt",
            (
                SELECT COUNT(*)::int
                FROM public.case_members cm
                WHERE cm.case_id = c.id
            ) AS "memberCount"
        FROM public.cases c
        INNER JOIN public.users owner ON owner.id = c.created_by
        WHERE c.id = $1
        `,
        [caseId],
    )) as CaseDetailRow[];

    const caseRow = caseRows[0];

    if (!caseRow) {
        return null;
    }

    const documentTableRows = (await AppDataSource.query(
        `SELECT to_regclass('public.documents') AS "tableName"`,
    )) as DocumentTableRow[];

    let documentCount = 0;

    if (documentTableRows[0]?.tableName) {
        const documentCountRows = (await AppDataSource.query(
            `SELECT COUNT(*)::int AS "count" FROM public.documents WHERE case_id = $1`,
            [caseId],
        )) as DocumentCountRow[];

        documentCount = documentCountRows[0]?.count ?? 0;
    }

    const memberRows = (await AppDataSource.query(
        `
        SELECT
            cm.user_id AS "userId",
            cm.member_role AS "role",
            cm.created_at AS "addedAt",
            u.email AS "userEmail",
            u.full_name AS "userFullName",
            u.is_platform_admin AS "userIsPlatformAdmin",
            u.is_active AS "userActive",
            u.created_at AS "userCreatedAt"
        FROM public.case_members cm
        INNER JOIN public.users u ON u.id = cm.user_id
        WHERE cm.case_id = $1
        ORDER BY (cm.member_role = 'owner') DESC, u.full_name ASC
        `,
        [caseId],
    )) as CaseMemberRow[];

    const owner = {
        id: caseRow.ownerId,
        ...toUser({
            email: caseRow.ownerEmail,
            fullName: caseRow.ownerFullName,
            isPlatformAdmin: caseRow.ownerIsPlatformAdmin,
            active: caseRow.ownerActive,
            createdAt: caseRow.ownerCreatedAt,
        }),
    };

    return {
        id: caseRow.id,
        title: caseRow.title,
        description: caseRow.description,
        status: caseRow.status,
        memberCount: caseRow.memberCount,
        documentCount,
        createdAt: caseRow.createdAt,
        updatedAt: caseRow.updatedAt,
        owner,
        members: memberRows.map((member) => ({
            userId: member.userId,
            role: member.role,
            addedAt: member.addedAt,
            user: {
                id: member.userId,
                ...toUser({
                    email: member.userEmail,
                    fullName: member.userFullName,
                    isPlatformAdmin: member.userIsPlatformAdmin,
                    active: member.userActive,
                    createdAt: member.userCreatedAt,
                }),
            },
        })),
    };
}
