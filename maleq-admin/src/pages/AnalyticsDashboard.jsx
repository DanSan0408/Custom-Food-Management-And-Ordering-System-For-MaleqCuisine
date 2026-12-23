import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

const EXPENSE_CATEGORIES = [
    { value: 'ingredients', label: 'Ingredients' },
    { value: 'labor', label: 'Labor' },
    { value: 'rent_utilities', label: 'Rent & Utilities' },
    { value: 'packaging', label: 'Packaging' },
    { value: 'marketing', label: 'Marketing' },
    { value: 'other', label: 'Other' }
];

const CLASSIFICATION_META = {
    star: {
        label: 'Star',
        filterLabel: 'Stars (High Vol · High Margin)',
        badgeClass: 'bg-[#e6f5ed] text-[#157347] border border-[#b9e4cd]',
        hint: 'Top performer — protect recipe consistency & highlight'
    },
    plowhorse: {
        label: 'Volume Driver',
        filterLabel: 'Volume Drivers (High Vol · Low Margin)',
        badgeClass: 'bg-[#fff4e5] text-[#b45309] border border-[#f7d7a8]',
        hint: 'High demand — review portion cost or slight price lift'
    },
    puzzle: {
        label: 'Hidden Gem',
        filterLabel: 'Hidden Gems (Low Vol · High Margin)',
        badgeClass: 'bg-[#eef2ff] text-[#3730a3] border border-[#c7d2fe]',
        hint: 'High margin — feature on Home Page or POS combos'
    },
    low: {
        label: 'Underperformer',
        filterLabel: 'Underperformers',
        badgeClass: 'bg-[#fce4e1] text-[var(--late)] border border-[#f5c2bc]',
        hint: 'Low volume & margin — rework recipe or retire'
    }
};

const CHANNEL_LABELS = {
    dine_in: 'Dine-in',
    pickup: 'Pickup',
    delivery: 'Delivery',
    takeaway: 'Takeaway'
};

const PAYMENT_LABELS = {
    cash: 'Cash',
    duitnow_qr: 'DuitNow QR',
    qr: 'DuitNow QR',
    card: 'Card / Billplz FPX',
    fpx: 'Card / Billplz FPX',
    billplz: 'Card / Billplz FPX',
    online: 'Online / FPX'
};

function toIsoDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getPresetRange(preset) {
    const today = new Date();
    const to = toIsoDate(today);
    if (preset === 'today') {
        return { from: to, to };
    }
    if (preset === '7d') {
        const start = new Date(today);
        start.setDate(today.getDate() - 6);
        return { from: toIsoDate(start), to };
    }
    if (preset === 'month') {
        const start = new Date(today.getFullYear(), today.getMonth(), 1);
        return { from: toIsoDate(start), to };
    }
    // default 30d
    const start = new Date(today);
    start.setDate(today.getDate() - 29);
    return { from: toIsoDate(start), to };
}

