import ReceiptViewer from '../components/ReceiptViewer';
import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const getImageUrl = (path) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    if (path.startsWith('/uploads/')) return `${API_BASE}${path}`;
    return path;
};

export default function PaymentManagement() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // Payment Settings State
    const [paymentSettings, setPaymentSettings] = useState(null);
    const [paymentForm, setPaymentForm] = useState({ image_file: null, image_preview: '' });

    // Pending Verifications State
    const [pendingOrders, setPendingOrders] = useState([]);
    const [verifyingOrderId, setVerifyingOrderId] = useState(null);

    // Payment Logs State
    const [paymentLogs, setPaymentLogs] = useState([]);

    const token = localStorage.getItem('accessToken') || localStorage.getItem('token');

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            const [settingsRes, pendingRes, logsRes] = await Promise.all([
                axios.get(`${API_BASE}/api/payment/settings`, { headers: { Authorization: `Bearer ${token}` } }),
                axios.get(`${API_BASE}/api/payment/orders/pending-verifications`, { headers: { Authorization: `Bearer ${token}` } }),
                axios.get(`${API_BASE}/api/payment/orders/logs`, { headers: { Authorization: `Bearer ${token}` } })
            ]);

            if (settingsRes.data.settings) {
                setPaymentSettings(settingsRes.data.settings);
            }
            setPendingOrders(pendingRes.data.orders || []);
            setPaymentLogs(logsRes.data.logs || []);
        } catch (err) {
            console.error('Failed to fetch payment data', err);
            setError('Failed to fetch payment data');
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 10000);
        return () => clearInterval(interval);
    }, [fetchData]);

    const handlePaymentImageChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setPaymentForm({
                    ...paymentForm,
                    image_file: file,
                    image_preview: reader.result
                });
            };
            reader.readAsDataURL(file);
        }
    };

    const handleUpdatePaymentSettings = async (e) => {
        e.preventDefault();
        if (!paymentForm.image_file) {
            setError('Please select a QR code image to upload');
            setTimeout(() => setError(''), 5000);
            return;
        }

        try {
            setLoading(true);
            const formData = new FormData();
            formData.append('image', paymentForm.image_file);

            await axios.put(`${API_BASE}/api/payment/settings`, formData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            setSuccess('Payment settings updated successfully');
            setPaymentForm({ image_file: null, image_preview: '' });
            setTimeout(() => setSuccess(''), 5000);
            fetchData();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update payment settings');
            setTimeout(() => setError(''), 5000);
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyPayment = async (orderId) => {
        const confirmed = window.confirm('Verify this payment? This will mark the order as paid.');
        if (!confirmed) return;

        try {
            setVerifyingOrderId(orderId);
            await axios.put(`${API_BASE}/api/payment/orders/${orderId}/verify-payment`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setSuccess(`Payment for order #${orderId} verified successfully`);
            setTimeout(() => setSuccess(''), 3000);
            fetchData();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to verify payment');
            setTimeout(() => setError(''), 5000);
        } finally {
            setVerifyingOrderId(null);
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-semibold text-[var(--ink)]">Payment & receipt audit</h2>
                    <p className="text-sm text-[var(--muted)]">Audit uploaded bank receipts and configure the outlet DuitNow QR pay gateway.</p>
                </div>
                <button
                    type="button"
                    onClick={fetchData}
                    className="btn outline"
                >
                    Refresh receipts
                </button>
            </div>

            {error && (
                <div className="tag tl text-sm py-2 px-3 rounded w-full justify-between">
                    <span>{error}</span>
                    <button onClick={() => setError('')} className="font-bold">✕</button>
                </div>
            )}
            {success && (
                <div className="tag t2 text-sm py-2 px-3 rounded w-full justify-between">
                    <span>{success}</span>
                    <button onClick={() => setSuccess('')} className="font-bold">✕</button>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Pending Verifications */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-[var(--ink)]">
                            Pending receipts ({pendingOrders.length})
                        </h3>
                        <span className="text-xs text-[var(--muted)]">Auto-syncs every 10s</span>
                    </div>
                    
                    {pendingOrders.length === 0 ? (
                        <div className="card p-12 text-center text-[var(--muted)] bg-[var(--ground)]">
                            <p className="font-semibold text-base text-[var(--ink)]">No pending payments</p>
                            <p className="text-xs mt-1">All uploaded receipts have been audited.</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {pendingOrders.map(order => (
                                <div key={order.id} className="card p-5 space-y-4">
                                    <div className="flex justify-between items-start pb-3 border-b border-[var(--rule)]">
                                        <div>
                                            <p className="font-semibold text-sm text-[var(--ink)]">
                                                Order #{order.order_number || order.id}
                                            </p>
                                            <p className="text-xs text-[var(--muted)] mt-0.5">
                                                {order.customer_name} · {order.customer_phone}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-semibold text-base text-[var(--ink)]">
                                                RM {Number(order.total).toFixed(2)}
                                            </p>
                                            <p className="text-[11px] text-[var(--muted)]">
                                                {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </p>
                                        </div>
                                    </div>
                                    
                                    <div className="space-y-3">
                                        <div className="w-full flex justify-center bg-[var(--ground)] rounded-lg border border-[var(--rule)] p-3">
                                            <ReceiptViewer orderId={order.id} />
                                        </div>
                                        
                                        <button
                                            type="button"
                                            disabled={verifyingOrderId === order.id}
                                            onClick={() => handleVerifyPayment(order.id)}
                                            className="btn accent w-full"
                                        >
                                            {verifyingOrderId === order.id ? 'Verifying…' : 'Approve & Mark as Paid'}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* QR Code Settings */}
                <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-[var(--ink)]">
                        DuitNow QR pay settings
                    </h3>
                    
                    <form onSubmit={handleUpdatePaymentSettings} className="card p-6 space-y-4">
                        <label className="fld mb-0">
                            Upload new DuitNow QR image
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handlePaymentImageChange}
                                className="mt-1"
                            />
                        </label>
                        <p className="text-xs text-[var(--muted)]">
                            This QR is presented to customers who choose DuitNow QR at checkout.
                        </p>

                        {paymentForm.image_preview && (
                            <div className="p-3 bg-[var(--ground)] rounded-lg border border-[var(--rule)] text-center">
                                <span className="text-xs text-[var(--muted)] block mb-2">New QR Preview:</span>
                                <img
                                    src={getImageUrl(paymentForm.image_preview)}
                                    alt="QR preview"
                                    className="h-44 w-auto rounded-lg object-contain shadow-xs mx-auto bg-white p-2 border border-[var(--rule)]"
                                />
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading || !paymentForm.image_file}
                            className="btn accent w-full"
                        >
                            {loading ? 'Uploading…' : 'Save QR code'}
                        </button>
                    </form>

                    {paymentSettings && paymentSettings.qr_code_url && (
                        <div className="card p-6 text-center space-y-3">
                            <h4 className="text-xs font-semibold text-[var(--muted)] uppercase tracking-wider">
                                Currently active QR code
                            </h4>
                            <img 
                                src={getImageUrl(paymentSettings.qr_code_url)} 
                                alt="Current QR Code" 
                                className="h-56 w-auto rounded-lg object-contain border border-[var(--rule)] p-3 mx-auto bg-white shadow-xs" 
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* Payment Logs Section */}
            <div className="space-y-3">
                <h3 className="text-lg font-semibold text-[var(--ink)]">
                    Payment audit log
                </h3>
                <div className="card p-0 overflow-hidden">
                    <table>
                        <thead>
                            <tr>
                                <th>Order</th>
                                <th>Customer</th>
                                <th>Amount</th>
                                <th>Method</th>
                                <th>Status</th>
                                <th>Date & Time</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paymentLogs.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="text-center text-[var(--muted)] py-8">
                                        No completed payment logs recorded yet.
                                    </td>
                                </tr>
                            ) : (
                                paymentLogs.map(log => (
                                    <tr key={log.id}>
                                        <td className="font-semibold text-[var(--ink)]">
                                            #{log.order_number || log.id}
                                        </td>
                                        <td>
                                            <div className="text-[var(--ink)]">{log.customer_name}</div>
                                            <div className="text-xs text-[var(--muted)]">{log.customer_phone}</div>
                                        </td>
                                        <td className="font-semibold text-[var(--ink)]">
                                            RM {Number(log.total).toFixed(2)}
                                        </td>
                                        <td className="capitalize text-[var(--muted)]">
                                            {(log.payment_method || '').replace('_', ' ')}
                                        </td>
                                        <td>
                                            <span className={`tag ${
                                                log.payment_status === 'paid' ? 't2' :
                                                log.payment_status === 'failed' ? 'tl' : 't3'
                                            }`}>
                                                {log.payment_status ? log.payment_status.toUpperCase() : 'PENDING'}
                                            </span>
                                        </td>
                                        <td className="text-xs text-[var(--muted)]">
                                            {new Date(log.updated_at).toLocaleString()}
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
