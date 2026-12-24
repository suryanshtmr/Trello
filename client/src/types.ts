import type { LabelId } from './constants.ts';

export type BoardType = {
    id: string;
    name: string;
    createdAt: string;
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
