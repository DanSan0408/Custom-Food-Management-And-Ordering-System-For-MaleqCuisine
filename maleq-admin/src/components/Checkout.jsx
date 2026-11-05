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
            setError('Your order is empty. Please add dishes before checkout.');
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
            
            {/* Form Column (Left 7 Cols) */}
            <div className="lg:col-span-7 space-y-6">
                
                {error && (
                    <div className="card p-4 border border-[var(--late)] bg-[#FCE4E1] text-[var(--late)] text-sm flex items-start gap-3">
                        <div>
                            <p className="font-semibold">Please check your details</p>
                            <p className="mt-0.5 text-xs">{error}</p>
                        </div>
                    </div>
                )}

                {/* Section 1: Customer Contact Details */}
                <div className="card p-6 space-y-4">
                    <div className="flex items-center gap-2 border-b border-[var(--rule)] pb-3">
                        <span className="tag tm font-bold">1</span>
                        <h3 style={{ fontSize: '18px' }}>Your contact details</h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="fld mb-0">
                            <label className="label" htmlFor="checkout-name">Recipient name *</label>
                            <input
                                id="checkout-name"
                                type="text"
                                value={customerInfo.name}
                                onChange={(e) => handleInputChange('name', e.target.value)}
                                placeholder="Your full name"
                                required
                            />
                        </div>

                        <div className="fld mb-0">
                            <label className="label" htmlFor="checkout-phone">Mobile phone (WhatsApp) *</label>
                            <input
                                id="checkout-phone"
                                type="tel"
                                value={customerInfo.phone}
                                onChange={(e) => handleInputChange('phone', e.target.value)}
                                placeholder="e.g. 012-3456789"
                                required
                            />
                        </div>
                    </div>

                    <div className="fld mb-0">
                        <label className="label" htmlFor="checkout-email">Email (optional – for receipt copy)</label>
                        <input
                            id="checkout-email"
                            type="email"
                            value={customerInfo.email}
                            onChange={(e) => handleInputChange('email', e.target.value)}
                            placeholder="you@example.com"
                        />
                    </div>

                    {orderType === 'delivery' && (
                        <div className="fld mb-0">
                            <label className="label" htmlFor="checkout-address">Delivery address & room / faculty details *</label>
                            <textarea
                                id="checkout-address"
                                value={deliveryAddress}
                                onChange={(e) => setDeliveryAddress(e.target.value)}
                                placeholder="E.g. Kolej Kediaman Tuanku Canselor, Block C Room 302, Universiti Malaya"
                                rows="3"
                                required
                            />
                            <p className="text-xs muted mt-1">
                                Include building name, room/unit number, and lobby meetup instructions.
                            </p>
                        </div>
                    )}
                </div>

                {/* Section 2: Payment Method */}
                <div className="card p-6 space-y-4">
                    <div className="flex items-center gap-2 border-b border-[var(--rule)] pb-3">
                        <span className="tag tm font-bold">2</span>
                        <h3 style={{ fontSize: '18px' }}>Payment method</h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() => setPaymentMethod('gateway')}
                            className={`card p-4 text-left transition-all ${
                                paymentMethod === 'gateway'
                                    ? 'border-[var(--accent)] shadow-sm'
                                    : 'hover:border-[#bdb5a9]'
                            }`}
                        >
                            <div className="flex items-center justify-between mb-2">
                                <span className="font-semibold text-sm text-[var(--ink)]">FPX Online Banking</span>
                                <span className="tag tm">Instant</span>
                            </div>
                            <p className="text-xs muted">
                                Pay securely with Maybank2u, CIMB Clicks, Bank Islam, RHB, and all Malaysian banks via Billplz.
                            </p>
                        </button>

                        <button
                            type="button"
                            onClick={() => setPaymentMethod('qr_code')}
                            className={`card p-4 text-left transition-all ${
                                paymentMethod === 'qr_code'
                                    ? 'border-[var(--accent)] shadow-sm'
                                    : 'hover:border-[#bdb5a9]'
                            }`}
                        >
                            <div className="flex items-center justify-between mb-2">
                                <span className="font-semibold text-sm text-[var(--ink)]">DuitNow QR Pay</span>
                                <span className="tag t3">Manual</span>
                            </div>
                            <p className="text-xs muted">
                                Scan our DuitNow QR with Touch 'n Go eWallet, MAE, or GrabPay, then upload transfer slip.
                            </p>
                        </button>
                    </div>

                    {paymentMethod === 'qr_code' && (
                        <div className="card p-5 bg-[var(--ground)] space-y-4">
                            <p className="text-xs muted text-center">
                                Scan the kitchen QR code below, complete your transfer, and attach your transaction screenshot.
                            </p>
                            {qrCodeUrl ? (
                                <img 
                                    src={`${API_BASE}${qrCodeUrl}`} 
                                    alt="Payment QR Code" 
                                    className="w-44 h-auto mx-auto border border-[var(--rule)] rounded-lg shadow-sm" 
                                />
                            ) : (
                                <div className="w-44 h-44 bg-white mx-auto rounded-lg border border-[var(--rule)] flex items-center justify-center text-xs muted text-center p-4">
                                    QR Code loaded from kitchen settings
                                </div>
                            )}
                            <div className="fld mb-0">
                                <label className="label" htmlFor="receipt-upload">Upload transfer screenshot *</label>
                                <input 
                                    id="receipt-upload"
                                    type="file" 
                                    accept="image/*" 
                                    onChange={(e) => setReceiptImage(e.target.files[0])} 
                                    className="input bg-white" 
                                    required
                                />
                            </div>
                        </div>
                    )}

                    {paymentMethod === 'gateway' && (
                        <div className="card p-3 bg-[var(--ground)] text-xs muted flex items-center gap-3">
                            <span>🔒</span>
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
                        className="btn accent lg w-full"
                    >
                        {submitting ? 'Processing order...' : 'Place order'}
                    </button>
                </div>

            </div>

            {/* Cart & Summary Column (Right 5 Cols) */}
            <div className="lg:col-span-5">
                <div className="card p-6 sticky top-20">
                    <Cart />
                </div>
            </div>

        </div>
    );
}
