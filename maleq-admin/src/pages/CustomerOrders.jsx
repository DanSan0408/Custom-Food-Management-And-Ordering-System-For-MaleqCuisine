import { useEffect, useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Layout from '../components/Layout';
import { OrderContext } from '../context/orderContextValue';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const STATUS_TAG_CLASS = {
    pending: 'tag t0',
    preparing: 'tag t1',
    ready: 'tag t2',
    completed: 'tag t3',
    cancelled: 'tag tl'
};

function formatDate(value) {
    if (!value) return '';
    const date = new Date(value);
    return date.toLocaleDateString('en-MY', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

export default function CustomerOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const { setCurrentStep } = useContext(OrderContext);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchUserOrders = async () => {
            const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
            
            if (!token) {
                navigate('/login');
                return;
            }

            try {
                const authResponse = await axios.get(`${API_BASE}/api/orders/user-orders`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setOrders(authResponse.data.orders || []);
            } catch (err) {
                setError(err.response?.data?.message || 'Failed to load your past orders.');
            } finally {
                setLoading(false);
            }
        };

        fetchUserOrders();
    }, [navigate]);

    if (loading) {
        return (
            <Layout pageTitle="My Orders">
                <div className="space-y-4">
                    <div className="h-8 w-48 skeleton-shimmer rounded" />
                    <div className="card p-6 space-y-4">
                        {[1, 2, 3].map(n => (
                            <div key={n} className="flex justify-between items-center py-3 border-b border-[var(--rule)] last:border-0">
                                <div className="space-y-2">
                                    <div className="h-4 w-32 skeleton-shimmer rounded" />
                                    <div className="h-3 w-48 skeleton-shimmer rounded" />
                                </div>
                                <div className="h-8 w-24 skeleton-shimmer rounded" />
                            </div>
                        ))}
                    </div>
                </div>
            </Layout>
        );
    }

    return (
        <Layout pageTitle="My Orders">
            <div className="space-y-6">
                
                {/* Header intro */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--rule)] pb-4">
                    <div>
                        <span className="tag tm mb-1">Account order history</span>
                        <h1 style={{ fontSize: '28px' }}>Your meal history</h1>
                        <p className="muted text-sm mt-0.5">
                            Review your recent tickets, payment status, and live kitchen tracking.
                        </p>
                    </div>

                    <Link
                        to="/customer/order"
                        onClick={() => setCurrentStep('type')}
                        className="btn accent"
                    >
                        + New order
                    </Link>
                </div>

                {error && (
                    <div className="card p-4 border border-[var(--late)] bg-[#FCE4E1] text-[var(--late)] text-sm">
                        {error}
                    </div>
                )}

                {orders.length === 0 && !error ? (
                    <div className="card p-12 text-center space-y-3">
                        <div className="text-4xl">🧾</div>
                        <h3 style={{ fontSize: '20px' }}>No previous orders found</h3>
                        <p className="muted text-sm max-w-sm mx-auto">
                            You have not placed an order yet. Browse today's fresh menu to start your first order.
                        </p>
                        <div className="pt-2">
                            <Link
                                to="/customer/order"
                                onClick={() => setCurrentStep('type')}
                                className="btn accent lg"
                            >
                                Start first order
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div className="card overflow-hidden">
                        <div className="overflow-x-auto">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Ticket</th>
                                        <th>Type</th>
                                        <th>Stage</th>
                                        <th>Date & time</th>
                                        <th>Total</th>
                                        <th>Payment</th>
                                        <th style={{ textAlign: 'right' }}>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {orders.map((order) => (
                                        <tr key={order.id}>
                                            <td className="font-semibold text-[var(--ink)]">
                                                #{order.order_number}
                                            </td>
                                            <td className="capitalize muted">
                                                {order.order_type.replace('_', ' ')}
                                            </td>
                                            <td>
                                                <span className={STATUS_TAG_CLASS[order.status] || 'tag t3'}>
                                                    {order.statusLabel || order.status}
                                                </span>
                                            </td>
                                            <td className="muted text-xs">
                                                {formatDate(order.created_at)}
                                            </td>
                                            <td className="font-semibold text-[var(--ink)]">
                                                RM {Number(order.total).toFixed(2)}
                                            </td>
                                            <td>
                                                <div className="text-xs">
                                                    <span className="font-medium text-[var(--ink)] capitalize">
                                                        {order.payment_method ? order.payment_method.replace('_', ' ') : 'Cash'}
                                                    </span>
                                                    <span className={`block text-[11px] ${
                                                        order.payment_status === 'paid' ? 'text-[var(--ready)]' :
                                                        order.payment_status === 'failed' ? 'text-[var(--late)]' : 'text-[var(--cook)]'
                                                    }`}>
                                                        {(order.payment_status || 'Pending').replace('_', ' ')}
                                                    </span>
                                                </div>
                                            </td>
                                            <td style={{ textAlign: 'right' }}>
                                                <Link
                                                    to={order.tracking_token ? `/track-order/${order.tracking_token}` : '/track-order'}
                                                    className="btn outline sm"
                                                >
                                                    Track live →
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

            </div>
        </Layout>
    );
}
