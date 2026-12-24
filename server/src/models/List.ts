import { Schema, model } from 'mongoose';

const listSchema = new Schema({
    name: { type: String, required: true, trim: true },
    board: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    order: { type: Number, required: true, default: 0, min: 0 }
}, { timestamps: true });

listSchema.index({ board: 1, order: 1 });

export const List = model('List', listSchema);
