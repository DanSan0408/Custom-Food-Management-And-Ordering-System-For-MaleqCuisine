import ReceiptViewer from './ReceiptViewer';
import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const ORDER_STATUS_STYLES = {
    pending: 'bg-amber-50 text-amber-800 border-amber-200',
    preparing: 'bg-orange-50 text-[#de4f02] border-orange-200',
    ready: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    completed: 'bg-slate-100 text-slate-800 border-slate-200',
    cancelled: 'bg-red-50 text-red-800 border-red-200'
};

function formatTime(value) {
    if (!value) return '';
    return new Date(value).toLocaleTimeString('en-MY', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

export default function OrderManagement() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [savingOrderId, setSavingOrderId] = useState(null);
    const [deletingOrderId, setDeletingOrderId] = useState(null);
    const [authFailed, setAuthFailed] = useState(false);
    const [refreshEnabled, setRefreshEnabled] = useState(true);
    const [viewMode, setViewMode] = useState('kanban'); // 'kanban' (DineSync style) or 'table'
    const [searchQuery, setSearchQuery] = useState('');

    const getAuthToken = () => localStorage.getItem('accessToken') || localStorage.getItem('token');

    const loadOrders = useCallback(async () => {
        try {
            const token = getAuthToken();
            if (!token) {
                setAuthFailed(true);
                setError('Session expired or missing. Please sign in again.');
                setOrders([]);
                return;
            }

            const response = await axios.get(`${API_BASE}/api/admin/orders`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            setOrders(response.data.orders || []);
            setError('');
            setAuthFailed(false);
        } catch (fetchError) {
            const message = fetchError.response?.data?.message || 'Failed to load live kitchen orders';
            setError(message);

            if (fetchError.response?.status === 401 || fetchError.response?.status === 403) {
                setAuthFailed(true);
                setRefreshEnabled(false);
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadOrders();
        if (!refreshEnabled) return undefined;
        const interval = setInterval(loadOrders, 5000);
        return () => clearInterval(interval);
    }, [refreshEnabled, loadOrders]);

    const updateStatus = async (orderId, status) => {
        try {
            setSavingOrderId(orderId);
            const token = getAuthToken();
            await axios.patch(
                `${API_BASE}/api/admin/orders/${orderId}/status`,
                { status },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            await loadOrders();
        } catch (updateError) {
            setError(updateError.response?.data?.message || 'Failed to update order status');
        } finally {
            setSavingOrderId(null);
        }
    };

    const getNextStatus = (order) => {
        if (order.status === 'pending') return 'preparing';
        if (order.status === 'preparing') return 'ready';
        if (order.status === 'ready' && order.order_type === 'dine_in') return 'completed';
        return null;
    };

    const getStatusButtonLabel = (order) => {
        if (order.status === 'pending') return 'Start Cooking';
        if (order.status === 'preparing') {
            if (order.order_type === 'delivery') return 'Dispatch Driver';
            if (order.order_type === 'pickup') return 'Ready for Pickup';
            return 'Ready to Serve';
        }
        if (order.status === 'ready' && order.order_type === 'dine_in') {
            return 'Mark Table Served';
        }
        return null;
    };

    const handleDeleteOrder = async (orderId) => {
        if (!window.confirm('Delete this order ticket from the active register?')) return;
        try {
            setDeletingOrderId(orderId);
            const token = getAuthToken();
            await axios.delete(`${API_BASE}/api/admin/orders/${orderId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            await loadOrders();
        } catch (deleteError) {
            setError(deleteError.response?.data?.message || 'Failed to delete order');
        } finally {
            setDeletingOrderId(null);
        }
    };

    const handleVerifyPayment = async (orderId) => {
        try {
            const token = getAuthToken();
            await axios.put(`${API_BASE}/api/payment/orders/${orderId}/verify-payment`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            await loadOrders();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to verify payment');
        }
    };

    // Filter by search query (order number, customer name, phone)
    const filteredOrders = orders.filter(o => {
        if (!searchQuery.trim()) return true;
        const query = searchQuery.toLowerCase();
        return (
            String(o.order_number).toLowerCase().includes(query) ||
            (o.customer_name && o.customer_name.toLowerCase().includes(query)) ||
            (o.customer_phone && o.customer_phone.includes(query))
        );
    });

    // Bucket orders for DineSync Kanban
    const pendingOrders = filteredOrders.filter(o => o.status === 'pending');
    const preparingOrders = filteredOrders.filter(o => o.status === 'preparing');
    const readyOrders = filteredOrders.filter(o => o.status === 'ready');
    const completedOrders = filteredOrders.filter(o => o.status === 'completed');

    if (loading) {
        return (
            <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map(n => (
                        <div key={n} className="h-24 rounded-3xl skeleton-shimmer" />
                    ))}
                </div>
                <div className="h-72 rounded-3xl skeleton-shimmer" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            
            {/* Top Operational Bar (DineSync POS Header) */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                
                {/* Search in Queue */}
                <div className="relative flex-1 max-w-md">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search ticket #, customer name, or phone..."
                        className="input pl-10 text-xs py-2.5 rounded-2xl bg-slate-50 border-slate-200"
                    />
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                    </div>
                </div>

                {/* Controls: Kanban vs Table & Live Refresh */}
                <div className="flex items-center gap-2">
                    {/* View Switcher */}
                    <div className="flex items-center p-1 rounded-2xl bg-slate-100 border border-slate-200 text-xs font-bold">
                        <button
                            type="button"
                            onClick={() => setViewMode('kanban')}
                            className={`px-3 py-1.5 rounded-xl transition-all ${
                                viewMode === 'kanban' 
                                    ? 'bg-white text-slate-900 shadow-sm' 
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            📋 Kanban Board
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('table')}
                            className={`px-3 py-1.5 rounded-xl transition-all ${
                                viewMode === 'table' 
                                    ? 'bg-white text-slate-900 shadow-sm' 
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            📊 Table View
                        </button>
                    </div>

                    <button
                        onClick={loadOrders}
                        className="btn-base btn-secondary text-xs py-2 px-3.5 rounded-xl font-bold flex items-center gap-1.5"
                    >
                        <span>↻ Sync</span>
                    </button>
                </div>
            </div>

            {error && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                    {error}
                </div>
            )}

            {/* DINESYNC KANBAN BOARD VIEW */}
            {viewMode === 'kanban' && (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-start">
                    
                    {/* Column 1: Incoming Orders (Pending) */}
                    <div className="space-y-3 bg-slate-50/70 p-4 rounded-3xl border border-slate-200">
                        <div className="flex items-center justify-between px-1">
                            <div className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                                <h4 className="font-display font-bold text-sm text-slate-900">Incoming Orders</h4>
                            </div>
                            <span className="text-xs font-black bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-full tabular-num">
                                {pendingOrders.length}
                            </span>
                        </div>

                        <div className="space-y-3 max-h-[calc(100vh-22rem)] overflow-y-auto pr-1 no-scrollbar">
                            {pendingOrders.map(order => (
                                <OrderTicketCard 
                                    key={order.id} 
                                    order={order} 
                                    saving={savingOrderId === order.id}
                                    onAdvance={() => updateStatus(order.id, getNextStatus(order))}
                                    advanceLabel={getStatusButtonLabel(order)}
                                    onDelete={() => handleDeleteOrder(order.id)}
                                    onVerifyPayment={() => handleVerifyPayment(order.id)}
                                />
                            ))}
                            {pendingOrders.length === 0 && (
                                <div className="p-6 text-center text-xs text-slate-400 font-medium border border-dashed border-slate-200 rounded-2xl">
                                    No incoming tickets
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Column 2: Kitchen Preparing */}
                    <div className="space-y-3 bg-slate-50/70 p-4 rounded-3xl border border-slate-200">
                        <div className="flex items-center justify-between px-1">
                            <div className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-[#de4f02] animate-pulse" />
                                <h4 className="font-display font-bold text-sm text-slate-900">Wok Cooking</h4>
                            </div>
                            <span className="text-xs font-black bg-orange-100 text-[#de4f02] px-2.5 py-0.5 rounded-full tabular-num">
                                {preparingOrders.length}
                            </span>
                        </div>

                        <div className="space-y-3 max-h-[calc(100vh-22rem)] overflow-y-auto pr-1 no-scrollbar">
                            {preparingOrders.map(order => (
                                <OrderTicketCard 
                                    key={order.id} 
                                    order={order} 
                                    saving={savingOrderId === order.id}
                                    onAdvance={() => updateStatus(order.id, getNextStatus(order))}
                                    advanceLabel={getStatusButtonLabel(order)}
                                    onDelete={() => handleDeleteOrder(order.id)}
                                    onVerifyPayment={() => handleVerifyPayment(order.id)}
                                />
                            ))}
                            {preparingOrders.length === 0 && (
                                <div className="p-6 text-center text-xs text-slate-400 font-medium border border-dashed border-slate-200 rounded-2xl">
                                    Kitchen is clear
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Column 3: Ready for Pickup / Delivery */}
                    <div className="space-y-3 bg-slate-50/70 p-4 rounded-3xl border border-slate-200">
                        <div className="flex items-center justify-between px-1">
                            <div className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                                <h4 className="font-display font-bold text-sm text-slate-900">Ready for Customer</h4>
                            </div>
                            <span className="text-xs font-black bg-emerald-100 text-emerald-900 px-2.5 py-0.5 rounded-full tabular-num">
                                {readyOrders.length}
                            </span>
                        </div>

                        <div className="space-y-3 max-h-[calc(100vh-22rem)] overflow-y-auto pr-1 no-scrollbar">
                            {readyOrders.map(order => (
                                <OrderTicketCard 
                                    key={order.id} 
                                    order={order} 
                                    saving={savingOrderId === order.id}
                                    onAdvance={() => updateStatus(order.id, getNextStatus(order))}
                                    advanceLabel={getStatusButtonLabel(order)}
                                    onDelete={() => handleDeleteOrder(order.id)}
                                    onVerifyPayment={() => handleVerifyPayment(order.id)}
                                />
                            ))}
                            {readyOrders.length === 0 && (
                                <div className="p-6 text-center text-xs text-slate-400 font-medium border border-dashed border-slate-200 rounded-2xl">
                                    No orders awaiting dispatch
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Column 4: Completed */}
                    <div className="space-y-3 bg-slate-50/70 p-4 rounded-3xl border border-slate-200">
                        <div className="flex items-center justify-between px-1">
                            <div className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                                <h4 className="font-display font-bold text-sm text-slate-900">Completed</h4>
                            </div>
                            <span className="text-xs font-black bg-slate-200 text-slate-800 px-2.5 py-0.5 rounded-full tabular-num">
                                {completedOrders.length}
                            </span>
                        </div>

                        <div className="space-y-3 max-h-[calc(100vh-22rem)] overflow-y-auto pr-1 no-scrollbar">
                            {completedOrders.slice(0, 15).map(order => (
                                <OrderTicketCard 
                                    key={order.id} 
                                    order={order} 
                                    saving={savingOrderId === order.id}
                                    onAdvance={null}
                                    advanceLabel={null}
                                    onDelete={() => handleDeleteOrder(order.id)}
                                    onVerifyPayment={() => handleVerifyPayment(order.id)}
                                />
                            ))}
                            {completedOrders.length === 0 && (
                                <div className="p-6 text-center text-xs text-slate-400 font-medium border border-dashed border-slate-200 rounded-2xl">
                                    No completed tickets yet
                                </div>
                            )}
                        </div>
                    </div>

                </div>
            )}

            {/* DINESYNC TABLE VIEW */}
            {viewMode === 'table' && (
                <div className="card p-0 rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead>
                                <tr className="border-b border-slate-100 bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                                    <th className="py-3.5 px-4">Ticket</th>
                                    <th className="py-3.5 px-4">Customer</th>
                                    <th className="py-3.5 px-4">Fulfillment / Table</th>
                                    <th className="py-3.5 px-4">Time</th>
                                    <th className="py-3.5 px-4">Total</th>
                                    <th className="py-3.5 px-4">Status & Dispatch</th>
                                    <th className="py-3.5 px-4">Payment</th>
                                    <th className="py-3.5 px-4 text-right">Delete</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium">
                                {filteredOrders.map((order) => {
                                    const nextStatus = getNextStatus(order);
                                    const nextLabel = getStatusButtonLabel(order);

                                    return (
                                        <tr key={order.id} className="hover:bg-slate-50/60 transition-colors">
                                            <td className="py-3.5 px-4 font-black text-slate-900 tabular-num">
                                                #{order.order_number}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <p className="font-bold text-slate-900">{order.customer_name}</p>
                                                <p className="text-[11px] text-slate-400 tabular-num">{order.customer_phone}</p>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span className="font-bold capitalize text-slate-800 block">
                                                    {order.order_type.replace('_', ' ')}
                                                </span>
                                                {order.order_type === 'delivery' && (
                                                    <p className="text-[11px] text-slate-500 truncate max-w-xs" title={order.delivery_address}>
                                                        📍 {order.delivery_address}
                                                    </p>
                                                )}
                                                {order.order_type === 'dine_in' && (
                                                    <p className="text-[11px] text-slate-500">
                                                        🪑 {order.table_number ? `Table ${order.table_number}` : 'No table assigned'} ({order.dine_in_pax}pax)
                                                    </p>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-500 tabular-num">
                                                {formatTime(order.created_at)}
                                            </td>
                                            <td className="py-3.5 px-4 font-black text-slate-900 tabular-num">
                                                RM {Number(order.total).toFixed(2)}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                {nextStatus && nextLabel ? (
                                                    <button
                                                        type="button"
                                                        disabled={savingOrderId === order.id}
                                                        onClick={() => updateStatus(order.id, nextStatus)}
                                                        className="btn-base text-[11px] py-1.5 px-3 bg-[#de4f02] text-white hover:bg-[#c74300] font-bold rounded-xl shadow-xs transition-transform flex items-center gap-1.5"
                                                    >
                                                        {savingOrderId === order.id ? (
                                                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                        ) : (
                                                            <span>⚡ {nextLabel}</span>
                                                        )}
                                                    </button>
                                                ) : (
                                                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${ORDER_STATUS_STYLES[order.status] || 'bg-slate-100 text-slate-800'}`}>
                                                        {order.statusLabel || order.status}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <div className="flex flex-col gap-1 items-start">
                                                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                                                        order.payment_status === 'paid' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' :
                                                        order.payment_status === 'failed' ? 'bg-red-50 text-red-800 border border-red-200' :
                                                        'bg-amber-50 text-amber-800 border border-amber-200'
                                                    }`}>
                                                        {(order.payment_status || 'Pending').replace('_', ' ')}
                                                    </span>
                                                    {order.payment_method === 'qr_code' && order.payment_status === 'pending_verification' && order.payment_receipt_url && (
                                                        <div className="flex items-center gap-1 mt-1">
                                                            <ReceiptViewer orderId={order.id} />
                                                            <button
                                                                onClick={() => handleVerifyPayment(order.id)}
                                                                className="text-[10px] font-bold px-2 py-0.5 bg-emerald-600 text-white rounded hover:bg-emerald-700"
                                                            >
                                                                Verify
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 text-right">
                                                <button
                                                    disabled={deletingOrderId === order.id}
                                                    onClick={() => handleDeleteOrder(order.id)}
                                                    className="text-slate-300 hover:text-red-600 p-1 rounded transition-colors"
                                                    title="Delete order"
                                                >
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

        </div>
    );
}

// DineSync Order Ticket Card Subcomponent
function OrderTicketCard({ order, saving, onAdvance, advanceLabel, onDelete, onVerifyPayment }) {
    return (
        <div className="card p-4 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-3">
            {/* Header: Ticket # & Mode Badge */}
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div>
                    <span className="font-display font-black text-base text-slate-900 tabular-num">
                        #{order.order_number}
                    </span>
                    <span className="text-[10px] text-slate-400 block tabular-num">
                        {formatTime(order.created_at)}
                    </span>
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {order.order_type.replace('_', ' ')}
                </span>
            </div>

            {/* Customer & Location */}
            <div>
                <p className="font-bold text-xs text-slate-900 truncate">{order.customer_name}</p>
                <p className="text-[11px] text-slate-500 tabular-num">{order.customer_phone}</p>
                {order.order_type === 'delivery' && order.delivery_address && (
                    <p className="text-[10px] text-slate-500 truncate mt-1 bg-slate-50 p-1.5 rounded-lg border border-slate-100" title={order.delivery_address}>
                        📍 {order.delivery_address}
                    </p>
                )}
                {order.order_type === 'dine_in' && (
                    <p className="text-[10px] text-slate-600 mt-1 font-semibold">
                        🪑 {order.table_number ? `Table ${order.table_number}` : 'No table assigned'} ({order.dine_in_pax}pax)
                    </p>
                )}
            </div>

            {/* Price & Payment */}
            <div className="flex items-center justify-between pt-1 text-xs">
                <span className="font-bold text-slate-500">Total:</span>
                <span className="font-black text-slate-900 tabular-num">
                    RM {Number(order.total).toFixed(2)}
                </span>
            </div>

            {/* Actions */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                {onAdvance && advanceLabel ? (
                    <button
                        type="button"
                        disabled={saving}
                        onClick={onAdvance}
                        className="btn-base text-[11px] py-1.5 px-3 bg-[#de4f02] text-white hover:bg-[#c74300] font-bold rounded-xl shadow-xs transition-transform flex-1 flex items-center justify-center gap-1"
                    >
                        {saving ? (
                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                            <span>⚡ {advanceLabel}</span>
                        )}
                    </button>
                ) : (
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        {order.statusLabel || order.status}
                    </span>
                )}

                <button
                    type="button"
                    onClick={onDelete}
                    className="text-slate-300 hover:text-red-600 p-1.5 rounded-lg transition-colors"
                    title="Delete ticket"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                </button>
            </div>
        </div>
    );
}
