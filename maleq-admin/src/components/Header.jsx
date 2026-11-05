import { useMemo, useState, useContext, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { OrderContext } from '../context/orderContextValue';

export default function Header({ pageTitle = 'Dashboard' }) {
    const navigate = useNavigate();
    const location = useLocation();
    const { setCurrentStep, cart } = useContext(OrderContext);
    const [avatarOpen, setAvatarOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [announcement, setAnnouncement] = useState('Freshly prepared meals · Delivery lunch 11:30–13:00 & evening 14:00–16:00 · Open daily until 10pm');
    const [showAnnouncement, setShowAnnouncement] = useState(true);

    useEffect(() => {
        const fetchConfig = async () => {
            try {
                const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
                const res = await fetch(`${API_BASE}/api/dashboard/config`);
                if (res.ok) {
                    const data = await res.json();
                    if (data.landing?.announcementText) {
                        setAnnouncement(data.landing.announcementText);
                    }
                    if (data.landing?.showAnnouncement !== undefined) {
                        setShowAnnouncement(data.landing.showAnnouncement);
                    }
                }
            } catch (err) {
                // Keep default
            }
        };
        fetchConfig();
    }, []);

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
        <>
            {/* Top Announcement Bar from reference.html */}
            {showAnnouncement && (
                <div className="ann" id="promo">
                    {announcement}
                </div>
            )}

            {/* Main Navigation Bar */}
            <nav className="nav">
                {/* Brand Logo & Name */}
                <div className="flex items-center gap-8">
                    <Link to="/customer/dashboard" className="logo" style={{ textDecoration: 'none' }}>
                        <i>
                            <svg className="ic" style={{ fill: 'currentColor', stroke: 'none' }} viewBox="0 0 24 24">
                                <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
                            </svg>
                        </i>
                        <span id="brand">Maleq Cuisine</span>
                    </Link>

                    {/* Desktop Navigation Links (Preserved original routes) */}
                    <ul className="hidden md:flex">
                        <li>
                            <Link
                                to="/customer/dashboard"
                                className={location.pathname === '/customer/dashboard' ? 'font-semibold text-[var(--ink)]' : ''}
                            >
                                Home
                            </Link>
                        </li>
                        <li>
                            <Link
                                to="/customer/story"
                                className={location.pathname === '/customer/story' ? 'font-semibold text-[var(--ink)]' : ''}
                            >
                                Our story
                            </Link>
                        </li>
                        <li>
                            <Link
                                to="/track-order"
                                className={location.pathname.startsWith('/track-order') ? 'font-semibold text-[var(--ink)]' : ''}
                            >
                                Track order
                            </Link>
                        </li>
                    </ul>
                </div>

                {/* Right Action Controls */}
                <div className="flex items-center gap-3">
                    
                    {/* Live Cart Button (Preserved original feature and flow) */}
                    {cartCount > 0 && (
                        <button
                            type="button"
                            onClick={() => {
                                setCurrentStep('order');
                                navigate('/customer/order');
                            }}
                            className="btn accent"
                            aria-label={`View cart with ${cartCount} items`}
                        >
                            <svg className="ic w-4 h-4" viewBox="0 0 24 24">
                                <path d="M4 9h16l-1 11H5L4 9Z" />
                                <path d="M8 9V6a4 4 0 0 1 8 0v3" />
                            </svg>
                            <span>Cart</span>
                            <span className="w-5 h-5 rounded-full bg-white text-[var(--accent)] font-bold text-xs flex items-center justify-center tabular-num">
                                {cartCount}
                            </span>
                        </button>
                    )}

                    {/* Order Online CTA */}
                    <Link
                        to="/customer/order"
                        onClick={() => setCurrentStep('type')}
                        className="btn primary hidden sm:inline-flex"
                    >
                        Order online
                    </Link>

                    {/* Authenticated Avatar Menu or Sign In Button (Preserved original feature and flow) */}
                    {isAuthenticated ? (
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setAvatarOpen(!avatarOpen)}
                                className="flex items-center gap-2 p-1.5 rounded-lg border border-[var(--rule)] bg-white hover:bg-[var(--ground)] transition-colors"
                                aria-label="Open user menu"
                            >
                                <span className="w-7 h-7 rounded-md bg-[var(--ink)] text-white text-xs font-semibold flex items-center justify-center uppercase">
                                    {authLabel.charAt(0)}
                                </span>
                                <span className="text-xs font-medium text-[var(--ink)] pr-1 hidden sm:inline">
                                    {authLabel}
                                </span>
                            </button>

                            {avatarOpen && (
                                <div className="absolute right-0 mt-2 w-52 card p-2 shadow-lg z-50 space-y-1">
                                    <div className="px-3 py-2 border-b border-[var(--rule)]">
                                        <p className="text-xs text-[var(--muted)]">Signed in as</p>
                                        <p className="text-xs font-semibold text-[var(--ink)]">{authLabel}</p>
                                    </div>

                                    {(role === 'admin' || role === 'superadmin') && (
                                        <Link
                                            to="/admin/dashboard"
                                            onClick={() => setAvatarOpen(false)}
                                            className="block px-3 py-1.5 rounded text-xs font-medium text-[var(--ink)] hover:bg-[var(--ground)]"
                                        >
                                            Admin POS & Kitchen
                                        </Link>
                                    )}

                                    <Link
                                        to="/customer/orders"
                                        onClick={() => setAvatarOpen(false)}
                                        className="block px-3 py-1.5 rounded text-xs font-medium text-[var(--ink)] hover:bg-[var(--ground)]"
                                    >
                                        My Orders
                                    </Link>

                                    <Link
                                        to="/track-order"
                                        onClick={() => setAvatarOpen(false)}
                                        className="block px-3 py-1.5 rounded text-xs font-medium text-[var(--ink)] hover:bg-[var(--ground)]"
                                    >
                                        Track Live Order
                                    </Link>

                                    <div className="pt-1 border-t border-[var(--rule)]">
                                        <button
                                            type="button"
                                            onClick={handleLogout}
                                            className="w-full text-left px-3 py-1.5 rounded text-xs font-medium text-red-600 hover:bg-[#FCE4E1]"
                                        >
                                            Sign out
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <Link
                            to="/login"
                            className="btn outline"
                        >
                            Sign in
                        </Link>
                    )}

                    {/* Mobile Menu Toggle */}
                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        className="md:hidden p-2 rounded-lg border border-[var(--rule)] text-[var(--ink)]"
                        aria-label="Toggle navigation menu"
                    >
                        <svg className="ic w-5 h-5" viewBox="0 0 24 24">
                            <path d={mobileMenuOpen ? "M18 6L6 18M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
                        </svg>
                    </button>
                </div>
            </nav>

            {/* Mobile Navigation Drawer */}
            {mobileMenuOpen && (
                <div className="md:hidden border-b border-[var(--rule)] bg-white px-4 py-3 space-y-2">
                    <Link
                        to="/customer/dashboard"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3 py-2 rounded text-sm font-medium text-[var(--ink)] hover:bg-[var(--ground)]"
                    >
                        Home
                    </Link>
                    <Link
                        to="/customer/story"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3 py-2 rounded text-sm font-medium text-[var(--ink)] hover:bg-[var(--ground)]"
                    >
                        Our story
                    </Link>
                    <Link
                        to="/track-order"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3 py-2 rounded text-sm font-medium text-[var(--ink)] hover:bg-[var(--ground)]"
                    >
                        Track order
                    </Link>
                    {isAuthenticated && (
                        <Link
                            to="/customer/orders"
                            onClick={() => setMobileMenuOpen(false)}
                            className="block px-3 py-2 rounded text-sm font-medium text-[var(--ink)] hover:bg-[var(--ground)]"
                        >
                            My Orders
                        </Link>
                    )}
                </div>
            )}
        </>
    );
}
