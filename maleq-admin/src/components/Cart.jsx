import { useContext } from 'react';
import { OrderContext } from '../context/orderContextValue';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const getCartImageUrl = (path) => {
    if (!path) return '';
    if (/^https?:\/\//i.test(path)) return path;
    return `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
};

const orderTypeLabels = {
    delivery: 'Campus Delivery',
    pickup: 'Counter Pickup',
    dine_in: 'Dine in'
};

export default function Cart({ onProceedToCheckout }) {
    const {
        cart,
        removeFromCart,
        updateCartQuantity,
        calculateSubtotal,
        calculateTotal,
        orderType,
        setCurrentStep
    } = useContext(OrderContext);

    const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = calculateSubtotal();
    const tax = subtotal * 0.06;
    const total = subtotal + tax;

    if (cart.length === 0) {
        return (
            <div className="card p-6 text-center">
                <div className="text-3xl mb-2">🛍️</div>
                <h4 className="font-semibold text-[var(--ink)]">Your order is empty</h4>
                <p className="muted text-xs mt-1">
                    Add dishes from the menu to build your order.
                </p>
            </div>
        );
    }

    const handleCheckout = () => {
        if (onProceedToCheckout) {
            onProceedToCheckout();
        } else {
            setCurrentStep('checkout');
        }
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-[var(--rule)] pb-3">
                <div>
                    <h3 style={{ fontSize: '16px' }}>Order summary</h3>
                    <div className="muted text-xs">{itemCount} {itemCount === 1 ? 'item' : 'items'}</div>
                </div>
                <span className="tag tm font-medium">
                    {orderTypeLabels[orderType] || 'Order'}
                </span>
            </div>

            {/* Line items list */}
            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                {cart.map((item) => (
                    <div key={item.cartItemId} className="lrow border-b border-[#F0EDE8] pb-3 last:border-b-0">
                        <div className="img" style={{ width: '48px', height: '48px', flex: 'none' }}>
                            {item.image_url ? (
                                <img src={getCartImageUrl(item.image_url)} alt="" loading="lazy" />
                            ) : (
                                <div>🍛</div>
                            )}
                        </div>

                        <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-1">
                                <b style={{ color: 'var(--ink)', fontSize: '13px' }} className="truncate">
                                    {item.name}
                                </b>
                                <button
                                    type="button"
                                    onClick={() => removeFromCart(item.cartItemId)}
                                    className="text-[var(--muted)] hover:text-[var(--late)] text-xs ml-1"
                                    aria-label={`Remove ${item.name}`}
                                >
                                    ✕
                                </button>
                            </div>
                            <div className="muted text-xs">
                                RM {parseFloat(item.price).toFixed(2)}
                            </div>
                            {item.remarks && (
                                <div className="text-[11px] text-[var(--cook)] mt-0.5 line-clamp-1">
                                    Note: {item.remarks}
                                </div>
                            )}
                            <div className="mt-2">
                                <div className="stepper" style={{ transform: 'scale(0.85)', transformOrigin: 'left' }}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (item.quantity <= 1) {
                                                removeFromCart(item.cartItemId);
                                            } else {
                                                updateCartQuantity(item.cartItemId, item.quantity - 1);
                                            }
                                        }}
                                        aria-label="Decrease quantity"
                                    >
                                        −
                                    </button>
                                    <b>{item.quantity}</b>
                                    <button
                                        type="button"
                                        onClick={() => updateCartQuantity(item.cartItemId, item.quantity + 1)}
                                        aria-label="Increase quantity"
                                    >
                                        +
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Price breakdown */}
            <div className="sum pt-2 border-t border-[var(--rule)]">
                <div>
                    <span>Subtotal</span>
                    <span>RM {subtotal.toFixed(2)}</span>
                </div>
                <div>
                    <span>Service tax 6%</span>
                    <span>RM {tax.toFixed(2)}</span>
                </div>
                <div className="tot">
                    <span>Total</span>
                    <span>RM {total.toFixed(2)}</span>
                </div>
            </div>

            {/* Action button */}
            <button
                type="button"
                onClick={handleCheckout}
                className="btn accent lg w-full"
            >
                Proceed to checkout
            </button>
        </div>
    );
}
