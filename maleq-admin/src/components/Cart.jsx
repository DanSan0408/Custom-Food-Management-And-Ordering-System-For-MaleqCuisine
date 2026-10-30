import { useContext, useId } from 'react';
import { OrderContext } from '../context/orderContextValue';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const getCartImageUrl = (path) => {
    if (!path) return '';
    if (/^https?:\/\//i.test(path)) return path;
    return `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
};

const orderTypeLabels = {
    delivery: 'Delivery',
    pickup: 'Pickup',
    dine_in: 'Dine in'
};

export default function Cart({ onProceedToCheckout }) {
    const headingId = `current-order-heading-${useId()}`;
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

    if (cart.length === 0) {
        return (
            <div className="grid min-h-48 place-content-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center">
                <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-white text-xl shadow-sm" aria-hidden="true">
                    🛍️
                </div>
                <h4 className="font-display text-base font-bold text-slate-900">Your order is empty</h4>
                <p className="mx-auto mt-1 max-w-52 text-xs leading-5 text-slate-500">
                    Add a dish from the menu and it will appear here.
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
        <section className="flex min-h-0 flex-col gap-4" aria-labelledby={headingId}>
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                    <h3 id={headingId} className="font-display text-lg font-bold tracking-tight text-slate-900">Current order</h3>
                    <p className="mt-0.5 text-xs text-slate-500">{itemCount} {itemCount === 1 ? 'item' : 'items'}</p>
                </div>
                <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-orange-900">
                    {orderTypeLabels[orderType] || 'Order'}
                </span>
            </div>

            <ul className="max-h-[min(46vh,420px)] space-y-3 overflow-y-auto pr-1" aria-label="Items in your order">
                {cart.map((item) => (
                    <li key={item.cartItemId} className="flex gap-3 border-b border-slate-100 pb-3 last:border-b-0">
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                            {item.image_url ? (
                                <img src={getCartImageUrl(item.image_url)} alt="" className="h-full w-full object-cover" loading="lazy" />
                            ) : (
                                <div className="grid h-full w-full place-items-center text-lg" aria-hidden="true">🍛</div>
                            )}
                        </div>
                        <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <h4 className="line-clamp-2 text-xs font-semibold leading-4 text-slate-900" title={item.name}>{item.name}</h4>
                                    <p className="mt-1 text-[11px] text-slate-500 tabular-num">RM {parseFloat(item.price).toFixed(2)} each</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => removeFromCart(item.cartItemId)}
                                    className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-700"
                                    aria-label={`Remove ${item.name} from order`}
                                >
                                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                </button>
                            </div>
                            {item.remarks && (
                                <p className="mt-1 line-clamp-2 rounded-md bg-amber-50 px-2 py-1 text-[10px] leading-4 text-amber-900" title={item.remarks}>
                                    Note: {item.remarks}
                                </p>
                            )}
                            <div className="mt-2 flex items-center justify-between gap-2">
                                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                                    <button
                                        type="button"
                                        onClick={() => updateCartQuantity(item.cartItemId, item.quantity - 1)}
                                        className="grid h-7 w-7 place-items-center rounded-l-lg text-slate-700 transition-colors hover:bg-slate-100 hover:text-orange-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-orange-700"
                                        aria-label={`Decrease ${item.name} quantity`}
                                    >
                                        −
                                    </button>
                                    <span className="w-7 text-center text-xs font-semibold text-slate-900 tabular-num" aria-live="polite">{item.quantity}</span>
                                    <button
                                        type="button"
                                        onClick={() => updateCartQuantity(item.cartItemId, item.quantity + 1)}
                                        className="grid h-7 w-7 place-items-center rounded-r-lg text-slate-700 transition-colors hover:bg-slate-100 hover:text-orange-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-orange-700"
                                        aria-label={`Increase ${item.name} quantity`}
                                    >
                                        +
                                    </button>
                                </div>
                                <span className="text-xs font-bold text-slate-900 tabular-num">RM {(item.price * item.quantity).toFixed(2)}</span>
                            </div>
                        </div>
                    </li>
                ))}
            </ul>

            <div className="mt-auto border-t border-dashed border-slate-300 pt-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Subtotal</span>
                    <span className="font-medium text-slate-700 tabular-num">RM {calculateSubtotal()}</span>
                </div>
                <div className="mt-2 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-3 text-sm">
                    <span className="font-semibold text-slate-900">Total</span>
                    <span className="font-bold text-slate-900 tabular-num">RM {calculateTotal()}</span>
                </div>
            </div>

            <button
                type="button"
                onClick={handleCheckout}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-orange-700 px-4 text-sm font-semibold text-white transition-[background-color,transform,box-shadow] duration-150 hover:bg-orange-800 hover:shadow-md active:scale-[.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 motion-reduce:transition-none"
            >
                <span>Continue to payment</span>
                <span aria-hidden="true">→</span>
            </button>
        </section>
    );
}
