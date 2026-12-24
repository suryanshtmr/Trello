import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar.tsx';

export function Layout({ children }: { children: ReactNode }) {
    return (
        <div className="flex h-screen overflow-hidden bg-paper">

            <Sidebar />

            <main className="flex-1 min-w-0 overflow-y-auto">
                {children}
            </main>

        </div>
    );
}