import { Router } from 'express';
import { isObjectIdOrHexString } from 'mongoose';
import { Board, type BoardDocument, type BoardRole } from '../models/Board.js';
import { User } from '../models/User.js';
import { List } from '../models/List.js';
import { Card } from '../models/Card.js';
import { requireAuth } from '../middleware/auth.js';
import { checkBoardAccess, getBoardRole, isMemberRole } from '../middleware/boardAccess.js';
import { generateBoardSummary, SummaryError } from '../services/gemini.js';

export const boardRouter = Router();
boardRouter.use(requireAuth);

function serializeBoard(board: BoardDocument, role: BoardRole) {
    return { id: String(board._id), name: board.name, createdAt: board.createdAt, role };
}

boardRouter.get('/', async (req, res) => {
    try {
        const userId = req.userId!;
        const boards = await Board.find({
            $or: [{ owner: userId }, { 'members.user': userId }]
        }).sort({ createdAt: 1 });

        res.json(boards.flatMap((board) => {
            const role = getBoardRole(board, userId);
            return role ? [serializeBoard(board, role)] : [];
        }));
    } catch {
        res.status(500).json({ error: 'Could not fetch boards' });
    }
});

boardRouter.post('/', async (req, res) => {
    try {
        const { name } = req.body ?? {};
        if (typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({ error: 'Board name is required' });
        }
        const board = await Board.create({ name: name.trim(), owner: req.userId!, members: [] });
        res.status(201).json(serializeBoard(board, 'owner'));
    } catch {
        res.status(500).json({ error: 'Could not create board' });
    }
});

boardRouter.get('/:boardId', async (req, res) => {
    try {
        const boardId = req.params.boardId;
        if (!isObjectIdOrHexString(boardId)) return res.status(400).json({ error: 'Invalid board ID' });
        const access = await checkBoardAccess(res, boardId, req.userId, 'view');
        if (!access) return;
        res.json(serializeBoard(access.board, access.role));
    } catch {
        res.status(500).json({ error: 'Could not fetch board' });
    }
});

boardRouter.patch('/:boardId', async (req, res) => {
    try {
        const { name } = req.body ?? {};
        if (!isObjectIdOrHexString(req.params.boardId) || typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({ error: 'Valid board ID and name are required' });
        }
        const access = await checkBoardAccess(res, req.params.boardId, req.userId, 'manage');
        if (!access) return;
        const board = await Board.findOneAndUpdate(
            { _id: access.board._id, owner: req.userId! }, { name: name.trim() },
            { new: true, runValidators: true }
        );
        if (!board) return res.status(404).json({ error: 'Board not found' });
        res.json(serializeBoard(board, 'owner'));
    } catch {
        res.status(500).json({ error: 'Could not update board' });
    }
});

boardRouter.delete('/:boardId', async (req, res) => {
    try {
        if (!isObjectIdOrHexString(req.params.boardId)) return res.status(400).json({ error: 'Invalid board ID' });
        const access = await checkBoardAccess(res, req.params.boardId, req.userId, 'manage');
        if (!access) return;
        const lists = await List.find({ board: access.board._id }).select('_id');
        await Card.deleteMany({ list: { $in: lists.map((list) => list._id) } });
        await List.deleteMany({ board: access.board._id });
        await Board.deleteOne({ _id: access.board._id, owner: req.userId! });
        res.status(204).send();
    } catch {
        res.status(500).json({ error: 'Could not delete board' });
    }
});

// Only owners can see emails, add existing accounts, change roles and revoke access.
boardRouter.get('/:boardId/members', async (req, res) => {
    try {
        if (!isObjectIdOrHexString(req.params.boardId)) return res.status(400).json({ error: 'Invalid board ID' });
        const access = await checkBoardAccess(res, req.params.boardId, req.userId, 'manage');
        if (!access) return;
        const members = access.board.members ?? [];
        const users = await User.find({ _id: { $in: members.map((member) => member.user) } }).select('_id username email');
        res.json(members.map((member) => {
            const user = users.find((user) => String(user._id) === String(member.user));
            return { userId: String(member.user), username: user?.username ?? 'Unknown user', email: user?.email ?? '', role: member.role };
        }));
    } catch {
        res.status(500).json({ error: 'Could not fetch members' });
    }
});

boardRouter.post('/:boardId/members', async (req, res) => {
    try {
        const { email, role } = req.body ?? {};
        if (!isObjectIdOrHexString(req.params.boardId) || typeof email !== 'string' || !email.trim() || !isMemberRole(role)) {
            return res.status(400).json({ error: 'Valid email and editor/viewer role are required' });
        }
        const access = await checkBoardAccess(res, req.params.boardId, req.userId, 'manage');
        if (!access) return;
        const user = await User.findOne({ email: email.trim().toLowerCase() }).select('_id username email');
        if (!user) return res.status(404).json({ error: 'No registered account with this email' });
        if (String(user._id) === String(access.board.owner)) return res.status(400).json({ error: 'The owner already has access' });

        const result = await Board.updateOne(
            { _id: access.board._id, owner: req.userId!, 'members.user': { $ne: user._id } },
            { $push: { members: { user: user._id, role } } }, { runValidators: true }
        );
        if (!result.modifiedCount) return res.status(409).json({ error: 'Member already exists or board was removed' });
        res.status(201).json({ userId: String(user._id), username: user.username, email: user.email, role });
    } catch {
        res.status(500).json({ error: 'Could not add member' });
    }
});

