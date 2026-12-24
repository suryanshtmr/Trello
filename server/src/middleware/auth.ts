import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

declare global {
    namespace Express {
        interface Request {
            userId?: string;
        }
    }
}

export function requireAuth(
    req: Request,
    res: Response,
    next: NextFunction
): void {

    const authHeader = req.headers.authorization;
    const token = authHeader?.split(' ')[1];

    if (!token || !authHeader?.startsWith('Bearer ')) {
        res.status(401).json({
            message: 'No valid token provided'
        });
        return;
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
        res.status(500).json({
            message: 'Server authentication configuration error'
        });
        return;
    }

    try {
        const decoded = jwt.verify(token, secret);

        if (
            typeof decoded === 'string' ||
            typeof decoded.userId !== 'string' ||
            !/^[a-fA-F0-9]{24}$/.test(decoded.userId)
        ) {
            res.status(401).json({
                message: 'Invalid token payload'
            });
            return;
        }

        req.userId = decoded.userId;

        next();

    } catch (error) {
        res.status(401).json({
            message: 'Invalid token'
        });
    }
}