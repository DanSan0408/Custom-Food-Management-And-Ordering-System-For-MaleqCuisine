import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const navigate = useNavigate();
    const { setSession } = useAuth();

    const handleLogin = async (e) => {
        e.preventDefault();
        setErrorMessage('');
        setLoading(true);

        try {
            const response = await axios.post(`${API_BASE}/api/auth/login`, { email, password });
            const { accessToken, role, permissions = [], fullName = '', user } = response.data;
            const resolvedFullName = fullName || user?.fullName || user?.full_name || '';
            const resolvedPermissions = Array.isArray(permissions)
                ? permissions
                : Array.isArray(user?.permissions)
                  ? user.permissions
                  : [];

            localStorage.setItem('accessToken', accessToken);
            localStorage.setItem('token', accessToken);
            localStorage.setItem('role', role);
            localStorage.setItem('permissions', JSON.stringify(resolvedPermissions));
            if (resolvedFullName) {
                localStorage.setItem('fullName', resolvedFullName);
            }

            setSession({
                accessToken,
                id: user?.id ?? response.data?.id ?? null,
                email: user?.email ?? email,
                fullName: resolvedFullName,
                role,
                groups: user?.groups ?? response.data?.groups ?? [],
                permissions: resolvedPermissions,
            });

            if (role === 'superadmin') {
                navigate('/superadmin/dashboard');
            } else if (role === 'admin' || role === 'staff') {
                navigate('/admin/dashboard');
            } else if (role === 'customer') {
                navigate('/customer/dashboard');
            } else {
                setErrorMessage('Unrecognized account role. Please contact support.');
            }
        } catch (error) {
            if (!error.response) {
                setErrorMessage(`Cannot reach backend API (${API_BASE}). Restart 'make dev' and try again.`);
            } else {
                setErrorMessage(
                    error.response?.data?.message ||
                    (error.response.status === 401
                        ? 'Invalid email or password. Please try again.'
                        : `Sign-in failed (HTTP ${error.response.status}). Ensure backend is running on ${API_BASE}.`)
                );
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen bg-[var(--ground)] text-[var(--text)] flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                {/* Brand Header */}
                <div className="mb-6 flex items-center justify-between">
                    <Link to="/customer/dashboard" className="logo" style={{ textDecoration: 'none' }}>
                        <i>
                            <svg className="ic" style={{ fill: 'currentColor', stroke: 'none' }} viewBox="0 0 24 24">
                                <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
                            </svg>
                        </i>
                        <span>Maleq Cuisine</span>
                    </Link>
                    <Link to="/customer/dashboard" className="btn outline sm">
                        ← Menu
                    </Link>
                </div>

                {/* Login Card */}
                <section className="card p-8 bg-white shadow-sm space-y-6">
                    <div>
                        <span className="tag tm mb-2">Account access</span>
                        <h1 style={{ fontSize: '26px' }}>Sign in</h1>
                        <p className="muted text-sm mt-1">
                            Access your meal history or staff management tools.
                        </p>
                    </div>

                    {errorMessage && (
                        <div className="card p-3.5 border border-[var(--late)] bg-[#FCE4E1] text-[var(--late)] text-xs font-medium">
                            {errorMessage}
                        </div>
                    )}

                    <form onSubmit={handleLogin} className="space-y-4">
                        <div className="fld mb-0">
                            <label className="label" htmlFor="login-email">Email address</label>
                            <input
                                id="login-email"
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                autoComplete="email"
                            />
                        </div>

                        <div className="fld mb-0">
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
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs muted hover:text-[var(--ink)]"
                                >
                                    {showPassword ? 'Hide' : 'Show'}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="btn accent lg w-full mt-2"
                        >
                            {loading ? 'Signing in...' : 'Sign in'}
                        </button>
                    </form>

                    <div className="pt-4 border-t border-[var(--rule)] flex items-center justify-between text-xs">
                        <span className="muted">Don't have an account?</span>
                        <Link to="/register" className="font-semibold text-[var(--accent)] hover:underline">
                            Register now →
                        </Link>
                    </div>
                </section>
            </div>
        </main>
    );
}
