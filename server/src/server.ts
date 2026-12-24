import express, { type Request, type Response } from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { connectDB } from './config/db.js';
import { authRouter } from './routes/authRoutes.js';
import { requireAuth } from './middleware/auth.js';
import { boardRouter } from './routes/boardRoutes.js';
import { listRouter } from './routes/listRoutes.js';
import { cardRouter } from './routes/cardRoutes.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
});

app.get('/api/protected-test', requireAuth, (req: Request, res: Response) => {
    res.json({ message: 'You have accessed a protected route', userId: req.userId });
});

app.use('/api/auth', authRouter);
app.use('/api/boards', boardRouter);
app.use('/api/lists', listRouter);
app.use('/api/cards', cardRouter);

const PORT = Number(process.env.PORT || 5000);
if (!process.env.JWT_SECRET || !process.env.MONGO_URI) {
    throw new Error('Set JWT_SECRET and MONGO_URI in server/.env before starting.');
}

connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    });
});
