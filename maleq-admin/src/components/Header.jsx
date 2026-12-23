import { useMemo, useState, useContext, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { OrderContext } from '../context/orderContextValue';
import { usePageTransition } from '../context/PageTransitionContext';
import logoMain from '../assets/logoMain.jpg';

export default function Header() {
    const navigate = useNavigate();
    const location = useLocation();
    const { navigateWithMelt } = usePageTransition();
    const { setCurrentStep, cart } = useContext(OrderContext);
    const [avatarOpen, setAvatarOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [announcement, setAnnouncement] = useState('');
    const [showAnnouncement, setShowAnnouncement] = useState(false);

    useEffect(() => {
        const fetchConfig = async () => {
            try {
                const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';
                const res = await fetch(`${API_BASE}/api/dashboard/config`);
                if (res.ok) {
                    const data = await res.json();
                    if (data.landing?.announcementText) {
                        setAnnouncement(data.landing.announcementText);
                    }
                    setShowAnnouncement(data.landing?.showAnnouncement === true);
                }
            } catch {
                // Keep clean default (announcement hidden)
            }
        };
        fetchConfig();
    }, []);

    const isStoryPage = location.pathname === '/customer/story';
    const isHomePage = location.pathname === '/customer/dashboard' || location.pathname === '/';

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

    const handleMeltClick = (e, to) => {
        e.preventDefault();
        setMobileMenuOpen(false);
        navigateWithMelt(to);
    };

    const navClasses = isStoryPage
        ? 'bg-[#FBF7F0]/95 border-[#261E18]/15 text-[#261E18]'
        : 'bg-[#141210]/95 border-[#FAF6EE]/15 text-[#FAF6EE]';

    const linkBase = isStoryPage
        ? 'text-[#75685C] hover:text-[#261E18] border-b-[3px] border-transparent'
        : 'text-[#FAF6EE]/75 hover:text-[#FAF6EE] border-b-[3px] border-transparent';

    const linkActive = isStoryPage
        ? 'text-[#261E18] border-b-[3px] border-[#B8431B]'
        : 'text-[#FAF6EE] border-b-[3px] border-[#E8A317]';

    return (
        <>
            {showAnnouncement && announcement && (
                <div className="ann" id="promo">
                    {announcement}
                </div>
            )}

            <nav
                className={`sticky top-0 z-40 h-[70px] backdrop-blur-md border-b transition-colors duration-300 ${navClasses}`}
            >
                <div className="max-w-[1320px] h-full mx-auto px-6 flex items-center justify-between gap-5">
                {/* Brand Logo & Desktop Navigation */}
                <div className="flex items-center gap-8">
                    <a
                        href="/customer/dashboard"
                        onClick={(e) => handleMeltClick(e, '/customer/dashboard')}
                        className="flex items-center gap-3 no-underline shrink-0"
                    >
                        <span className="w-[46px] h-[46px] rounded-full overflow-hidden border-2 border-[#E8A317] shadow-[0_0_0_2px_rgba(217,59,24,0.55)] bg-[#FAF6EE] shrink-0">
                            <img
                                src={logoMain}
                                alt="Nasi Kukus Maleq"
                                className="w-full h-full object-cover"
                            />
                        </span>
                        <span className="flex flex-col leading-none">
                            <span
                                id="brand"
                                className={`font-black text-[1.35rem] uppercase tracking-[0.04em] ${isStoryPage ? 'text-[#261E18]' : 'text-[#FAF6EE]'}`}
                                style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
                            >
                                NASI KUKUS MALEQ
                            </span>
                            <span className="text-[0.7rem] font-semibold tracking-[0.14em] uppercase text-[#E8A317] mt-0.5">
                                EST. KUALA LUMPUR
                            </span>
                        </span>
                    </a>

                    <ul className="hidden md:flex items-center gap-7 list-none m-0 p-0">
                        <li>
                            <a
                                href="/customer/dashboard"
                                onClick={(e) => handleMeltClick(e, '/customer/dashboard')}
                                className={`py-1.5 font-extrabold text-[1.05rem] tracking-[0.08em] uppercase transition-colors no-underline ${isHomePage ? linkActive : linkBase}`}
                                style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
                            >
                                HOME
                            </a>
                        </li>
                        <li>
                            <a
                                href="/customer/story"
                                onClick={(e) => handleMeltClick(e, '/customer/story')}
                                className={`py-1.5 font-extrabold text-[1.05rem] tracking-[0.08em] uppercase transition-colors no-underline ${isStoryPage ? linkActive : linkBase}`}
                                style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
                            >
                                STORY
                            </a>
                        </li>
                        <li>
                            <Link
                                to="/track-order"
                                className={`py-1.5 font-extrabold text-[1.05rem] tracking-[0.08em] uppercase transition-colors no-underline ${location.pathname.startsWith('/track-order') ? linkActive : linkBase}`}
                                style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
                            >
                                TRACK ORDER
                            </Link>
                        </li>
                    </ul>
                </div>

                {/* Right Action Controls */}
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => {
                            setCurrentStep('order');
                            navigate('/customer/order');
                        }}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[3px] border text-[0.98rem] font-extrabold uppercase tracking-[0.06em] transition-colors cursor-pointer ${
                            isStoryPage
                                ? 'border-[#261E18]/20 text-[#261E18] hover:border-[#B8431B]'
                                : 'border-[#FAF6EE]/15 text-[#FAF6EE] hover:border-[#E8A317] hover:bg-[#E8A317]/15'
                        }`}
                        style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
                        aria-label={`Open Order Bag with ${cartCount} items`}
                    >
                        <span>BAG</span>
                        <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#D93B18] text-white text-[0.78rem] font-bold flex items-center justify-center tabular-num">
                            {cartCount}
                        </span>
                    </button>

                    <Link
                        to="/customer/order"
                        onClick={() => setCurrentStep('type')}
                        className="hidden sm:inline-flex items-center justify-center px-6 py-2.5 rounded-[3px] bg-[#E8A317] hover:bg-[#F2B22B] text-[#141210] text-[1.02rem] font-extrabold uppercase tracking-[0.08em] transition-colors no-underline whitespace-nowrap"
                        style={{ fontFamily: "'Barlow Condensed', system-ui, sans-serif" }}
                    >
                        ORDER NOW
                    </Link>

                    {isAuthenticated ? (
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setAvatarOpen(!avatarOpen)}
                                className={`flex items-center gap-2 p-1.5 rounded-lg border transition-colors ${
                                    isStoryPage
                                        ? 'border-[#D9CBB5] bg-white hover:bg-[#F3ECE0] text-[#261E18]'
                                        : 'border-white/15 bg-white/5 hover:bg-white/10 text-white'
                                }`}
                                aria-label="Open user menu"
                            >
                                <span className={`w-7 h-7 rounded-md text-xs font-semibold flex items-center justify-center uppercase ${
                                    isStoryPage ? 'bg-[#261E18] text-white' : 'bg-[#E8A317] text-[#141210]'
                                }`}>
                                    {authLabel.charAt(0)}
                                </span>
                                <span className="text-xs font-medium pr-1 hidden sm:inline">
                                    {authLabel}
                                </span>
                            </button>

                            {avatarOpen && (
                                <div className="absolute right-0 mt-2 w-52 card p-2 shadow-lg z-50 space-y-1 text-[var(--ink)]">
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
                                            Admin POS &amp; Kitchen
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
                            className={`inline-flex items-center justify-center h-10 px-4 rounded-lg text-sm font-medium border transition-colors no-underline whitespace-nowrap ${
                                isStoryPage
                                    ? 'border-[#CBBBA3] text-[#261E18] hover:bg-[#F3ECE0]'
                                    : 'border-white/25 text-white hover:bg-white/10'
                            }`}
                        >
                            Sign in
                        </Link>
                    )}

                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        className={`md:hidden p-2 rounded-lg border ${
                            isStoryPage
                                ? 'border-[#D9CBB5] text-[#261E18]'
                                : 'border-white/20 text-white'
                        }`}
                        aria-label="Toggle navigation menu"
                    >
                        <svg className="ic w-5 h-5" viewBox="0 0 24 24">
                            <path d={mobileMenuOpen ? 'M18 6L6 18M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
                        </svg>
                    </button>
                </div>
                </div>
            </nav>

            {mobileMenuOpen && (
                <div
                    className={`md:hidden border-b px-4 py-3 space-y-1 ${
                        isStoryPage
                            ? 'bg-[#FBF7F0] border-[#E5DAC8] text-[#261E18]'
                            : 'bg-[#141210] border-white/10 text-white'
                    }`}
                >
                    <a
                        href="/customer/dashboard"
                        onClick={(e) => handleMeltClick(e, '/customer/dashboard')}
                        className={`block px-3 py-2 rounded text-sm font-medium no-underline ${
                            isHomePage ? 'text-[#E8A317]' : ''
                        }`}
                    >
                        Home
                    </a>
                    <a
                        href="/customer/story"
                        onClick={(e) => handleMeltClick(e, '/customer/story')}
                        className={`block px-3 py-2 rounded text-sm font-medium no-underline ${
                            isStoryPage ? 'text-[#C24100]' : ''
                        }`}
                    >
                        Our story
                    </a>
                    <Link
                        to="/track-order"
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3 py-2 rounded text-sm font-medium no-underline"
                    >
                        Track order
                    </Link>
                    {isAuthenticated && (
                        <Link
                            to="/customer/orders"
                            onClick={() => setMobileMenuOpen(false)}
                            className="block px-3 py-2 rounded text-sm font-medium no-underline"
                        >
                            My Orders
                        </Link>
                    )}
                </div>
            )}
        </>
    );
}
