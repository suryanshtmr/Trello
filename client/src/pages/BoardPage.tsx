import { useState, useEffect, useCallback, type FormEvent, type DragEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, getErrorMessage } from '../api/axios.ts';
import type { BoardType, CardType, ListType } from '../types.ts';
import { MembersModal } from '../components/MembersModal.tsx';
import { AISummaryModal } from '../components/AISummaryModal.tsx';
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
    const [membersOpen, setMembersOpen] = useState(false);
    const [summaryOpen, setSummaryOpen] = useState(false);
    const canEdit = board?.role === 'owner' || board?.role === 'editor';
    const isOwner = board?.role === 'owner';
    const navigate = useNavigate();

    const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
    const [dropListId, setDropListId] = useState<string | null>(null);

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

    const filtersActive = Boolean(search.trim() || labelFilter || dueFilter !== 'all');

    function matchesFilter(card: CardType) {
        const query = search.trim().toLowerCase();
        const due = card.dueDate?.slice(0, 10);

        if (query && !`${card.title} ${card.description ?? ''}`.toLowerCase().includes(query)) {
            return false;
        }
        if (labelFilter && !card.labels?.includes(labelFilter)) return false;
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
        (total, list) => total + list.cards.filter(matchesFilter).length, 0
    );

    const fetchLists = useCallback(async () => {
        const response = await api.get<ListType[]>(`/lists?boardId=${boardId}`);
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
                if (active) setError(getErrorMessage(error, 'Could not load board'));
            } finally {
                if (active) setLoading(false);
            }
        }
        void loadBoard();
        return () => { active = false; };
    }, [boardId]);

 async function handleCreateList(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!canEdit || !newListName.trim() || saving) return;
        setSaving(true);
        setError('');
        try {
            const response = await api.post<ListType>('/lists', { name: newListName.trim(), boardId });
            setLists((prev) => [...prev, response.data]);
            setNewListName('');
        } catch (error) {
            setError(getErrorMessage(error, 'Could not create list'));
        } finally {
            setSaving(false);
        }
    }
    //DELETE BOARD
    async function handleDeleteBoard() {
    if (!isOwner || saving) return;

    if (!confirm('Permanently delete this board and all its lists and cards?')) {
        return;
    }

    setSaving(true);
    setError('');

    try {
        await api.delete(`/boards/${boardId}`);

        window.dispatchEvent(new Event('boards:changed'));

        navigate('/boards', { replace: true });

    } catch (error) {
        setError(getErrorMessage(error, 'Failed to delete board'));
    } finally {
        setSaving(false);
    }
}


    async function handleCreateCard(e: FormEvent<HTMLFormElement>, listId: string) {
        e.preventDefault();
        const title = cardTitles[listId]?.trim();
        if (!canEdit || !title || saving) return;
        setSaving(true);
        setError('');
        try {
            const response = await api.post<CardType>('/cards', { title, listId });
            setLists((prev) => prev.map((list) => list._id === listId
                ? { ...list, cards: [...list.cards, response.data] }
                : list));
            setCardTitles((prev) => ({ ...prev, [listId]: '' }));
        } catch (error) {
            setError(getErrorMessage(error, 'Could not create card'));
        } finally {
            setSaving(false);
        }
    }

    async function handleDeleteList(listId: string) {
        if (!canEdit || saving || !confirm('Delete this list and all its cards?')) return;
        setSaving(true);
        setError('');
        try {
            await api.delete(`/lists/${listId}`);
            setLists((prev) => prev.filter((list) => list._id !== listId));
        } catch (error) {
            setError(getErrorMessage(error, 'Could not delete list'));
        } finally {
            setSaving(false);
        }
    }

    function handleDragStart(e: DragEvent<HTMLButtonElement>, cardId: string) {
        if (!canEdit || saving) { e.preventDefault(); return; }
        e.dataTransfer.setData('text/plain', cardId);
        e.dataTransfer.effectAllowed = 'move';
        setDraggedCardId(cardId);
    }

    function handleDragEnd() {
        setDraggedCardId(null);
        setDropListId(null);
    }

    function handleDragOver(e: DragEvent<HTMLDivElement>, listId: string) {
        if (!canEdit || !draggedCardId || saving) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        setDropListId(listId);
    }

    async function handleDrop(e: DragEvent<HTMLDivElement>, listId: string) {
        e.preventDefault();
        const cardId = e.dataTransfer.getData('text/plain');
        const isInternalDrag = draggedCardId === cardId;
        handleDragEnd();

        if (!canEdit || !isInternalDrag || !cardId || saving) return;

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

            setLists((prev) => prev.map((list) => {
                if (list._id === sourceList._id) {
                    return {
                        ...list,
                        cards: list.cards.filter((card) => card._id !== cardId)
                    };
                }
                if (list._id === listId) {
                    return { ...list, cards: [...list.cards, savedCard] };
                }
                return list;
            }));
        } catch (error) {
            setError(getErrorMessage(error, 'Could not move card'));
        } finally {
            setSaving(false);
        }
    }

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
            <header className="px-6 pt-6 pb-4 shrink-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h1 className="font-display text-2xl font-semibold tracking-tight">
                            {board?.name ?? 'Board'}
                        </h1>
                        {board && <p className="mt-1 text-xs font-medium capitalize text-pine">{board.role}{board.role === 'viewer' ? ' · Read only' : ''}</p>}
                        {filtersActive && (
                            <p className="mt-1 text-xs text-ink/50">
                                {visibleCount} matching cards
                            </p>
                        )}
                    </div>

                    <div className=" font-display text-base font-bold flex flex-wrap items-center gap-2">
                    {board && (
                        <button type="button" onClick={() => setSummaryOpen(true)} className="rounded-lg bg-pine text-white hover:bg-pine-deep px-4 py-2 text-sm font-semibold">AI summary</button>
                    )}
                    {isOwner && (
                        <button type="button" onClick={() => setMembersOpen(true)} className="rounded-lg border border-line bg-paper-card hover:border-pine px-4 py-2 text-sm font-medium">Members</button>
                    )}
                    {isOwner && (
    <button
        type="button"
        onClick={handleDeleteBoard}
        disabled={saving}
        className="rounded-lg border border-clay/30 bg-paper-card px-4 py-2 text-sm font-display font-semibold text-clay hover:bg-clay/10 transition-colors disabled:opacity-50"
    >
        Delete board
    </button>
)}
                    <div className="relative" onKeyDown={(e) => {
                        if (e.key === 'Escape') setFilterOpen(false);
                    }}>
                        <button
                            type="button"
                            aria-expanded={filterOpen}
                            onClick={() => setFilterOpen((open) => !open)}
                            className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${filtersActive
                                ? 'bg-pine border-pine text-white'
                                : 'bg-paper-card border-line hover:border-pine'}`}
                        >
                            Filter cards{filtersActive ? ' •' : ''}
                        </button>

                        {filterOpen && (
                            <div className="absolute right-0 top-full mt-2 z-30 w-64 max-w-[80vw] rounded-xl border border-line bg-paper-card p-4 shadow-xl space-y-4">
                                <div>
                                    <label htmlFor="card-search" className="block mb-1 text-xs font-medium">Search cards</label>
                                    <input
                                        id="card-search"
                                        autoFocus
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Search by title or description"
                                        className="w-full border border-line rounded-md bg-paper p-2 text-sm outline-none focus:border-pine"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="label-filter" className="block mb-1 text-xs font-medium">Label</label>
                                    <select
                                        id="label-filter"
                                        value={labelFilter}
                                        onChange={(e) => setLabelFilter(e.target.value as LabelId | '')}
                                        className="w-full border border-line rounded-md bg-paper p-2 text-sm"
                                    >
                                        <option value="">All labels</option>
                                        {(Object.keys(LABELS) as LabelId[]).map((id) => (
                                            <option key={id} value={id}>{LABELS[id].name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label htmlFor="due-filter" className="block mb-1 text-xs font-medium">Due date</label>
                                    <select
                                        id="due-filter"
                                        value={dueFilter}
                                        onChange={(e) => setDueFilter(e.target.value)}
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
                                    <button type="button" onClick={clearFilters} className="text-sm text-clay hover:underline">
                                        Clear filters
                                    </button>
                                    <button type="button" onClick={() => setFilterOpen(false)} className="bg-pine text-white rounded-md px-3 py-1.5 text-sm">
                                        Done
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                    </div>
                </div>
                {error && <p role="alert" className="mt-2 text-sm text-clay">{error}</p>}
            </header>

            {loading ? <p className="px-6 text-ink/50 text-sm">Loading board...</p> : board && (
                <div className="flex-1 overflow-x-auto overflow-y-hidden px-6 pb-6">
                    <div className="flex gap-4 items-start min-w-max h-full">
                        {lists.map((list) => (
                            <div
                                key={list._id}
                                onDragOver={(e) => handleDragOver(e, list._id)}
                                onDragLeave={(e) => {
                                    if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) {
                                        setDropListId((current) => current === list._id ? null : current);
                                    }
                                }}
                                onDrop={(e) => { void handleDrop(e, list._id); }}
                                className={`w-72 shrink-0 flex flex-col rounded-lg max-h-full min-h-[130px] transition-colors ${dropListId === list._id
                                    ? 'bg-pine/10 ring-2 ring-pine'
                                    : 'bg-[#efe9db]'}`}
                            >
                                <div className="px-3 pt-3 pb-2 flex justify-between items-center gap-2">
                                    <h3 className="font-semibold text-sm truncate">
                                        {list.name}
                                        <span className="ml-2 font-normal text-ink/40">
                                            {list.cards.filter(matchesFilter).length}
                                        </span>
                                    </h3>
                                    {canEdit && <button type="button" onClick={() => handleDeleteList(list._id)} disabled={saving} className="text-xs text-clay hover:underline">Delete</button>}
                                </div>

                                <div className="px-3 pb-2 space-y-2 overflow-y-auto min-h-0">
                                    {list.cards.filter(matchesFilter).map((card) => (
                                        <button
                                            type="button"
                                            className={`w-full text-left bg-paper-card rounded-md px-3 py-2.5 shadow-[0_1px_3px_#0000001a] hover:ring-1 hover:ring-pine/30 text-sm ${canEdit ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'} ${draggedCardId === card._id ? 'opacity-50' : ''}`}
                                            key={card._id}
                                            draggable={canEdit && !saving}
                                            onDragStart={(e) => handleDragStart(e, card._id)}
                                            onDragEnd={handleDragEnd}
                                            onClick={() => { if (!saving) setSelectedCard(card); }}
                                        >
                                           <span className="flex flex-wrap gap-1.5 mb-2">
    {(card.labels ?? []).map((id) => (
        <span
            key={id}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold bg-paper"
        >
            <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: LABELS[id].color }}
            />
            {LABELS[id].name}
        </span>
    ))}
