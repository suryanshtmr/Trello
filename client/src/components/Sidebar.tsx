import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, getErrorMessage } from '../api/axios.ts';
import { useAuth } from '../context/authContext.tsx';
import type { BoardType } from '../types';

const DOT_COLORS: string[] = [
    '#2f6f5e',
    '#5b6b8c',
    '#c1554a',
    '#e2a33d'
];

export function Sidebar() {

    const [boards, setBoards] = useState<BoardType[]>([]);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isAdding, setIsAdding] = useState(false);
    const [newBoardName, setNewBoardName] = useState('');
    const [error, setError] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const {user, logout } = useAuth();

    const navigate = useNavigate();

    const { boardId: activeBoardID } = useParams<{
        boardId: string
    }>();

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
    async function handleCreateBoard(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!newBoardName.trim() || isSaving) return;

        setIsSaving(true);
        setError('');
        try {
            const response = await api.post<BoardType>('/boards', {
                name: newBoardName.trim()
            });
            setBoards((prev) => [...prev, response.data]);
            setNewBoardName('');
            setIsAdding(false);
            window.dispatchEvent(new Event('boards:changed'));
            navigate(`/boards/${response.data.id}`);
        } catch (error) {
            setError(getErrorMessage(error, 'Failed to create board'));
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <aside
            className={`
                h-screen shrink-0 bg-ink text-paper
                flex flex-col transition-all duration-300
                ${isCollapsed ? 'w-16' : 'w-64'}
            `}
        >

            {/* Sidebar Header */}

            <div className="h-16 flex items-center justify-between px-3 border-b border-white/10">

                <Link
                    to="/boards"
                    className="flex items-center gap-2"
                >
                    <div className="w-8 h-8 rounded-lg bg-mustard text-ink flex items-center justify-center shrink-0">

                        <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                        >
                            <rect
                                x="4"
                                y="4"
                                width="6"
                                height="16"
                                rx="1.5"
                            />
                            <rect
                                x="14"
                                y="4"
                                width="6"
                                height="10"
                                rx="1.5"
                            />
                        </svg>

                    </div>

                    {!isCollapsed && (
                        <span className="font-display font-semibold text-lg">
                            BoardWalk
                        </span>
                    )}
                </Link>

                <button
                    onClick={() => setIsCollapsed((c) => !c)}
                    title={isCollapsed ? 'Expand' : 'Collapse'}
                    className="text-paper/40 hover:text-paper transition-colors"
                >
                    <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        {isCollapsed ? (
                            <path d="m9 18 6-6-6-6" />
                        ) : (
                            <path d="m15 18-6-6 6-6" />
                        )}
                    </svg>
                </button>

            </div>

            {/* Workspace Section */}

            <div className="flex-1 overflow-y-auto px-3 py-5">
                {error && !isCollapsed && <p role="alert" className="text-xs text-red-300 mb-3">{error}</p>}

                {!isCollapsed && (
                    <p className="text-[11px] uppercase tracking-widest text-paper/40 mb-4 px-2">
                        Workspace
                    </p>
                )}

                {/* Board List */}

                <div className="space-y-1">

                    {boards.map((board, i) => {

                        const isActive =
                            board.id === activeBoardID;

                        return (
                            <Link
                                key={board.id}
                                to={`/boards/${board.id}`}
                                title={board.name}
                                className={`
                                    flex items-center gap-3
                                    rounded-md px-3 py-2
                                    text-sm transition-colors
                                    ${
                                        isActive
                                            ? 'bg-white/10 text-paper font-medium'
                                            : 'text-paper/60 hover:bg-white/5 hover:text-paper'
                                    }
                                `}
                            >
                                <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                    style={{
                                        backgroundColor:
                                            DOT_COLORS[
                                                i % DOT_COLORS.length
                                            ]
                                    }}
                                />

                                {!isCollapsed && (
                                    <span className="truncate">
                                        {board.name}
                                    </span>
                                )}

                            </Link>
                        );
                    })}

                </div>

                {/* Create Board */}

                {isAdding && !isCollapsed ? (

                    <form
                        onSubmit={handleCreateBoard}
                        className="mt-3 space-y-2"
                    >
                        <input
                            autoFocus
                            value={newBoardName}
                            onChange={(e) =>
                                setNewBoardName(e.target.value)
                            }
                            onBlur={() =>
                                !newBoardName.trim() &&
                                setIsAdding(false)
                            }
                            placeholder="Enter board name"
                            className="
                                w-full bg-ink-soft
                                border border-white/10
                                rounded-md px-3 py-2
                                text-sm text-paper
                                placeholder:text-paper/30
                                outline-none
                                focus:border-mustard
                            "
                        />

                        <button
                            type="submit"
                            disabled={isSaving || !newBoardName.trim()}
                            className="
                                w-full bg-mustard text-ink
                                rounded-md py-2 text-xs
                                font-semibold
                                hover:opacity-90
                                transition-opacity
                            "
                        >
                            {isSaving ? "Adding..." : "Add Board"}
                        </button>

                    </form>

                ) : (

                    <button
                        onClick={() => {
                            setIsCollapsed(false);
                            setIsAdding(true);
                        }}
                        title="New board"
                        className="
                            flex items-center gap-2
                            w-full px-3 py-2 mt-2
                            rounded-md text-sm
                            text-paper/40
                            hover:bg-white/5
                            hover:text-paper
                            transition-colors
                        "
                    >
                        <span className="text-lg leading-none">
                            +
                        </span>

                        {!isCollapsed && 'New board'}

                    </button>

                )}

            </div>

            {/* Bottom Section */}

           {/* Bottom User Section */}

<div className="border-t border-white/10 px-5 py-4">

    {!isCollapsed && (
        <p className="text-sm font-medium text-paper/80 mb-2 truncate">
            {user?.username}
        </p>
    )}

    <button
        onClick={logout}
        title="Log out"
        className="flex items-center gap-2 text-sm text-paper/40 hover:text-paper transition-colors"
    >
        {!isCollapsed ? 'Log out' : '↪'}
    </button>

</div>
        </aside>
    );
}
