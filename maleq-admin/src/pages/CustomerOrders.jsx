import { useEffect, useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Layout from '../components/Layout';
import { OrderContext } from '../context/orderContextValue';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const ORDER_STATUS_STYLES = {
    pending: 'bg-amber-50 text-amber-800 border-amber-200',
    preparing: 'bg-orange-50 text-[#de4f02] border-orange-200',
    ready: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    completed: 'bg-slate-100 text-slate-800 border-slate-200',
    cancelled: 'bg-red-50 text-red-800 border-red-200'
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
                    <div className="h-8 w-48 rounded-xl skeleton-shimmer" />
                    <div className="card p-6 rounded-3xl border border-slate-200 space-y-4">
                        {[1, 2, 3].map(n => (
                            <div key={n} className="flex justify-between items-center py-3 border-b border-slate-100 last:border-0">
                                <div className="space-y-2">
                                    <div className="h-4 w-32 rounded skeleton-shimmer" />
                                    <div className="h-3 w-48 rounded skeleton-shimmer" />
                                </div>
                                <div className="h-8 w-24 rounded-xl skeleton-shimmer" />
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
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#de4f02]">Account Archive</span>
                        <h1 className="font-display text-3xl font-black text-slate-900 mt-0.5">Your Meal History</h1>
                        <p className="text-xs text-slate-500 font-medium mt-1">
                            Review your recent orders, payment receipts, and live delivery status.
                        </p>
                    </div>

                    <Link
                        to="/customer/order"
                        onClick={() => setCurrentStep('type')}
                        className="btn-base btn-primary text-xs py-2.5 px-4 rounded-xl self-start sm:self-auto font-bold"
                    >
                        + New Order
                    </Link>
                </div>

                {error && (
                    <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                        {error}
                    </div>
                )}

                {orders.length === 0 && !error ? (
                    <div className="card p-12 sm:p-16 rounded-3xl border border-dashed border-slate-200 bg-white text-center space-y-4 max-w-xl mx-auto shadow-sm">
                        <div className="w-16 h-16 rounded-3xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#de4f02] text-2xl mx-auto shadow-xs">
                            🧾
                        </div>
                        <h3 className="font-display text-2xl font-black text-slate-900">No previous orders found</h3>
                        <p className="text-xs text-slate-500 font-medium max-w-sm mx-auto leading-relaxed">
                            Looks like you haven't placed an order with this account yet. Check out today's fresh specials and slow-simmered dishes!
                        </p>
                        <div className="pt-2">
                            <Link
                                to="/customer/order"
                                onClick={() => setCurrentStep('type')}
                                className="btn-base btn-primary text-xs py-3 px-6 rounded-2xl font-bold shadow-md"
                            >
                                Start First Order →
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div className="card p-0 rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                                        <th className="py-4 px-6">Ticket</th>
                                        <th className="py-4 px-6">Fulfillment</th>
                                        <th className="py-4 px-6">Status</th>
                                        <th className="py-4 px-6">Date & Time</th>
                                        <th className="py-4 px-6">Total</th>
                                        <th className="py-4 px-6">Payment</th>
                                        <th className="py-4 px-6 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 font-medium">
                                    {orders.map((order) => (
                                        <tr key={order.id} className="hover:bg-slate-50/50 transition-colors">
                                            <td className="py-4 px-6 font-bold text-slate-900">
                                                #{order.order_number}
                                            </td>
                                            <td className="py-4 px-6 capitalize text-slate-700">
                                                {order.order_type.replace('_', ' ')}
                                            </td>
                                            <td className="py-4 px-6">
                                                <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${ORDER_STATUS_STYLES[order.status] || 'bg-slate-100 text-slate-800'}`}>
                                                    {order.statusLabel || order.status}
                                                </span>
                                            </td>
                                            <td className="py-4 px-6 text-slate-500">
                                                {formatDate(order.created_at)}
                                            </td>
                                            <td className="py-4 px-6 font-black text-slate-900 tabular-num">
                                                RM {Number(order.total).toFixed(2)}
                                            </td>
                                            <td className="py-4 px-6">
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="font-bold text-slate-800 capitalize">
                                                        {order.payment_method ? order.payment_method.replace('_', ' ') : 'Cash'}
                                                    </span>
                                                    <span className={`text-[10px] font-bold uppercase tracking-wider ${
                                                        order.payment_status === 'paid' ? 'text-emerald-700' :
                                                        order.payment_status === 'failed' ? 'text-red-700' : 'text-amber-700'
                                                    }`}>
                                                        {(order.payment_status || 'Pending').replace('_', ' ')}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-4 px-6 text-right">
                                                <Link
                                                    to={order.tracking_token ? `/track-order/${order.tracking_token}` : '/track-order'}
                                                    className="btn-base text-xs py-1.5 px-3 bg-orange-50 text-[#de4f02] hover:bg-[#de4f02] hover:text-white rounded-xl transition-colors font-bold inline-flex"
                                                >
                                                    Track Live →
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