</span>
                                            {card.title}
                                            {card.dueDate && <span className="block text-xs text-ink/50 mt-1">{card.dueDate.slice(0, 10)}</span>}
                                        </button>
                                    ))}
                                </div>
                                {canEdit && <form className="p-3 pt-1 flex flex-col gap-2" onSubmit={(e) => handleCreateCard(e, list._id)}>
                                    <input value={cardTitles[list._id] ?? ''} onChange={(e) => setCardTitles((prev) => ({ ...prev, [list._id]: e.target.value }))} placeholder="Card title" aria-label={`New card in ${list.name}`} className="w-full bg-paper-card border border-line rounded-md px-3 py-2 text-sm outline-none focus:border-pine" />
                                    <button type="submit" disabled={saving || !cardTitles[list._id]?.trim()} className="text-sm text-pine text-left disabled:opacity-50 hover:underline">+ Add card</button>
                                </form>}
                            </div>
                        ))}

                        {canEdit && <form onSubmit={handleCreateList} className="w-72 shrink-0 bg-[#efe9db] rounded-lg p-3 space-y-2">
                            <input value={newListName} onChange={(e) => setNewListName(e.target.value)} placeholder="List name" aria-label="New list name" className="w-full bg-paper-card rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-pine" />
                            <button type="submit" disabled={saving || !newListName.trim()} className="w-full bg-pine text-white rounded-md px-3 py-2 text-sm disabled:opacity-50 hover:bg-pine-deep">+ Add list</button>
                        </form>}
                    </div>
                </div>
            )}

            {summaryOpen && <AISummaryModal boardId={boardId} onClose={() => setSummaryOpen(false)} />}
            {membersOpen && isOwner && <MembersModal boardId={boardId} onClose={() => setMembersOpen(false)} />}

            {selectedCard && (
                <CardModal key={selectedCard._id} readOnly={!canEdit} card={selectedCard} lists={lists} onClose={() => setSelectedCard(null)} onSaved={() => { void handleCardSaved(); }} />
            )}
        </div>
    );
}
