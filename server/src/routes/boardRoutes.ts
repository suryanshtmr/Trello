import { Router } from 'express';
import { isObjectIdOrHexString } from 'mongoose';
import { Board } from '../models/Board.js';
import { List } from '../models/List.js';
import { Card } from '../models/Card.js';
import { requireAuth } from '../middleware/auth.js';

export const boardRouter = Router();
boardRouter.use(requireAuth);

// BoardType in the frontend uses "id", not "_id".
// Keep MongoDB's native _id in storage and map it at the API boundary.
function serializeBoard(board: { _id: { toString(): string }; name: string; createdAt: Date }) {
    return { id: board._id.toString(), name: board.name, createdAt: board.createdAt };
}

boardRouter.get('/', async (req, res) => {
    try {
        const boards = await Board.find({ owner: req.userId! }).sort({ createdAt: 1 });
        res.json(boards.map(serializeBoard));
    } catch (error) {
        console.error('Could not fetch boards:', error);
        res.status(500).json({ error: 'Could not fetch boards' });
    }
});

boardRouter.post('/', async (req, res) => {
    try {
        const { name } = req.body ?? {};
        if (typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({ error: 'Board name is required' });
        }
        const board = await Board.create({ name: name.trim(), owner: req.userId! });
        res.status(201).json(serializeBoard(board));
    } catch (error) {
        console.error('Could not create board:', error);
        res.status(500).json({ error: 'Could not create board' });
    }
});

boardRouter.get('/:boardId', async (req, res) => {
    try {
        if (!isObjectIdOrHexString(req.params.boardId)) {
            return res.status(400).json({ error: 'Invalid board ID' });
        }
        const board = await Board.findOne({ _id: req.params.boardId, owner: req.userId! });
        if (!board) return res.status(404).json({ error: 'Board not found' });
        res.json(serializeBoard(board));
    } catch (error) {
        res.status(500).json({ error: 'Could not fetch board' });
    }
});

boardRouter.patch('/:boardId', async (req, res) => {
    try {
        const { name } = req.body ?? {};
        if (!isObjectIdOrHexString(req.params.boardId) || typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({ error: 'Valid board ID and name are required' });
        }
        const board = await Board.findOneAndUpdate(
            { _id: req.params.boardId, owner: req.userId! },
            { name: name.trim() },
            { new: true, runValidators: true }
        );
        if (!board) return res.status(404).json({ error: 'Board not found' });
        res.json(serializeBoard(board));
    } catch (error) {
        res.status(500).json({ error: 'Could not update board' });
    }
});

boardRouter.delete('/:boardId', async (req, res) => {
    try {
        if (!isObjectIdOrHexString(req.params.boardId)) {
            return res.status(400).json({ error: 'Invalid board ID' });
        }
        const board = await Board.findOne({ _id: req.params.boardId, owner: req.userId! });
        if (!board) return res.status(404).json({ error: 'Board not found' });

        // Delete child records first to avoid leaving orphaned lists/cards.
        const lists = await List.find({ board: board._id }).select('_id');
        await Card.deleteMany({ list: { $in: lists.map((list) => list._id) } });
        await List.deleteMany({ board: board._id });
        await Board.deleteOne({ _id: board._id, owner: req.userId! });
        res.status(204).send();
    } catch (error) {
        console.error('Could not delete board:', error);
        res.status(500).json({ error: 'Could not delete board' });
    }
});
