import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import PosTerminal from '../components/PosTerminal';
import PosTableManager from '../components/PosTableManager';
import MenuManagement from './MenuManagement';
import RestaurantManagement from './RestaurantManagement';
import SessionManagement from './SessionManagement';
import DashboardDesigner from './DashboardDesigner';
import OrderManagement from '../components/OrderManagement';
import PaymentManagement from './PaymentManagement';
import AnalyticsDashboard from './AnalyticsDashboard';
import IamManagement from './IamManagement';
import { useAuth } from '../context/AuthContext';
import { BranchProvider, useBranch } from '../context/BranchContext';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

function TabIcon({ id }) {
    switch (id) {
        case 'pos':
            return (
                <svg className="ic" viewBox="0 0 24 24">
                    <rect x="4" y="3" width="16" height="18" rx="2" />
                    <path d="M8 8h8M8 12h3M8 16h3M14 12h2M14 16h2" />
                </svg>
            );
        case 'orders':
            return (
                <svg className="ic" viewBox="0 0 24 24">
                    <circle cx="10" cy="13" r="6" />
                    <path d="M16 13h6M5 7l2 2" />
                </svg>
            );
        case 'tables':
            return (
                <svg className="ic" viewBox="0 0 24 24">
                    <rect x="3" y="3" width="7" height="7" rx="1" />
                    <rect x="14" y="3" width="7" height="7" rx="1" />
                    <rect x="3" y="14" width="7" height="7" rx="1" />
                    <rect x="14" y="14" width="7" height="7" rx="1" />
                </svg>
            );
        case 'analytics':
            return (
                <svg className="ic" viewBox="0 0 24 24">
                    <path d="M3 3v18h18" />
                    <path d="M7 15l4-4 3 3 5-6" />
                </svg>
            );
        case 'menu':
            return (
                <svg className="ic" viewBox="0 0 24 24">
                    <path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 21V3c-3 2-3 7-3 9h3" />
                </svg>
            );
        case 'payment':
            return (
                <svg className="ic" viewBox="0 0 24 24">
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <path d="M2 10h20M6 15h4" />
                </svg>
            );
        case 'designer':
            return (
                <svg className="ic" viewBox="0 0 24 24">
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
            );
        case 'preview':
            return (
                <svg className="ic" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
                </svg>
            );
        case 'team':
            return (
                <svg className="ic" viewBox="0 0 24 24">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
            );
        case 'restaurants':
            return (
                <svg className="ic" viewBox="0 0 24 24">
                    <path d="M3 21h18M3 7v14M21 7v14M9 21V11h6v10M3 7l9-4 9 4" />
                </svg>
            );
        case 'sessions':
            return (
                <svg className="ic" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 6v6l4 2" />
                </svg>
            );
        default:
            return null;
    }
}

