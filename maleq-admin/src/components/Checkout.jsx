import { useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { OrderContext } from '../context/orderContextValue';
import Cart from './Cart';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export default function Checkout() {
    const {
        orderType,
        customerInfo,
        setCustomerInfo,
        deliveryAddress,
        setDeliveryAddress,
        deliverySessionId,
        selectedBranch,
        tableNumber,
        dineInTime,
        dineInPax,
        cart,
        resetOrder,
        setCurrentStep
    } = useContext(OrderContext);

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const navigate = useNavigate();

    const [paymentMethod, setPaymentMethod] = useState('gateway');
    const [qrCodeUrl, setQrCodeUrl] = useState(null);
    const [receiptImage, setReceiptImage] = useState(null);

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const res = await axios.get(`${API_BASE}/api/payment/settings`);
                if (res.data.settings && res.data.settings.qr_code_url) {
                    setQrCodeUrl(res.data.settings.qr_code_url);
                }
            } catch (err) {
                console.error('Failed to fetch payment settings:', err);
            }
        };
        fetchSettings();
    }, []);

    const handleInputChange = (field, value) => {
        setCustomerInfo(prev => ({ ...prev, [field]: value }));
    };

    const validateForm = () => {
        if (!customerInfo.name.trim()) {
            setError('Please enter your full name.');
            return false;
        }
        if (!customerInfo.phone.trim()) {
            setError('Please enter your mobile phone number for order updates.');
            return false;
        }
        if (cart.length === 0) {
            setError('Your food tray is empty. Please add dishes before checkout.');
            return false;
        }
        if (orderType === 'delivery' && !deliveryAddress.trim()) {
            setError('Please provide your complete delivery address or room/faculty info.');
            return false;
        }
        if (paymentMethod === 'qr_code' && !receiptImage) {
            setError('Please attach your payment receipt or transfer screenshot.');
            return false;
        }
        return true;
    };

    const handleSubmitOrder = async () => {
        if (!validateForm()) return;

        try {
            setSubmitting(true);
            setError(null);

            const token = localStorage.getItem('accessToken');

            const orderData = {
                orderType,
                customerName: customerInfo.name,
                customerPhone: customerInfo.phone,
                customerEmail: customerInfo.email || null,
                items: cart.map(item => ({ menu_item_id: item.id, quantity: item.quantity, remarks: item.remarks || '' })),
                deliverySessionId: orderType === 'delivery' ? deliverySessionId : null,
                deliveryAddress: orderType === 'delivery' ? deliveryAddress : null,
                branchId: orderType === 'pickup' ? selectedBranch : null,
                tableNumber: orderType === 'dine_in' ? tableNumber : null,
                dineInTime: orderType === 'dine_in' ? dineInTime : null,
                dineInPax: orderType === 'dine_in' ? dineInPax : null,
                paymentMethod
            };

            const headers = {
                'Content-Type': 'application/json'
            };

            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            const response = await axios.post(
                `${API_BASE}/api/orders/create`,
                orderData,
                { headers }
            );

            if (response.data.success) {
                const orderId = response.data.orderId;
                
                // Upload receipt if qr_code payment
                if (paymentMethod === 'qr_code' && receiptImage) {
                    const formData = new FormData();
                    formData.append('receipt', receiptImage);
                    try {
                        const receiptHeaders = { 'Content-Type': 'multipart/form-data', 'X-Order-Token': response.data.trackingToken };
                        if (token) receiptHeaders['Authorization'] = `Bearer ${token}`;
                        await axios.post(`${API_BASE}/api/payment/orders/${orderId}/receipt`, formData, {
                            headers: receiptHeaders
                        });
                    } catch (receiptErr) {
                        console.error('Failed to upload receipt', receiptErr);
                        localStorage.setItem('lastOrderTrackingToken', response.data.trackingToken);
                        resetOrder();
                        navigate(`/track-order/${response.data.trackingToken}`, { replace: true, state: { paymentError: 'Your order was placed, but your receipt could not be uploaded. Please contact the restaurant.' } });
                        return;
                    }
                }

                if (paymentMethod === 'gateway') {
                    localStorage.setItem('lastOrderTrackingToken', response.data.trackingToken);
                    localStorage.setItem('lastOrderPhone', customerInfo.phone.trim());
                    try {
                        const bill = await axios.post(`${API_BASE}/api/payment/billplz/create`, { trackingToken: response.data.trackingToken });
                        resetOrder();
                        window.location.assign(bill.data.url);
                    } catch (paymentError) {
                        resetOrder();
                        navigate(`/track-order/${response.data.trackingToken}`, { replace: true, state: { paymentError: paymentError.response?.data?.message || 'Payment could not be started. Contact the restaurant.' } });
                    }
                    return;
                }

                localStorage.setItem('lastOrderId', String(orderId));
                localStorage.setItem('lastOrderPhone', customerInfo.phone.trim());

                resetOrder();

                if (response.data.trackingToken) {
                    localStorage.setItem('lastOrderTrackingToken', response.data.trackingToken);
                    navigate(`/track-order/${response.data.trackingToken}`, { replace: true });
                } else {
                    navigate('/customer/dashboard', { replace: true });
                }
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to place order. Please review your details and try again.');
            console.error(err);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Main Form (Left 7 Cols) */}
            <div className="lg:col-span-7 space-y-6">
                
                {error && (
                    <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-3 animate-fade-in-up">
                        <svg className="w-5 h-5 text-red-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <div>
                            <p className="font-bold text-red-800">Please check your details</p>
                            <p className="mt-0.5 text-xs text-red-700">{error}</p>
                        </div>
                    </div>
                )}

                {/* Section 1: Customer Contact Details */}
                <div className="card p-6 rounded-3xl border border-slate-200 space-y-4">
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                        <span className="w-6 h-6 rounded-full bg-orange-100 text-[#de4f02] flex items-center justify-center text-xs font-bold">1</span>
                        <h3 className="font-display text-lg font-black text-slate-900">Your Contact Details</h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="label" htmlFor="checkout-name">Recipient Name *</label>
                            <input
                                id="checkout-name"
                                type="text"
                                value={customerInfo.name}
                                onChange={(e) => handleInputChange('name', e.target.value)}
                                placeholder="Your full name"
                                className="input"
                                required
                            />
                        </div>

                        <div>
                            <label className="label" htmlFor="checkout-phone">Mobile Phone (WhatsApp) *</label>
                            <input
                                id="checkout-phone"
                                type="tel"
                                value={customerInfo.phone}
                                onChange={(e) => handleInputChange('phone', e.target.value)}
                                placeholder="e.g. 012-3456789"
                                className="input"
                                required
                            />
                        </div>
                    </div>

                    <div>
                        <label className="label" htmlFor="checkout-email">Email (Optional - for receipt copy)</label>
                        <input
                            id="checkout-email"
                            type="email"
                            value={customerInfo.email}
                            onChange={(e) => handleInputChange('email', e.target.value)}
                            placeholder="you@university.edu.my"
                            className="input"
                        />
                    </div>

                    {orderType === 'delivery' && (
                        <div>
                            <label className="label" htmlFor="checkout-address">Delivery Address & Hostel / Room Number *</label>
                            <textarea
                                id="checkout-address"
                                value={deliveryAddress}
                                onChange={(e) => setDeliveryAddress(e.target.value)}
                                placeholder="E.g. Kolej Kediaman Tuanku Canselor, Block C Room 302, Universiti Malaya"
                                className="input resize-none h-24"
                                rows="3"
                                required
                            />
                            <p className="text-[11px] text-slate-400 mt-1 font-medium">
                                Include building name, room/unit number, and lobby meetup instructions.
                            </p>
                        </div>
                    )}
                </div>

                {/* Section 2: Payment Method */}
                <div className="card p-6 rounded-3xl border border-slate-200 space-y-4">
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                        <span className="w-6 h-6 rounded-full bg-orange-100 text-[#de4f02] flex items-center justify-center text-xs font-bold">2</span>
                        <h3 className="font-display text-lg font-black text-slate-900">Payment Method</h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() => setPaymentMethod('gateway')}
                            className={`p-4 rounded-2xl border-2 text-left flex flex-col justify-between transition-all ${
                                paymentMethod === 'gateway'
                                    ? 'border-[#de4f02] bg-orange-50/50 shadow-sm'
                                    : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                        >
                            <div className="flex items-center justify-between mb-2">
                                <span className="font-bold text-sm text-slate-900">FPX Online Banking</span>
                                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-orange-100 text-[#de4f02]">Instant</span>
                            </div>
                            <p className="text-xs text-slate-500 font-medium leading-relaxed">
                                Pay securely with Maybank2u, CIMB Clicks, Bank Islam, RHB, and all Malaysian banks via Billplz.
                            </p>
                        </button>

                        <button
                            type="button"
                            onClick={() => setPaymentMethod('qr_code')}
                            className={`p-4 rounded-2xl border-2 text-left flex flex-col justify-between transition-all ${
                                paymentMethod === 'qr_code'
                                    ? 'border-[#de4f02] bg-orange-50/50 shadow-sm'
                                    : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                        >
                            <div className="flex items-center justify-between mb-2">
                                <span className="font-bold text-sm text-slate-900">DuitNow QR Pay</span>
                                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">Manual</span>
                            </div>
                            <p className="text-xs text-slate-500 font-medium leading-relaxed">
                                Scan our DuitNow QR with Touch 'n Go eWallet, MAE, or GrabPay, then upload transfer slip.
                            </p>
                        </button>
                    </div>

                    {paymentMethod === 'qr_code' && (
                        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-4 animate-fade-in-up">
                            <p className="text-xs font-semibold text-amber-900 text-center">
                                Scan the kitchen QR code below, complete your transfer, and attach your transaction screenshot.
                            </p>
                            {qrCodeUrl ? (
                                <img 
                                    src={`${API_BASE}${qrCodeUrl}`} 
                                    alt="Payment QR Code" 
                                    className="w-44 h-auto mx-auto border border-white rounded-2xl shadow-sm" 
                                />
                            ) : (
                                <div className="w-44 h-44 bg-amber-100 mx-auto rounded-2xl flex items-center justify-center text-xs text-amber-800 text-center p-4 font-bold">
                                    QR Code loaded from kitchen settings
                                </div>
                            )}
                            <div>
                                <label className="label text-amber-900" htmlFor="receipt-upload">Upload Transfer Screenshot *</label>
                                <input 
                                    id="receipt-upload"
                                    type="file" 
                                    accept="image/*" 
                                    onChange={(e) => setReceiptImage(e.target.files[0])} 
                                    className="input bg-white border-amber-200" 
                                    required
                                />
                            </div>
                        </div>
                    )}

                    {paymentMethod === 'gateway' && (
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 font-medium flex items-center gap-3">
                            <span className="text-xl">🔒</span>
                            <span>You will be routed to the official Billplz FPX gateway to securely choose your preferred bank.</span>
                        </div>
                    )}
                </div>

                {/* Submit Actions */}
                <div className="pt-2">
                    <button
                        type="button"
                        onClick={handleSubmitOrder}
                        disabled={submitting}
                        className="btn-base btn-primary w-full py-4 text-base font-bold rounded-2xl shadow-lg"
                    >
                        {submitting ? (
                            <span className="flex items-center gap-2">
                                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                Processing Order...
                            </span>
                        ) : (
                            <span>Place & Pay Order →</span>
                        )}
                    </button>
                </div>

            </div>

            {/* Cart & Fulfillment Summary (Right 5 Cols) */}
            <div className="lg:col-span-5">
                <div className="sticky top-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
                    <Cart />
                </div>
            </div>

        </div>
    );
}
