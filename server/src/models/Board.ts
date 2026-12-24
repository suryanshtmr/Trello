import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';

export const MEMBER_ROLES = ['editor', 'viewer'] as const;
export type MemberRole = typeof MEMBER_ROLES[number];
export type BoardRole = 'owner' | MemberRole;

const memberSchema = new Schema({
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: MEMBER_ROLES, required: true }
}, { _id: false });

const boardSchema = new Schema({
    name: { type: String, required: true, trim: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    members: { type: [memberSchema], default: [] }
}, { timestamps: true });

boardSchema.index({ 'members.user': 1 });

export const Board = model('Board', boardSchema);
export type BoardDocument = HydratedDocument<InferSchemaType<typeof boardSchema>>;