function formatRM(value) {
    const num = Number(value || 0);
    const sign = num < 0 ? '-' : '';
    return `${sign}RM ${Math.abs(num).toLocaleString('en-MY', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

function formatPct(value) {
    return `${Number(value || 0).toFixed(1)}%`;
}

function formatShortDate(iso) {
    if (!iso) return '';
    const parts = iso.split('-');
    if (parts.length !== 3) return iso;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    return `${d} ${months[m] || parts[1]}`;
}

function escapeCsvCell(val) {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

export default function AnalyticsDashboard({ onOpenMenuStudio }) {
    const initialRange = useMemo(() => getPresetRange('30d'), []);
    const [rangePreset, setRangePreset] = useState('30d');
    const [fromDate, setFromDate] = useState(initialRange.from);
    const [toDate, setToDate] = useState(initialRange.to);
    const [branchId, setBranchId] = useState('');
    const [branches, setBranches] = useState([]);

    const [analytics, setAnalytics] = useState(null);
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Chart hover / focus state
    const [activeDayIndex, setActiveDayIndex] = useState(null);

    // Menu engineering filter & sort
    const [classFilter, setClassFilter] = useState('all');
    const [sortField, setSortField] = useState('profit');
    const [sortDir, setSortDir] = useState('desc');

    // Expense form state
    const [showExpenseForm, setShowExpenseForm] = useState(false);
    const [savingExpense, setSavingExpense] = useState(false);
    const [expenseError, setExpenseError] = useState('');
    const [expenseForm, setExpenseForm] = useState({
        category: 'ingredients',
        title: '',
        amount: '',
        expense_date: toIsoDate(new Date()),
        branch_id: '',
        notes: ''
    });

    const getAuthToken = () => localStorage.getItem('accessToken') || localStorage.getItem('token');

    const fetchBranches = useCallback(async () => {
        try {
            const token = getAuthToken();
            const res = await axios.get(`${API_BASE}/api/admin/branches`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setBranches(res.data.branches || res.data || []);
        } catch {
            // Non-blocking if branches endpoint is empty
            setBranches([]);
        }
    }, []);

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);
            setError('');
            const token = getAuthToken();
            const params = { from: fromDate, to: toDate };
            if (branchId) params.branchId = branchId;

            const [analyticsRes, expensesRes] = await Promise.all([
                axios.get(`${API_BASE}/api/admin/analytics`, {
                    params,
                    headers: { Authorization: `Bearer ${token}` }
                }),
                axios.get(`${API_BASE}/api/admin/expenses`, {
                    params,
                    headers: { Authorization: `Bearer ${token}` }
                })
            ]);

            setAnalytics(analyticsRes.data);
            setExpenses(expensesRes.data?.expenses || []);
            setActiveDayIndex(null);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to load financial analytics.');
        } finally {
            setLoading(false);
        }
    }, [fromDate, toDate, branchId]);

    useEffect(() => {
        const init = async () => {
            await fetchBranches();
        };
        init();
    }, [fetchBranches]);

    useEffect(() => {
        const init = async () => {
            await fetchData();
        };
        init();
    }, [fetchData]);

    const handlePresetClick = (preset) => {
        setRangePreset(preset);
        if (preset !== 'custom') {
            const next = getPresetRange(preset);
            setFromDate(next.from);
            setToDate(next.to);
        }
    };

    const handleDateChange = (field, value) => {
        setRangePreset('custom');
        if (field === 'from') setFromDate(value);
        if (field === 'to') setToDate(value);
    };

    const handleExpenseSubmit = async (e) => {
        e.preventDefault();
        setExpenseError('');
        const numericAmount = parseFloat(expenseForm.amount);
        if (!expenseForm.title.trim()) {
            setExpenseError('Expense title is required.');
            return;
        }
        if (Number.isNaN(numericAmount) || numericAmount <= 0) {
            setExpenseError('Enter a valid amount greater than RM 0.00.');
            return;
        }

        try {
            setSavingExpense(true);
            const token = getAuthToken();
            await axios.post(
                `${API_BASE}/api/admin/expenses`,
                {
                    category: expenseForm.category,
                    title: expenseForm.title.trim(),
                    amount: numericAmount,
                    expense_date: expenseForm.expense_date,
                    branch_id: expenseForm.branch_id || null,
                    notes: expenseForm.notes.trim() || null
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setExpenseForm({
                category: 'ingredients',
                title: '',
                amount: '',
                expense_date: toIsoDate(new Date()),
                branch_id: branchId || '',
                notes: ''
            });
            setShowExpenseForm(false);
            await fetchData();
        } catch (err) {
            setExpenseError(err.response?.data?.message || 'Failed to save expense.');
        } finally {
            setSavingExpense(false);
        }
    };

    const handleDeleteExpense = async (id) => {
        if (!window.confirm('Delete this operating expense entry?')) return;
        try {
            const token = getAuthToken();
            await axios.delete(`${API_BASE}/api/admin/expenses/${id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            await fetchData();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to delete expense.');
        }
    };

    const summary = analytics?.summary || {
        orderCount: 0,
        paidOrderCount: 0,
        unpaidRevenue: 0,
        grossSales: 0,
        totalDiscounts: 0,
        netRevenue: 0,
        totalCogs: 0,
        foodCostPct: 0,
        grossProfit: 0,
        grossMarginPct: 0,
        totalExpenses: 0,
        netProfit: 0,
        netMarginPct: 0,
        avgOrderValue: 0
    };

    const dailySeries = useMemo(() => analytics?.dailySeries || [], [analytics]);
    const byChannel = useMemo(() => analytics?.byChannel || [], [analytics]);
    const byPayment = useMemo(() => analytics?.byPayment || [], [analytics]);
    const menuEngineering = useMemo(() => analytics?.menuEngineering || [], [analytics]);

    const filteredMenuRows = useMemo(() => {
        const list =
            classFilter === 'all'
                ? menuEngineering
                : menuEngineering.filter((item) => item.classification === classFilter);

        return [...list].sort((a, b) => {
            const aVal = a[sortField] ?? 0;
            const bVal = b[sortField] ?? 0;
            if (typeof aVal === 'string') {
                return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
            }
            return sortDir === 'asc' ? Number(aVal) - Number(bVal) : Number(bVal) - Number(aVal);
        });
    }, [menuEngineering, classFilter, sortField, sortDir]);

    const handleSort = (field) => {
        if (sortField === field) {
            setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortField(field);
            setSortDir('desc');
        }
    };

    const handleExportCsv = () => {
        const rows = [];
        rows.push(['Maleq Cuisine Financial & Menu Engineering Report']);
        rows.push(['Date Range', `${fromDate} to ${toDate}`]);
        rows.push([]);
        rows.push(['P&L SUMMARY']);
        rows.push(['Metric', 'Value']);
        rows.push(['Orders (Total)', summary.orderCount]);
        rows.push(['Paid Orders', summary.paidOrderCount]);
        rows.push(['Gross Sales (RM)', Number(summary.grossSales).toFixed(2)]);
        rows.push(['Total Discounts (RM)', Number(summary.totalDiscounts).toFixed(2)]);
        rows.push(['Net Revenue (RM)', Number(summary.netRevenue).toFixed(2)]);
        rows.push(['Unpaid / Open Tabs (RM)', Number(summary.unpaidRevenue).toFixed(2)]);
        rows.push(['Average Order Value (RM)', Number(summary.avgOrderValue).toFixed(2)]);
        rows.push(['Food Cost / COGS (RM)', Number(summary.totalCogs).toFixed(2)]);
        rows.push(['Food Cost %', Number(summary.foodCostPct).toFixed(2)]);
        rows.push(['Gross Profit (RM)', Number(summary.grossProfit).toFixed(2)]);
        rows.push(['Gross Margin %', Number(summary.grossMarginPct).toFixed(2)]);
        rows.push(['Operating Expenses (RM)', Number(summary.totalExpenses).toFixed(2)]);
        rows.push(['True Net Profit (RM)', Number(summary.netProfit).toFixed(2)]);
        rows.push(['Net Margin %', Number(summary.netMarginPct).toFixed(2)]);
        rows.push([]);
        rows.push(['DAILY BREAKDOWN']);
        rows.push(['Date', 'Orders', 'Revenue (RM)', 'COGS (RM)', 'Gross Profit (RM)', 'Expenses (RM)', 'Net Profit (RM)']);
        dailySeries.forEach((d) => {
            rows.push([
                d.date,
                d.orders,
                Number(d.revenue).toFixed(2),
                Number(d.cogs).toFixed(2),
                Number(d.grossProfit).toFixed(2),
                Number(d.expenses).toFixed(2),
                Number(d.netProfit).toFixed(2)
            ]);
        });
        rows.push([]);
        rows.push(['DISH PROFITABILITY & MENU ENGINEERING']);
        rows.push(['Dish', 'Category', 'Units Sold', 'Revenue (RM)', 'Unit Cost (RM)', 'Total COGS (RM)', 'Gross Profit (RM)', 'Margin %', 'Classification']);
        menuEngineering.forEach((item) => {
            rows.push([
                item.name,
                item.category || 'Uncategorized',
                item.unitsSold,
                Number(item.revenue).toFixed(2),
                Number(item.currentCost).toFixed(2),
                Number(item.cogs).toFixed(2),
                Number(item.profit).toFixed(2),
                Number(item.marginPct).toFixed(2),
                CLASSIFICATION_META[item.classification]?.label || item.classification
            ]);
        });

        const csvContent = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `maleq-pnl-${fromDate}-to-${toDate}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    // SVG Chart geometry
    const chartStats = useMemo(() => {
        if (!dailySeries.length) return null;
        const maxVal = Math.max(
            10,
            ...dailySeries.map((d) => Math.max(Number(d.revenue || 0), Number(d.cogs || 0) + Number(d.expenses || 0), Math.abs(Number(d.netProfit || 0))))
        );
        const minVal = Math.min(0, ...dailySeries.map((d) => Number(d.netProfit || 0)));
        const span = maxVal - minVal || 1;
        return { maxVal, minVal, span };
    }, [dailySeries]);

    const inspectedDay =
        activeDayIndex !== null && dailySeries[activeDayIndex]
            ? dailySeries[activeDayIndex]
            : dailySeries.length > 0
                ? dailySeries[dailySeries.length - 1]
                : null;

    const totalChannelRevenue = byChannel.reduce((sum, c) => sum + Number(c.revenue || 0), 0) || 1;
    const totalPaymentRevenue = byPayment.reduce((sum, p) => sum + Number(p.revenue || 0), 0) || 1;
    const openOrdersCount = Math.max(0, Number(summary.orderCount || 0) - Number(summary.paidOrderCount || 0));

    return (
        <div className="max-w-7xl pb-14 space-y-6">
            {/* FILTER TOOLBAR */}
            <div className="card p-4 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                    {[
                        { id: 'today', label: 'Today' },
                        { id: '7d', label: 'Last 7 Days' },
                        { id: '30d', label: 'Last 30 Days' },
                        { id: 'month', label: 'This Month' },
                        { id: 'custom', label: 'Custom' }
                    ].map((preset) => (
                        <button
                            key={preset.id}
                            type="button"
                            onClick={() => handlePresetClick(preset.id)}
                            className={`h-9 px-3 rounded-lg text-xs font-medium transition-colors border ${
                                rangePreset === preset.id
                                    ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                                    : 'bg-white text-[var(--ink)] border-[var(--rule)] hover:bg-[var(--ground)]'
                            }`}
                        >
                            {preset.label}
                        </button>
                    ))}

                    <div className="flex items-center gap-1.5 ml-0 sm:ml-1">
                        <input
                            type="date"
                            aria-label="From date"
                            value={fromDate}
                            onChange={(e) => handleDateChange('from', e.target.value)}
                            className="h-9 px-2.5 rounded-lg border border-[var(--rule)] bg-white text-xs text-[var(--ink)] tabular-nums"
                        />
                        <span className="text-xs text-[var(--muted)]">to</span>
                        <input
                            type="date"
                            aria-label="To date"
                            value={toDate}
                            onChange={(e) => handleDateChange('to', e.target.value)}
                            className="h-9 px-2.5 rounded-lg border border-[var(--rule)] bg-white text-xs text-[var(--ink)] tabular-nums"
                        />
                    </div>

                    <select
                        aria-label="Filter by outlet"
                        value={branchId}
                        onChange={(e) => setBranchId(e.target.value)}
                        className="h-9 px-2.5 rounded-lg border border-[var(--rule)] bg-white text-xs text-[var(--ink)]"
                    >
                        <option value="">All Outlets</option>
                        {branches.map((b) => (
                            <option key={b.id} value={b.id}>
                                {b.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={() => setShowExpenseForm((prev) => !prev)}
                        className="btn accent sm inline-flex items-center gap-1.5"
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 5v14M5 12h14" />
                        </svg>
                        Log Expense
                    </button>
                    <button
                        type="button"
                        onClick={handleExportCsv}
                        disabled={loading || !analytics}
                        className="btn outline sm inline-flex items-center gap-1.5"
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                        Export CSV
                    </button>
                </div>
            </div>

            {error && (
                <div className="card p-3.5 bg-[#fce4e1] border border-[#f5c2bc] text-[var(--late)] text-xs font-medium flex items-center justify-between">
                    <span>{error}</span>
                    <button type="button" onClick={fetchData} className="underline font-semibold">
                        Retry
                    </button>
                </div>
            )}

            {/* MISSING-COGS HONEST ONBOARDING NOTICE */}
            {!loading && summary.orderCount > 0 && Number(summary.totalCogs) === 0 && (
                <div className="card p-4 bg-[#fff9f2] border border-[#f3d4b4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                        <span className="w-8 h-8 rounded-lg bg-[#fff0de] text-[#b45309] flex items-center justify-center shrink-0 mt-0.5">
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10" />
                                <line x1="12" y1="8" x2="12" y2="12" />
                                <line x1="12" y1="16" x2="12.01" y2="16" />
                            </svg>
                        </span>
                        <div>
                            <h3 className="text-sm font-semibold text-[var(--ink)]">
                                Unit food costs have not been entered yet
                            </h3>
                            <p className="text-xs text-[var(--muted)] mt-0.5">
                                Add dish unit costs (COGS) in Menu Studio to calculate exact food cost percentage and gross profit instead of showing 100% gross margin.
                            </p>
                        </div>
                    </div>
                    {onOpenMenuStudio && (
                        <button
                            type="button"
                            onClick={onOpenMenuStudio}
                            className="btn accent sm shrink-0"
                        >
                            Open Menu Studio
                        </button>
                    )}
                </div>
            )}

            {/* LOG EXPENSE INLINE DRAWER */}
            {showExpenseForm && (
                <div className="card p-5 bg-white space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
                        <div>
                            <h3 className="text-base font-semibold text-[var(--ink)]">Log Operating Expense</h3>
                            <p className="text-xs text-[var(--muted)]">Record overhead costs to compute true net profit for the selected period.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowExpenseForm(false)}
                            className="text-xs text-[var(--muted)] hover:text-[var(--ink)]"
                        >
                            Close
                        </button>
                    </div>

                    {expenseError && (
                        <div className="p-2.5 rounded-lg bg-[#fce4e1] text-[var(--late)] text-xs font-medium">
                            {expenseError}
                        </div>
                    )}

                    <form onSubmit={handleExpenseSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <label className="fld mb-0">
                            Category
                            <select
                                value={expenseForm.category}
                                onChange={(e) => setExpenseForm((prev) => ({ ...prev, category: e.target.value }))}
                                className="h-[44px] border border-[#cfc9c0] rounded-lg px-3 bg-white text-sm"
                            >
                                {EXPENSE_CATEGORIES.map((c) => (
                                    <option key={c.value} value={c.value}>
                                        {c.label}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="fld mb-0">
                            Expense Title *
                            <input
                                type="text"
                                value={expenseForm.title}
                                onChange={(e) => setExpenseForm((prev) => ({ ...prev, title: e.target.value }))}
                                placeholder="e.g. Monthly Gas & Electricity"
                                required
                            />
                        </label>

                        <label className="fld mb-0">
                            Amount (RM) *
                            <input
                                type="number"
                                step="0.01"
                                min="0.01"
                                value={expenseForm.amount}
                                onChange={(e) => setExpenseForm((prev) => ({ ...prev, amount: e.target.value }))}
                                placeholder="150.00"
                                required
                            />
                        </label>

                        <label className="fld mb-0">
                            Expense Date *
                            <input
                                type="date"
                                value={expenseForm.expense_date}
                                onChange={(e) => setExpenseForm((prev) => ({ ...prev, expense_date: e.target.value }))}
                                required
                            />
                        </label>

                        <label className="fld mb-0">
                            Outlet
                            <select
                                value={expenseForm.branch_id}
                                onChange={(e) => setExpenseForm((prev) => ({ ...prev, branch_id: e.target.value }))}
                                className="h-[44px] border border-[#cfc9c0] rounded-lg px-3 bg-white text-sm"
                            >
                                <option value="">Shared / All Outlets</option>
                                {branches.map((b) => (
                                    <option key={b.id} value={b.id}>
                                        {b.name}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="fld mb-0">
                            Notes (Optional)
                            <input
                                type="text"
                                value={expenseForm.notes}
                                onChange={(e) => setExpenseForm((prev) => ({ ...prev, notes: e.target.value }))}
                                placeholder="Invoice # or supplier"
                            />
                        </label>

                        <div className="md:col-span-3 flex items-center justify-end gap-2 pt-2 border-t border-[var(--rule)]">
                            <button
                                type="button"
                                onClick={() => setShowExpenseForm(false)}
                                className="btn outline sm"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={savingExpense}
                                className="btn accent sm"
                            >
                                {savingExpense ? 'Saving…' : 'Save Expense'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* P&L FINANCIAL STRIP */}
            <section aria-label="Profit and loss summary" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3.5">
                {/* 1. Net Revenue */}
                <div className="card p-4 bg-white flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[var(--muted)]">Net Revenue</span>
                        <span className="text-[11px] text-[var(--muted)] tabular-nums">
                            {summary.orderCount} orders
                        </span>
                    </div>
                    <div className="text-xl font-semibold text-[var(--ink)] tabular-nums tracking-tight">
                        {loading ? '—' : formatRM(summary.netRevenue)}
                    </div>
                    <div className="text-[11px] text-[var(--muted)] space-y-0.5 tabular-nums">
                        <div className="flex justify-between">
                            <span>Gross: {formatRM(summary.grossSales)}</span>
                            <span>Disc: -{formatRM(summary.totalDiscounts)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>Paid: {summary.paidOrderCount} · Open: {openOrdersCount}</span>
                            <span>AOV: {formatRM(summary.avgOrderValue)}</span>
                        </div>
                    </div>
                </div>

                {/* 2. Food Cost (COGS) */}
                <div className="card p-4 bg-white flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[var(--muted)]">Food Cost (COGS)</span>
                        <span className="text-[11px] font-semibold text-[var(--ink)] tabular-nums">
                            {formatPct(summary.foodCostPct)}
                        </span>
                    </div>
                    <div className="text-xl font-semibold text-[var(--ink)] tabular-nums tracking-tight">
                        {loading ? '—' : formatRM(summary.totalCogs)}
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">
                        Target F&amp;B benchmark: 28–35% of revenue
                    </div>
                </div>

                {/* 3. Gross Profit */}
                <div className="card p-4 bg-white flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[var(--muted)]">Gross Profit</span>
                        <span className="text-[11px] font-semibold text-[var(--ready)] tabular-nums">
                            {formatPct(summary.grossMarginPct)} margin
                        </span>
                    </div>
                    <div className="text-xl font-semibold text-[var(--ink)] tabular-nums tracking-tight">
                        {loading ? '—' : formatRM(summary.grossProfit)}
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">
                        Net revenue minus direct dish COGS
                    </div>
                </div>

                {/* 4. Operating Expenses */}
                <div className="card p-4 bg-white flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[var(--muted)]">Operating Expenses</span>
                        <span className="text-[11px] text-[var(--muted)] tabular-nums">
                            {expenses.length} entries
                        </span>
                    </div>
                    <div className="text-xl font-semibold text-[var(--ink)] tabular-nums tracking-tight">
                        {loading ? '—' : formatRM(summary.totalExpenses)}
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">
                        Logged overhead in selected range
                    </div>
                </div>

                {/* 5. True Net Profit */}
                <div className="card p-4 bg-white flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[var(--muted)]">True Net Profit</span>
                        <span
                            className={`text-[11px] font-semibold tabular-nums ${
                                Number(summary.netProfit) >= 0 ? 'text-[var(--ready)]' : 'text-[var(--late)]'
                            }`}
                        >
                            {formatPct(summary.netMarginPct)} net
                        </span>
                    </div>
                    <div
                        className={`text-xl font-semibold tabular-nums tracking-tight ${
                            Number(summary.netProfit) >= 0 ? 'text-[var(--ready)]' : 'text-[var(--late)]'
                        }`}
                    >
                        {loading ? '—' : formatRM(summary.netProfit)}
                    </div>
                    <div className="text-[11px] text-[var(--muted)] tabular-nums">
                        {Number(summary.unpaidRevenue) > 0
                            ? `Includes ${formatRM(summary.unpaidRevenue)} open tabs`
                            : 'Gross profit minus operating expenses'}
                    </div>
                </div>
            </section>

            {/* INTERACTIVE SVG REVENUE VS. COST & NET PROFIT CHART */}
            <section className="card p-5 bg-white space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h2 className="text-base font-semibold text-[var(--ink)]">
                            Daily Revenue, Costs &amp; Net Profit
                        </h2>
                        <p className="text-xs text-[var(--muted)]">
                            Hover or focus any day bar to inspect exact RM performance.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--muted)]">
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-xs bg-[var(--accent)] inline-block" />
                            Revenue
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-xs bg-[#c7bfb5] inline-block" />
                            COGS + Expenses
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-0.5 bg-[var(--ready)] inline-block" />
                            Net Profit
                        </span>
                    </div>
                </div>

                {/* Day Inspector Strip */}
                {inspectedDay && (
                    <div className="rounded-lg bg-[var(--ground)] border border-[var(--rule)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums">
                        <div className="font-semibold text-[var(--ink)]">
                            {formatShortDate(inspectedDay.date)} ({inspectedDay.orders} orders)
                        </div>
                        <div className="flex flex-wrap items-center gap-4">
                            <span>
                                <span className="text-[var(--muted)]">Revenue: </span>
                                <strong className="text-[var(--ink)]">{formatRM(inspectedDay.revenue)}</strong>
                            </span>
                            <span>
                                <span className="text-[var(--muted)]">COGS: </span>
                                <strong className="text-[var(--ink)]">{formatRM(inspectedDay.cogs)}</strong>
                            </span>
                            <span>
                                <span className="text-[var(--muted)]">Expenses: </span>
                                <strong className="text-[var(--ink)]">{formatRM(inspectedDay.expenses)}</strong>
                            </span>
                            <span>
                                <span className="text-[var(--muted)]">Net Profit: </span>
                                <strong className={Number(inspectedDay.netProfit) >= 0 ? 'text-[var(--ready)]' : 'text-[var(--late)]'}>
                                    {formatRM(inspectedDay.netProfit)}
                                </strong>
                            </span>
                        </div>
                    </div>
                )}

                {loading ? (
                    <div className="h-56 flex items-center justify-center text-xs text-[var(--muted)]">
                        Loading daily performance…
                    </div>
                ) : !dailySeries.length || !chartStats ? (
                    <div className="h-52 rounded-lg border border-dashed border-[var(--rule)] flex flex-col items-center justify-center text-center p-6">
                        <p className="text-sm font-medium text-[var(--ink)]">No financial activity in this date range</p>
                        <p className="text-xs text-[var(--muted)] mt-1">
                            Try expanding the date filter or place an order in the POS Register.
                        </p>
                    </div>
                ) : (
                    <div className="w-full overflow-x-auto">
                        <svg
                            viewBox="0 0 820 240"
                            className="w-full min-w-[540px] h-60 select-none"
                            role="img"
                            aria-label="Daily revenue, costs, and net profit chart"
                        >
                            {(() => {
                                const padLeft = 64;
                                const padRight = 18;
                                const padTop = 16;
                                const padBottom = 32;
                                const plotW = 820 - padLeft - padRight;
                                const plotH = 240 - padTop - padBottom;
                                const { maxVal, span } = chartStats;
                                const yFor = (val) => padTop + ((maxVal - val) / span) * plotH;
                                const zeroY = yFor(0);
                                const step = plotW / dailySeries.length;
                                const barW = Math.max(4, Math.min(18, step * 0.34));

                                const gridTicks = [maxVal, maxVal * 0.5, 0];
                                const profitPoints = dailySeries
                                    .map((d, idx) => {
                                        const cx = padLeft + idx * step + step / 2;
                                        const cy = yFor(Number(d.netProfit || 0));
                                        return `${cx},${cy}`;
                                    })
                                    .join(' ');

                                const labelEvery = Math.max(1, Math.ceil(dailySeries.length / 8));

                                return (
                                    <>
                                        {/* Horizontal gridlines */}
                                        {gridTicks.map((tick, idx) => {
                                            const y = yFor(tick);
                                            return (
                                                <g key={idx}>
                                                    <line
                                                        x1={padLeft}
                                                        y1={y}
                                                        x2={820 - padRight}
                                                        y2={y}
                                                        stroke="#e8e3dc"
                                                        strokeWidth="1"
                                                    />
                                                    <text
                                                        x={padLeft - 8}
                                                        y={y + 4}
                                                        textAnchor="end"
                                                        fontSize="10"
                                                        fill="#7a736b"
                                                        className="tabular-nums"
                                                    >
                                                        RM {Math.round(tick)}
                                                    </text>
                                                </g>
                                            );
                                        })}

                                        {/* Grouped bars per day */}
                                        {dailySeries.map((d, idx) => {
                                            const cx = padLeft + idx * step + step / 2;
                                            const rev = Number(d.revenue || 0);
                                            const totalCost = Number(d.cogs || 0) + Number(d.expenses || 0);
                                            const revY = yFor(rev);
                                            const costY = yFor(totalCost);
                                            const isHovered = activeDayIndex === idx;

                                            return (
                                                <g
                                                    key={d.date}
                                                    tabIndex={0}
                                                    role="button"
                                                    aria-label={`${d.date}: Revenue ${formatRM(rev)}, Net Profit ${formatRM(d.netProfit)}`}
                                                    onMouseEnter={() => setActiveDayIndex(idx)}
                                                    onFocus={() => setActiveDayIndex(idx)}
                                                    className="cursor-pointer outline-none"
                                                >
                                                    {/* Hover highlight column */}
                                                    <rect
                                                        x={padLeft + idx * step}
                                                        y={padTop}
                                                        width={step}
                                                        height={plotH}
                                                        fill={isHovered ? '#f7f3ee' : 'transparent'}
                                                    />
                                                    {/* Revenue bar */}
                                                    <rect
                                                        x={cx - barW - 1}
                                                        y={Math.min(revY, zeroY)}
                                                        width={barW}
                                                        height={Math.max(1, Math.abs(zeroY - revY))}
                                                        rx="2"
                                                        fill="var(--accent)"
                                                        opacity={isHovered ? 1 : 0.88}
                                                    />
                                                    {/* COGS + Expenses bar */}
                                                    <rect
                                                        x={cx + 1}
                                                        y={Math.min(costY, zeroY)}
                                                        width={barW}
                                                        height={Math.max(1, Math.abs(zeroY - costY))}
                                                        rx="2"
                                                        fill="#c7bfb5"
                                                        opacity={isHovered ? 1 : 0.85}
                                                    />
                                                    {/* X-axis label */}
                                                    {(idx % labelEvery === 0 || idx === dailySeries.length - 1) && (
                                                        <text
                                                            x={cx}
                                                            y={240 - 10}
                                                            textAnchor="middle"
                                                            fontSize="10"
                                                            fill="#7a736b"
                                                        >
                                                            {formatShortDate(d.date)}
                                                        </text>
                                                    )}
                                                </g>
                                            );
                                        })}

                                        {/* Net Profit Line */}
                                        <polyline
                                            fill="none"
                                            stroke="var(--ready)"
                                            strokeWidth="2"
                                            points={profitPoints}
                                        />
                                        {dailySeries.map((d, idx) => {
                                            const cx = padLeft + idx * step + step / 2;
                                            const cy = yFor(Number(d.netProfit || 0));
                                            const isHovered = activeDayIndex === idx;
                                            return (
                                                <circle
                                                    key={`pt-${d.date}`}
                                                    cx={cx}
                                                    cy={cy}
                                                    r={isHovered ? 4 : 2.5}
                                                    fill={Number(d.netProfit) >= 0 ? 'var(--ready)' : 'var(--late)'}
                                                    stroke="#ffffff"
                                                    strokeWidth="1.2"
                                                    pointerEvents="none"
                                                />
                                            );
                                        })}
                                    </>
                                );
                            })()}
                        </svg>
                    </div>
                )}
            </section>

            {/* CHANNEL & PAYMENT METHOD BREAKDOWN */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Sales by Fulfillment Channel */}
                <div className="card p-5 bg-white space-y-4">
                    <div>
                        <h2 className="text-base font-semibold text-[var(--ink)]">Sales by Fulfillment</h2>
                        <p className="text-xs text-[var(--muted)]">Order volume and revenue across service channels.</p>
                    </div>
                    {byChannel.length === 0 ? (
                        <p className="text-xs text-[var(--muted)] py-4">No channel data in selected period.</p>
                    ) : (
                        <div className="space-y-3">
                            {byChannel.map((item) => {
                                const share = (Number(item.revenue || 0) / totalChannelRevenue) * 100;
                                return (
                                    <div key={item.channel} className="space-y-1.5">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-medium text-[var(--ink)]">
                                                {CHANNEL_LABELS[item.channel] || item.channel}
                                            </span>
                                            <span className="tabular-nums text-[var(--ink)] font-semibold">
                                                {formatRM(item.revenue)}{' '}
                                                <span className="text-[var(--muted)] font-normal">
                                                    ({item.count} · {formatPct(share)})
                                                </span>
                                            </span>
                                        </div>
                                        <div className="h-2 rounded-full bg-[var(--ground)] overflow-hidden">
                                            <div
                                                className="h-full rounded-full bg-[var(--accent)]"
                                                style={{ width: `${Math.min(100, Math.max(2, share))}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Sales by Payment Method */}
                <div className="card p-5 bg-white space-y-4">
                    <div>
                        <h2 className="text-base font-semibold text-[var(--ink)]">Sales by Payment Method</h2>
                        <p className="text-xs text-[var(--muted)]">Tender split across Cash, DuitNow QR, and online payments.</p>
                    </div>
                    {byPayment.length === 0 ? (
                        <p className="text-xs text-[var(--muted)] py-4">No payment data in selected period.</p>
                    ) : (
                        <div className="space-y-3">
                            {byPayment.map((item) => {
                                const share = (Number(item.revenue || 0) / totalPaymentRevenue) * 100;
                                return (
                                    <div key={item.method} className="space-y-1.5">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-medium text-[var(--ink)]">
                                                {PAYMENT_LABELS[item.method] || item.method}
                                            </span>
                                            <span className="tabular-nums text-[var(--ink)] font-semibold">
                                                {formatRM(item.revenue)}{' '}
                                                <span className="text-[var(--muted)] font-normal">
                                                    ({item.count} · {formatPct(share)})
                                                </span>
                                            </span>
                                        </div>
                                        <div className="h-2 rounded-full bg-[var(--ground)] overflow-hidden">
                                            <div
                                                className="h-full rounded-full bg-[var(--ink)]"
                                                style={{ width: `${Math.min(100, Math.max(2, share))}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            {/* MENU ENGINEERING PROFITABILITY MATRIX */}
            <section className="card p-5 bg-white space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div>
                        <h2 className="text-base font-semibold text-[var(--ink)]">
                            Menu Engineering &amp; Dish Profitability
                        </h2>
                        <p className="text-xs text-[var(--muted)]">
                            Classify dishes by sales velocity and gross margin to optimize pricing and menu placement.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {[
                            { id: 'all', label: `All Dishes (${menuEngineering.length})` },
                            { id: 'star', label: 'Stars' },
                            { id: 'plowhorse', label: 'Volume Drivers' },
                            { id: 'puzzle', label: 'Hidden Gems' },
                            { id: 'low', label: 'Underperformers' }
                        ].map((pill) => (
                            <button
                                key={pill.id}
                                type="button"
                                onClick={() => setClassFilter(pill.id)}
                                className={`h-8 px-2.5 rounded-lg text-xs font-medium border transition-colors ${
                                    classFilter === pill.id
                                        ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                                        : 'bg-white text-[var(--ink)] border-[var(--rule)] hover:bg-[var(--ground)]'
                                }`}
                            >
                                {pill.label}
                            </button>
                        ))}
                    </div>
                </div>

                {filteredMenuRows.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[var(--muted)] border border-dashed border-[var(--rule)] rounded-lg">
                        No dishes match the current filter in this date range.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-[var(--rule)] text-[11px] text-[var(--muted)]">
                                    <th className="py-2.5 pr-3 font-medium">
                                        <button type="button" onClick={() => handleSort('name')} className="hover:text-[var(--ink)]">
                                            Dish {sortField === 'name' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                                        </button>
                                    </th>
                                    <th className="py-2.5 px-2 font-medium text-right">
                                        <button type="button" onClick={() => handleSort('unitsSold')} className="hover:text-[var(--ink)]">
                                            Units Sold {sortField === 'unitsSold' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                                        </button>
                                    </th>
                                    <th className="py-2.5 px-2 font-medium text-right">
                                        <button type="button" onClick={() => handleSort('revenue')} className="hover:text-[var(--ink)]">
                                            Revenue {sortField === 'revenue' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                                        </button>
                                    </th>
                                    <th className="py-2.5 px-2 font-medium text-right">
                                        <button type="button" onClick={() => handleSort('currentCost')} className="hover:text-[var(--ink)]">
                                            Unit Cost {sortField === 'currentCost' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                                        </button>
                                    </th>
                                    <th className="py-2.5 px-2 font-medium text-right">
                                        <button type="button" onClick={() => handleSort('cogs')} className="hover:text-[var(--ink)]">
                                            Total COGS {sortField === 'cogs' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                                        </button>
                                    </th>
                                    <th className="py-2.5 px-2 font-medium text-right">
                                        <button type="button" onClick={() => handleSort('profit')} className="hover:text-[var(--ink)]">
                                            Gross Profit {sortField === 'profit' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                                        </button>
                                    </th>
                                    <th className="py-2.5 px-2 font-medium text-right">
                                        <button type="button" onClick={() => handleSort('marginPct')} className="hover:text-[var(--ink)]">
                                            Margin % {sortField === 'marginPct' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                                        </button>
                                    </th>
                                    <th className="py-2.5 pl-3 font-medium">Classification</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--rule)] text-xs">
                                {filteredMenuRows.map((item) => {
                                    const meta = CLASSIFICATION_META[item.classification] || CLASSIFICATION_META.low;
                                    return (
                                        <tr key={item.menuItemId || item.name} className="hover:bg-[var(--ground)]/60">
                                            <td className="py-3 pr-3">
                                                <div className="font-semibold text-[var(--ink)]">{item.name}</div>
                                                <div className="text-[11px] text-[var(--muted)]">
                                                    {item.category || 'Uncategorized'} · Menu {formatRM(item.currentPrice)}
                                                </div>
                                            </td>
                                            <td className="py-3 px-2 text-right tabular-nums font-medium text-[var(--ink)]">
                                                {item.unitsSold}
                                            </td>
                                            <td className="py-3 px-2 text-right tabular-nums font-medium text-[var(--ink)]">
                                                {formatRM(item.revenue)}
                                            </td>
                                            <td className="py-3 px-2 text-right tabular-nums text-[var(--muted)]">
                                                {formatRM(item.currentCost)}
                                            </td>
                                            <td className="py-3 px-2 text-right tabular-nums text-[var(--muted)]">
                                                {formatRM(item.cogs)}
                                            </td>
                                            <td className="py-3 px-2 text-right tabular-nums font-semibold text-[var(--ink)]">
                                                {formatRM(item.profit)}
                                            </td>
                                            <td className="py-3 px-2 text-right tabular-nums font-semibold">
                                                <span className={Number(item.marginPct) >= 60 ? 'text-[var(--ready)]' : Number(item.marginPct) < 40 ? 'text-[var(--late)]' : 'text-[var(--ink)]'}>
                                                    {formatPct(item.marginPct)}
                                                </span>
                                            </td>
                                            <td className="py-3 pl-3">
                                                <span
                                                    title={meta.hint}
                                                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${meta.badgeClass}`}
                                                >
                                                    {meta.label}
                                                </span>
                                                <div className="text-[11px] text-[var(--muted)] mt-0.5 max-w-[230px]">
                                                    {meta.hint}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* OPERATING EXPENSES LEDGER */}
            <section className="card p-5 bg-white space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-base font-semibold text-[var(--ink)]">Operating Expenses Ledger</h2>
                        <p className="text-xs text-[var(--muted)]">
                            Overhead recorded between {fromDate} and {toDate}.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowExpenseForm(true)}
                        className="btn outline sm"
                    >
                        + Add Entry
                    </button>
                </div>

                {expenses.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[var(--muted)] border border-dashed border-[var(--rule)] rounded-lg">
                        No operating expenses logged for this period. Click &ldquo;Log Expense&rdquo; to track rent, utilities, labor, or packaging.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-[var(--rule)] text-[11px] text-[var(--muted)]">
                                    <th className="py-2.5 pr-3 font-medium">Date</th>
                                    <th className="py-2.5 px-2 font-medium">Category</th>
                                    <th className="py-2.5 px-2 font-medium">Title &amp; Notes</th>
                                    <th className="py-2.5 px-2 font-medium text-right">Amount</th>
                                    <th className="py-2.5 pl-3 font-medium text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--rule)] text-xs">
                                {expenses.map((exp) => {
                                    const catLabel =
                                        EXPENSE_CATEGORIES.find((c) => c.value === exp.category)?.label || exp.category;
                                    return (
                                        <tr key={exp.id} className="hover:bg-[var(--ground)]/60">
                                            <td className="py-2.5 pr-3 tabular-nums text-[var(--muted)] whitespace-nowrap">
                                                {exp.expense_date ? String(exp.expense_date).slice(0, 10) : '—'}
                                            </td>
                                            <td className="py-2.5 px-2">
                                                <span className="inline-flex px-2 py-0.5 rounded-md bg-[var(--ground)] border border-[var(--rule)] text-[11px] font-medium text-[var(--ink)]">
                                                    {catLabel}
                                                </span>
                                            </td>
                                            <td className="py-2.5 px-2">
                                                <div className="font-medium text-[var(--ink)]">{exp.title}</div>
                                                {exp.notes && <div className="text-[11px] text-[var(--muted)]">{exp.notes}</div>}
                                            </td>
                                            <td className="py-2.5 px-2 text-right tabular-nums font-semibold text-[var(--ink)] whitespace-nowrap">
                                                {formatRM(exp.amount)}
                                            </td>
                                            <td className="py-2.5 pl-3 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteExpense(exp.id)}
                                                    className="text-xs text-[var(--late)] hover:underline font-medium"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}
