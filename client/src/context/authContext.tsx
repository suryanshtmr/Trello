import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

export interface AuthUser {
    id: string;
    email: string;
    username: string;
}

interface AuthContextType {
    user: AuthUser | null;
    login: (user: AuthUser, token: string) => void;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function readStoredUser(): AuthUser | null {
    try {
        const raw = localStorage.getItem('user');
        const token = localStorage.getItem('token');
        const user = raw ? JSON.parse(raw) : null;
        // Older versions accidentally stored the JWT as user and vice versa.
        if (user && typeof user.id === 'string' && typeof user.username === 'string' &&
            typeof user.email === 'string' && token && token.split('.').length === 3) {
            return user;
        }
    } catch {
        // A malformed stored session should not crash the app.
    }

    localStorage.removeItem('user');
    localStorage.removeItem('token');
    return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AuthUser | null>(readStoredUser);

    function login(user: AuthUser, token: string) {
        localStorage.setItem('user', JSON.stringify(user));
        localStorage.setItem('token', token);
        setUser(user);
    }

    function logout() {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        setUser(null);
    }

    useEffect(() => {
        window.addEventListener('auth:expired', logout);
        return () => window.removeEventListener('auth:expired', logout);
    }, []);

    return (
        <AuthContext.Provider value={{ user, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within an AuthProvider');
    return context;
}