function AdminDashboardInner() {
    const [activeTab, setActiveTab] = useState('pos');
    const [selectedTableForPos, setSelectedTableForPos] = useState(null);
    const [recalledOrderForPos, setRecalledOrderForPos] = useState(null);
    const [sidebarExpanded, setSidebarExpanded] = useState(true);
    const [openGroups, setOpenGroups] = useState({
        operations: true,
        storefront: true,
        finance: false
    });
    const [switcherOpen, setSwitcherOpen] = useState(false);
    const [branchMenuOpen, setBranchMenuOpen] = useState(false);
    const [activeOrdersCount, setActiveOrdersCount] = useState(0);
    const navigate = useNavigate();
    const { user, hasPermission, hasAnyPermission, logout } = useAuth();
    const { branches, activeBranch, selectedBranchId, setSelectedBranchId } = useBranch();

    const getAuthToken = () => localStorage.getItem('accessToken') || localStorage.getItem('token');
    const canViewOrdersBadge = hasPermission('orders:view') || hasPermission('pos:view');

    const fetchDashboardData = useCallback(async () => {
        try {
            const token = getAuthToken();
            if (!token) return navigate('/login');
            if (!canViewOrdersBadge) {
                setActiveOrdersCount(0);
                return;
            }

            const ordersRes = await axios.get(`${API_BASE}/api/admin/orders`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const pendingOrders = (ordersRes.data.orders || []).filter(
                (o) => o.status === 'pending' || o.status === 'preparing'
            );
            setActiveOrdersCount(pendingOrders.length);
        } catch (error) {
            if (error?.response?.status === 401 || error?.response?.status === 403) {
                logout();
                navigate('/login');
            } else {
                console.error('Dashboard badge fetch error:', error);
            }
        }
    }, [navigate, canViewOrdersBadge, logout]);

    useEffect(() => {
        const init = async () => {
            await fetchDashboardData();
        };
        init();
    }, [fetchDashboardData]);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const navGroups = useMemo(() => {
        const rawGroups = [
            {
                id: 'operations',
                label: 'Operations',
                items: [
                    { id: 'pos', label: 'POS Counter', desc: 'Counter register and live order ticket', perm: 'pos:view' },
                    { id: 'orders', label: 'Kitchen Orders', count: activeOrdersCount, desc: 'Real-time kitchen preparation board', perm: 'orders:view' },
                    { id: 'tables', label: 'Dining Tables', desc: 'Dine-in tables and floor occupancy', perm: 'tables:view' }
                ]
            },
            {
                id: 'storefront',
                label: 'Storefront & Menu',
                items: [
                    { id: 'menu', label: 'Menu & Prices', desc: 'Dishes, pricing, sections & availability', perm: 'menu:view' },
                    { id: 'designer', label: 'Website Editor', desc: 'Edit home page & story content', perm: 'designer:view' },
                    { id: 'sessions', label: 'Delivery Hours', desc: 'Daily delivery templates & capacities', perm: 'sessions:view' }
                ]
            },
            {
                id: 'finance',
                label: 'Finance & Team',
                items: [
                    { id: 'analytics', label: 'Sales & Profit', desc: 'Revenue, food cost (COGS), expenses & menu margins', perm: 'analytics:view' },
                    { id: 'payment', label: 'Payments & QR', desc: 'DuitNow QR receipt verification', perm: 'payment:view' },
                    { id: 'restaurants', label: 'Branches', desc: 'Campus branches & outlet settings', perm: 'branches:view' },
                    { id: 'team', label: 'Staff & Access', desc: 'Manage staff accounts, groups & permissions', perm: ['iam:view', 'iam:manage'] }
                ]
            }
        ];

        return rawGroups
            .map((group) => ({
                ...group,
                items: group.items.filter((item) =>
                    Array.isArray(item.perm) ? hasAnyPermission(item.perm) : hasPermission(item.perm)
                )
            }))
            .filter((group) => group.items.length > 0);
    }, [activeOrdersCount, hasPermission, hasAnyPermission]);

    const allTabs = useMemo(() => navGroups.flatMap((g) => g.items), [navGroups]);

    const resolvedActiveTab = useMemo(() => {
        if (allTabs.length === 0) return '';
        return allTabs.some((t) => t.id === activeTab) ? activeTab : allTabs[0].id;
    }, [allTabs, activeTab]);

    const currentTabInfo = allTabs.find((tab) => tab.id === resolvedActiveTab);
    const isDesigner = resolvedActiveTab === 'designer';

    const userInitials = useMemo(() => {
        const name = user?.fullName || user?.email || 'MC';
        return name
            .split(/[\s@._-]+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() || '')
            .join('');
    }, [user]);

    const rolePillLabel = useMemo(() => {
        if (user?.role === 'superadmin') return 'Superadmin';
        if (user?.role === 'admin') return 'Full Admin';
        if (Array.isArray(user?.groups) && user.groups.length > 0) {
            const first = user.groups[0];
            return typeof first === 'object' ? first.name : first;
        }
        return 'Staff';
    }, [user]);

    const toggleGroup = (groupId) => {
        setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
    };

    const selectTab = (tabId) => {
        setActiveTab(tabId);
        setSwitcherOpen(false);
        if (tabId === 'designer') {
            setSidebarExpanded(false);
        }
        const ownerGroup = navGroups.find((g) => g.items.some((t) => t.id === tabId));
        if (ownerGroup) {
            setOpenGroups((prev) => ({ ...prev, [ownerGroup.id]: true }));
        }
    };

    const renderNavButton = (tab, nested = false) => {
        const isActive = resolvedActiveTab === tab.id;
        return (
            <button
                key={tab.id}
                type="button"
                onClick={() => selectTab(tab.id)}
                title={tab.label}
                aria-label={tab.label}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full h-9 rounded-lg flex items-center gap-2.5 text-xs font-medium transition-colors relative cursor-pointer ${
                    isActive
                        ? 'bg-[var(--accent)] text-white font-semibold shadow-xs'
                        : 'text-[var(--muted)] hover:bg-[var(--ground)] hover:text-[var(--ink)]'
                } ${sidebarExpanded ? (nested ? 'pl-4 pr-2.5 justify-start' : 'px-3 justify-start') : 'justify-center px-0 h-10'}`}
            >
                <span className="shrink-0">
                    <TabIcon id={tab.id} />
                </span>
                {sidebarExpanded && <span className="truncate flex-1 text-left">{tab.label}</span>}
                {tab.count > 0 && (
                    <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums ${
                            isActive
                                ? 'bg-white text-[var(--accent)]'
                                : 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        } ${!sidebarExpanded ? 'absolute top-1 right-1 px-1 py-0' : ''}`}
                    >
                        {tab.count}
                    </span>
                )}
            </button>
        );
    };

    return (
        <div className="min-h-screen bg-[var(--ground)] text-[var(--text)] flex">
            {/* LEFT NAVIGATION SIDEBAR */}
            <aside
                className={`bg-white flex flex-col shrink-0 transition-all duration-200 ${
                    sidebarExpanded
                        ? 'w-[232px] border-r border-[var(--rule)]'
                        : isDesigner
                          ? 'w-0 overflow-hidden border-r-0'
                          : 'w-[68px] border-r border-[var(--rule)]'
                }`}
            >
                {/* Brand Lockup + Collapse Toggle */}
                <div className="h-16 px-3.5 flex items-center justify-between gap-2 border-b border-[var(--rule)]">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <Link
                            to="/customer/dashboard"
                            className="w-9 h-9 rounded-xl bg-[var(--accent)] text-white flex items-center justify-center shrink-0 shadow-xs"
                            title="Maleq Cuisine Home"
                        >
                            <svg className="w-5 h-5" style={{ fill: 'currentColor' }} viewBox="0 0 24 24">
                                <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
                            </svg>
                        </Link>
                        {sidebarExpanded && (
                            <div className="min-w-0">
                                <div className="text-sm font-semibold text-[var(--ink)] tracking-tight truncate">
                                    MALEQ POS
                                </div>
                                <div className="text-[11px] text-[var(--muted)] truncate">Kitchen & Counter</div>
                            </div>
                        )}
                    </div>
                    {sidebarExpanded && (
                        <button
                            type="button"
                            onClick={() => setSidebarExpanded(false)}
                            title="Collapse sidebar"
                            aria-label="Collapse sidebar"
                            className="w-7 h-7 rounded-lg text-[var(--muted)] hover:bg-[var(--ground)] hover:text-[var(--ink)] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M15 18l-6-6 6-6" />
                            </svg>
                        </button>
                    )}
                </div>

                {!sidebarExpanded && !isDesigner && (
                    <div className="px-2 pt-2.5">
                        <button
                            type="button"
                            onClick={() => setSidebarExpanded(true)}
                            title="Expand sidebar"
                            aria-label="Expand sidebar"
                            className="w-full h-8 rounded-lg text-[var(--muted)] hover:bg-[var(--ground)] hover:text-[var(--ink)] flex items-center justify-center transition-colors cursor-pointer"
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M9 18l6-6-6-6" />
                            </svg>
                        </button>
                    </div>
                )}

                {/* Nav List: 3 Clean Collapsible Dropdown Groups */}
                <nav className="flex-1 overflow-y-auto p-2.5 space-y-2" aria-label="Admin navigation">
                    {navGroups.map((group, idx) => {
                        const groupHasActive = group.items.some((t) => t.id === resolvedActiveTab);
                        const isOpen = openGroups[group.id] || groupHasActive;
                        const groupBadge = group.items.reduce((sum, t) => sum + (t.count || 0), 0);

                        if (!sidebarExpanded) {
                            return (
                                <div key={group.id} className={idx > 0 ? 'pt-2 border-t border-[var(--rule)] space-y-1' : 'space-y-1'}>
                                    {group.items.map((tab) => renderNavButton(tab))}
                                </div>
                            );
                        }

                        return (
                            <div key={group.id} className={idx > 0 ? 'pt-2 border-t border-[var(--rule)]' : ''}>
                                <button
                                    type="button"
                                    onClick={() => toggleGroup(group.id)}
                                    aria-expanded={isOpen}
                                    className="w-full h-8 px-2.5 rounded-lg flex items-center justify-between gap-2 text-[11px] font-semibold text-[var(--muted)] hover:bg-[var(--ground)] hover:text-[var(--ink)] transition-colors cursor-pointer"
                                >
                                    <span className="truncate">{group.label}</span>
                                    <span className="flex items-center gap-1.5 shrink-0">
                                        {!isOpen && groupBadge > 0 && (
                                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] tabular-nums">
                                                {groupBadge}
                                            </span>
                                        )}
                                        <svg
                                            className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        >
                                            <path d="M6 9l6 6 6-6" />
                                        </svg>
                                    </span>
                                </button>
                                {isOpen && (
                                    <div className="mt-1 space-y-0.5 pl-1 border-l border-[var(--rule)] ml-2.5">
                                        {group.items.map((tab) => renderNavButton(tab, true))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </nav>

                {/* Staff Shift Badge & Sign Out */}
                <div className="p-2.5 border-t border-[var(--rule)] space-y-1.5">
                    {sidebarExpanded && (
                        <div className="px-2.5 py-2 rounded-xl bg-[var(--ground)] flex items-center gap-2.5">
                            <span className="w-7 h-7 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-bold flex items-center justify-center shrink-0">
                                {userInitials || 'MC'}
                            </span>
                            <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold text-[var(--ink)] truncate">
                                    {user?.fullName || user?.email || 'Staff Register'}
                                </div>
                                <div className="text-[11px] text-[var(--accent)] font-medium truncate">
                                    ● {rolePillLabel}
                                </div>
                            </div>
                        </div>
                    )}
                    <button
                        type="button"
                        onClick={handleLogout}
                        className={`w-full h-10 rounded-xl px-3 flex items-center gap-3 text-xs font-medium text-[var(--muted)] hover:bg-[#FCE4E1] hover:text-[var(--late)] transition-colors ${
                            sidebarExpanded ? 'justify-start' : 'justify-center px-0'
                        }`}
                        title="Sign Out"
                        aria-label="Sign Out"
                    >
                        <svg className="ic shrink-0" viewBox="0 0 24 24">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                        </svg>
                        {sidebarExpanded && <span>Logout</span>}
                    </button>
                </div>
            </aside>

            {/* MAIN WORKSPACE */}
            <div className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden">
                {/* TOP HEADER BAR */}
                <header className="h-16 px-5 bg-white border-b border-[var(--rule)] flex items-center justify-between gap-4 shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            type="button"
                            onClick={() => setSidebarExpanded((v) => !v)}
                            aria-label="Toggle sidebar"
                            className="w-9 h-9 rounded-lg border border-[var(--rule)] hover:bg-[var(--ground)] text-[var(--ink)] flex items-center justify-center shrink-0 transition-colors"
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                                <path d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>
                        <div className="relative min-w-0 flex flex-col justify-center">
                            <button
                                type="button"
                                onClick={() => setSwitcherOpen((v) => !v)}
                                aria-haspopup="menu"
                                aria-expanded={switcherOpen}
                                className="flex items-center gap-1.5 px-2 py-0.5 -ml-2 rounded-lg hover:bg-[var(--ground)] transition-colors cursor-pointer w-fit"
                            >
                                <span className="text-base font-semibold text-[var(--ink)] leading-tight truncate">
                                    {currentTabInfo?.label || 'Overview'}
                                </span>
                                <svg
                                    className={`w-3.5 h-3.5 text-[var(--muted)] transition-transform ${switcherOpen ? 'rotate-180' : ''}`}
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M6 9l6 6 6-6" />
                                </svg>
                            </button>
                            <p className="text-[11px] text-[var(--muted)] leading-tight truncate hidden sm:block">
                                {currentTabInfo?.desc}
                            </p>

                            {switcherOpen && (
                                <>
                                    <div
                                        className="fixed inset-0 z-40"
                                        onClick={() => setSwitcherOpen(false)}
                                        aria-hidden="true"
                                    />
                                    <div
                                        role="menu"
                                        className="absolute left-0 top-full mt-2 w-64 bg-white border border-[var(--rule)] rounded-xl shadow-lg p-2 z-50 space-y-2"
                                    >
                                        {navGroups.map((group, idx) => (
                                            <div key={group.id} className={idx > 0 ? 'pt-2 border-t border-[var(--rule)]' : ''}>
                                                <div className="px-2.5 py-1 text-[10px] font-semibold text-[var(--muted)]">
                                                    {group.label}
                                                </div>
                                                <div className="space-y-0.5">
                                                    {group.items.map((tab) => (
                                                        <button
                                                            key={tab.id}
                                                            type="button"
                                                            role="menuitem"
                                                            onClick={() => selectTab(tab.id)}
                                                            className={`w-full px-2.5 py-2 rounded-lg flex items-center justify-between text-xs font-medium transition-colors cursor-pointer ${
                                                                resolvedActiveTab === tab.id
                                                                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                                                                    : 'text-[var(--ink)] hover:bg-[var(--ground)]'
                                                            }`}
                                                        >
                                                            <span className="flex items-center gap-2">
                                                                <TabIcon id={tab.id} />
                                                                <span>{tab.label}</span>
                                                            </span>
                                                            {tab.count > 0 && (
                                                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[var(--accent)] text-white tabular-nums">
                                                                    {tab.count}
                                                                </span>
                                                            )}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Outlet / Branch Switcher */}
                        {branches.length > 0 && (
                            <div className="relative pl-3 ml-1 border-l border-[var(--rule)] shrink-0">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setBranchMenuOpen((v) => !v);
                                        setSwitcherOpen(false);
                                    }}
                                    aria-haspopup="listbox"
                                    aria-expanded={branchMenuOpen}
                                    className="h-9 px-2.5 rounded-lg border border-[var(--rule)] bg-[var(--ground)] hover:bg-white text-xs font-medium text-[var(--ink)] flex items-center gap-1.5 transition-colors cursor-pointer"
                                    title="Switch active outlet / branch"
                                >
                                    <svg
                                        className="w-3.5 h-3.5 text-[var(--accent)] shrink-0"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.9"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0Z" />
                                        <circle cx="12" cy="10" r="3" />
                                    </svg>
                                    <span className="max-w-[140px] truncate">
                                        {activeBranch?.name || `Branch #${selectedBranchId}`}
                                    </span>
                                    <svg
                                        className={`w-3 h-3 text-[var(--muted)] transition-transform ${branchMenuOpen ? 'rotate-180' : ''}`}
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M6 9l6 6 6-6" />
                                    </svg>
                                </button>

                                {branchMenuOpen && (
                                    <>
                                        <div
                                            className="fixed inset-0 z-40"
                                            onClick={() => setBranchMenuOpen(false)}
                                            aria-hidden="true"
                                        />
                                        <div
                                            role="listbox"
                                            aria-label="Select branch"
                                            className="absolute left-3 top-full mt-2 w-60 bg-white border border-[var(--rule)] rounded-xl shadow-lg p-1.5 z-50 space-y-0.5"
                                        >
                                            <div className="px-2.5 py-1 text-[10px] font-semibold text-[var(--muted)]">
                                                Active Outlet
                                            </div>
                                            {branches.map((branch) => {
                                                const isSelected = Number(branch.id) === Number(selectedBranchId);
                                                return (
                                                    <button
                                                        key={branch.id}
                                                        type="button"
                                                        role="option"
                                                        aria-selected={isSelected}
                                                        onClick={() => {
                                                            setSelectedBranchId(branch.id);
                                                            setBranchMenuOpen(false);
                                                        }}
                                                        className={`w-full px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                                                            isSelected
                                                                ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                                                                : 'text-[var(--ink)] hover:bg-[var(--ground)]'
                                                        }`}
                                                    >
                                                        <span className="truncate">{branch.name}</span>
                                                        {isSelected && (
                                                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0" />
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                        <Link to="/customer/story" target="_blank" className="btn outline sm hidden sm:inline-flex">
                            Story page ↗
                        </Link>
                        <Link to="/customer/dashboard" target="_blank" className="btn outline sm">
                            Open store ↗
                        </Link>
                    </div>
                </header>

                {/* CONTENT AREA */}
                <div className={isDesigner ? 'flex-1 min-h-0 overflow-hidden' : 'flex-1 overflow-y-auto p-5'}>
                    {allTabs.length === 0 ? (
                        <div className="max-w-lg mx-auto mt-16 bg-white border border-[#e5e2db] rounded-2xl p-8 text-center space-y-2">
                            <h2 className="text-base font-semibold text-[#24140B]">No modules assigned yet</h2>
                            <p className="text-xs text-[#24140B]/65">
                                Your account is active, but no dashboard modules have been assigned to you yet.
                                Please contact your administrator to request access.
                            </p>
                        </div>
                    ) : (
                        <>
                    {resolvedActiveTab === 'pos' && (
                        <PosTerminal
                            initialTable={selectedTableForPos}
                            recalledTableOrder={recalledOrderForPos}
                            onClearRecalledOrder={() => setRecalledOrderForPos(null)}
                            onOrderPlaced={fetchDashboardData}
                            onOpenKitchen={() => setActiveTab('orders')}
                            onOpenTables={() => setActiveTab('tables')}
                        />
                    )}

                    {resolvedActiveTab === 'orders' && (
                        <div className="max-w-6xl pb-12">
                            <OrderManagement />
                        </div>
                    )}

                    {resolvedActiveTab === 'tables' && (
                        <div className="max-w-6xl pb-12 space-y-6">
                            <div className="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
                                <div>
                                    <h2 style={{ fontSize: '20px' }}>Floor plan & seating</h2>
                                    <p className="muted text-xs">Monitor table reservations and guest occupancy.</p>
                                </div>
                                <button onClick={() => setActiveTab('pos')} className="btn accent sm">
                                    + Open POS register
                                </button>
                            </div>
                            <PosTableManager
                                onSelectTable={(tableId, activeOrder = null) => {
                                    setSelectedTableForPos(tableId);
                                    setRecalledOrderForPos(activeOrder);
                                    setActiveTab('pos');
                                }}
                            />
                        </div>
                    )}

                    {resolvedActiveTab === 'analytics' && (
                        <AnalyticsDashboard onOpenMenuStudio={() => setActiveTab('menu')} />
                    )}

                    {resolvedActiveTab === 'menu' && (
                        <div className="max-w-6xl pb-12">
                            <MenuManagement />
                        </div>
                    )}

                    {resolvedActiveTab === 'payment' && (
                        <div className="max-w-6xl pb-12">
                            <PaymentManagement />
                        </div>
                    )}

                    {resolvedActiveTab === 'sessions' && (
                        <div className="max-w-6xl pb-12">
                            <SessionManagement />
                        </div>
                    )}

                    {resolvedActiveTab === 'restaurants' && (
                        <div className="max-w-6xl pb-12">
                            <RestaurantManagement />
                        </div>
                    )}

                    {resolvedActiveTab === 'designer' && (
                        <div className="w-full h-full">
                            <DashboardDesigner initialTab="hero" />
                        </div>
                    )}

                    {resolvedActiveTab === 'team' && <IamManagement />}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function AdminDashboard() {
    return (
        <BranchProvider>
            <AdminDashboardInner />
        </BranchProvider>
    );
}
