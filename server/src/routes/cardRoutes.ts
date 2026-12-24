import { Router } from 'express';
import { isObjectIdOrHexString } from 'mongoose';
import { Card, LABEL_IDS } from '../models/Card.js';
import { List } from '../models/List.js';
import { checkBoardAccess } from '../middleware/boardAccess.js';
import { requireAuth } from '../middleware/auth.js';

export const cardRouter = Router();
cardRouter.use(requireAuth);

cardRouter.post('/', async (req, res) => {
    try {
        const { title, listId } = req.body ?? {};
        if (typeof title !== 'string' || !title.trim() || typeof listId !== 'string' || !isObjectIdOrHexString(listId)) {
            return res.status(400).json({ error: 'Title and valid listId are required' });
        }
        const list = await List.findById(listId);
        if (!list) return res.status(404).json({ error: 'List not found' });
        if (!(await checkBoardAccess(res, String(list.board), req.userId, 'edit'))) return;
        const lastCard = await Card.findOne({ list: listId }).sort({ order: -1 });
        const card = await Card.create({
            title: title.trim(),
            list: listId,
            order: (lastCard?.order ?? -1) + 1,
            description: ''
        });
        res.status(201).json(card);
    } catch (err) {
        console.error('Could not create card:', err);
        res.status(500).json({ error: 'Could not create card' });
    }
});

cardRouter.patch('/:id', async (req, res) => {
    try {
        if (!isObjectIdOrHexString(req.params.id)) {
            return res.status(400).json({ error: 'Invalid card ID' });
        }
        const card = await Card.findById(req.params.id);
        const currentList = card ? await List.findById(card.list) : null;
        if (!card || !currentList) return res.status(404).json({ error: 'Card not found' });
        if (!(await checkBoardAccess(res, String(currentList.board), req.userId, 'edit'))) return;

        const { title, description, dueDate, listId, order, labels } = req.body ?? {};
        const update: Record<string, unknown> = {};
        if (title !== undefined) {
            if (typeof title !== 'string' || !title.trim()) return res.status(400).json({ error: 'Title is required' });
            update.title = title.trim();
        }
        if (description !== undefined) {
            if (typeof description !== 'string') return res.status(400).json({ error: 'Invalid description' });
            update.description = description;
        }
        if (dueDate !== undefined) {
            if (dueDate !== null && (typeof dueDate !== 'string' || Number.isNaN(Date.parse(dueDate)))) {
                return res.status(400).json({ error: 'Invalid due date' });
            }
            update.dueDate = dueDate === null ? null : new Date(dueDate);
        }
        if (labels !== undefined) {
            if (!Array.isArray(labels) || !labels.every((label) => typeof label === 'string' && (LABEL_IDS as readonly string[]).includes(label))) {
                return res.status(400).json({ error: 'Invalid labels' });
            }
            update.labels = [...new Set(labels)];
        }
        if (order !== undefined) {
            if (typeof order !== 'number' || !Number.isInteger(order) || order < 0) {
                return res.status(400).json({ error: 'Invalid order' });
            }
            update.order = order;
        }
        if (listId !== undefined) {
            if (typeof listId !== 'string' || !isObjectIdOrHexString(listId)) {
                return res.status(400).json({ error: 'Invalid list ID' });
            }
            const destList = await List.findOne({ _id: listId, board: currentList.board });
            if (!destList) return res.status(404).json({ error: 'Destination list not found on this board' });

            // The client sends listId, but the database field is "list".
            update.list = destList._id;
            if (destList._id.toString() !== currentList._id.toString()) {
                const lastCard = await Card.findOne({ list: destList._id }).sort({ order: -1 });
                update.order = (lastCard?.order ?? -1) + 1;
            }
        }

        const savedCard = await Card.findByIdAndUpdate(card._id, update, { new: true, runValidators: true });
        if (!savedCard) return res.status(404).json({ error: 'Card not found' });
        res.json(savedCard);
    } catch (err) {
        console.error('Could not update card:', err);
        res.status(500).json({ error: 'Could not update card' });
    }
});

cardRouter.delete('/:id', async (req, res) => {
    try {
        if (!isObjectIdOrHexString(req.params.id)) {
            return res.status(400).json({ error: 'Invalid card ID' });
        }
        const card = await Card.findById(req.params.id);
        const list = card ? await List.findById(card.list) : null;
        if (!card || !list) return res.status(404).json({ error: 'Card not found' });
        if (!(await checkBoardAccess(res, String(list.board), req.userId, 'edit'))) return;
        await Card.deleteOne({ _id: card._id });
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ error: 'Could not delete card' });
    }
});
