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

function parseSummary(summary: string) {
    const sections: {
        title: string;
        items: string[];
    }[] = [];

    let current: {
        title: string;
        items: string[];
    } | undefined;

    for (const raw of summary.split(/\r?\n/)) {
        const line = raw
            .trim()
            .replace(/^#{1,6}\s*/, '')
            .replace(/\*\*/g, '');

        if (!line) continue;

        const match = line.match(
            /^(Overview|Progress|Risks|Next steps)(?:\s*:\s*(.*))?$/i
        );

        if (match) {
            current = {
                title: match[1],
                items: match[2] ? [match[2]] : []
            };

            sections.push(current);
        } else {
            if (!current) return [];

            current.items.push(
                line.replace(/^[-*•]\s+/, '')
            );
        }
    }

    return sections;
}

const SECTION_STYLES: Record<string, string> = {
    overview: 'bg-paper border-line',
    progress: 'bg-pine/5 border-pine/20',
    risks: 'bg-mustard/10 border-mustard/30',
    'next steps': 'bg-slate-blue/10 border-slate-blue/20'
};

export function AISummaryModal({
    boardId,
    onClose
}: {
    boardId: string;
    onClose: () => void;
}) {

    const [result, setResult] = useState<Summary | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    async function generate() {
        if (loading) return;

        setLoading(true);
        setError('');

        try {
            const { data } = await api.post<Summary>(
                `/boards/${boardId}/summary`
            );

            setResult(data);

        } catch (error) {
            setError(
                getErrorMessage(error, 'Could not generate summary')
            );
        } finally {
            setLoading(false);
        }
    }

    const sections = result
        ? parseSummary(result.summary)
        : [];

    return (
        <div
            className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >

            <section
                role="dialog"
                aria-modal="true"
                aria-label="AI board summary"
                className="
                    w-full max-w-3xl max-h-[90dvh]
                    flex flex-col overflow-hidden
                    rounded-2xl border border-line
                    bg-paper-card shadow-2xl
                "
            >

                {/* Header */}

                <header className="px-6 py-5 border-b border-line shrink-0">

                    <div className="flex items-center justify-between">

                        <h2 className="font-display text-2xl font-bold">
                            AI board summary
                        </h2>

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close"
                            className="text-xl text-ink/50 hover:text-ink"
                        >
                            ×
                        </button>

                    </div>

                    <p className="text-xs text-ink/50 mt-2 leading-relaxed">
                        Selected board content is sent to Gemini.
                        Do not include confidential card content.
                    </p>

                </header>

                {/* Summary Body */}

                <div className="px-6 py-5 overflow-y-auto min-h-0">

                    {error && (
                        <p
                            role="alert"
                            className="bg-clay/10 text-clay text-sm rounded-lg p-3 mb-4"
                        >
                            {error}
                        </p>
                    )}

                    {!result && (
                        <p className="text-sm text-ink/60 leading-relaxed">
                            Generate an overview of your board,
                            track progress, identify risks and
                            discover suggested next steps.
                        </p>
                    )}

                    {result && (
                        <>

                            {/* Statistics */}

                            <div className="grid grid-cols-2 gap-3 mb-5">

                                <div className="rounded-xl border border-line bg-paper p-4">

                                    <p className="text-xs text-ink/50">
                                        Lists
                                    </p>

                                    <p className="font-display text-3xl font-bold mt-1">
                                        {result.totalLists}
                                    </p>

                                </div>

                                <div className="rounded-xl border border-line bg-paper p-4">

                                    <p className="text-xs text-ink/50">
                                        Cards analyzed
                                    </p>

                                    <p className="font-display text-3xl font-bold mt-1">
                                        {result.cardsIncluded}

                                        <span className="text-ink/40 text-xl">
                                            /{result.totalCards}
                                        </span>
                                    </p>

                                </div>

                            </div>

                            {(result.cardsIncluded < result.totalCards ||
                                result.listsIncluded < result.totalLists) && (

                                <p className="text-xs text-clay mb-4">
                                    This is a partial summary of the board.
                                </p>

                            )}

                            {/* Summary Sections */}

                            {sections.length > 0 ? (

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                                    {sections.map((section, index) => (

                                        <div
                                            key={index}
                                            className={`
                                                border rounded-xl p-4
                                                ${SECTION_STYLES[
                                                    section.title.toLowerCase()
                                                ] || 'bg-paper border-line'}
                                            `}
                                        >

                                            <h3 className="font-display text-lg font-bold mb-3">
                                                {section.title}
                                            </h3>

                                            <ul className="list-disc pl-4 space-y-2">

                                                {section.items.map((item, i) => (

                                                    <li
                                                        key={i}
                                                        className="text-sm text-ink/80 leading-relaxed break-words"
                                                    >
                                                        {item}
                                                    </li>

                                                ))}

                                            </ul>

                                        </div>

                                    ))}

                                </div>

                            ) : (

                                <div className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                                    {result.summary}
                                </div>

                            )}

                            <p className="text-xs text-ink/50 mt-5">

                                Generated{' '}
                                {new Date(result.generatedAt).toLocaleString()}.

                                Verify AI insights against your board.

                            </p>

                        </>
                    )}

                </div>

                {/* Footer */}

                <footer className="px-6 py-4 border-t border-line shrink-0">

                    <button
                        type="button"
                        onClick={() => void generate()}
                        disabled={loading}
                        className="
                            w-full bg-pine hover:bg-pine-deep
                            text-white rounded-lg px-4 py-3
                            font-display font-semibold
                            transition-colors disabled:opacity-50
                        "
                    >

                        {loading
                            ? 'Generating insights...'
                            : result
                                ? 'Regenerate summary'
                                : 'Generate summary'}

                    </button>

                </footer>

            </section>

        </div>
    );
}