import { Schema, model } from 'mongoose';

export const LABEL_IDS = ['design', 'backend', 'urgent', 'polish'] as const;

const cardSchema = new Schema({
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    list: { type: Schema.Types.ObjectId, ref: 'List', required: true, index: true },
    order: { type: Number, required: true, default: 0, min: 0 },
    dueDate: { type: Date, default: null },
    labels: { type: [String], enum: LABEL_IDS, default: [] }
}, { timestamps: true });

cardSchema.index({ list: 1, order: 1 });

export const Card = model('Card', cardSchema);
