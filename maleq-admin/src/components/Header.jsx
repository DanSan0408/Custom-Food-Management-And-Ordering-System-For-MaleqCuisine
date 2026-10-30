import { useMemo, useState, useContext } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { OrderContext } from '../context/orderContextValue';

export default function Header({ pageTitle = 'Dashboard' }) {
    const navigate = useNavigate();
    const location = useLocation();
    const { setCurrentStep, cart } = useContext(OrderContext);
    const [avatarOpen, setAvatarOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
    const role = localStorage.getItem('role');
    const isAuthenticated = Boolean(token);

    const cartCount = useMemo(() => {
        return cart ? cart.reduce((sum, item) => sum + item.quantity, 0) : 0;
    }, [cart]);

    const authLabel = useMemo(() => {
        if (role === 'superadmin') return 'Superadmin';
        if (role === 'admin') return 'Admin';
        if (role === 'customer') return 'Customer';
        return 'Guest';
    }, [role]);

    const handleLogout = () => {
        localStorage.clear();
        setAvatarOpen(false);
        setMobileMenuOpen(false);
        navigate('/customer/dashboard');
    };

    return (
        <header className="customer-site-header sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md transition-colors">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4 py-3.5">

                {/* Brand Logo & Name */}
                <div className="flex items-center gap-6">
                    <Link to="/customer/dashboard" className="flex items-center gap-2.5 group">
                        <div className="customer-site-brand-mark w-9 h-9 rounded-xl bg-gradient-to-br from-[#de4f02] to-[#f57600] flex items-center justify-center text-white shadow-sm font-bold text-lg group-hover:scale-105 transition-transform duration-200">
                            M
                        </div>
                        <div>
                            <span className="font-display font-black text-xl tracking-tight text-slate-900 group-hover:text-[#de4f02] transition-colors">
                                Maleq<span className="text-[#de4f02]">.</span>
                            </span>
                            <span className="hidden sm:inline-block ml-1.5 text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/60">
                                Cuisine
                            </span>
                        </div>
                    </Link>

                    {/* Desktop Navigation */}
                    <nav className="hidden md:flex items-center gap-1 pl-4 border-l border-slate-200 text-sm font-bold text-slate-600">
                        <Link
                            to="/customer/dashboard"
                            className={`customer-site-nav-link ${location.pathname === '/customer/dashboard' ? 'is-active' : ''}`}
                        >
                            Home
                        </Link>
                        <Link
                            to="/customer/story"
                            className={`customer-site-nav-link ${location.pathname === '/customer/story' ? 'is-active' : ''}`}
                        >
                            Our story
                        </Link>
                        <Link
                            to="/track-order"
                            className={`customer-site-nav-link ${location.pathname.startsWith('/track-order') ? 'is-active' : ''}`}
                        >
                            Track order
                        </Link>
                    </nav>
                </div>

                {/* Right Action Controls */}
                <div className="flex items-center gap-2.5 sm:gap-3">

                    {/* Live Cart Pill (Visible if items in cart) */}
                    {cartCount > 0 && (
                        <button
                            onClick={() => {
                                setCurrentStep('order');
                                navigate('/customer/order');
                            }}
                            className="btn-base py-2 px-3.5 bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100/80 rounded-2xl flex items-center gap-2 animate-pop"
                            aria-label={`View cart with ${cartCount} items`}
                        >
                            <svg className="w-4 h-4 text-[#de4f02]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                            </svg>
                            <span className="text-xs font-black bg-[#de4f02] text-white px-1.5 py-0.5 rounded-full tabular-num">
                                {cartCount}
                            </span>
                            <span className="hidden sm:inline text-xs font-bold text-amber-900">Cart</span>
                        </button>
                    )}

                    {/* Order Now CTA */}
                    <Link
                        to="/customer/order"
                        onClick={() => setCurrentStep('type')}
                        className="btn-base btn-primary text-xs sm:text-sm py-2 sm:py-2.5 px-3.5 sm:px-5 rounded-2xl"
                    >
                        <span>Start an order</span>
                        <svg className="w-3.5 h-3.5 hidden sm:inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                        </svg>
                    </Link>

                    {/* Authenticated User Menu */}
                    {isAuthenticated ? (
                        <div className="relative">
                            <button
                                onClick={() => setAvatarOpen(!avatarOpen)}
                                className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-colors shadow-sm"
                                aria-expanded={avatarOpen}
                            >
                                <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold uppercase">
                                    {authLabel.charAt(0)}
                                </div>
                                <span className="hidden sm:inline text-xs font-bold text-slate-700">{authLabel}</span>
                                <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform ${avatarOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                                </svg>
                            </button>

                            {avatarOpen && (
                                <div className="absolute right-0 top-12 w-56 rounded-2xl border border-slate-200 bg-white shadow-xl py-2 z-50 animate-fade-in-up">
                                    <div className="px-4 py-2 border-b border-slate-100">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Signed In As</p>
                                        <p className="text-sm font-bold text-slate-900 capitalize">{authLabel} Account</p>
                                    </div>

                                    {(role === 'admin' || role === 'superadmin') && (
                                        <Link
                                            to="/admin/dashboard"
                                            onClick={() => setAvatarOpen(false)}
                                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-orange-50 hover:text-[#de4f02] transition-colors"
                                        >
                                            <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                                            </svg>
                                            Admin Dashboard
                                        </Link>
                                    )}

                                    <Link
                                        to="/customer/orders"
                                        onClick={() => setAvatarOpen(false)}
                                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-orange-50 hover:text-[#de4f02] transition-colors"
                                    >
                                        <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                        </svg>
                                        My Order History
                                    </Link>

                                    <Link
                                        to="/track-order"
                                        onClick={() => setAvatarOpen(false)}
                                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-orange-50 hover:text-[#de4f02] transition-colors"
                                    >
                                        <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                        </svg>
                                        Track Live Order
                                    </Link>

                                    <div className="pt-1 mt-1 border-t border-slate-100">
                                        <button
                                            onClick={handleLogout}
                                            className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50 transition-colors"
                                        >
                                            <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                            </svg>
                                            Sign out
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <Link
                                to="/login"
                                className="btn-base btn-secondary text-xs sm:text-sm py-2 sm:py-2.5 px-3 sm:px-4 rounded-2xl"
                            >
                                Sign in
                            </Link>
                        </div>
                    )}

                    {/* Mobile Menu Toggle Button */}
                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        className="md:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
                        aria-label="Toggle navigation menu"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={mobileMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
                        </svg>
                    </button>
                </div>

            </div>

            {/* Mobile Navigation Drawer */}
            {mobileMenuOpen && (
                <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 animate-fade-in-up">
                    <Link
                        to="/customer/dashboard"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3 py-2 rounded-xl text-sm font-bold text-slate-800 hover:bg-orange-50 hover:text-[#de4f02]"
                    >
                        Menu & Discover
                    </Link>
                    <Link
                        to="/customer/story"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3 py-2 rounded-xl text-sm font-bold text-slate-800 hover:bg-orange-50 hover:text-[#de4f02]"
                    >
                        Our Heritage
                    </Link>
                    <Link
                        to="/track-order"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3 py-2 rounded-xl text-sm font-bold text-slate-800 hover:bg-orange-50 hover:text-[#de4f02]"
                    >
                        Live Tracking
                    </Link>
                    {isAuthenticated && (
                        <Link
                            to="/customer/orders"
                            onClick={() => setMobileMenuOpen(false)}
                            className="block px-3 py-2 rounded-xl text-sm font-bold text-slate-800 hover:bg-orange-50 hover:text-[#de4f02]"
                        >
                            My Orders
                        </Link>
                    )}
                </div>
            )}
        </header>
    );
}
