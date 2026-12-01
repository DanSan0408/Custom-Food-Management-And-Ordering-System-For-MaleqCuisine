import { useEffect, useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import PosTerminal from '../components/PosTerminal';
import PosTableManager from '../components/PosTableManager';
import MenuManagement from './MenuManagement';
import RestaurantManagement from './RestaurantManagement';
import SessionManagement from './SessionManagement';
import DashboardDesigner from './DashboardDesigner';
import DashboardSections from '../components/DashboardSections';
import OrderManagement from '../components/OrderManagement';
import PaymentManagement from './PaymentManagement';
import InviteAdmin from './InviteAdmin';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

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

export default function AdminDashboard() {
    const [coAdmins, setCoAdmins] = useState([]);
    const [activeTab, setActiveTab] = useState('pos');
    const [editingSection, setEditingSection] = useState(null);
    const [selectedTableForPos, setSelectedTableForPos] = useState(null);
    const [sidebarExpanded, setSidebarExpanded] = useState(true);
    const [showInviteForm, setShowInviteForm] = useState(false);
    const [activeOrdersCount, setActiveOrdersCount] = useState(0);
    const navigate = useNavigate();

    const getAuthToken = () => localStorage.getItem('accessToken') || localStorage.getItem('token');

    const fetchDashboardData = useCallback(async () => {
        try {
            const token = getAuthToken();
            if (!token) return navigate('/login');

            const [dashRes, ordersRes] = await Promise.allSettled([
                axios.get(`${API_BASE}/api/admin/dashboard`, {
                    headers: { Authorization: `Bearer ${token}` }
                }),
                axios.get(`${API_BASE}/api/admin/orders`, {
                    headers: { Authorization: `Bearer ${token}` }
                })
            ]);

            if (dashRes.status === 'fulfilled') {
                setCoAdmins(dashRes.value.data.admins || []);
            }
            if (ordersRes.status === 'fulfilled') {
                const pendingOrders = (ordersRes.value.data.orders || []).filter(
                    (o) => o.status === 'pending' || o.status === 'preparing'
                );
                setActiveOrdersCount(pendingOrders.length);
            }
        } catch (error) {
            console.error('Dashboard error:', error);
            localStorage.clear();
            navigate('/login');
        }
    }, [navigate]);

    useEffect(() => {
        const init = async () => {
            await fetchDashboardData();
        };
        init();
    }, [fetchDashboardData]);

    const handleLogout = () => {
        localStorage.clear();
        navigate('/login');
    };

    const tabs = [
        { id: 'pos', label: 'POS Menu', desc: 'Counter register and live order ticket' },
        { id: 'orders', label: 'Kitchen Orders', count: activeOrdersCount, desc: 'Real-time kitchen preparation board' },
        { id: 'tables', label: 'Table Services', desc: 'Dine-in tables and floor occupancy' },
        { id: 'menu', label: 'Menu Studio', desc: 'Dishes, pricing, sections & availability' },
        { id: 'payment', label: 'Payments', desc: 'DuitNow QR receipt verification' },
        { id: 'sessions', label: 'Delivery Slots', desc: 'Daily delivery templates & capacities' },
        { id: 'restaurants', label: 'Outlets', desc: 'Campus branches & outlet settings' },
        { id: 'preview', label: 'Storefront', desc: 'Live customer website preview' },
        { id: 'designer', label: 'Page Editor', desc: 'Edit home page & story content' },
        { id: 'team', label: 'Team', desc: 'Kitchen administrators directory' }
    ];

    const currentTabInfo = tabs.find((tab) => tab.id === activeTab);

    return (
        <div className="min-h-screen bg-[var(--ground)] text-[var(--text)] flex">
            {/* LEFT NAVIGATION SIDEBAR (inspired by reference image, clean minimal burnt orange) */}
            <aside
                className={`bg-white border-r border-[var(--rule)] flex flex-col shrink-0 transition-all duration-200 ${
                    sidebarExpanded ? 'w-[224px]' : 'w-[72px]'
                }`}
            >
                {/* Brand Lockup */}
                <div className="h-16 px-4 flex items-center gap-3 border-b border-[var(--rule)]">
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

                {/* Nav List */}
                <nav className="flex-1 overflow-y-auto p-2.5 space-y-1" aria-label="Admin navigation">
                    {tabs.map((tab) => {
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                title={tab.label}
                                aria-label={tab.label}
                                aria-current={isActive ? 'page' : undefined}
                                className={`w-full h-10 rounded-xl px-3 flex items-center gap-3 text-xs font-medium transition-colors relative ${
                                    isActive
                                        ? 'bg-[var(--accent)] text-white font-semibold shadow-xs'
                                        : 'text-[var(--muted)] hover:bg-[var(--ground)] hover:text-[var(--ink)]'
                                } ${sidebarExpanded ? 'justify-start' : 'justify-center px-0'}`}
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
                    })}
                </nav>

                {/* Staff Shift Badge & Sign Out */}
                <div className="p-2.5 border-t border-[var(--rule)] space-y-1.5">
                    {sidebarExpanded && (
                        <div className="px-2.5 py-2 rounded-xl bg-[var(--ground)] flex items-center gap-2.5">
                            <span className="w-7 h-7 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-bold flex items-center justify-center shrink-0">
                                MC
                            </span>
                            <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold text-[var(--ink)] truncate">Staff Register</div>
                                <div className="text-[11px] text-[var(--ready)] font-medium">● Active Shift</div>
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
                        <div className="min-w-0">
                            <h1 className="text-base sm:text-lg font-semibold text-[var(--ink)] truncate">
                                {currentTabInfo?.label || 'Overview'}
                            </h1>
                            <p className="text-xs text-[var(--muted)] truncate hidden sm:block">
                                {currentTabInfo?.desc}
                            </p>
                        </div>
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
                <div className="flex-1 overflow-y-auto p-5">
                    {activeTab === 'pos' && (
                        <PosTerminal
                            initialTable={selectedTableForPos}
                            onOrderPlaced={fetchDashboardData}
                            onOpenKitchen={() => setActiveTab('orders')}
                        />
                    )}

                    {activeTab === 'orders' && (
                        <div className="max-w-6xl pb-12">
                            <OrderManagement />
                        </div>
                    )}

                    {activeTab === 'tables' && (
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
                                onSelectTable={(tableId) => {
                                    setSelectedTableForPos(tableId);
                                    setActiveTab('pos');
                                }}
                            />
                        </div>
                    )}

                    {activeTab === 'menu' && (
                        <div className="max-w-6xl pb-12">
                            <MenuManagement />
                        </div>
                    )}

                    {activeTab === 'payment' && (
                        <div className="max-w-6xl pb-12">
                            <PaymentManagement />
                        </div>
                    )}

                    {activeTab === 'sessions' && (
                        <div className="max-w-6xl pb-12">
                            <SessionManagement />
                        </div>
                    )}

                    {activeTab === 'restaurants' && (
                        <div className="max-w-6xl pb-12">
                            <RestaurantManagement />
                        </div>
                    )}

                    {activeTab === 'preview' && (
                        <div className="max-w-6xl pb-12 space-y-4">
                            <div className="card p-3 bg-white flex items-center justify-between text-xs muted">
                                <span>Viewing live customer storefront layout. Changes reflect immediately.</span>
                                <button
                                    onClick={() => {
                                        setActiveTab('designer');
                                        setEditingSection('hero');
                                    }}
                                    className="btn outline sm text-xs"
                                >
                                    Edit in Page Editor
                                </button>
                            </div>
                            <div className="card overflow-hidden bg-white">
                                <DashboardSections
                                    editable={true}
                                    onSelectSection={(sec) => {
                                        setActiveTab('designer');
                                        setEditingSection(sec);
                                    }}
                                />
                            </div>
                        </div>
                    )}

                    {activeTab === 'designer' && (
                        <div className="max-w-7xl pb-12">
                            <DashboardDesigner
                                key={editingSection || 'hero'}
                                initialTab={editingSection || 'hero'}
                            />
                        </div>
                    )}

                    {activeTab === 'team' && (
                        <div className="max-w-5xl pb-12 space-y-6">
                            {showInviteForm ? (
                                <InviteAdmin
                                    onCancel={(success) => {
                                        setShowInviteForm(false);
                                        if (success) fetchDashboardData();
                                    }}
                                />
                            ) : (
                                <>
                                    <div className="flex justify-between items-center pb-3 border-b border-[var(--rule)]">
                                        <div>
                                            <h2 style={{ fontSize: '20px' }}>Kitchen team directory</h2>
                                            <p className="muted text-xs">Manage administrators and staff members</p>
                                        </div>
                                        <button onClick={() => setShowInviteForm(true)} className="btn accent sm">
                                            + Invite admin
                                        </button>
                                    </div>

                                    <div className="kpis">
                                        <div className="kpi">
                                            <small>Staff count</small>
                                            <b>{coAdmins.length}</b>
                                            <span className="muted text-xs">Active operators</span>
                                        </div>
                                        <div className="kpi">
                                            <small>Security</small>
                                            <b>Verified</b>
                                            <span className="up text-xs">JWT role protected</span>
                                        </div>
                                        <div className="kpi">
                                            <small>System status</small>
                                            <b>Online</b>
                                            <span className="up text-xs">Live sync active</span>
                                        </div>
                                    </div>

                                    <div className="card overflow-hidden">
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>Admin ID</th>
                                                    <th>Email address</th>
                                                    <th>Date added</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {coAdmins.map((admin) => (
                                                    <tr key={admin.id}>
                                                        <td className="font-semibold text-[var(--ink)]">#{admin.id}</td>
                                                        <td className="font-medium text-[var(--ink)]">{admin.email}</td>
                                                        <td className="muted text-xs">
                                                            {new Date(admin.created_at).toLocaleDateString()}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
