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
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
            );
        case 'orders':
            return (
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
            );
        case 'tables':
            return (
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
            );
        case 'menu':
            return (
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
            );
        case 'payment':
            return (
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
            );
        case 'designer':
            return (
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21a4 4 0 01-4-4 4 4 0 014-4c.73 0 1.41.2 2 .54V6a3 3 0 013-3h2a3 3 0 013 3v11.54c.59-.34 1.27-.54 2-.54a4 4 0 014 4 4 4 0 01-4 4H7z" />
                </svg>
            );
        case 'preview':
            return (
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
            );
        case 'team':
            return (
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
            );
        case 'restaurants':
            return (
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
            );
        case 'sessions':
            return (
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            );
        default:
            return null;
    }
}

export default function AdminDashboard() {
    const [coAdmins, setCoAdmins] = useState([]);
    const [activeTab, setActiveTab] = useState('pos'); // Default: DineSync POS Terminal!
    const [editingSection, setEditingSection] = useState(null);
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
                    o => o.status === 'pending' || o.status === 'preparing'
                );
                setActiveOrdersCount(pendingOrders.length);
            }
        } catch (error) {
            console.error("Dashboard error:", error);
            localStorage.clear();
            navigate('/login');
        }
    }, [navigate]);

    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    const handleLogout = () => {
        localStorage.clear();
        navigate('/login');
    };

    // DineSync Sidebar Navigation Tabs
    const tabs = [
        { id: 'pos', label: 'POS Terminal', badge: 'Live', desc: 'Point of Sale register with live order slip' },
        { id: 'orders', label: 'Kitchen Queue', count: activeOrdersCount, desc: 'Real-time kitchen order dispatch & Kanban status' },
        { id: 'tables', label: 'Tables & Floor', desc: 'Dine-in tables, seating occupancy & reservations' },
        { id: 'menu', label: 'Menu Studio', desc: 'Dishes, pricing, categories & inventory' },
        { id: 'payment', label: 'Payment Audit', desc: 'Verify DuitNow QR slips & receipts' },
        { id: 'sessions', label: 'Delivery Sessions', desc: 'Manage time slots & delivery capacities' },
        { id: 'restaurants', label: 'Outlets & Branches', desc: 'Campus branches & outlet settings' },
        { id: 'preview', label: 'Storefront Preview', desc: 'Interactive customer ordering portal' },
        { id: 'designer', label: 'Dashboard Designer', desc: 'Promotions, banner slides & story' },
        { id: 'team', label: 'Team Directory', desc: 'Manage kitchen staff & admins' }
    ];

    const currentTabInfo = tabs.find(tab => tab.id === activeTab);

    return (
        <div className="h-screen w-screen overflow-hidden bg-[#eef1f5] text-slate-900 flex flex-col antialiased">
            
            {/* Top Bar (DineSync Header) */}
            <header className="h-16 bg-[#14231b] border-b border-white/10 text-white flex items-center justify-between px-4 sm:px-6 shrink-0 z-40">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#de4f02] to-[#f57600] flex items-center justify-center text-white font-black text-sm shadow-md">
                        M
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="font-display font-black text-lg tracking-tight text-white leading-none">
                                Maleq<span className="text-[#de4f02]">Cuisine</span>
                            </h1>
                            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#de4f02] text-white">
                                POS v2.0
                            </span>
                        </div>
                        <p className="text-[10px] font-bold text-slate-400">
                            Campus Hub • DineSync Active
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <Link
                        to="/customer/dashboard"
                        target="_blank"
                        className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold transition-colors"
                    >
                        <span>Open Store</span>
                        <span className="text-[11px]">↗</span>
                    </Link>

                    <div className="flex items-center gap-2 pl-3 border-l border-white/15">
                        <div className="w-8 h-8 rounded-full bg-emerald-700/80 border border-emerald-400 flex items-center justify-center text-white font-bold text-xs">
                            K
                        </div>
                        <div className="hidden md:block text-left">
                            <p className="text-xs font-bold text-white leading-tight">Kitchen Cashier</p>
                            <p className="text-[10px] text-emerald-400 font-semibold leading-tight">● Active Shift</p>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Application Area: DineSync 3-Pane Structure */}
            <div className="flex-1 flex overflow-hidden">
                
                {/* ======================================================== */}
                {/* COLUMN 1: LEFT NAVIGATION RAIL                           */}
                {/* ======================================================== */}
                <aside className="w-16 md:w-56 lg:w-64 shrink-0 bg-[#14231b] text-white flex flex-col justify-between border-r border-white/10 p-2 md:p-3 overflow-y-auto">
                    <nav className="space-y-1" role="tablist">
                        {tabs.map(tab => {
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`w-full flex items-center justify-center md:justify-start gap-3 px-2 md:px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all ${
                                        isActive
                                            ? 'bg-[#de4f02] text-white shadow-md'
                                            : 'text-slate-300 hover:text-white hover:bg-white/10'
                                    }`}
                                    role="tab"
                                    aria-selected={isActive}
                                    title={tab.label}
                                >
                                    <TabIcon id={tab.id} />
                                    <span className="hidden md:inline truncate">{tab.label}</span>
                                    {tab.count > 0 && (
                                        <span className="hidden md:inline-flex ml-auto px-1.5 py-0.2 rounded-full bg-white text-[#de4f02] font-mono text-[10px] font-black shadow-xs">
                                            {tab.count}
                                        </span>
                                    )}
                                    {tab.badge && !tab.count && (
                                        <span className="hidden md:inline-flex ml-auto px-1.5 py-0.2 rounded-full bg-emerald-500 text-white font-mono text-[9px] font-black">
                                            {tab.badge}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </nav>

                    {/* Bottom Actions in Left Rail */}
                    <div className="pt-3 border-t border-white/10 space-y-1.5">
                        <button
                            onClick={handleLogout}
                            className="w-full flex items-center justify-center md:justify-start gap-3 px-2 md:px-3.5 py-2.5 rounded-xl text-slate-400 hover:text-white hover:bg-red-950/50 text-xs font-bold transition-colors"
                            title="Sign Out"
                        >
                            <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                            <span className="hidden md:inline">Sign Out</span>
                        </button>
                    </div>
                </aside>

                {/* ======================================================== */}
                {/* COLUMNS 2 & 3: MAIN WORKSPACE CONTAINER                  */}
                {/* ======================================================== */}
                <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
                    
                    {/* View 1: POS Terminal (DineSync Default: Menu Grid + Right Persistent Order Slip) */}
                    {activeTab === 'pos' && (
                        <div className="flex-1 h-full overflow-hidden p-2 sm:p-3 lg:p-4">
                            <PosTerminal onOrderPlaced={fetchDashboardData} />
                        </div>
                    )}

                    {/* View 2: Live Kitchen Queue (Kanban & Table) */}
                    {activeTab === 'orders' && (
                        <div className="flex-1 h-full overflow-y-auto p-4 sm:p-6 lg:p-8">
                            <div className="max-w-7xl mx-auto space-y-6">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                                DineSync Kitchen Display System
                                            </span>
                                        </div>
                                        <h2 className="font-display text-3xl font-black text-slate-900 mt-1">
                                            Kitchen Dispatch Queue
                                        </h2>
                                        <p className="text-xs text-slate-500 font-medium">
                                            Track incoming orders, cook times, and meal handover.
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => setActiveTab('pos')}
                                        className="btn-base btn-primary text-xs py-2 px-4 rounded-xl font-bold self-start sm:self-auto"
                                    >
                                        + Take New POS Order
                                    </button>
                                </div>

                                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                                    <OrderManagement />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* View 3: Tables & Floor Map */}
                    {activeTab === 'tables' && (
                        <div className="flex-1 h-full overflow-y-auto p-4 sm:p-6 lg:p-8">
                            <div className="max-w-7xl mx-auto space-y-6">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                                    <div>
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            Dining Floor Management
                                        </span>
                                        <h2 className="font-display text-3xl font-black text-slate-900 mt-1">
                                            Tables & Seating Plan
                                        </h2>
                                        <p className="text-xs text-slate-500 font-medium">
                                            Monitor live table occupancy, turn-around times, and reservations.
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => setActiveTab('pos')}
                                        className="btn-base btn-primary text-xs py-2 px-4 rounded-xl font-bold self-start sm:self-auto"
                                    >
                                        + Open POS Register
                                    </button>
                                </div>

                                <PosTableManager onSelectTable={() => setActiveTab('pos')} />
                            </div>
                        </div>
                    )}

                    {/* View 4: Menu Studio */}
                    {activeTab === 'menu' && (
                        <div className="flex-1 h-full overflow-y-auto p-4 sm:p-6 lg:p-8">
                            <div className="max-w-7xl mx-auto bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                                <MenuManagement />
                            </div>
                        </div>
                    )}

                    {/* View 5: Payment Audit */}
                    {activeTab === 'payment' && (
                        <div className="flex-1 h-full overflow-y-auto p-4 sm:p-6 lg:p-8">
                            <div className="max-w-7xl mx-auto bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                                <PaymentManagement />
                            </div>
                        </div>
                    )}

                    {/* View 6: Delivery Sessions */}
                    {activeTab === 'sessions' && (
                        <div className="flex-1 h-full overflow-y-auto p-4 sm:p-6 lg:p-8">
                            <div className="max-w-7xl mx-auto bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                                <SessionManagement />
                            </div>
                        </div>
                    )}

                    {/* View 7: Branches & Tables */}
                    {activeTab === 'restaurants' && (
                        <div className="flex-1 h-full overflow-y-auto p-4 sm:p-6 lg:p-8">
                            <div className="max-w-7xl mx-auto bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                                <RestaurantManagement />
                            </div>
                        </div>
                    )}

                    {/* View 8: Storefront Preview */}
                    {activeTab === 'preview' && (
                        <div className="flex-1 h-full overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
                            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium flex items-center justify-between">
                                <span>Viewing live interactive customer preview. You can edit banners and content directly.</span>
                                <button 
                                    onClick={() => { setActiveTab('designer'); setEditingSection('slideshow'); }}
                                    className="btn-base text-[11px] py-1 px-3 bg-amber-200 text-amber-900 hover:bg-amber-300 font-bold rounded-lg"
                                >
                                    Edit in Designer
                                </button>
                            </div>
                            <DashboardSections 
                                editable={true}
                                onEditSlideshow={() => {
                                    setActiveTab('designer');
                                    setEditingSection('slideshow');
                                }}
                                onEditStory={() => {
                                    setActiveTab('designer');
                                    setEditingSection('story');
                                }}
                            />
                        </div>
                    )}

                    {/* View 9: Dashboard Designer */}
                    {activeTab === 'designer' && (
                        <div className="flex-1 h-full overflow-y-auto p-4 sm:p-6 lg:p-8">
                            <div className="max-w-7xl mx-auto bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                                <DashboardDesigner 
                                    key={editingSection || 'slideshow'} 
                                    initialTab={editingSection} 
                                />
                            </div>
                        </div>
                    )}

                    {/* View 10: Team Directory */}
                    {activeTab === 'team' && (
                        <div className="flex-1 h-full overflow-y-auto p-4 sm:p-6 lg:p-8">
                            <div className="max-w-7xl mx-auto bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-6">
                                {showInviteForm ? (
                                    <InviteAdmin onCancel={(success) => {
                                        setShowInviteForm(false);
                                        if (success) fetchDashboardData();
                                    }} />
                                ) : (
                                    <>
                                        <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                                            <div>
                                                <h3 className="font-display text-2xl font-black text-slate-900">Kitchen Team Directory</h3>
                                                <p className="text-xs text-slate-500 font-medium mt-0.5">Manage administrators and kitchen operators</p>
                                            </div>
                                            <button
                                                onClick={() => setShowInviteForm(true)}
                                                className="btn-base btn-primary text-xs py-2 px-4 rounded-xl font-bold"
                                            >
                                                + Invite Admin
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Staff Count</p>
                                                <p className="font-display text-3xl font-black text-slate-900 mt-1 tabular-num">{coAdmins.length}</p>
                                                <p className="text-xs text-slate-500 mt-1 font-medium">Active kitchen staff</p>
                                            </div>
                                            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Security</p>
                                                <p className="font-display text-3xl font-black text-emerald-700 mt-1">Verified</p>
                                                <p className="text-xs text-slate-500 mt-1 font-medium">JWT role protected</p>
                                            </div>
                                            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Status</p>
                                                <p className="font-display text-3xl font-black text-[#de4f02] mt-1">Operational</p>
                                                <p className="text-xs text-slate-500 mt-1 font-medium">Live sync active</p>
                                            </div>
                                        </div>

                                        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                                            <table className="w-full text-left text-xs">
                                                <thead>
                                                    <tr className="border-b border-slate-100 bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                                                        <th className="py-3 px-5">Admin ID</th>
                                                        <th className="py-3 px-5">Email Address</th>
                                                        <th className="py-3 px-5">Registered Date</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100 font-medium">
                                                    {coAdmins.map((admin) => (
                                                        <tr key={admin.id} className="hover:bg-slate-50/50">
                                                            <td className="py-3.5 px-5 font-bold text-slate-900 tabular-num">#{admin.id}</td>
                                                            <td className="py-3.5 px-5 font-bold text-slate-800">{admin.email}</td>
                                                            <td className="py-3.5 px-5 text-slate-500">{new Date(admin.created_at).toLocaleDateString()}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    )}

                </main>

            </div>
        </div>
    );
}
