import ReceiptViewer from './ReceiptViewer';
import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import OrderLine from './OrderLine';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const STATUS_TAG_CLASS = {
    pending: 'tag t0',
    preparing: 'tag t1',
    ready: 'tag t2',
    completed: 'tag t3',
    cancelled: 'tag tl'
};

function formatTime(value) {
    if (!value) return '';
    return new Date(value).toLocaleTimeString('en-MY', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

function getElapsedMinutes(createdAt) {
    if (!createdAt) return 0;
    const diffMs = Date.now() - new Date(createdAt).getTime();
    return Math.max(0, Math.floor(diffMs / 60000));
}

export default function OrderManagement() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [savingOrderId, setSavingOrderId] = useState(null);
    const [deletingOrderId, setDeletingOrderId] = useState(null);
    const [authFailed, setAuthFailed] = useState(false);
    const [refreshEnabled, setRefreshEnabled] = useState(true);
    const [viewMode, setViewMode] = useState('kanban'); // 'kanban' or 'table'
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

    // Filter by search query
    const filteredOrders = orders.filter(o => {
        if (!searchQuery.trim()) return true;
        const query = searchQuery.toLowerCase();
        return (
            String(o.order_number).toLowerCase().includes(query) ||
            (o.customer_name && o.customer_name.toLowerCase().includes(query)) ||
            (o.customer_phone && o.customer_phone.includes(query))
        );
    });

    const pendingOrders = filteredOrders.filter(o => o.status === 'pending');
    const preparingOrders = filteredOrders.filter(o => o.status === 'preparing');
    const readyOrders = filteredOrders.filter(o => o.status === 'ready');
    const completedOrders = filteredOrders.filter(o => o.status === 'completed');

    if (loading) {
        return (
            <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map(n => (
                        <div key={n} className="h-24 card skeleton-shimmer" />
                    ))}
                </div>
                <div className="h-72 card skeleton-shimmer" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            
            {/* Top Operational Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--rule)]">
                
                {/* Search in Queue */}
                <div className="relative flex-1 max-w-md">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search ticket #, customer name, or phone..."
                        className="input text-xs"
                    />
                </div>

                {/* Controls: View Switcher & Live Refresh */}
                <div className="flex items-center gap-2">
                    <div className="flex items-center p-0.5 rounded-lg border border-[var(--rule)] bg-white text-xs">
                        <button
                            type="button"
                            onClick={() => setViewMode('kanban')}
                            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                                viewMode === 'kanban' 
                                    ? 'bg-[var(--ink)] text-white' 
                                    : 'muted hover:text-[var(--ink)]'
                            }`}
                        >
                            Kitchen columns
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('table')}
                            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                                viewMode === 'table' 
                                    ? 'bg-[var(--ink)] text-white' 
                                    : 'muted hover:text-[var(--ink)]'
                            }`}
                        >
                            Table list
                        </button>
                    </div>

                    <button
                        onClick={loadOrders}
                        className="btn outline sm"
                    >
                        ↻ Refresh
                    </button>
                </div>
            </div>

            {error && (
                <div className="card p-3 border border-[var(--late)] bg-[#FCE4E1] text-[var(--late)] text-xs">
                    {error}
                </div>
            )}

            {/* KITCHEN COLUMNS VIEW (from reference.html) */}
            {viewMode === 'kanban' && (
                <div className="kcols">
                    
                    {/* Column 1: New / Pending */}
                    <div className="kcol">
                        <h2>
                            <span>New</span>
                            <span className="muted">{pendingOrders.length}</span>
                        </h2>

                        <div className="space-y-3">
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
                                <p className="muted text-xs p-4 text-center">Nothing here. New orders appear in this column.</p>
                            )}
                        </div>
                    </div>

                    {/* Column 2: Cooking / Preparing */}
                    <div className="kcol">
                        <h2>
                            <span>Cooking</span>
                            <span className="muted">{preparingOrders.length}</span>
                        </h2>

                        <div className="space-y-3">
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
                                <p className="muted text-xs p-4 text-center">Kitchen station is clear.</p>
                            )}
                        </div>
                    </div>

                    {/* Column 3: Ready for Customer / Dispatch */}
                    <div className="kcol">
                        <h2>
                            <span>Ready</span>
                            <span className="muted">{readyOrders.length}</span>
                        </h2>

                        <div className="space-y-3">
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
                                <p className="muted text-xs p-4 text-center">No orders awaiting pickup.</p>
                            )}
                        </div>
                    </div>

                    {/* Column 4: Served / Completed */}
                    <div className="kcol">
                        <h2>
                            <span>Served</span>
                            <span className="muted">{completedOrders.length}</span>
                        </h2>

                        <div className="space-y-3">
                            {completedOrders.slice(0, 10).map(order => (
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
                                <p className="muted text-xs p-4 text-center">No completed tickets yet.</p>
                            )}
                        </div>
                    </div>

                </div>
            )}

            {/* TABLE LIST VIEW */}
            {viewMode === 'table' && (
                <div className="card overflow-hidden">
                    <div className="overflow-x-auto">
                        <table>
                            <thead>
                                <tr>
                                    <th>Ticket</th>
                                    <th>Customer</th>
                                    <th>Fulfillment / Table</th>
                                    <th>Time</th>
                                    <th>Total</th>
                                    <th>Stage & Dispatch</th>
                                    <th>Payment</th>
                                    <th style={{ textAlign: 'right' }}>Delete</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredOrders.map((order) => {
                                    const nextStatus = getNextStatus(order);
                                    const nextLabel = getStatusButtonLabel(order);

                                    return (
                                        <tr key={order.id}>
                                            <td className="font-semibold text-[var(--ink)]">
                                                #{order.order_number}
                                            </td>
                                            <td>
                                                <div className="font-medium text-[var(--ink)]">{order.customer_name}</div>
                                                <div className="muted text-xs">{order.customer_phone}</div>
                                            </td>
                                            <td>
                                                <span className="capitalize font-medium block">
                                                    {order.order_type.replace('_', ' ')}
                                                </span>
                                                {order.order_type === 'delivery' && (
                                                    <div className="muted text-xs truncate max-w-xs" title={order.delivery_address}>
                                                        {order.delivery_address}
                                                    </div>
                                                )}
                                                {order.order_type === 'dine_in' && (
                                                    <div className="muted text-xs">
                                                        {order.table_number ? `Table ${order.table_number}` : 'Table unassigned'} ({order.dine_in_pax}pax)
                                                    </div>
                                                )}
                                            </td>
                                            <td className="muted text-xs">
                                                {formatTime(order.created_at)}
                                            </td>
                                            <td className="font-semibold text-[var(--ink)]">
                                                RM {Number(order.total).toFixed(2)}
                                            </td>
                                            <td>
                                                {nextStatus && nextLabel ? (
                                                    <button
                                                        type="button"
                                                        disabled={savingOrderId === order.id}
                                                        onClick={() => updateStatus(order.id, nextStatus)}
                                                        className="btn accent sm"
                                                    >
                                                        {savingOrderId === order.id ? 'Saving...' : nextLabel}
                                                    </button>
                                                ) : (
                                                    <span className={STATUS_TAG_CLASS[order.status] || 'tag t3'}>
                                                        {order.statusLabel || order.status}
                                                    </span>
                                                )}
                                            </td>
                                            <td>
                                                <div className="flex flex-col gap-1 items-start">
                                                    <span className={`tag ${
                                                        order.payment_status === 'paid' ? 't2' :
                                                        order.payment_status === 'failed' ? 'tl' : 't1'
                                                    }`}>
                                                        {(order.payment_status || 'Pending').replace('_', ' ')}
                                                    </span>
                                                    {order.payment_method === 'qr_code' && order.payment_status === 'pending_verification' && order.payment_receipt_url && (
                                                        <div className="flex items-center gap-1 mt-1">
                                                            <ReceiptViewer orderId={order.id} />
                                                            <button
                                                                onClick={() => handleVerifyPayment(order.id)}
                                                                className="btn outline sm text-xs"
                                                                style={{ height: '24px', padding: '0 8px' }}
                                                            >
                                                                Verify
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                            <td style={{ textAlign: 'right' }}>
                                                <button
                                                    disabled={deletingOrderId === order.id}
                                                    onClick={() => handleDeleteOrder(order.id)}
                                                    className="btn outline sm text-[var(--late)]"
                                                    style={{ height: '28px', padding: '0 8px' }}
                                                    title="Delete order"
                                                >
                                                    ✕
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

// Order Ticket Card (closely matches .card.kt in reference.html)
function OrderTicketCard({ order, saving, onAdvance, advanceLabel, onDelete, onVerifyPayment }) {
    const elapsed = getElapsedMinutes(order.created_at);
    const isLate = elapsed >= 12 && order.status !== 'completed';

    const locationText = order.order_type === 'dine_in'
        ? (order.table_number ? `Table ${order.table_number}` : 'Dine in')
        : order.order_type === 'delivery'
        ? 'Delivery'
        : 'Pickup';

    return (
        <div className="card kt">
            {/* Header */}
            <div className="hd">
                <span>#{order.order_number} · {locationText}</span>
                <span className={`tag ${isLate ? 'tl' : 't3'}`}>
                    {elapsed} min
                </span>
            </div>

            {/* Customer Details */}
            <div className="text-xs muted mt-1">
                <span className="text-[var(--ink)] font-medium">{order.customer_name}</span>
                {order.customer_phone ? ` · ${order.customer_phone}` : ''}
            </div>

            {/* Items List */}
            <ul>
                {(order.items || []).map((it, idx) => (
                    <li key={idx} className="text-sm">
                        <b>{it.quantity}×</b>
                        <span className="flex-1 min-w-0 truncate">{it.name}</span>
                        {it.remarks && <small className="tag tm ml-1 truncate max-w-[100px]">{it.remarks}</small>}
                    </li>
                ))}
            </ul>

            {/* 4-Stop Order Progress Line */}
            <div className="my-2">
                <OrderLine status={order.status} />
            </div>

            {/* Total & Payment Status */}
            <div className="flex items-center justify-between text-xs muted pt-2 border-t border-[#F0EDE8]">
                <span>Total: <b className="text-[var(--ink)]">RM {Number(order.total).toFixed(2)}</b></span>
                <span className={`tag ${order.payment_status === 'paid' ? 't2' : 't1'}`}>
                    {order.payment_status || 'Unpaid'}
                </span>
            </div>

            {/* Receipt Verification if pending */}
            {order.payment_method === 'qr_code' && order.payment_status === 'pending_verification' && (
                <div className="mt-2 pt-2 border-t border-[#F0EDE8] flex items-center justify-between">
                    <ReceiptViewer orderId={order.id} />
                    <button
                        onClick={onVerifyPayment}
                        className="btn outline sm text-xs"
                    >
                        Verify payment
                    </button>
                </div>
            )}

            {/* Advance Action Button */}
            {onAdvance && advanceLabel ? (
                <button
                    type="button"
                    disabled={saving}
                    onClick={onAdvance}
                    className="btn accent w-full mt-3"
                >
                    {saving ? 'Updating...' : advanceLabel}
                </button>
            ) : null}

            {/* Delete button */}
            <div className="pt-2 text-right">
                <button
                    type="button"
                    onClick={onDelete}
                    className="text-xs muted hover:text-[var(--late)] transition-colors"
                >
                    Remove ticket
                </button>
            </div>
        </div>
    );
}
