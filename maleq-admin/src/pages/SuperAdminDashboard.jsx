import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export default function SuperAdminDashboard() {
    const [admins, setAdmins] = useState([]);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
                if (!token) return navigate('/login');

                const response = await axios.get(`${API_BASE}/api/superadmin/dashboard`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setAdmins(response.data.admins || []);
            } catch (error) {
                console.error(error);
                navigate('/login');
            }
        };
        fetchDashboardData();
    }, [navigate]);

    return (
        <div className="min-h-screen bg-[var(--ground)] text-[var(--text)] px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl space-y-6">
                
                {/* Header matching reference.html style */}
                <header className="card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-[var(--accent)] text-white flex items-center justify-center font-bold">
                            👑
                        </div>
                        <div>
                            <h1 className="text-xl font-semibold text-[var(--ink)]">Superadmin control room</h1>
                            <p className="text-xs text-[var(--muted)]">Admin accounts directory & management layer</p>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                        <Link to="/admin/dashboard" className="btn outline">
                            Point of sale
                        </Link>
                        <Link to="/superadmin/add-admin" className="btn accent">
                            + Add admin
                        </Link>
                        <Link to="/login" className="btn outline">
                            Logout
                        </Link>
                    </div>
                </header>

                {/* KPIs matching .kpis */}
                <div className="kpis">
                    <div className="card kpi">
                        <small>Total administrators</small>
                        <b>{admins.length}</b>
                        <span className="muted text-xs">Active management seats</span>
                    </div>
                    <div className="card kpi">
                        <small>System status</small>
                        <b style={{ color: 'var(--ready)' }}>Live</b>
                        <span className="muted text-xs">Backend operational</span>
                    </div>
                    <div className="card kpi">
                        <small>Security role</small>
                        <b style={{ fontSize: '20px', lineHeight: 2 }}>Superuser</b>
                        <span className="muted text-xs">Full authorization</span>
                    </div>
                </div>

                {/* Directory Table */}
                <div className="card p-0 overflow-hidden">
                    <div className="p-5 border-b border-[var(--rule)] flex justify-between items-center">
                        <div>
                            <h2 className="text-base font-semibold text-[var(--ink)]">Administrator directory</h2>
                            <p className="text-xs text-[var(--muted)] mt-0.5">Accounts authorized for kitchen, POS, and menu control.</p>
                        </div>
                        <span className="tag t3">{admins.length} total</span>
                    </div>

                    <table>
                        <thead>
                            <tr>
                                <th>Admin ID</th>
                                <th>Email</th>
                                <th>Created Date</th>
                                <th style={{ textAlign: 'right' }}>Role</th>
                            </tr>
                        </thead>
                        <tbody>
                            {admins.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="text-center py-8 text-[var(--muted)]">
                                        No admin records returned.
                                    </td>
                                </tr>
                            ) : (
                                admins.map((admin) => (
                                    <tr key={admin.id}>
                                        <td className="font-semibold text-[var(--ink)]">#{admin.id}</td>
                                        <td className="font-medium text-[var(--ink)]">{admin.email}</td>
                                        <td className="text-xs text-[var(--muted)]">
                                            {new Date(admin.created_at).toLocaleDateString()}
                                        </td>
                                        <td style={{ textAlign: 'right' }}>
                                            <span className="tag t2">Admin</span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
