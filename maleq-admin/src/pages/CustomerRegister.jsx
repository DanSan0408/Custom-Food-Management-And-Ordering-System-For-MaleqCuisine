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

                {/* Register Card */}
                <section className="card p-8 bg-white shadow-sm space-y-6">
                    <div>
                        <span className="tag tm mb-2">Customer account</span>
                        <h1 style={{ fontSize: '26px' }}>Create an account</h1>
                        <p className="muted text-sm mt-1">
                            Save delivery details, view past orders, and track preparation live.
                        </p>
                    </div>

                    {errorMessage && (
                        <div className="card p-3.5 border border-[var(--late)] bg-[#FCE4E1] text-[var(--late)] text-xs font-medium">
                            {errorMessage}
                        </div>
                    )}

                    <form onSubmit={handleRegister} className="space-y-4">
                        <div className="fld mb-0">
                            <label className="label" htmlFor="reg-email">Email address</label>
                            <input
                                id="reg-email"
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                autoComplete="email"
                            />
                        </div>

                        <div className="fld mb-0">
                            <label className="label" htmlFor="reg-password">Password (min. 6 characters)</label>
                            <input
                                id="reg-password"
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Create a password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                autoComplete="new-password"
                            />
                        </div>

                        <div className="fld mb-0">
                            <label className="label" htmlFor="reg-confirm">Confirm password</label>
                            <input
                                id="reg-confirm"
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Repeat your password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                                autoComplete="new-password"
                            />
                        </div>

                        <div className="flex items-center justify-between text-xs muted pt-1">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={showPassword}
                                    onChange={() => setShowPassword(!showPassword)}
                                />
                                <span>Show passwords</span>
                            </label>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="btn accent lg w-full mt-2"
                        >
                            {loading ? 'Creating account...' : 'Create account'}
                        </button>
                    </form>

                    <div className="pt-4 border-t border-[var(--rule)] flex items-center justify-between text-xs">
                        <span className="muted">Already have an account?</span>
                        <Link to="/login" className="font-semibold text-[var(--accent)] hover:underline">
                            Sign in →
                        </Link>
                    </div>
                </section>
            </div>
        </main>
    );
}
