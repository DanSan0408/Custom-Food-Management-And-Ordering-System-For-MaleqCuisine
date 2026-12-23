import { useState } from 'react';

const PAYMENT_LABELS = {
    cash: 'Cash',
    qr_code: 'DuitNow QR',
    gateway: 'Card / FPX'
};

export default function PosReceiptPrint({ receipt, onClose, onNextOrder }) {
    const [activeTab, setActiveTab] = useState(receipt?.defaultTab || 'receipt');

    if (!receipt) return null;

    const createdDate = receipt.createdAt ? new Date(receipt.createdAt) : new Date();
    const formattedDate = createdDate.toLocaleDateString('en-MY', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
    const formattedTime = createdDate.toLocaleTimeString('en-MY', {
        hour: '2-digit',
        minute: '2-digit'
    });

    const isPaid = receipt.paymentStatus === 'paid' || receipt.isPaid === true;
    const orderTypeLabel =
        receipt.orderType === 'dine_in'
            ? 'DINE IN'
            : receipt.orderType === 'pickup'
            ? 'TAKE AWAY'
            : 'DELIVERY';

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="scrim show flex items-center justify-center p-4" style={{ zIndex: 100 }}>
            <div className="card p-5 sm:p-6 max-w-md w-full shadow-2xl space-y-4 max-h-[92vh] flex flex-col">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 no-print">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#DDF1E5] text-[var(--ready)] flex items-center justify-center shrink-0">
                            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <div>
                            <h3 className="font-semibold text-base text-[var(--ink)]">
                                {receipt.headline || (isPaid ? 'Order Settled & Paid' : 'Sent to Kitchen (Open Tab)')}
                            </h3>
                            <p className="text-xs text-[var(--muted)] tabular-nums">
                                {receipt.orderNumber} · {orderTypeLabel}
                                {receipt.tableNumber ? ` · ${receipt.tableNumber}` : ''}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close receipt modal"
                        className="w-9 h-9 rounded-lg border border-[var(--rule)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)]"
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 6 6 18M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Tab Switcher: Customer Receipt vs Kitchen Ticket (KOT) */}
                <div className="bg-[var(--ground)] p-1 rounded-lg grid grid-cols-2 gap-1 border border-[var(--rule)] no-print">
                    <button
                        type="button"
                        onClick={() => setActiveTab('receipt')}
                        className={`h-9 rounded-md text-xs font-semibold transition-colors ${
                            activeTab === 'receipt'
                                ? 'bg-white text-[var(--ink)] border border-[var(--rule)]'
                                : 'text-[var(--muted)] hover:text-[var(--ink)]'
                        }`}
                    >
                        Customer Receipt
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('kot')}
                        className={`h-9 rounded-md text-xs font-semibold transition-colors ${
                            activeTab === 'kot'
                                ? 'bg-white text-[var(--ink)] border border-[var(--rule)]'
                                : 'text-[var(--muted)] hover:text-[var(--ink)]'
                        }`}
                    >
                        Kitchen Ticket (KOT)
                    </button>
                </div>

                {/* Printable 80mm Thermal Slip */}
                <div className="overflow-y-auto flex-1 pr-0.5">
                    <div
                        id="pos-print-root"
                        className="bg-[var(--ground)] border border-dashed border-[var(--rule)] rounded-lg p-4 font-mono text-xs text-[var(--ink)] space-y-3"
                    >
                        {activeTab === 'receipt' ? (
                            <>
                                <div className="text-center pb-2.5 border-b border-dashed border-[#CFC9C0]">
                                    <p className="font-semibold text-sm tracking-wide uppercase">MALEQ CUISINE</p>
                                    <p className="text-[11px] text-[var(--muted)] mt-0.5 tabular-nums">
                                        {formattedDate} · {formattedTime}
                                    </p>
                                    <p className="text-[11px] font-semibold mt-1 tabular-nums">
                                        {receipt.orderNumber}
                                        {receipt.ticketNumber ? ` · #${receipt.ticketNumber}` : ''}
                                    </p>
                                </div>

                                <div className="space-y-1 text-[11px]">
                                    <div className="flex justify-between">
                                        <span className="text-[var(--muted)]">Order Type</span>
                                        <span className="font-semibold">{orderTypeLabel}</span>
                                    </div>
                                    {receipt.tableNumber && (
                                        <div className="flex justify-between">
                                            <span className="text-[var(--muted)]">Table</span>
                                            <span className="font-semibold">{receipt.tableNumber}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between">
                                        <span className="text-[var(--muted)]">Customer</span>
                                        <span className="truncate max-w-[180px]">{receipt.customerName || 'Walk-in Guest'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-[var(--muted)]">Payment</span>
                                        <span className="font-semibold">
                                            {PAYMENT_LABELS[receipt.paymentMethod] || receipt.paymentMethod || 'Cash'} · {isPaid ? 'PAID' : 'OPEN TAB'}
                                        </span>
                                    </div>
                                </div>

                                <div className="border-t border-dashed border-[#CFC9C0] pt-2.5 space-y-1.5">
                                    {(receipt.items || []).map((item, idx) => (
                                        <div key={`${item.menu_item_id || item.id || idx}-${idx}`} className="space-y-0.5">
                                            <div className="flex justify-between gap-2 tabular-nums">
                                                <span className="truncate">
                                                    {item.quantity}x {item.name}
                                                </span>
                                                <span className="shrink-0 font-medium">
                                                    RM {(Number(item.price || 0) * Number(item.quantity || 1)).toFixed(2)}
                                                </span>
                                            </div>
                                            {item.remarks && (
                                                <div className="text-[10px] text-[var(--muted)] pl-3">
                                                    Note: {item.remarks}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                <div className="border-t border-dashed border-[#CFC9C0] pt-2.5 space-y-1 tabular-nums">
                                    <div className="flex justify-between text-[var(--muted)]">
                                        <span>Subtotal</span>
                                        <span>RM {Number(receipt.subtotal || 0).toFixed(2)}</span>
                                    </div>
                                    {Number(receipt.discount || 0) > 0 && (
                                        <div className="flex justify-between text-[var(--accent)]">
                                            <span>Discount{receipt.discountLabel ? ` (${receipt.discountLabel})` : ''}</span>
                                            <span>- RM {Number(receipt.discount).toFixed(2)}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between text-sm font-semibold pt-1.5 border-t border-[#CFC9C0]">
                                        <span>TOTAL</span>
                                        <span>RM {Number(receipt.grandTotal || 0).toFixed(2)}</span>
                                    </div>
                                    {isPaid && receipt.paymentMethod === 'cash' && Number(receipt.cashTendered || 0) > 0 && (
                                        <div className="pt-1 space-y-0.5 text-[11px] text-[var(--muted)]">
                                            <div className="flex justify-between">
                                                <span>Cash Tendered</span>
                                                <span>RM {Number(receipt.cashTendered).toFixed(2)}</span>
                                            </div>
                                            <div className="flex justify-between font-semibold text-[var(--ink)]">
                                                <span>Change Due</span>
                                                <span>RM {Number(receipt.changeDue || 0).toFixed(2)}</span>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {receipt.trackingToken && (
                                    <div className="text-center pt-2 border-t border-dashed border-[#CFC9C0] text-[11px] text-[var(--muted)]">
                                        Ref: <span className="font-semibold text-[var(--ink)]">{receipt.trackingToken}</span>
                                    </div>
                                )}
                                <p className="text-center text-[10px] text-[var(--muted)]">
                                    Thank you for dining with Maleq Cuisine
                                </p>
                            </>
                        ) : (
                            /* KITCHEN ORDER TICKET (KOT) — High-legibility, zero price clutter */
                            <>
                                <div className="text-center pb-2.5 border-b-2 border-dashed border-[#14110F]">
                                    <p className="font-bold text-sm tracking-widest uppercase">KITCHEN ORDER TICKET</p>
                                    <p className="text-lg font-bold mt-1 tabular-nums">
                                        {receipt.tableNumber ? `TABLE ${receipt.tableNumber}` : orderTypeLabel}
                                    </p>
                                    <p className="text-[11px] font-semibold mt-0.5 tabular-nums">
                                        {receipt.orderNumber} · {formattedTime}
                                    </p>
                                    {receipt.dineInPax && receipt.orderType === 'dine_in' && (
                                        <p className="text-[11px] tabular-nums">{receipt.dineInPax} Pax · {receipt.customerName || 'Guest'}</p>
                                    )}
                                </div>

                                <div className="space-y-2.5 pt-1">
                                    {(receipt.items || []).map((item, idx) => (
                                        <div
                                            key={`kot-${item.menu_item_id || item.id || idx}-${idx}`}
                                            className="pb-2 border-b border-dashed border-[#CFC9C0] last:border-b-0 last:pb-0"
                                        >
                                            <div className="flex items-start gap-2 text-sm font-bold leading-snug tabular-nums">
                                                <span className="shrink-0">{item.quantity}x</span>
                                                <span>{item.name}</span>
                                            </div>
                                            {item.remarks && (
                                                <div className="mt-1 pl-6 text-xs font-semibold uppercase tracking-tight">
                                                    &gt;&gt; {item.remarks}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                <div className="text-center pt-2 border-t-2 border-dashed border-[#14110F] text-[11px] font-semibold tabular-nums">
                                    TOTAL ITEMS: {(receipt.items || []).reduce((s, i) => s + Number(i.quantity || 1), 0)}
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2.5 pt-1 no-print">
                    <button
                        type="button"
                        onClick={handlePrint}
                        className="btn outline flex-1 text-xs"
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M6 9V2h12v7" />
                            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                            <rect x="6" y="14" width="12" height="8" />
                        </svg>
                        {activeTab === 'kot' ? 'Print KOT' : 'Print Receipt'}
                    </button>
                    <button
                        type="button"
                        onClick={onNextOrder || onClose}
                        className="btn accent flex-1 text-xs"
                    >
                        Next Order
                    </button>
                </div>
            </div>
        </div>
    );
}
