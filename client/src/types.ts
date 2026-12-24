import type { LabelId } from './constants.ts';

export type BoardRole = 'owner' | 'editor' | 'viewer';
export type MemberRole = Exclude<BoardRole, 'owner'>;

export type BoardMember = { userId: string; email: string; username: string; role: MemberRole };

export type BoardType = {
    id: string;
    name: string;
    createdAt: string;
    role: BoardRole;
};

export type CardType = {
    _id: string;
    title: string;
    description: string;
    dueDate?: string | null;
    order: number;
    labels: LabelId[];
};

export type ListType = {
    _id: string;
    name: string;
    order: number;
    cards: CardType[];
};
