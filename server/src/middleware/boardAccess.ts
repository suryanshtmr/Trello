import type { Response } from 'express';
import { Board, type BoardDocument, type BoardRole, type MemberRole } from '../models/Board.js';

export function isMemberRole(value: unknown): value is MemberRole {
    return value === 'editor' || value === 'viewer';
}

export function getBoardRole(board: BoardDocument, userId: string): BoardRole | null {
    if (String(board.owner) === userId) return 'owner';
    const role = board.members?.find((member) => String(member.user) === userId)?.role;
    return isMemberRole(role) ? role : null;
}

// Authenticated userId comes from the verified JWT, never the request body.
export async function checkBoardAccess(
    res: Response,
    boardId: string,
    userId: string | undefined,
    permission: 'view' | 'edit' | 'manage'
) {
    if (!userId) {
        res.status(401).json({ error: 'Authentication required' });
        return null;
    }
    const board = await Board.findById(boardId);
    const role = board ? getBoardRole(board, userId) : null;

    // Do not reveal private boards to non-members.
    if (!board || !role) {
        res.status(404).json({ error: 'Board not found' });
        return null;
    }

    if ((permission === 'edit' && role === 'viewer') ||
        (permission === 'manage' && role !== 'owner')) {
        res.status(403).json({ error: 'Your role does not allow this action' });
        return null;
    }

    return { board, role };
}
