import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, getErrorMessage } from '../api/axios.ts';
import { useAuth, type AuthUser } from '../context/authContext';

export function AuthScreen({ mode }: { mode: 'login' | 'signup' }) {

    const isSignup = mode === 'signup';

    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const { login } = useAuth();
    const navigate = useNavigate();

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            if (isSignup) {
                await api.post('/auth/signup', {
                    username,
                    email,
                    password
                });
            }

            const response = await api.post<{
                token: string;
                user: AuthUser;
            }>('/auth/login', {
                email,
                password
            });

            login(response.data.user, response.data.token);
            navigate('/boards');

        } catch (error) {
            setError(
                getErrorMessage(
                    error,
                    isSignup ? 'Signup failed' : 'Login failed'
                )
            );
        } finally {
            setLoading(false);
        }
    }

    const inputClass = `
        w-full rounded-lg border border-line bg-paper
        px-4 py-3 text-sm outline-none
        focus:border-pine focus:ring-2 focus:ring-pine/10
        transition-all placeholder:text-ink/40
    `;

    return (
        <main className="
            grid w-full min-h-[100dvh]
            bg-paper text-ink
            lg:grid-cols-2
        ">

            {/* LEFT PANEL */}

            <section className="
                bg-ink text-paper
                px-6 py-5 lg:px-10 xl:px-12
                flex flex-col min-w-0
            
            ">

                <div className="w-full max-w-2xl mx-auto my-auto">

                    {/* Branding */}

                    <div className="flex items-center gap-3 mb-6">

                        <div className="w-11 h-11 rounded-xl bg-mustard flex items-center justify-center gap-1">
                            <div className="w-2 h-5 bg-ink rounded-sm" />
                            <div className="w-2 h-3 bg-ink rounded-sm" />
                            <div className="w-2 h-4 bg-ink rounded-sm" />
                        </div>

                        <span className="font-display font-bold text-3xl">
                            BoardWalk
                        </span>

                    </div>

                    {/* Heading */}

                    <h1 className="
                        font-display text-3xl xl:text-4xl
                        font-bold leading-tight
                    ">
                        Great work starts

                        <span className="block text-mustard">
                            with a clear plan.
                        </span>
                    </h1>

                    <p className="
                        text-paper/60 text-sm
                        leading-relaxed mt-3 max-w-md
                    ">
                        Organize your projects, collaborate with your
                        team and turn ideas into progress.
                    </p>

                    {/* Kanban Preview */}

                    <div
                        aria-hidden="true"
                        className="
                            hidden lg:block mt-6
                            bg-ink-soft border border-white/10
                            rounded-2xl p-4
                        "
                    >

                        <div className="flex justify-between items-center mb-4">

                            <h2 className="font-display text-lg font-semibold">
                                Project workspace
                            </h2>

                            <span className="text-xs text-paper/50">
                                3 lists
                            </span>

                        </div>

                        <div className="grid grid-cols-3 gap-3">

                            {[
                                {
                                    name: 'To do',
                                    color: 'bg-mustard',
                                    cards: [
                                        'Design research',
                                        'Plan features'
                                    ]
                                },
                                {
                                    name: 'In progress',
                                    color: 'bg-slate-blue',
                                    cards: [
                                        'Build dashboard',
                                        'API integration'
                                    ]
                                },
                                {
                                    name: 'Done',
                                    color: 'bg-pine',
                                    cards: [
                                        'Project setup',
                                        'Authentication'
                                    ]
                                }
                            ].map((list) => (

                                <div
                                    key={list.name}
                                    className="bg-ink/60 rounded-xl p-3 min-w-0"
                                >

                                    <div className="flex items-center gap-2 mb-3">

                                        <span
                                            className={`w-2 h-2 rounded-full shrink-0 ${list.color}`}
                                        />

                                        <h3 className="text-xs font-semibold">
                                            {list.name}
                                        </h3>

                                    </div>

                                    {list.cards.map((card) => (

                                        <div
                                            key={card}
                                            className="
                                                bg-paper-card text-ink
                                                rounded-lg p-2.5 mb-2
                                                shadow-sm
                                            "
                                        >

                                            <div
                                                className={`h-1.5 w-8 rounded-full mb-2 ${list.color}`}
                                            />

                                            <p className="text-xs font-medium break-words">
                                                {card}
                                            </p>

                                        </div>

                                    ))}

                                </div>

                            ))}

                        </div>

                    </div>

                    {/* AI and RBAC Features */}

                    <div className="hidden lg:grid grid-cols-2 gap-5 mt-5">

                        <div>

                            <h3 className="
                                font-display text-lg
                                font-semibold text-mustard
                            ">
                                AI summaries
                            </h3>

                            <p className="text-xs text-paper/60 mt-1 leading-relaxed">
                                Understand project progress, risks
                                and suggested next steps.
                            </p>

                        </div>

                        <div>

                            <h3 className="
                                font-display text-lg
                                font-semibold text-mustard
                            ">
                                Team collaboration
                            </h3>

                            <p className="text-xs text-paper/60 mt-1 leading-relaxed">
                                Manage board permissions with
                                role-based access.
                            </p>

                        </div>

                    </div>

                    {/* GitHub Link */}

                    <div className="hidden lg:block border-t border-white/10 mt-6 pt-3">

                        <a
                            href="https://github.com/suryanshtmr/Trello"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="
                                text-xs text-paper/50
                                hover:text-mustard transition-colors
                            "
                        >
                            View project on GitHub ↗
                        </a>

                    </div>

                </div>

            </section>

            {/* RIGHT PANEL */}

            <section className="
                bg-paper-card px-6 py-8
                sm:px-10 lg:px-16
                flex flex-col min-w-0
                
            ">

                <form
                    onSubmit={handleSubmit}
                    className="w-full max-w-md mx-auto my-auto"
                >

                    <h2 className="
                        font-display text-3xl xl:text-4xl
                        font-bold tracking-tight
                    ">
                        {isSignup
                            ? 'Create your account'
                            : 'Welcome back'}
                    </h2>

                    <p className="text-sm text-ink/50 mt-3 mb-6">

                        {isSignup
                            ? 'Start organizing your work today.'
                            : 'Sign in to access your workspace.'}

                    </p>

                    {/* Error Message */}

                    {error && (

                        <p
                            role="alert"
                            className="
                                bg-clay/10 text-clay text-sm
                                rounded-lg p-3 mb-4
                            "
                        >
                            {error}
                        </p>

                    )}

                    {/* Username - Signup Only */}

                    {isSignup && (

                        <div className="mb-4">

                            <label
                                htmlFor="username"
                                className="block text-sm font-medium mb-2"
                            >
                                Username
                            </label>

                            <input
                                id="username"
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Enter your username"
                                autoComplete="username"
                                required
                                className={inputClass}
                            />

                        </div>

                    )}

                    {/* Email */}

                    <div className="mb-4">

                        <label
                            htmlFor="email"
                            className="block text-sm font-medium mb-2"
                        >
                            Email address
                        </label>

                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            autoComplete="email"
                            required
                            className={inputClass}
                        />

                    </div>

                    {/* Password */}

                    <div className="mb-6">

                        <label
                            htmlFor="password"
                            className="block text-sm font-medium mb-2"
                        >
                            Password
                        </label>

                        <div className="relative">

                            <input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter your password"
                                autoComplete={
                                    isSignup
                                        ? 'new-password'
                                        : 'current-password'
                                }
                                required
                                className={`${inputClass} pr-16`}
                            />

                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="
                                    absolute right-4 top-1/2
                                    -translate-y-1/2
                                    text-xs font-semibold text-pine
                                "
                            >
                                {showPassword ? 'Hide' : 'Show'}
                            </button>

                        </div>

                    </div>

                    {/* Submit Button */}

                    <button
                        type="submit"
                        disabled={loading}
                        className="
                            w-full bg-pine hover:bg-pine-deep
                            text-paper rounded-xl py-3.5
                            font-display font-bold text-lg
                            transition-colors disabled:opacity-60
                        "
                    >

                        {loading
                            ? 'Please wait...'
                            : isSignup
                                ? 'Create account'
                                : 'Sign in'}

                    </button>

                    {/* Navigation */}

                    <div className="border-t border-line mt-6 pt-5 text-center">

                        <p className="text-sm text-ink/50">

                            {isSignup
                                ? 'Already have an account? '
                                : "Don't have an account? "}

                            <Link
                                to={isSignup ? '/login' : '/signup'}
                                className="text-pine font-semibold hover:underline"
                            >

                                {isSignup ? 'Sign in' : 'Sign up'}

                            </Link>

                        </p>

                    </div>

                </form>

            </section>

        </main>
    );
}

export function LoginPage() {
    return <AuthScreen mode="login" />;
}