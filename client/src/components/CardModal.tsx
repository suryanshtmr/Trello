import { api, getErrorMessage } from '../api/axios';
import { useState } from 'react';
import type { CardType, ListType } from '../types.ts';
import { LABELS } from '../constants.ts';
import type { LabelId } from '../constants.ts';

interface Props {
    card: CardType;
    readOnly?: boolean;
    lists: ListType[];
    onClose: () => void;
    onSaved: () => void;
}

export function CardModal({ card, lists, onClose, onSaved, readOnly = false }: Props) {
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [title, setTitle] = useState(card.title);

    const [description, setDescription] = useState(card.description);

    const [dueDate, setDueDate] = useState(
        card.dueDate?.slice(0, 10) ?? ""
    );

    const [labels, setLabels] = useState<LabelId[]>(
        card.labels ?? []
    );

    const currentList = lists.find((l) =>
        l.cards.some((c) => c._id === card._id)
    );

    const [listId, setListId] = useState(currentList?._id ?? '');

    function toggleLabel(id: LabelId) {
        if (readOnly) return;
        setLabels((current) =>
            current.includes(id)
                ? current.filter((l) => l !== id)
                : [...current, id]
        );
    }

    async function handleSave() {
        const payload: Record<string, unknown> = {
            title,
            description,
            dueDate: dueDate || null,
            labels
        };

        if (listId !== currentList?._id) {
            const destList = lists.find((l) => l._id === listId);

            payload.listId = listId;
            payload.order = destList ? destList.cards.length : 0;
        }

        if (readOnly || !title.trim() || saving) return;
        setSaving(true);
        setError('');
        try {
            await api.patch(`/cards/${card._id}`, payload);
            onSaved();
        } catch (error) {
            setError(getErrorMessage(error, 'Could not save card'));
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete() {
        if (readOnly || saving || !confirm('Delete this card?')) return;
        setSaving(true);
        setError('');
        try {
            await api.delete(`/cards/${card._id}`);
            onSaved();
        } catch (error) {
            setError(getErrorMessage(error, 'Could not delete card'));
        } finally {
            setSaving(false);
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-sm p-4"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div role="dialog" aria-modal="true" aria-label={readOnly ? 'View card' : 'Edit card'} className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-paper-card border border-line shadow-2xl">

                {/* Modal Header */}

                <div className="flex items-center gap-4 px-6 py-5 border-b border-line">

                    <input
                        value={title}
                        readOnly={readOnly}
                        onChange={(e) => setTitle(e.target.value)}
                        className="flex-1 min-w-0 bg-transparent font-display text-xl font-semibold text-ink outline-none rounded-md px-2 py-1 focus:ring-2 focus:ring-pine/30"
                        placeholder="Card title"
                    />

                    <button
                        onClick={onClose}
                        className="w-8 h-8 shrink-0 flex items-center justify-center rounded-md text-ink/50 hover:bg-paper hover:text-ink transition-colors text-xl"
                        aria-label="Close modal"
                    >
                        ×
                    </button>

                </div>

                {/* Modal Body */}

                <div className="px-6 py-5 space-y-5">
                    {error && <p role="alert" className="text-clay text-sm">{error}</p>}

                    {/* List */}

                    <div>
                        <p className="text-sm font-semibold text-ink mb-2">
                            List
                        </p>

                        <select
                            value={listId}
                            disabled={readOnly || saving}
                            onChange={(e) => setListId(e.target.value)}
                            className="w-full rounded-md border border-line bg-paper px-3 py-2.5 text-sm text-ink outline-none focus:ring-2 focus:ring-pine/30"
                        >
                            {lists.map((l) => (
                                <option key={l._id} value={l._id}>
                                    {l.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Labels */}

                    <div>
                        <p className="text-sm font-semibold text-ink mb-2">
                            Labels
                        </p>

                        <div className="flex flex-wrap gap-2">
                            {(Object.keys(LABELS) as LabelId[]).map((id) => {
                                const active = labels.includes(id);

                                return (
                                    <button
                                        key={id}
                                        type="button"
                                        aria-pressed={active}
                                        disabled={readOnly || saving}
                                        onClick={() => toggleLabel(id)}
                                        className={`rounded-md px-3 py-1.5 text-xs font-medium border transition-all ${
                                            active
                                                ? 'bg-pine text-white border-pine'
                                                : 'bg-paper text-ink/70 border-line hover:border-pine'
                                        }`}
                                    >
                                        <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: LABELS[id].color }} />
                                        {LABELS[id].name}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Description */}

                    <div>
                        <p className="text-sm font-semibold text-ink mb-2">
                            Description
                        </p>

                        <textarea
                            rows={4}
                            value={description}
                            readOnly={readOnly}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Add a detailed description..."
                            className="w-full resize-y rounded-md border border-line bg-paper px-3 py-3 text-sm text-ink placeholder:text-ink/35 outline-none focus:ring-2 focus:ring-pine/30"
                        />
                    </div>

                    {/* Due Date */}

                    <div>
                        <p className="text-sm font-semibold text-ink mb-2">
                            Due Date
                        </p>

                        <input
                            type="date"
                            value={dueDate}
                            readOnly={readOnly}
                            onChange={(e) => setDueDate(e.target.value)}
                            className="w-full rounded-md border border-line bg-paper px-3 py-2.5 text-sm text-ink outline-none focus:ring-2 focus:ring-pine/30"
                        />
                    </div>

                </div>

                {/* Modal Footer */}

                <div className="flex items-center justify-between px-6 py-4 border-t border-line bg-paper/50">

                    {!readOnly && <button
                        onClick={handleDelete}
                        disabled={saving}
                        className="rounded-md px-4 py-2 text-sm font-medium text-clay hover:bg-clay/10 transition-colors"
                    >
                        Delete card
                    </button>}

                    <div className="flex items-center gap-2">

                        <button
                            onClick={onClose}
                            className="rounded-md px-4 py-2 text-sm font-medium text-ink/70 hover:bg-line transition-colors"
                        >
                            {readOnly ? 'Close' : 'Cancel'}
                        </button>

                        {!readOnly && <button
                            onClick={handleSave}
                            disabled={saving || !title.trim()}
                            className="rounded-md bg-pine px-5 py-2 text-sm font-medium text-white hover:bg-pine-deep transition-colors shadow-sm"
                        >
                            Save changes
                        </button>}

                    </div>

                </div>

            </div>
        </div>
    );
}