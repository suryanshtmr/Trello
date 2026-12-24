import { useEffect, useState, type FormEvent } from 'react';
import { api, getErrorMessage } from '../api/axios.ts';
import type { BoardMember, MemberRole } from '../types.ts';

export function MembersModal({ boardId, onClose }: { boardId: string; onClose: () => void }) {
    const [members, setMembers] = useState<BoardMember[]>([]);
    const [email, setEmail] = useState('');
    const [role, setRole] = useState<MemberRole>('editor');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const url = `/boards/${boardId}/members`;

    useEffect(() => {
        let active = true;
        api.get<BoardMember[]>(url).then(({ data }) => {
            if (active) setMembers(data);
        }).catch((error) => {
            if (active) setError(getErrorMessage(error, 'Could not load members'));
        }).finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [url]);

    async function addMember(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (saving || !email.trim()) return;
        setSaving(true);
        setError('');
        try {
            const { data } = await api.post<BoardMember>(url, { email: email.trim(), role });
            setMembers((prev) => [...prev, data]);
            setEmail('');
        } catch (error) { setError(getErrorMessage(error, 'Could not add member')); }
        finally { setSaving(false); }
    }

    async function updateRole(userId: string, role: MemberRole) {
        if (saving) return;
        setSaving(true);
        setError('');
        try {
            await api.patch(`${url}/${userId}`, { role });
            setMembers((prev) => prev.map((member) => member.userId === userId ? { ...member, role } : member));
        } catch (error) { setError(getErrorMessage(error, 'Could not change role')); }
        finally { setSaving(false); }
    }
    //delete-button-//


    

    async function removeMember(userId: string) {
        if (saving || !confirm('Remove this member from the board?')) return;
        setSaving(true);
        setError('');
        try {
            await api.delete(`${url}/${userId}`);
            setMembers((prev) => prev.filter((member) => member.userId !== userId));
        } catch (error) { setError(getErrorMessage(error, 'Could not remove member')); }
        finally { setSaving(false); }
    }

    return (
        <div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <section role="dialog" aria-modal="true" aria-label="Manage members" className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-line bg-paper-card shadow-2xl p-6">
                <header className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-2xl font-semibold">Board members</h2>
                    <button type="button" onClick={onClose} aria-label="Close" className="text-xl px-2 text-ink/50 hover:text-ink">×</button>
                </header>
                <div className="flex justify-between items-center rounded-lg bg-paper p-3 mb-5">
                    <span className="text-sm font-medium">You</span>
                    <span className="text-xs font-semibold text-pine">Owner</span>
                </div>
                {error && <p role="alert" className="bg-clay/10 text-clay text-sm rounded-md p-3 mb-4">{error}</p>}
                <form onSubmit={addMember} className="space-y-3 mb-5">
                    <label htmlFor="member-email" className="block text-sm font-medium">Add an existing registered account</label>
                    <div className="flex flex-wrap gap-2">
                        <input id="member-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="flex-1 min-w-[160px] rounded-md border border-line bg-paper px-3 py-2 text-sm focus:outline-none focus:border-pine" />
                        <select aria-label="New member role" value={role} onChange={(e) => setRole(e.target.value as MemberRole)} className="border border-line bg-paper rounded-md px-2 py-2 text-sm">
                            <option value="editor">Editor</option>
                            <option value="viewer">Viewer</option>
                        </select>
                        <button disabled={saving || loading} className="bg-pine text-white rounded-md px-4 py-2 text-sm font-semibold disabled:opacity-50">Add</button>
                    </div>
                    <p className="text-xs text-ink/50">Editors can change cards and lists. Viewers can only read the board and generate summaries.</p>
                </form>
                <div className="border-t border-line pt-4 space-y-3">
                    {loading && <p className="text-sm text-ink/50">Loading members...</p>}
                    {!loading && members.length === 0 && <p className="text-sm text-ink/50">No additional members.</p>}
                    {members.map((member) => (
                        <div key={member.userId} className="flex flex-wrap items-center gap-3 border-b border-line pb-3">
                            <div className="flex-1 min-w-[130px]">
                                <p className="text-sm font-semibold truncate">{member.username}</p>
                                <p className="text-xs text-ink/50 truncate">{member.email}</p>
                            </div>
                            <select aria-label={`Role for ${member.username}`} disabled={saving} value={member.role} onChange={(e) => { void updateRole(member.userId, e.target.value as MemberRole); }} className="rounded-md border border-line px-2 py-1.5 bg-paper text-sm">
                                <option value="editor">Editor</option>
                                <option value="viewer">Viewer</option>
                            </select>
                            <button type="button" disabled={saving} onClick={() => { void removeMember(member.userId); }} className="text-sm text-clay hover:underline disabled:opacity-50">Remove</button>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}
