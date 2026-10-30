import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useLocation, Link } from 'react-router-dom';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const STATUS_BADGES = {
    pending: 'bg-amber-50 text-amber-800 border-amber-200',
    preparing: 'bg-orange-50 text-[#de4f02] border-orange-200',
    ready: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    completed: 'bg-slate-100 text-slate-800 border-slate-200',
    cancelled: 'bg-red-50 text-red-800 border-red-200'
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
            <div className="min-h-screen bg-[#faf8f5] flex items-center justify-center p-4">
                <div className="text-center space-y-4">
                    <div className="w-12 h-12 border-4 border-[#de4f02] border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="font-display text-xl font-bold text-slate-800">Connecting to Maleq Live Kitchen...</p>
                    <p className="text-xs text-slate-500">Retrieving real-time order status</p>
                </div>
            </div>
        );
    }

    if (!hasOrderToken) {
        return (
            <div className="min-h-screen bg-[#faf8f5] px-4 py-12 flex items-center justify-center">
                <div className="w-full max-w-xl card p-8 sm:p-10 rounded-3xl bg-white border border-slate-200 shadow-xl space-y-6">
                    <div className="space-y-2">
                        <span className="text-[11px] font-bold uppercase tracking-widest text-[#de4f02]">
                            Order Recovery
                        </span>
                        <h1 className="font-display text-3xl font-black text-slate-900">
                            Find Your Active Order
                        </h1>
                        <p className="text-sm text-slate-500 font-medium">
                            Enter the 32-character tracking code provided upon checkout or paste the link from your receipt.
                        </p>
                    </div>

                    {error && (
                        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleLookupSubmit} className="space-y-4">
                        <div>
                            <label className="label" htmlFor="lookup-token">Tracking Code or Order Link</label>
                            <input
                                id="lookup-token"
                                type="text"
                                value={trackingLink}
                                onChange={(e) => setTrackingLink(e.target.value)}
                                className="input font-mono text-sm"
                                placeholder="Paste tracking link or token here"
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            className="btn-base btn-primary w-full py-3.5 text-sm font-bold rounded-2xl shadow-md"
                        >
                            Lookup Live Status →
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate('/customer/dashboard')}
                            className="btn-base btn-secondary w-full py-3 text-xs rounded-2xl font-bold"
                        >
                            Return to Home
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    if (error && !order) {
        return (
            <div className="min-h-screen bg-[#faf8f5] px-4 py-12 flex items-center justify-center">
                <div className="w-full max-w-md card p-8 rounded-3xl bg-white border border-slate-200 shadow-xl text-center space-y-4">
                    <span className="text-4xl block">🔍</span>
                    <h2 className="font-display text-2xl font-black text-slate-900">Order Not Found</h2>
                    <p className="text-sm text-slate-500 font-medium leading-relaxed">{error}</p>
                    <div className="pt-2 flex flex-col gap-2">
                        <Link to="/track-order" className="btn-base btn-secondary text-xs py-2.5 rounded-xl">
                            Try Another Code
                        </Link>
                        <Link to="/customer/dashboard" className="btn-base btn-primary text-xs py-2.5 rounded-xl font-bold">
                            Return to Kitchen Menu
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const orderTotal = order.items.reduce((sum, item) => sum + (Number(item.price) * item.quantity), 0).toFixed(2);

    return (
        <div className="min-h-screen bg-[#faf8f5] px-4 py-8 sm:py-12 text-slate-900">
            <div className="max-w-4xl mx-auto space-y-6">
                
                {/* Top Navigation */}
                <div className="flex items-center justify-between">
                    <Link
                        to="/customer/dashboard"
                        className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-[#de4f02] transition-colors"
                    >
                        ← Back to Home
                    </Link>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={copyTrackingUrl}
                            className="btn-base btn-secondary text-xs py-1.5 px-3 rounded-xl flex items-center gap-1.5"
                        >
                            <span>{copied ? '✓ Link Copied' : '📋 Copy Link'}</span>
                        </button>
                        <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Live Updates
                        </span>
                    </div>
                </div>

                {notice && (
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center gap-3 animate-fade-in-up">
                        <span>✓</span>
                        <span>{notice}</span>
                    </div>
                )}

                {/* Main Order Header Card */}
                <div className="card p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/90 shadow-sm space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                        <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#de4f02]">
                                Active Ticket
                            </span>
                            <h1 className="font-display text-3xl sm:text-4xl font-black text-slate-900 mt-0.5">
                                Order #{order.order_number}
                            </h1>
                            <p className="text-xs text-slate-500 font-medium mt-1">
                                Placed for <span className="font-bold text-slate-800">{order.customer_name}</span> ·{' '}
                                <span className="capitalize font-bold text-slate-800">{order.order_type.replace('_', ' ')}</span>
                            </p>
                        </div>

                        <div className={`px-4 py-2 rounded-2xl border text-xs font-black uppercase tracking-wider w-fit self-start sm:self-auto ${STATUS_BADGES[order.status] || 'bg-slate-100 text-slate-800'}`}>
                            {order.statusLabel || order.status}
                        </div>
                    </div>

                    {/* Animated Step Stepper Timeline */}
                    <div className="pt-2">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {order.statusTimeline?.map((step, idx) => {
                                const isCurrent = step.current;
                                const isCompleted = step.completed;
                                return (
                                    <div
                                        key={step.key || idx}
                                        className={`p-4 rounded-2xl border transition-all ${
                                            isCurrent
                                                ? 'bg-orange-50/70 border-[#de4f02] shadow-sm animate-pulse-glow'
                                                : isCompleted
                                                ? 'bg-emerald-50/50 border-emerald-200'
                                                : 'bg-slate-50 border-slate-200/60 opacity-60'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-xs font-black">
                                                {isCompleted ? '✓' : idx + 1}
                                            </span>
                                            <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                                isCurrent ? 'bg-[#de4f02] text-white' : isCompleted ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                                            }`}>
                                                {isCurrent ? 'In Progress' : isCompleted ? 'Done' : 'Queue'}
                                            </span>
                                        </div>
                                        <p className="text-xs font-bold text-slate-900 leading-snug">
                                            {step.label}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Two-Column Details Breakdown */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    
                    {/* Items Breakdown (7 cols) */}
                    <div className="md:col-span-7 card p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <h3 className="font-display text-lg font-bold text-slate-900">Ordered Dishes</h3>
                            <span className="text-xs font-bold text-slate-500 tabular-num">
                                {order.items.length} item{order.items.length === 1 ? '' : 's'}
                            </span>
                        </div>

                        <div className="space-y-3 divide-y divide-slate-100">
                            {order.items.map((item) => (
                                <div key={item.id} className="pt-3 first:pt-0 flex items-start justify-between gap-3">
                                    <div>
                                        <h4 className="font-bold text-sm text-slate-900">
                                            {item.quantity} × {item.name}
                                        </h4>
                                        {item.remarks && (
                                            <p className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200/60 px-2 py-0.5 rounded-lg w-fit mt-1">
                                                Notes: {item.remarks}
                                            </p>
                                        )}
                                    </div>
                                    <span className="text-xs font-black text-slate-900 tabular-num whitespace-nowrap">
                                        RM {(Number(item.price) * item.quantity).toFixed(2)}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                            <span className="font-bold text-sm text-slate-700">Total Paid</span>
                            <span className="font-black text-lg text-[#de4f02] tabular-num">
                                RM {orderTotal}
                            </span>
                        </div>
                    </div>

                    {/* Delivery & Customer Actions (5 cols) */}
                    <div className="md:col-span-5 space-y-6">
                        
                        {/* Fulfillment Info Card */}
                        <div className="card p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
                            <h3 className="font-display text-base font-bold text-slate-900">Fulfillment Info</h3>
                            
                            {order.order_type === 'delivery' && (
                                <div className="space-y-1.5 text-xs text-slate-600">
                                    <span className="font-bold text-slate-900 block">Hostel / Delivery Location:</span>
                                    <p className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 font-medium leading-relaxed">
                                        {order.delivery_address || 'Address provided at checkout'}
                                    </p>
                                </div>
                            )}

                            {order.order_type === 'dine_in' && (
                                <div className="space-y-2 text-xs text-slate-600">
                                    <div className="flex justify-between">
                                        <span>Booking Time:</span>
                                        <span className="font-bold text-slate-900">{order.dine_in_time || 'Immediate'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Table Reserved:</span>
                                        <span className="font-bold text-slate-900">{order.table_number || 'Standard Table'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span>Party Size:</span>
                                        <span className="font-bold text-slate-900">{order.dine_in_pax} Pax</span>
                                    </div>
                                </div>
                            )}

                            {order.order_type === 'pickup' && (
                                <div className="text-xs text-slate-600 space-y-1">
                                    <span className="font-bold text-slate-900 block">Pickup Counter:</span>
                                    <p className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 font-medium">
                                        Maleq Main Kitchen Counter. Please show your order #{order.order_number} to staff.
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Customer Confirmation Action Card */}
                        <div className="card p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
                            <h3 className="font-display text-base font-bold text-slate-900">Order Receipt</h3>
                            
                            {order.canCustomerConfirm ? (
                                <button
                                    onClick={handleConfirm}
                                    disabled={confirming}
                                    className="btn-base btn-primary w-full py-3.5 text-xs font-bold rounded-2xl shadow-md"
                                >
                                    {confirming ? 'Saving confirmation...' : (order.customerActionLabel || 'Confirm Food Received')}
                                </button>
                            ) : (
                                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                                    {order.status === 'completed' 
                                        ? 'This order has been completed and marked as delivered. Enjoy your meal!' 
                                        : 'Our kitchen team will notify you automatically as the status changes.'}
                                </p>
                            )}

                            <Link
                                to="/customer/order"
                                className="btn-base btn-secondary w-full py-2.5 text-xs font-bold rounded-2xl block text-center"
                            >
                                Place Another Order
                            </Link>
                        </div>

                    </div>

                </div>

            </div>
        </div>
    );
}
