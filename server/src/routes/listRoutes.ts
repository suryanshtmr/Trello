import { Router } from 'express';
import { isObjectIdOrHexString } from 'mongoose';
import { Board } from '../models/Board.js';
import { List } from '../models/List.js';
import { Card } from '../models/Card.js';
import { requireAuth } from '../middleware/auth.js';

export const listRouter = Router();
listRouter.use(requireAuth);

listRouter.get('/', async (req, res) => {
    try {
        const { boardId } = req.query;
        if (typeof boardId !== 'string' || !isObjectIdOrHexString(boardId)) {
            return res.status(400).json({ error: 'Valid boardId is required' });
        }
        if (!(await Board.exists({ _id: boardId, owner: req.userId! }))) {
            return res.status(404).json({ error: 'Board not found' });
        }
        const lists = await List.find({ board: boardId }).sort({ order: 1, _id: 1 });
        const listWithCards = await Promise.all(
            lists.map(async (list) => {
                const cards = await Card.find({ list: list._id }).sort({ order: 1, _id: 1 });
                return { ...list.toObject(), cards };
            })
        );
        res.json(listWithCards);
    } catch (err) {
        console.error('Could not fetch lists:', err);
        res.status(500).json({ error: 'Could not fetch lists' });
    }
});

listRouter.post('/', async (req, res) => {
    try {
        const { name, boardId } = req.body ?? {};
        if (typeof name !== 'string' || !name.trim() || typeof boardId !== 'string' || !isObjectIdOrHexString(boardId)) {
            return res.status(400).json({ error: 'Name and valid boardId are required' });
        }
        if (!(await Board.exists({ _id: boardId, owner: req.userId! }))) {
            return res.status(404).json({ error: 'Board not found' });
        }
        const lastList = await List.findOne({ board: boardId }).sort({ order: -1 });
        const list = await List.create({
            name: name.trim(),
            board: boardId,
            order: (lastList?.order ?? -1) + 1
        });
        res.status(201).json({ ...list.toObject(), cards: [] });
    } catch (err) {
        console.error('Could not create list:', err);
        res.status(500).json({ error: 'Could not create list' });
    }
});

listRouter.delete('/:id', async (req, res) => {
    try {
        if (!isObjectIdOrHexString(req.params.id)) {
            return res.status(400).json({ error: 'Invalid list ID' });
        }
        const list = await List.findById(req.params.id);
        if (!list || !(await Board.exists({ _id: list.board, owner: req.userId! }))) {
            return res.status(404).json({ error: 'List not found' });
        }
        await Card.deleteMany({ list: list._id });
        await List.deleteOne({ _id: list._id });
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ error: 'Could not delete list' });
    }
});
