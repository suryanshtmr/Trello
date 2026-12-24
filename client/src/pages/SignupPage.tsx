import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, getErrorMessage } from '../api/axios.ts';
import { useAuth, type AuthUser } from '../context/authContext';

export function SignupPage() {
    const [email, setEmail] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const { login } = useAuth();
    const navigate = useNavigate();

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            await api.post('/auth/signup', {
                username,
                email,
                password
            });

            const loginResponse = await api.post<{
                token: string;
                user: AuthUser;
            }>('/auth/login', {
                email,
                password
            });

            login(loginResponse.data.user, loginResponse.data.token);
            navigate('/boards');

        } catch (error) {
            setError(getErrorMessage(error, 'Signup failed'));
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-paper px-4 py-10">

            <div className="w-full max-w-md">

                <div className="flex items-center justify-center gap-3 mb-8">
                    <div className="w-11 h-11 rounded-xl bg-mustard flex items-center justify-center gap-1.5">
                        <div className="w-2.5 h-6 rounded-sm bg-ink" />
                        <div className="w-2.5 h-4 rounded-sm bg-ink self-start mt-2.5" />
                    </div>

                    <span className="font-display text-3xl font-bold text-ink">
                        Workspace
                    </span>
                </div>

                <div className="bg-paper-card border border-line rounded-2xl shadow-lg p-8">

                    <h1 className="font-display text-3xl font-semibold tracking-tight mb-2">
                        Create your account
                    </h1>

                    <p className="text-sm text-ink/50 mb-8">
                        Organize your projects and get things done.
                    </p>

                    <form onSubmit={handleSubmit} className="space-y-5">

                        {error && (
                            <p role="alert" className="rounded-lg border border-clay/20 bg-clay/10 text-clay p-3 text-sm">
                                {error}
                            </p>
                        )}

                        <div>
                            <label htmlFor="username" className="block text-sm font-medium mb-2">
                                Username
                            </label>

                            <input
                                id="username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                type="text"
                                autoComplete="username"
                                required
                                placeholder="Enter your username"
                                className="w-full bg-paper border border-line rounded-lg px-4 py-3 text-sm outline-none focus:border-pine focus:ring-2 focus:ring-pine/20 transition-all"
                            />
                        </div>

                        <div>
                            <label htmlFor="email" className="block text-sm font-medium mb-2">
                                Email address
                            </label>

                            <input
                                id="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                type="email"
                                autoComplete="email"
                                required
                                placeholder="you@example.com"
                                className="w-full bg-paper border border-line rounded-lg px-4 py-3 text-sm outline-none focus:border-pine focus:ring-2 focus:ring-pine/20 transition-all"
                            />
                        </div>

                        <div>
                            <label htmlFor="password" className="block text-sm font-medium mb-2">
                                Password
                            </label>

                            <input
                                id="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                type="password"
                                autoComplete="new-password"
                                required
                                placeholder="Create a password"
                                className="w-full bg-paper border border-line rounded-lg px-4 py-3 text-sm outline-none focus:border-pine focus:ring-2 focus:ring-pine/20 transition-all"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-pine hover:bg-pine-deep text-white rounded-lg py-3 font-semibold text-sm transition-colors disabled:opacity-50"
                        >
                            {loading ? 'Creating account...' : 'Create account'}
                        </button>

                    </form>

                    <div className="border-t border-line mt-6 pt-6 text-center">
                        <p className="text-sm text-ink/50">
                            Already have an account?{' '}

                            <Link
                                to="/login"
                                className="text-pine font-semibold hover:underline"
                            >
                                Sign in
                            </Link>
                        </p>
                    </div>

                </div>
            </div>
        </div>
    );
}