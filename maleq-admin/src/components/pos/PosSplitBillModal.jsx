import { useState, useMemo } from 'react';

const GUEST_LABELS = ['Guest A', 'Guest B', 'Guest C', 'Guest D', 'Guest E', 'Guest F'];

export default function PosSplitBillModal({ isOpen, onClose, items, subtotal, discountAmount, grandTotal }) {
    const [mode, setMode] = useState('equal'); // 'equal' | 'by_seat'
    const [guestCount, setGuestCount] = useState(2);
    const [perGuestCash, setPerGuestCash] = useState('');

    // Expand items into individual unit rows for per-seat assignment
    const unitRows = useMemo(() => {
        const rows = [];
        (items || []).forEach((item, idx) => {
            const qty = Math.max(1, Number(item.quantity || 1));
            for (let u = 0; u < qty; u += 1) {
                rows.push({
                    key: `${item.menu_item_id || item.id || idx}-${u}`,
                    name: item.name,
                    price: Number(item.price || 0)
                });
            }
        });
        return rows;
    }, [items]);

    const [seatCount, setSeatCount] = useState(2);
    const [assignments, setAssignments] = useState({});

    if (!isOpen) return null;

    const safeTotal = Math.max(0, Number(grandTotal || 0));
    const safeSubtotal = Math.max(0, Number(subtotal || 0));
    const safeDiscount = Math.max(0, Number(discountAmount || 0));
    const perPersonAmount = guestCount > 0 ? safeTotal / guestCount : safeTotal;
    const perGuestCashNum = Number(perGuestCash) || 0;
    const perGuestChange = Math.max(0, perGuestCashNum - perPersonAmount);

    const assignUnit = (unitKey, seatIdx) => {
        setAssignments((prev) => ({ ...prev, [unitKey]: seatIdx }));
    };

    const seatBreakdowns = Array.from({ length: seatCount }, (_, seatIdx) => {
        const seatItems = unitRows.filter((row) => (assignments[row.key] ?? 0) === seatIdx);
        const seatSubtotal = seatItems.reduce((sum, row) => sum + row.price, 0);
        const discountShare = safeSubtotal > 0 ? (seatSubtotal / safeSubtotal) * safeDiscount : 0;
        const seatTotal = Math.max(0, seatSubtotal - discountShare);
        return {
            label: GUEST_LABELS[seatIdx] || `Guest ${seatIdx + 1}`,
            items: seatItems,
            subtotal: seatSubtotal,
            discountShare,
            total: seatTotal
        };
    });

    return (
        <div className="scrim show flex items-center justify-center p-4" style={{ zIndex: 100 }}>
            <div className="card p-5 sm:p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <h3 className="text-base font-semibold text-[var(--ink)]">Split Bill</h3>
                        <p className="text-xs text-[var(--muted)] tabular-nums">
                            Total bill: RM {safeTotal.toFixed(2)}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close split bill modal"
                        className="w-9 h-9 rounded-lg border border-[var(--rule)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)]"
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 6 6 18M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Mode Switcher */}
                <div className="bg-[var(--ground)] p-1 rounded-lg grid grid-cols-2 gap-1 border border-[var(--rule)]">
                    <button
                        type="button"
                        onClick={() => setMode('equal')}
                        className={`h-9 rounded-md text-xs font-semibold transition-colors ${
                            mode === 'equal'
                                ? 'bg-white text-[var(--ink)] border border-[var(--rule)]'
                                : 'text-[var(--muted)] hover:text-[var(--ink)]'
                        }`}
                    >
                        Equal Split
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode('by_seat')}
                        className={`h-9 rounded-md text-xs font-semibold transition-colors ${
                            mode === 'by_seat'
                                ? 'bg-white text-[var(--ink)] border border-[var(--rule)]'
                                : 'text-[var(--muted)] hover:text-[var(--ink)]'
                        }`}
                    >
                        By Seat / Item
                    </button>
                </div>

                {mode === 'equal' ? (
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-[var(--muted)]">Number of Guests</span>
                                <span className="text-xs font-semibold text-[var(--ink)] tabular-nums">{guestCount} pax</span>
                            </div>
                            <div className="grid grid-cols-6 gap-1.5">
                                {[2, 3, 4, 5, 6, 8].map((n) => (
                                    <button
                                        key={n}
                                        type="button"
                                        onClick={() => setGuestCount(n)}
                                        className={`h-9 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                                            guestCount === n
                                                ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                                                : 'bg-white border-[var(--rule)] text-[var(--ink)] hover:border-[#CFC9C0]'
                                        }`}
                                    >
                                        ÷ {n}
                                    </button>
                                ))}
                            </div>
                            <div className="flex items-center justify-between pt-1">
                                <span className="text-xs text-[var(--muted)]">Custom (2–12)</span>
                                <div className="stepper">
                                    <button
                                        type="button"
                                        onClick={() => setGuestCount((c) => Math.max(2, c - 1))}
                                        aria-label="Decrease guests"
                                        style={{ width: '36px', height: '36px' }}
                                    >
                                        −
                                    </button>
                                    <b className="tabular-nums text-xs">{guestCount}</b>
                                    <button
                                        type="button"
                                        onClick={() => setGuestCount((c) => Math.min(12, c + 1))}
                                        aria-label="Increase guests"
                                        style={{ width: '36px', height: '36px' }}
                                    >
                                        +
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 rounded-xl bg-[var(--ground)] border border-[var(--rule)] text-center space-y-1">
                            <p className="text-xs text-[var(--muted)]">Each Guest Pays</p>
                            <p className="text-2xl font-semibold text-[var(--accent)] tabular-nums">
                                RM {perPersonAmount.toFixed(2)}
                            </p>
                        </div>

                        <div className="p-3 rounded-xl bg-[var(--ground)] border border-[var(--rule)] space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium text-[var(--muted)]">Per-Guest Cash Tendered</span>
                                <input
                                    type="number"
                                    step="0.50"
                                    value={perGuestCash}
                                    onChange={(e) => setPerGuestCash(e.target.value)}
                                    placeholder={perPersonAmount.toFixed(2)}
                                    className="w-28 h-9 px-2.5 text-right rounded-lg border border-[var(--rule)] bg-white text-xs font-semibold tabular-nums focus:border-[var(--accent)] outline-none"
                                />
                            </div>
                            <div className="flex justify-between text-xs pt-1 border-t border-[var(--rule)]">
                                <span className="text-[var(--muted)]">Change per Guest</span>
                                <span className="font-semibold text-[var(--ready)] tabular-nums">
                                    RM {perGuestChange.toFixed(2)}
                                </span>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-[var(--muted)]">Seats</span>
                            <div className="flex items-center gap-1.5">
                                {[2, 3, 4, 5, 6].map((n) => (
                                    <button
                                        key={n}
                                        type="button"
                                        onClick={() => setSeatCount(n)}
                                        className={`h-8 px-2.5 rounded-lg border text-xs font-semibold tabular-nums ${
                                            seatCount === n
                                                ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                                                : 'bg-white border-[var(--rule)] text-[var(--ink)]'
                                        }`}
                                    >
                                        {n}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="overflow-y-auto flex-1 space-y-2 pr-0.5 max-h-[220px]">
                            {unitRows.map((row) => {
                                const assigned = assignments[row.key] ?? 0;
                                return (
                                    <div
                                        key={row.key}
                                        className="p-2.5 rounded-lg border border-[var(--rule)] bg-white flex items-center justify-between gap-2"
                                    >
                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold text-[var(--ink)] truncate">{row.name}</p>
                                            <p className="text-[11px] text-[var(--muted)] tabular-nums">
                                                RM {row.price.toFixed(2)}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-1 shrink-0">
                                            {Array.from({ length: seatCount }, (_, seatIdx) => (
                                                <button
                                                    key={seatIdx}
                                                    type="button"
                                                    onClick={() => assignUnit(row.key, seatIdx)}
                                                    className={`w-7 h-7 rounded-md text-[11px] font-semibold transition-colors ${
                                                        assigned === seatIdx
                                                            ? 'bg-[var(--accent)] text-white'
                                                            : 'bg-[var(--ground)] text-[var(--muted)] hover:text-[var(--ink)]'
                                                    }`}
                                                >
                                                    {String.fromCharCode(65 + seatIdx)}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--rule)]">
                            {seatBreakdowns.map((seat) => (
                                <div
                                    key={seat.label}
                                    className="p-2.5 rounded-lg bg-[var(--ground)] border border-[var(--rule)] flex items-center justify-between gap-2"
                                >
                                    <div>
                                        <p className="text-xs font-semibold text-[var(--ink)]">{seat.label}</p>
                                        <p className="text-[11px] text-[var(--muted)] tabular-nums">
                                            {seat.items.length} {seat.items.length === 1 ? 'item' : 'items'}
                                        </p>
                                    </div>
                                    <span className="text-sm font-semibold text-[var(--accent)] tabular-nums">
                                        RM {seat.total.toFixed(2)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="flex justify-end pt-1">
                    <button type="button" onClick={onClose} className="btn primary text-xs w-full sm:w-auto">
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}
