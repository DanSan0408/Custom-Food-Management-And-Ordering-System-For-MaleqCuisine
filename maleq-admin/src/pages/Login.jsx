import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setErrorMessage('');
        setLoading(true);

        try {
            const response = await axios.post(`${API_BASE}/api/auth/login`, { email, password });
            const { accessToken, role } = response.data;
            
            localStorage.setItem('accessToken', accessToken);
            localStorage.setItem('token', accessToken);
            localStorage.setItem('role', role);

            if (role === 'superadmin') {
                navigate('/superadmin/dashboard');
            } else if (role === 'admin') {
                navigate('/admin/dashboard');
            } else if (role === 'customer') {
                navigate('/customer/dashboard');
            } else {
                setErrorMessage('Unrecognized account role. Please contact support.');
            }
        } catch (error) {
            setErrorMessage(error.response?.data?.message || 'Invalid email or password. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="flex min-h-screen items-center justify-center overflow-x-clip [background:var(--color-bg-page)] px-4 py-8 text-[var(--color-text-primary)] sm:px-6">
            <div className="w-full max-w-md">
                <div className="mb-5 flex items-center justify-between">
                    <Link to="/customer/dashboard" className="flex items-center gap-2.5 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-700">
                        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--color-brand-primary-hover)] font-display text-xl font-bold text-white">M</span>
                        <span className="font-display text-xl font-bold tracking-tight">Maleq<span className="text-[var(--color-brand-primary-hover)]">.</span><span className="ml-1 text-sm font-semibold text-[var(--color-text-secondary)]">Cuisine</span></span>
                    </Link>
                    <Link to="/customer/dashboard" className="rounded-lg px-2 py-1.5 text-xs font-semibold text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-brand-primary-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700">
                        Back to menu
                    </Link>
                </div>

                <section className="rounded-3xl border border-[var(--color-border-default)] bg-[var(--color-surface-card)] p-6 shadow-xl shadow-slate-900/[0.06] sm:p-9">
                    <div className="mb-7">
                        <p className="mb-2 text-xs font-bold text-[var(--color-text-brand)]">Customer and staff portal</p>
                        <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--color-text-primary)]">Sign in</h1>
                        <p className="mt-2 text-sm leading-6 text-[var(--color-text-secondary)]">
                            Access your orders or restaurant tools.
                        </p>
                    </div>

                    {errorMessage && (
                        <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800" role="alert" aria-live="polite">
                            <svg className="mt-0.5 h-5 w-5 shrink-0 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <div>
                                <p className="font-semibold">Sign in failed</p>
                                <p className="mt-0.5 text-xs leading-5">{errorMessage}</p>
                            </div>
                        </div>
                    )}

                    <form onSubmit={handleLogin} className="space-y-5" aria-busy={loading}>
                        <div>
                            <label className="label" htmlFor="login-email">Email address</label>
                            <input
                                id="login-email"
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                autoComplete="email"
                                className="input"
                            />
                        </div>

                        <div>
                            <label className="label" htmlFor="login-password">Password</label>
                            <div className="relative">
                                <input
                                    id="login-password"
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    autoComplete="current-password"
                                    className="input pr-12"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute inset-y-0 right-0 flex items-center rounded-r-[0.875rem] px-3.5 text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700"
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    aria-pressed={showPassword}
                                >
                                    {showPassword ? (
                                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                                        </svg>
                                    ) : (
                                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                        </svg>
                                    )}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="btn-base btn-primary min-h-12 w-full rounded-xl py-3 text-sm font-bold shadow-md disabled:cursor-not-allowed disabled:opacity-70"
                        >
                            {loading ? (
                                <>
                                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent motion-reduce:animate-none" aria-hidden="true" />
                                    <span>Signing in…</span>
                                </>
                            ) : 'Sign in'}
                        </button>
                    </form>

                    <div className="mt-7 border-t border-[var(--color-border-default)] pt-5 text-center text-sm text-[var(--color-text-secondary)]">
                        <p>New to Maleq Cuisine? <Link to="/register" className="font-semibold text-[var(--color-text-brand)] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700">Create an account</Link></p>
                    </div>
                </section>

                <p className="mt-5 text-center text-xs text-[var(--color-text-muted)]">
                    Just browsing? <Link to="/customer/dashboard" className="font-semibold text-[var(--color-text-secondary)] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700">Continue as guest</Link>
                </p>
            </div>
        </main>
    );
}