boardRouter.patch('/:boardId/members/:userId', async (req, res) => {
    try {
        const { role } = req.body ?? {};
        if (!isObjectIdOrHexString(req.params.boardId) || !isObjectIdOrHexString(req.params.userId) || !isMemberRole(role)) {
            return res.status(400).json({ error: 'Invalid member ID or role' });
        }
        const access = await checkBoardAccess(res, req.params.boardId, req.userId, 'manage');
        if (!access) return;
        const result = await Board.updateOne(
            { _id: access.board._id, owner: req.userId!, 'members.user': req.params.userId },
            { $set: { 'members.$.role': role } }, { runValidators: true }
        );
        if (!result.matchedCount) return res.status(404).json({ error: 'Member not found' });
        res.json({ role });
    } catch {
        res.status(500).json({ error: 'Could not update member' });
    }
});

boardRouter.delete('/:boardId/members/:userId', async (req, res) => {
    try {
        if (!isObjectIdOrHexString(req.params.boardId) || !isObjectIdOrHexString(req.params.userId)) return res.status(400).json({ error: 'Invalid ID' });
        const access = await checkBoardAccess(res, req.params.boardId, req.userId, 'manage');
        if (!access) return;
        const result = await Board.updateOne(
            { _id: access.board._id, owner: req.userId!, 'members.user': req.params.userId },
            { $pull: { members: { user: req.params.userId } } }
        );
        if (!result.modifiedCount) return res.status(404).json({ error: 'Member not found' });
        res.status(204).send();
    } catch {
        res.status(500).json({ error: 'Could not remove member' });
    }
});

// User-level cooldown and a small global concurrency limit (single backend process).
const lastSummary = new Map<string, number>();
let activeSummaries = 0;
boardRouter.post('/:boardId/summary', async (req, res) => {
    let running = false;
    try {
        if (!isObjectIdOrHexString(req.params.boardId)) return res.status(400).json({ error: 'Invalid board ID' });
        const access = await checkBoardAccess(res, req.params.boardId, req.userId, 'view');
        if (!access) return;
        if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'Set GEMINI_API_KEY in server/.env' });

        const now = Date.now();
        for (const [id, time] of lastSummary) if (now - time > 20000) lastSummary.delete(id);
        if (lastSummary.has(req.userId!) || activeSummaries >= 3) {
            return res.status(429).json({ error: 'Please wait before generating another summary' });
        }
        lastSummary.set(req.userId!, now);
        activeSummaries++;
        running = true;

        const lists = await List.find({ board: access.board._id }).sort({ order: 1 }).select('_id name');
        const listIds = lists.map((list) => list._id);
        const totalCards = await Card.countDocuments({ list: { $in: listIds } });
        const sampledLists = lists.slice(0, 150);
        const cards = await Card.find({ list: { $in: sampledLists.map((list) => list._id) } })
            .sort({ list: 1, order: 1, _id: 1 }).limit(150)
            .select('title description list dueDate labels');

        const snapshot = {
            name: access.board.name.slice(0, 200),
            today: new Date().toISOString().slice(0, 10),
            totalCards,
            cardsIncluded: cards.length,
            totalLists: lists.length,
            listsIncluded: sampledLists.length,
            lists: sampledLists.map((list) => ({
                name: list.name.slice(0, 150),
                cards: cards.filter((card) => String(card.list) === String(list._id)).map((card) => ({
                    title: card.title.slice(0, 200),
                    description: (card.description ?? '').slice(0, 500),
                    dueDate: card.dueDate?.toISOString().slice(0, 10) ?? null,
                    labels: card.labels
                }))
            }))
        };
        // Do not send identifiers, emails, tokens, or password hashes to Gemini.
        const summary = await generateBoardSummary(snapshot);

        // Recheck membership before revealing a response after a slow AI call.
        const currentAccess = await checkBoardAccess(res, req.params.boardId, req.userId, 'view');
        if (!currentAccess) return;

        res.json({ summary, totalCards, cardsIncluded: cards.length, totalLists: lists.length, listsIncluded: sampledLists.length, generatedAt: new Date().toISOString() });
    } catch (error) {
        if (error instanceof SummaryError) return res.status(error.status).json({ error: error.message });
        res.status(500).json({ error: 'Could not generate board summary' });
    } finally {
        if (running) activeSummaries--;
    }
});
