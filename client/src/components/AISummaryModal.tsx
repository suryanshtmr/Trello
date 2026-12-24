import { useState } from 'react';
import { api, getErrorMessage } from '../api/axios.ts';

interface Summary {
    summary: string;
    totalCards: number;
    cardsIncluded: number;
    totalLists: number;
    listsIncluded: number;
    generatedAt: string;
}

export function AISummaryModal({ boardId, onClose }: { boardId: string; onClose: () => void }) {
    const [result, setResult] = useState<Summary | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    async function generate() {
        if (loading) return;
        setLoading(true);
        setError('');
        try {
            const { data } = await api.post<Summary>(`/boards/${boardId}/summary`);
            setResult(data);
        } catch (error) { setError(getErrorMessage(error, 'Could not generate summary')); }
        finally { setLoading(false); }
    }

    return (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <section role="dialog" aria-modal="true" aria-label="AI board summary" className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-line bg-paper-card shadow-2xl p-6">
                <header className="flex justify-between items-center mb-3">
                    <h2 className="font-display text-2xl font-semibold">AI board summary</h2>
                    <button type="button" onClick={onClose} aria-label="Close" className="text-xl px-2 text-ink/50 hover:text-ink">×</button>
                </header>
                <p className="text-sm text-ink/60 mb-4">Generate a summary of progress, potential risks and suggested next steps. This sends selected board titles, descriptions, labels and due dates to Gemini. Do not include confidential card content.</p>
                {error && <p role="alert" className="bg-clay/10 text-clay text-sm rounded-md p-3 mb-4">{error}</p>}
                {result && (
                    <>
                        <div className="grid grid-cols-3 gap-2 mb-4">
                            {[['Lists', result.totalLists], ['Total cards', result.totalCards], ['Analyzed', result.cardsIncluded]].map(([label, value]) => (
                                <div key={label} className="rounded-lg border border-line bg-paper p-3">
                                    <p className="text-xs text-ink/50">{label}</p>
                                    <p className="font-display text-xl font-semibold">{value}</p>
                                </div>
                            ))}
                        </div>
                        {(result.cardsIncluded < result.totalCards || result.listsIncluded < result.totalLists) && <p className="text-xs text-clay mb-3">This is a partial summary of the board.</p>}
                        <div className="whitespace-pre-wrap break-words leading-relaxed text-sm border border-line rounded-lg bg-paper p-4 mb-3">{result.summary}</div>
                        <p className="text-xs text-ink/50 mb-4">Generated {new Date(result.generatedAt).toLocaleString()}. AI recommendations may be inaccurate; verify them against your cards.</p>
                    </>
                )}
                <button type="button" onClick={() => { void generate(); }} disabled={loading} className="w-full bg-pine hover:bg-pine-deep text-white rounded-lg px-4 py-3 text-sm font-semibold disabled:opacity-50">
                    {loading ? 'Generating...' : result ? 'Regenerate summary' : 'Generate summary'}
                </button>
            </section>
        </div>
    );
}
