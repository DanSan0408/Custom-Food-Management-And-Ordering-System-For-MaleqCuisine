import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useLocation, Link } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/Header';
import OrderLine from '../components/OrderLine';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const STATUS_TAG_CLASS = {
    pending: 'tag t0',
    preparing: 'tag t1',
    ready: 'tag t2',
    completed: 'tag t3',
    cancelled: 'tag tl'
};

export default function OrderTracking() {
    const { trackingToken } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(Boolean(trackingToken));
    const [error, setError] = useState('');
    const [confirming, setConfirming] = useState(false);
    const [notice, setNotice] = useState(location.state?.paymentError || '');
    const [trackingLink, setTrackingLink] = useState(localStorage.getItem('lastOrderTrackingToken') || '');
    const [copied, setCopied] = useState(false);

    const hasOrderToken = Boolean(trackingToken);

    const loadOrder = useCallback(async () => {
        try {
            const response = await axios.get(`${API_BASE}/api/orders/track/${trackingToken}`);
            setOrder(response.data.order);
            setError('');
        } catch (fetchError) {
            setError(fetchError.response?.data?.message || 'Failed to load order tracking details.');
        } finally {
            setLoading(false);
        }
    }, [trackingToken]);

    useEffect(() => {
        if (!trackingToken) return undefined;
        loadOrder();
        const interval = setInterval(loadOrder, 4000);
        return () => clearInterval(interval);
    }, [trackingToken, loadOrder]);

    const handleLookupSubmit = (event) => {
        event.preventDefault();
        const match = trackingLink.trim().match(/(?:^|\/)([a-f0-9]{32})(?:[?#].*)?$/i);
        if (!match) { 
            setError('Please enter a valid 32-character tracking code or order URL.'); 
            return; 
        }
        navigate(`/track-order/${match[1]}`);
    };

    const handleConfirm = async () => {
        try {
            setConfirming(true);
            setNotice('');
            const action = order.order_type === 'pickup' ? 'picked_up' : 'received';
            const response = await axios.patch(`${API_BASE}/api/orders/track/${trackingToken}/confirm`, { action });
            setOrder(response.data.order);
            setNotice('Your confirmation has been saved! Thank you for dining with Maleq Cuisine.');
        } catch (confirmError) {
            setError(confirmError.response?.data?.message || 'Failed to confirm order receipt.');
        } finally {
            setConfirming(false);
        }
    };

    const copyTrackingUrl = () => {
        navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[var(--ground)] text-[var(--text)] flex flex-col">
                <Header />
                <div className="flex-1 flex items-center justify-center p-8">
                    <div className="text-center space-y-3">
                        <div className="h-8 w-8 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin mx-auto" />
                        <h2 style={{ fontSize: '20px' }}>Loading live order status...</h2>
                        <p className="muted text-xs">Connecting to kitchen dispatch</p>
                    </div>
                </div>
            </div>
        );
    }

    if (!hasOrderToken) {
        return (
            <div className="min-h-screen bg-[var(--ground)] text-[var(--text)] flex flex-col">
                <Header />
                <main className="flex-1 max-w-lg mx-auto px-4 py-12 w-full flex items-center">
                    <div className="card p-8 w-full space-y-6">
                        <div>
                            <span className="tag tm mb-2">Order tracking</span>
                            <h1 style={{ fontSize: '24px' }}>Find your order</h1>
                            <p className="muted text-sm mt-1">
                                Enter your 32-character tracking token or paste your receipt link.
                            </p>
                        </div>

                        {error && (
                            <div className="card p-3 border border-[var(--late)] bg-[#FCE4E1] text-[var(--late)] text-xs">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleLookupSubmit} className="space-y-4">
                            <div className="fld">
                                <label className="label" htmlFor="lookup-token">Tracking code or order link</label>
                                <input
                                    id="lookup-token"
                                    type="text"
                                    value={trackingLink}
                                    onChange={(e) => setTrackingLink(e.target.value)}
                                    placeholder="Paste tracking token here"
                                    required
                                />
                            </div>

                            <button
                                type="submit"
                                className="btn accent lg w-full"
                            >
                                Look up order status →
                            </button>

                            <Link
                                to="/customer/dashboard"
                                className="btn outline w-full"
                            >
                                Return to home
                            </Link>
                        </form>
                    </div>
                </main>
            </div>
        );
    }

    if (error && !order) {
        return (
            <div className="min-h-screen bg-[var(--ground)] text-[var(--text)] flex flex-col">
                <Header />
                <main className="flex-1 max-w-md mx-auto px-4 py-12 w-full flex items-center">
                    <div className="card p-8 w-full text-center space-y-4">
                        <div className="text-4xl">🔍</div>
                        <h2 style={{ fontSize: '22px' }}>Order not found</h2>
                        <p className="muted text-sm">{error}</p>
                        <div className="pt-2 flex flex-col gap-2">
                            <Link to="/track-order" className="btn outline">
                                Try another code
                            </Link>
                            <Link to="/customer/dashboard" className="btn primary">
                                Return to menu
                            </Link>
                        </div>
                    </div>
                </main>
            </div>
        );
    }

    const orderTotal = order.items.reduce((sum, item) => sum + (Number(item.price) * item.quantity), 0).toFixed(2);

    return (
        <div className="min-h-screen bg-[var(--ground)] text-[var(--text)] flex flex-col">
            <Header />

            <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
                
                {/* Top Bar with Back and Copy actions */}
                <div className="flex items-center justify-between">
                    <Link
                        to="/customer/dashboard"
                        className="btn outline sm"
                    >
                        ← Back to home
                    </Link>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={copyTrackingUrl}
                            className="btn outline sm"
                        >
                            {copied ? '✓ Link copied' : 'Copy link'}
                        </button>
                        <span className="tag t2">● Live tracking</span>
                    </div>
                </div>

                {notice && (
                    <div className="card p-4 border border-[var(--ready)] bg-[#DDF1E5] text-[var(--ready)] text-sm font-medium">
                        {notice}
                    </div>
                )}

                {/* Main Order Card with 4-stop order progress line */}
                <div className="card p-6 sm:p-8 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--rule)]">
                        <div>
                            <span className="tag tm mb-1">Active ticket</span>
                            <h1 style={{ fontSize: '28px' }}>
                                Order #{order.order_number}
                            </h1>
                            <p className="muted text-sm mt-0.5">
                                Placed for <b className="text-[var(--ink)]">{order.customer_name}</b> ·{' '}
                                <span className="capitalize">{order.order_type.replace('_', ' ')}</span>
                            </p>
                        </div>

                        <div>
                            <span className={STATUS_TAG_CLASS[order.status] || 'tag t3'}>
                                {order.statusLabel || order.status}
                            </span>
                        </div>
                    </div>

                    {/* 4-Stop Progress Line from reference.html */}
                    <div className="py-2">
                        <OrderLine status={order.status} />
                    </div>
                </div>

                {/* Two-Column Details Breakdown */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                    
                    {/* Items Breakdown (7 cols) */}
                    <div className="md:col-span-7 card p-6 space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
                            <h3 style={{ fontSize: '18px' }}>Ordered dishes</h3>
                            <span className="text-xs muted">
                                {order.items.length} item{order.items.length === 1 ? '' : 's'}
                            </span>
                        </div>

                        <div className="space-y-3">
                            {order.items.map((item) => (
                                <div key={item.id} className="flex items-start justify-between gap-3 pb-3 border-b border-[#F0EDE8] last:border-b-0">
                                    <div>
                                        <div className="font-semibold text-sm text-[var(--ink)]">
                                            {item.quantity} × {item.name}
                                        </div>
                                        {item.remarks && (
                                            <div className="text-xs text-[var(--cook)] mt-0.5">
                                                Note: {item.remarks}
                                            </div>
                                        )}
                                    </div>
                                    <span className="font-medium text-sm text-[var(--ink)]">
                                        RM {(Number(item.price) * item.quantity).toFixed(2)}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="pt-4 border-t border-[var(--rule)] flex items-center justify-between font-semibold">
                            <span>Total</span>
                            <span className="text-lg text-[var(--accent)]">
                                RM {orderTotal}
                            </span>
                        </div>
                    </div>

                    {/* Fulfillment Info & Confirmation (5 cols) */}
                    <div className="md:col-span-5 space-y-6">
                        
                        {/* Fulfillment Info Card */}
                        <div className="card p-6 space-y-3">
                            <h3 style={{ fontSize: '16px' }}>Fulfillment info</h3>
                            
                            {order.order_type === 'delivery' && (
                                <div className="text-xs space-y-1">
                                    <span className="muted block">Hostel / Delivery location:</span>
                                    <p className="card p-3 bg-[var(--ground)] font-medium leading-relaxed">
                                        {order.delivery_address || 'Address provided at checkout'}
                                    </p>
                                </div>
                            )}

                            {order.order_type === 'dine_in' && (
                                <div className="text-xs space-y-2">
                                    <div className="flex justify-between">
                                        <span className="muted">Booking time:</span>
                                        <span className="font-medium text-[var(--ink)]">{order.dine_in_time || 'Immediate'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="muted">Table reserved:</span>
                                        <span className="font-medium text-[var(--ink)]">{order.table_number || 'Standard table'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="muted">Party size:</span>
                                        <span className="font-medium text-[var(--ink)]">{order.dine_in_pax} Guests</span>
                                    </div>
                                </div>
                            )}

                            {order.order_type === 'pickup' && (
                                <div className="text-xs space-y-1">
                                    <span className="muted block">Pickup counter:</span>
                                    <p className="card p-3 bg-[var(--ground)] font-medium leading-relaxed">
                                        Maleq Main Kitchen Counter. Please present your order #{order.order_number} to staff.
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Customer Confirmation Action Card */}
                        <div className="card p-6 space-y-3">
                            <h3 style={{ fontSize: '16px' }}>Order receipt</h3>
                            
                            {order.canCustomerConfirm ? (
                                <button
                                    onClick={handleConfirm}
                                    disabled={confirming}
                                    className="btn accent w-full"
                                >
                                    {confirming ? 'Saving confirmation...' : (order.customerActionLabel || 'Confirm food received')}
                                </button>
                            ) : (
                                <p className="text-xs muted leading-relaxed">
                                    {order.status === 'completed' 
                                        ? 'This order has been completed and marked as served. Enjoy your meal!' 
                                        : 'Kitchen will update the status in real time as your meal prepares.'}
                                </p>
                            )}

                            <Link
                                to="/customer/order"
                                className="btn outline w-full"
                            >
                                Place another order
                            </Link>
                        </div>

                    </div>

                </div>

            </main>
        </div>
    );
}
