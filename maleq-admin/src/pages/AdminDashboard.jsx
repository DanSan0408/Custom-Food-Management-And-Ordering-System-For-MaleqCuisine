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
                    <circle cx="12" cy="12" r="3" />
                    <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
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

    const tabs = [
        { id: 'pos', label: 'Point of sale', desc: 'Counter register and live order slip' },
        { id: 'orders', label: 'Kitchen display', count: activeOrdersCount, desc: 'Real-time kitchen display columns' },
        { id: 'tables', label: 'Floor & tables', desc: 'Dine-in tables and occupancy' },
        { id: 'menu', label: 'Menu studio', desc: 'Dishes, pricing, sections & availability' },
        { id: 'payment', label: 'Payment audit', desc: 'DuitNow QR receipt verification' },
        { id: 'sessions', label: 'Delivery sessions', desc: 'Daily delivery templates & capacities' },
        { id: 'restaurants', label: 'Outlets', desc: 'Campus branches & outlet settings' },
        { id: 'preview', label: 'Storefront', desc: 'Live customer ordering preview' },
        { id: 'designer', label: 'Landing editor', desc: 'Promotions, banner slides & story' },
        { id: 'team', label: 'Team', desc: 'Kitchen administrators directory' }
    ];

    const currentTabInfo = tabs.find(tab => tab.id === activeTab);

    return (
        <div className="app bg-[var(--ground)] min-h-screen text-[var(--text)]">
            
            {/* LEFT RAIL (from reference.html) */}
            <aside className="rail">
                {/* Brand Logo */}
                <Link to="/customer/dashboard" className="logo" style={{ textDecoration: 'none' }} title="Maleq Cuisine">
                    <i>
                        <svg className="ic" style={{ fill: 'currentColor', stroke: 'none' }} viewBox="0 0 24 24">
                            <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />
                        </svg>
                    </i>
                </Link>

                {/* Rail Navigation Buttons */}
                <div className="flex flex-col gap-1 w-full px-2">
                    {tabs.map(tab => {
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`w-11 h-11 rounded-lg mx-auto relative flex items-center justify-center transition-colors ${
                                    isActive
                                        ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-bold'
                                        : 'text-[var(--muted)] hover:bg-[#f4f1ec] hover:text-[var(--ink)]'
                                }`}
                                aria-label={tab.label}
                                title={tab.label}
                            >
                                <TabIcon id={tab.id} />
                                {tab.count > 0 && (
                                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[var(--accent)]" />
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* Sign Out at bottom */}
                <div className="mt-auto pb-4">
                    <button
                        onClick={handleLogout}
                        className="w-11 h-11 rounded-lg flex items-center justify-center text-[var(--muted)] hover:bg-[#FCE4E1] hover:text-[var(--late)] transition-colors"
                        title="Sign Out"
                        aria-label="Sign Out"
                    >
                        <svg className="ic" viewBox="0 0 24 24">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                        </svg>
                    </button>
                </div>
            </aside>

            {/* MAIN APP CONTAINER */}
            <div className="main flex flex-col h-screen overflow-hidden">
                
                {/* TOP BAR */}
                <div className="top shrink-0 border-b border-[var(--rule)] pb-4">
                    <div>
                        <h1>{currentTabInfo?.label || 'Overview'}</h1>
                        <p className="muted text-xs mt-0.5">{currentTabInfo?.desc}</p>
                    </div>

                    <div className="flex items-center gap-3">
                        <Link
                            to="/customer/dashboard"
                            target="_blank"
                            className="btn outline sm"
                        >
                            <span>Open store ↗</span>
                        </Link>

                        <div className="flex items-center gap-2 pl-3 border-l border-[var(--rule)]">
                            <span className="tag t2">● Active shift</span>
                            <span className="text-xs font-semibold text-[var(--ink)]">Staff register</span>
                        </div>
                    </div>
                </div>

                {/* CONTENT AREA */}
                <div className="flex-1 overflow-y-auto pt-4">
                    {/* View 1: POS Terminal */}
                    {activeTab === 'pos' && (
                        <div className="h-full">
                            <PosTerminal onOrderPlaced={fetchDashboardData} />
                        </div>
                    )}

                    {/* View 2: Live Kitchen Queue */}
                    {activeTab === 'orders' && (
                        <div className="max-w-6xl pb-12">
                            <OrderManagement />
                        </div>
                    )}

                    {/* View 3: Tables & Floor Map */}
                    {activeTab === 'tables' && (
                        <div className="max-w-6xl pb-12 space-y-6">
                            <div className="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
                                <div>
                                    <h2 style={{ fontSize: '20px' }}>Floor plan & seating</h2>
                                    <p className="muted text-xs">Monitor table reservations and guest occupancy.</p>
                                </div>
                                <button
                                    onClick={() => setActiveTab('pos')}
                                    className="btn accent sm"
                                >
                                    + Open POS register
                                </button>
                            </div>
                            <PosTableManager onSelectTable={() => setActiveTab('pos')} />
                        </div>
                    )}

                    {/* View 4: Menu Studio */}
                    {activeTab === 'menu' && (
                        <div className="max-w-6xl pb-12">
                            <MenuManagement />
                        </div>
                    )}

                    {/* View 5: Payment Audit */}
                    {activeTab === 'payment' && (
                        <div className="max-w-6xl pb-12">
                            <PaymentManagement />
                        </div>
                    )}

                    {/* View 6: Delivery Sessions */}
                    {activeTab === 'sessions' && (
                        <div className="max-w-6xl pb-12">
                            <SessionManagement />
                        </div>
                    )}

                    {/* View 7: Branches */}
                    {activeTab === 'restaurants' && (
                        <div className="max-w-6xl pb-12">
                            <RestaurantManagement />
                        </div>
                    )}

                    {/* View 8: Storefront Preview */}
                    {activeTab === 'preview' && (
                        <div className="max-w-6xl pb-12 space-y-4">
                            <div className="card p-3 bg-white flex items-center justify-between text-xs muted">
                                <span>Viewing live customer storefront layout. Changes reflect immediately.</span>
                                <button 
                                    onClick={() => { setActiveTab('designer'); setEditingSection('slideshow'); }}
                                    className="btn outline sm text-xs"
                                >
                                    Edit in Designer
                                </button>
                            </div>
                            <div className="card overflow-hidden bg-white">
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
                        </div>
                    )}

                    {/* View 9: Dashboard Designer (Storefront Studio) */}
                    {activeTab === 'designer' && (
                        <div className="max-w-7xl pb-12">
                            <DashboardDesigner 
                                key={editingSection || 'hero'} 
                                initialTab={editingSection || 'hero'} 
                            />
                        </div>
                    )}

                    {/* View 10: Team Directory */}
                    {activeTab === 'team' && (
                        <div className="max-w-5xl pb-12 space-y-6">
                            {showInviteForm ? (
                                <InviteAdmin onCancel={(success) => {
                                    setShowInviteForm(false);
                                    if (success) fetchDashboardData();
                                }} />
                            ) : (
                                <>
                                    <div className="flex justify-between items-center pb-3 border-b border-[var(--rule)]">
                                        <div>
                                            <h2 style={{ fontSize: '20px' }}>Kitchen team directory</h2>
                                            <p className="muted text-xs">Manage administrators and staff members</p>
                                        </div>
                                        <button
                                            onClick={() => setShowInviteForm(true)}
                                            className="btn accent sm"
                                        >
                                            + Invite admin
                                        </button>
                                    </div>

                                    {/* KPI cards */}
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

                                    {/* Admins Table */}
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
                                                        <td className="muted text-xs">{new Date(admin.created_at).toLocaleDateString()}</td>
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
