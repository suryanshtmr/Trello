import {
    useState,
    useEffect,
    useCallback,
    type FormEvent,
    type DragEvent
} from 'react';

import { useParams } from 'react-router-dom';
import { api, getErrorMessage } from '../api/axios.ts';
import type { BoardType, CardType, ListType } from '../types.ts';
import { CardModal } from '../components/CardModal.tsx';
import { LABELS, type LabelId } from '../constants.ts';

export function BoardPage() {
    const { boardId } = useParams<{ boardId: string }>();

    if (!boardId) return <p className="p-6">Board not found.</p>;

    return <BoardContent key={boardId} boardId={boardId} />;
}

function BoardContent({ boardId }: { boardId: string }) {

    const [lists, setLists] = useState<ListType[]>([]);
    const [board, setBoard] = useState<BoardType | null>(null);
    const [newListName, setNewListName] = useState('');
    const [cardTitles, setCardTitles] = useState<Record<string, string>>({});
    const [selectedCard, setSelectedCard] = useState<CardType | null>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Drag and drop states
    const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
    const [dropListId, setDropListId] = useState<string | null>(null);

    // Filter states
    const [filterOpen, setFilterOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [labelFilter, setLabelFilter] = useState<LabelId | ''>('');
    const [dueFilter, setDueFilter] = useState('all');

    const now = new Date();

    const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0')
    ].join('-');

    const filtersActive = Boolean(
        search.trim() || labelFilter || dueFilter !== 'all'
    );

    // Filter cards
    function matchesFilter(card: CardType) {
        const query = search.trim().toLowerCase();
        const due = card.dueDate?.slice(0, 10);

        if (
            query &&
            !`${card.title} ${card.description ?? ''}`
                .toLowerCase()
                .includes(query)
        ) {
            return false;
        }

        if (labelFilter && !card.labels?.includes(labelFilter)) {
            return false;
        }

        if (dueFilter === 'overdue') return Boolean(due && due < today);
        if (dueFilter === 'today') return due === today;
        if (dueFilter === 'upcoming') return Boolean(due && due > today);
        if (dueFilter === 'none') return !due;

        return true;
    }

    function clearFilters() {
        setSearch('');
        setLabelFilter('');
        setDueFilter('all');
    }

    const visibleCount = lists.reduce(
        (total, list) => total + list.cards.filter(matchesFilter).length,
        0
    );

    // Fetch lists
    const fetchLists = useCallback(async () => {
        const response = await api.get<ListType[]>(
            `/lists?boardId=${boardId}`
        );

        setLists(response.data);
    }, [boardId]);

    useEffect(() => {
        let active = true;

        async function loadBoard() {
            try {
                const [boardResponse, listsResponse] = await Promise.all([
                    api.get<BoardType>(`/boards/${boardId}`),
                    api.get<ListType[]>(`/lists?boardId=${boardId}`)
                ]);

                if (active) {
                    setBoard(boardResponse.data);
                    setLists(listsResponse.data);
                }

            } catch (error) {
                if (active) {
                    setError(
                        getErrorMessage(error, 'Could not load board')
                    );
                }
            } finally {
                if (active) setLoading(false);
            }
        }

        void loadBoard();

        return () => {
            active = false;
        };

    }, [boardId]);

    // Create list
    async function handleCreateList(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (!newListName.trim() || saving) return;

        setSaving(true);
        setError('');

        try {
            const response = await api.post<ListType>('/lists', {
                name: newListName.trim(),
                boardId
            });

            setLists((prev) => [...prev, response.data]);
            setNewListName('');

        } catch (error) {
            setError(getErrorMessage(error, 'Could not create list'));
        } finally {
            setSaving(false);
        }
    }

    // Create card
    async function handleCreateCard(
        e: FormEvent<HTMLFormElement>,
        listId: string
    ) {
        e.preventDefault();

        const title = cardTitles[listId]?.trim();

        if (!title || saving) return;

        setSaving(true);
        setError('');

        try {
            const response = await api.post<CardType>('/cards', {
                title,
                listId
            });

            setLists((prev) =>
                prev.map((list) =>
                    list._id === listId
                        ? {
                            ...list,
                            cards: [...list.cards, response.data]
                        }
                        : list
                )
            );

            setCardTitles((prev) => ({
                ...prev,
                [listId]: ''
            }));

        } catch (error) {
            setError(getErrorMessage(error, 'Could not create card'));
        } finally {
            setSaving(false);
        }
    }

    // Delete list
    async function handleDeleteList(listId: string) {
        if (saving || !confirm('Delete this list and all its cards?')) {
            return;
        }

        setSaving(true);
        setError('');

        try {
            await api.delete(`/lists/${listId}`);

            setLists((prev) =>
                prev.filter((list) => list._id !== listId)
            );

        } catch (error) {
            setError(getErrorMessage(error, 'Could not delete list'));
        } finally {
            setSaving(false);
        }
    }

    // Drag and drop handlers

    function handleDragStart(
        e: DragEvent<HTMLButtonElement>,
        cardId: string
    ) {
        e.dataTransfer.setData('text/plain', cardId);
        e.dataTransfer.effectAllowed = 'move';

        setDraggedCardId(cardId);
    }

    function handleDragEnd() {
        setDraggedCardId(null);
        setDropListId(null);
    }

    function handleDragOver(
        e: DragEvent<HTMLDivElement>,
        listId: string
    ) {
        if (!draggedCardId || saving) return;

        e.preventDefault();

        e.dataTransfer.dropEffect = 'move';

        setDropListId(listId);
    }

    async function handleDrop(
        e: DragEvent<HTMLDivElement>,
        listId: string
    ) {
        e.preventDefault();

        const cardId = e.dataTransfer.getData('text/plain');
        const isInternalDrag = draggedCardId === cardId;

        handleDragEnd();

        if (!isInternalDrag || !cardId || saving) return;

        const sourceList = lists.find((list) =>
            list.cards.some((card) => card._id === cardId)
        );

        if (!sourceList || sourceList._id === listId) return;

        setSaving(true);
        setError('');

        try {
            const { data: savedCard } = await api.patch<CardType>(
                `/cards/${cardId}`,
                { listId }
            );

            setLists((prev) =>
                prev.map((list) => {

                    if (list._id === sourceList._id) {
                        return {
                            ...list,
                            cards: list.cards.filter(
                                (card) => card._id !== cardId
                            )
                        };
                    }

                    if (list._id === listId) {
                        return {
                            ...list,
                            cards: [...list.cards, savedCard]
                        };
                    }

                    return list;
                })
            );

        } catch (error) {
            setError(getErrorMessage(error, 'Could not move card'));
        } finally {
            setSaving(false);
        }
    }

    // Refresh cards after editing
    async function handleCardSaved() {
        setSelectedCard(null);

        try {
            await fetchLists();
        } catch (error) {
            setError(getErrorMessage(error, 'Could not refresh cards'));
        }
    }

    return (
        <div className="h-full flex flex-col bg-paper">

            {/* Board Header */}

            <header className="px-6 pt-6 pb-4 shrink-0">

                <div className="flex flex-wrap items-start justify-between gap-3">

                    <div>
                        <h1 className="font-display text-2xl font-semibold tracking-tight">
                            {board?.name ?? 'Board'}
                        </h1>

                        {filtersActive && (
                            <p className="mt-1 text-xs text-ink/50">
                                {visibleCount} matching cards
                            </p>
                        )}
                    </div>

                    {/* Filter Button */}

                    <div
                        className="relative"
                        onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                                setFilterOpen(false);
                            }
                        }}
                    >

                        <button
                            type="button"
                            aria-expanded={filterOpen}
                            onClick={() => setFilterOpen((open) => !open)}
                            className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                                filtersActive
                                    ? 'bg-pine border-pine text-white'
                                    : 'bg-paper-card border-line hover:border-pine'
                            }`}
                        >
                            Filter cards{filtersActive ? ' •' : ''}
                        </button>

                        {/* Filter Dropdown */}

                        {filterOpen && (
                            <div className="absolute right-0 top-full mt-2 z-30 w-64 max-w-[80vw] rounded-xl border border-line bg-paper-card p-4 shadow-xl space-y-4">

                                <div>
                                    <label
                                        htmlFor="card-search"
                                        className="block mb-1 text-xs font-medium"
                                    >
                                        Search cards
                                    </label>

                                    <input
                                        id="card-search"
                                        autoFocus
                                        value={search}
                                        onChange={(e) =>
                                            setSearch(e.target.value)
                                        }
                                        placeholder="Search cards..."
                                        className="w-full border border-line rounded-md bg-paper p-2 text-sm outline-none focus:border-pine"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="label-filter"
                                        className="block mb-1 text-xs font-medium"
                                    >
                                        Label
                                    </label>

                                    <select
                                        id="label-filter"
                                        value={labelFilter}
                                        onChange={(e) =>
                                            setLabelFilter(
                                                e.target.value as LabelId | ''
                                            )
                                        }
                                        className="w-full border border-line rounded-md bg-paper p-2 text-sm"
                                    >
                                        <option value="">All labels</option>

                                        {(Object.keys(LABELS) as LabelId[]).map(
                                            (id) => (
                                                <option key={id} value={id}>
                                                    {LABELS[id].name}
                                                </option>
                                            )
                                        )}
                                    </select>
                                </div>

                                <div>
                                    <label
                                        htmlFor="due-filter"
                                        className="block mb-1 text-xs font-medium"
                                    >
                                        Due date
                                    </label>

                                    <select
                                        id="due-filter"
                                        value={dueFilter}
                                        onChange={(e) =>
                                            setDueFilter(e.target.value)
                                        }
                                        className="w-full border border-line rounded-md bg-paper p-2 text-sm"
                                    >
                                        <option value="all">All dates</option>
                                        <option value="overdue">Overdue</option>
                                        <option value="today">Due today</option>
                                        <option value="upcoming">Upcoming</option>
                                        <option value="none">No due date</option>
                                    </select>
                                </div>

                                <div className="flex items-center justify-between border-t border-line pt-3">

                                    <button
                                        type="button"
                                        onClick={clearFilters}
                                        className="text-sm text-clay hover:underline"
                                    >
                                        Clear filters
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setFilterOpen(false)}
                                        className="bg-pine text-white rounded-md px-3 py-1.5 text-sm"
                                    >
                                        Done
                                    </button>

                                </div>

                            </div>
                        )}

                    </div>

                </div>

                {error && (
                    <p role="alert" className="mt-2 text-sm text-clay">
                        {error}
                    </p>
                )}

            </header>

            {/* Board Content */}

            {loading ? (
                <p className="px-6 text-ink/50 text-sm">
                    Loading board...
                </p>

            ) : board && (

                <div className="flex-1 overflow-x-auto overflow-y-hidden px-6 pb-6">

                    <div className="flex gap-4 items-start min-w-max h-full">

                        {lists.map((list) => (

                            <div
                                key={list._id}
                                onDragOver={(e) =>
                                    handleDragOver(e, list._id)
                                }
                                onDragLeave={(e) => {
                                    if (
                                        !(e.relatedTarget instanceof Node) ||
                                        !e.currentTarget.contains(e.relatedTarget)
                                    ) {
                                        setDropListId((current) =>
                                            current === list._id ? null : current
                                        );
                                    }
                                }}
                                onDrop={(e) => {
                                    void handleDrop(e, list._id);
                                }}
                                className={`w-72 shrink-0 flex flex-col rounded-lg max-h-full min-h-[130px] transition-colors ${
                                    dropListId === list._id
                                        ? 'bg-pine/10 ring-2 ring-pine'
                                        : 'bg-[#efe9db]'
                                }`}
                            >

                                {/* List Header */}

                                <div className="px-3 pt-3 pb-2 flex justify-between items-center gap-2">

                                    <h3 className="font-semibold text-sm truncate">
                                        {list.name}

                                        <span className="ml-2 font-normal text-ink/40">
                                            {list.cards.filter(matchesFilter).length}
                                        </span>
                                    </h3>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleDeleteList(list._id)
                                        }
                                        disabled={saving}
                                        className="text-xs text-clay hover:underline"
                                    >
                                        Delete
                                    </button>

                                </div>

                                {/* Cards */}

                                <div className="px-3 pb-2 space-y-2 overflow-y-auto min-h-0">

                                    {list.cards.filter(matchesFilter).map(
                                        (card) => (

                                            <button
                                                key={card._id}
                                                type="button"
                                                draggable={!saving}
                                                onDragStart={(e) =>
                                                    handleDragStart(e, card._id)
                                                }
                                                onDragEnd={handleDragEnd}
                                                onClick={() => {
                                                    if (!saving) {
                                                        setSelectedCard(card);
                                                    }
                                                }}
                                                className={`w-full text-left bg-paper-card rounded-md px-3 py-2.5 shadow-[0_1px_3px_#0000001a] hover:ring-1 hover:ring-pine/30 text-sm cursor-grab active:cursor-grabbing ${
                                                    draggedCardId === card._id
                                                        ? 'opacity-50'
                                                        : ''
                                                }`}
                                            >

                                                <span className="flex gap-1 mb-1">

                                                    {(card.labels ?? []).map(
                                                        (id) => (
                                                            <span
                                                                key={id}
                                                                title={LABELS[id].name}
                                                                className="w-6 h-1.5 rounded-full"
                                                                style={{
                                                                    backgroundColor:
                                                                        LABELS[id].color
                                                                }}
                                                            />
                                                        )
                                                    )}

                                                </span>

                                                {card.title}

                                                {card.dueDate && (
                                                    <span className="block text-xs text-ink/50 mt-1">
                                                        {card.dueDate.slice(0, 10)}
                                                    </span>
                                                )}

                                            </button>

                                        )
                                    )}

                                </div>

                                {/* Add Card */}

                                <form
                                    className="p-3 pt-1 flex flex-col gap-2"
                                    onSubmit={(e) =>
                                        handleCreateCard(e, list._id)
                                    }
                                >

                                    <input
                                        value={cardTitles[list._id] ?? ''}
                                        onChange={(e) =>
                                            setCardTitles((prev) => ({
                                                ...prev,
                                                [list._id]: e.target.value
                                            }))
                                        }
                                        placeholder="Card title"
                                        aria-label={`New card in ${list.name}`}
                                        className="w-full bg-paper-card border border-line rounded-md px-3 py-2 text-sm outline-none focus:border-pine"
                                    />

                                    <button
                                        type="submit"
                                        disabled={
                                            saving ||
                                            !cardTitles[list._id]?.trim()
                                        }
                                        className="text-sm text-pine text-left disabled:opacity-50 hover:underline"
                                    >
                                        + Add card
                                    </button>

                                </form>

                            </div>

                        ))}

                        {/* Add List */}

                        <form
                            onSubmit={handleCreateList}
                            className="w-72 shrink-0 bg-[#efe9db] rounded-lg p-3 space-y-2"
                        >

                            <input
                                value={newListName}
                                onChange={(e) =>
                                    setNewListName(e.target.value)
                                }
                                placeholder="List name"
                                aria-label="New list name"
                                className="w-full bg-paper-card rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-pine"
                            />

                            <button
                                type="submit"
                                disabled={saving || !newListName.trim()}
                                className="w-full bg-pine text-white rounded-md px-3 py-2 text-sm disabled:opacity-50 hover:bg-pine-deep"
                            >
                                + Add list
                            </button>

                        </form>

                    </div>

                </div>

            )}

            {/* Card Modal */}

            {selectedCard && (
                <CardModal
                    key={selectedCard._id}
                    card={selectedCard}
                    lists={lists}
                    onClose={() => setSelectedCard(null)}
                    onSaved={() => {
                        void handleCardSaved();
                    }}
                />
            )}

        </div>
    );
}