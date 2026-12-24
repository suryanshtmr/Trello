import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api, getErrorMessage } from '../api/axios.ts';
import type { BoardType } from '../types';

export function BoardListPage() {
    const [boards, setBoards] = useState<BoardType[]>([]);
    const [error, setError] = useState('');

    async function fetchBoards() {
        try {
            const response = await api.get('/boards');
            setBoards(response.data);
            setError('');
        } catch (error) {
            setError(getErrorMessage(error, 'Failed to fetch boards'));
        }
    }

    useEffect(() => {
        void fetchBoards();
        const refresh = () => { void fetchBoards(); };
        window.addEventListener('boards:changed', refresh);
        return () => window.removeEventListener('boards:changed', refresh);
    }, []);

    async function handleDeleteBoard(boardId: string) {
        if (!confirm('Are you sure you want to delete this board?')) return;

        try {
            await api.delete(`/boards/${boardId}`);
            setBoards((prev) => prev.filter((board) => board.id !== boardId));
            window.dispatchEvent(new Event('boards:changed'));
        } catch (error) {
            setError(getErrorMessage(error, 'Failed to delete board'));
        }
    }

    return (
        <div className="h-full overflow-y-auto bg-paper px-6 py-10">
            <div className="max-w-3xl mx-auto">

                <h1 className="font-display text-3xl font-semibold tracking-tight mb-1">
                    Your boards
                </h1>

                <p className="text-sm text-ink/50 mb-6">
                    Pick a board from the sidebar, or create a new one from the + button there.
                </p>

                {error && <p role="alert" className="text-clay text-sm mb-4">{error}</p>}
                <div className="grid sm:grid-cols-2 gap-3">

                    {boards.map((board) => (
                        <div
                            key={board.id}
                            className="bg-paper-card border border-line rounded-lg px-4 py-3 flex items-center justify-between"
                        >
                            <Link
                                to={`/boards/${board.id}`}
                                className="font-medium text-sm"
                            >
                                {board.name}
                                <span className="block text-xs capitalize text-ink/50">{board.role}</span>
                            </Link>

                            {board.role === 'owner' && <button
                                onClick={() => handleDeleteBoard(board.id)}
                                className="text-xs text-clay hover:underline"
                            >
                                Delete
                            </button>}
                        </div>
                    ))}

                    {!error && boards.length === 0 && (
                        <p className="text-sm text-ink/40 col-span-2">
                            No boards yet — create your first one from the sidebar.
                        </p>
                    )}

                </div>
            </div>
        </div>
    );
}