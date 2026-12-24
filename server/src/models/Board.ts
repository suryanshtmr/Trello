import { Schema, model } from 'mongoose';

const boardSchema = new Schema({
    name: { type: String, required: true, trim: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }
}, { timestamps: true });

export const Board = model('Board', boardSchema);
