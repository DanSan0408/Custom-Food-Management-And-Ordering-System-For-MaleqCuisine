import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export default function CustomerRegister() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const navigate = useNavigate();

    const handleRegister = async (e) => {
        e.preventDefault();
        setErrorMessage('');

        if (password.length < 6) {
            setErrorMessage('Password must be at least 6 characters.');
            return;
        }

        if (password !== confirmPassword) {
            setErrorMessage('Passwords do not match.');
            return;
        }

        setLoading(true);

        try {
            const response = await axios.post(`${API_BASE}/api/auth/register`, {
                email,
                password
            });

            const { accessToken, role } = response.data;
            localStorage.setItem('accessToken', accessToken);
            localStorage.setItem('token', accessToken);
            localStorage.setItem('role', role || 'customer');

            navigate('/customer/dashboard');
        } catch (error) {
            setErrorMessage(error.response?.data?.message || 'Registration failed. Please try a different email.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#faf8f5] flex items-center justify-center p-4 sm:p-6 lg:p-8 text-slate-900">
            <div className="w-full max-w-5xl bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[640px]">
                
                {/* Visual Editorial Left Panel */}
                <div className="lg:col-span-5 bg-[#172e24] p-8 sm:p-12 text-white flex flex-col justify-between relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-80 h-80 bg-[#de4f02]/15 rounded-full blur-3xl pointer-events-none" />
                    <div className="absolute bottom-0 left-0 w-80 h-80 bg-[#f59e0b]/10 rounded-full blur-3xl pointer-events-none" />

                    <div className="relative z-10 space-y-6">
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold uppercase tracking-[0.2em] text-[#fed7aa]">
                            <span className="w-2 h-2 rounded-full bg-[#f97316] animate-pulse"></span>
                            Customer Rewards & Orders
                        </div>
                        <h1 className="font-display text-4xl sm:text-5xl font-black tracking-tight leading-[1.08] text-white">
                            Join the Maleq dining community.
                        </h1>
                        <p className="text-slate-300 text-sm leading-relaxed max-w-sm">
                            Create an account to streamline campus deliveries, save your favorite custom remarks, and track real-time kitchen progress.
                        </p>
                    </div>

                    <div className="relative z-10 pt-8 mt-8 border-t border-white/10 space-y-3">
                        <div className="flex items-center gap-3 text-xs font-medium text-slate-300">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-amber-300 text-xs">✓</span>
                            <span>Express checkout with saved delivery addresses</span>
                        </div>
                        <div className="flex items-center gap-3 text-xs font-medium text-slate-300">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-amber-300 text-xs">✓</span>
                            <span>Full order archive & one-tap reorders</span>
                        </div>
                        <div className="flex items-center gap-3 text-xs font-medium text-slate-300">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-amber-300 text-xs">✓</span>
                            <span>Instant receipt downloads & tracking token lookup</span>
                        </div>
                    </div>
                </div>

                {/* Form Right Panel */}
                <div className="lg:col-span-7 p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between mb-8">
                            <button
                                type="button"
                                onClick={() => navigate('/customer/dashboard')}
                                className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-[#de4f02] transition-colors"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                </svg>
                                Back to Home
                            </button>
                            <span className="text-xs text-slate-400 font-medium">New Account</span>
                        </div>

                        <div className="mb-8">
                            <h2 className="font-display text-3xl font-black text-slate-900 tracking-tight">Create your account</h2>
                            <p className="text-sm text-slate-500 mt-1.5 font-medium">
                                Sign up with your email to unlock personalized order tracking and faster checkout.
                            </p>
                        </div>

                        {errorMessage && (
                            <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-3 animate-fade-in-up">
                                <svg className="w-5 h-5 text-red-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                                <div className="flex-1">
                                    <p className="font-semibold text-red-800">Registration Notice</p>
                                    <p className="mt-0.5 text-xs text-red-700">{errorMessage}</p>
                                </div>
                            </div>
                        )}

                        <form onSubmit={handleRegister} className="space-y-4">
                            <div>
                                <label className="label" htmlFor="register-email">Email address</label>
                                <div className="relative">
                                    <input
                                        id="register-email"
                                        type="email"
                                        placeholder="name@example.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                        autoComplete="email"
                                        className="input pl-10"
                                    />
                                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.206" />
                                        </svg>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="label" htmlFor="register-password">Password</label>
                                <div className="relative">
                                    <input
                                        id="register-password"
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="At least 6 characters"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        autoComplete="new-password"
                                        className="input pl-10 pr-10"
                                    />
                                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                        </svg>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    >
                                        {showPassword ? (
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                                            </svg>
                                        ) : (
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="label" htmlFor="register-confirm-password">Confirm password</label>
                                <div className="relative">
                                    <input
                                        id="register-confirm-password"
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="Repeat your password"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        required
                                        autoComplete="new-password"
                                        className="input pl-10"
                                    />
                                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                        </svg>
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="btn-base btn-primary w-full py-3.5 text-base font-bold rounded-2xl shadow-md transition-transform mt-2"
                            >
                                {loading ? (
                                    <>
                                        <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        <span>Creating account...</span>
                                    </>
                                ) : (
                                    <span>Register account</span>
                                )}
                            </button>
                        </form>
                    </div>

                    <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                        <p>
                            Already have an account?{' '}
                            <Link to="/login" className="font-bold text-[#de4f02] hover:underline">
                                Sign in here
                            </Link>
                        </p>
                        <Link to="/customer/dashboard" className="text-slate-400 hover:text-slate-600">
                            Continue as Guest →
                        </Link>
                    </div>
                </div>

            </div>
        </div>
    );
}
