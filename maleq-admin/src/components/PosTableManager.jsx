import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import axios from 'axios';
import { useBranch } from '../context/BranchContext';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

const getAuthHeaders = () => {
    const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
};

const formatElapsedMins = (isoDate) => {
    if (!isoDate) return 'Just now';
    const diffMs = Date.now() - new Date(isoDate).getTime();
    const mins = Math.max(0, Math.floor(diffMs / 60000));
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return `${hrs}h ${rem}m`;
};

const getKitchenStatusMeta = (status) => {
    if (status === 'ready') return { label: 'Ready', cls: 't2' };
    if (status === 'preparing') return { label: 'Cooking', cls: 't1' };
    return { label: 'New', cls: 't0' };
};

const clampPct = (val, min = 0, max = 95) => Math.min(max, Math.max(min, val));
const snapVal = (val, enabled) => (enabled ? Math.round(val / 2) * 2 : Number(val.toFixed(1)));

const LANDMARK_PRESETS = {
    kitchen: { label: 'Kitchen Pass', width_pct: 22, height_pct: 9, element_type: 'kitchen' },
    counter: { label: 'Counter / Bar', width_pct: 18, height_pct: 8, element_type: 'counter' },
    entrance: { label: 'Entrance', width_pct: 12, height_pct: 5, element_type: 'entrance' },
    wall: { label: 'Wall', width_pct: 20, height_pct: 2.5, element_type: 'wall' },
    pillar: { label: 'Pillar', width_pct: 4, height_pct: 6, element_type: 'pillar' }
};

const SIZE_PRESETS = {
    S: { width_pct: 8, height_pct: 10 },
    M: { width_pct: 11, height_pct: 13 },
    L: { width_pct: 15, height_pct: 16 }
};

const normalizeTableCoords = (t, index) => ({
    ...t,
    pos_x: t.pos_x != null ? Number(t.pos_x) : 8 + (index % 5) * 18,
    pos_y: t.pos_y != null ? Number(t.pos_y) : 18 + Math.floor(index / 5) * 22,
    width_pct: t.width_pct != null ? Number(t.width_pct) : 11,
    height_pct: t.height_pct != null ? Number(t.height_pct) : 13,
    shape: t.shape || 'rect',
    rotation: Number(t.rotation || 0)
});

const getLandmarkStyle = (type) => {
    switch (type) {
        case 'kitchen':
            return 'bg-[#24140B] text-[#FAF9F6] border-[#24140B]';
        case 'counter':
            return 'bg-[#EFE9DC] text-[#3B2A1E] border-[#C9B79C]';
        case 'entrance':
            return 'bg-emerald-50 text-emerald-800 border-emerald-400 border-dashed';
        case 'wall':
            return 'bg-[#3D352E] text-white/80 border-[#2A231E]';
        case 'pillar':
            return 'bg-[#D6CFC2] text-[#3D352E] border-[#A89F91]';
        default:
            return 'bg-white/80 text-[#5C534A] border-[#D6CFC2] border-dashed';
    }
};

const getLiveTableClasses = (status) => {
    switch (status) {
        case 'occupied':
            return 'bg-amber-50 border-amber-500 text-[#24140B] shadow-sm';
        case 'reserved':
            return 'bg-blue-50 border-blue-400 text-blue-950 shadow-sm';
        case 'cleaning':
            return 'bg-slate-100 border-slate-400 text-slate-700';
        default:
            return 'bg-[#FFFEFB] border-emerald-500/70 text-[#24140B] hover:border-emerald-600 shadow-xs';
    }
};

const getShapeRadiusClass = (shape) => {
    if (shape === 'round') return 'rounded-full';
    if (shape === 'booth') return 'rounded-[28px]';
    return 'rounded-xl';
};

export default function PosTableManager({ onSelectTable }) {
    const { selectedBranchId, activeBranch } = useBranch();

    const [tables, setTables] = useState([]);
    const [elements, setElements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeZone, setActiveZone] = useState('All');
    const [liveRefresh, setLiveRefresh] = useState(true);
    const [busyTableId, setBusyTableId] = useState(null);

    // View Mode: 'floor' | 'grid' | 'edit'
    const [viewMode, setViewMode] = useState('floor');
    const [snapToGrid, setSnapToGrid] = useState(true);
    const [draftTables, setDraftTables] = useState([]);
    const [draftElements, setDraftElements] = useState([]);
    const [selectedItem, setSelectedItem] = useState(null); // { kind: 'table' | 'element', id }
    const [activePopoverTableId, setActivePopoverTableId] = useState(null);
    const [isSavingLayout, setIsSavingLayout] = useState(false);

    // Drag state
    const canvasRef = useRef(null);
    const dragRef = useRef(null);
    const landmarkSeqRef = useRef(1);

    // Quick Settle modal state
    const [settlingTable, setSettlingTable] = useState(null);
    const [settlePaymentMethod, setSettlePaymentMethod] = useState('cash');
    const [settleDiscountPct, setSettleDiscountPct] = useState(0);
    const [isSettling, setIsSettling] = useState(false);

    // Manage Floor Tables modal state
    const [showManageModal, setShowManageModal] = useState(false);
    const [editingTable, setEditingTable] = useState(null);
    const [tableForm, setTableForm] = useState({
        id: '',
        zone: 'Main Dining',
        capacity: 4,
        status: 'available',
        shape: 'rect',
        reserved_note: ''
    });
    const [isSavingTable, setIsSavingTable] = useState(false);

    // Quick reserve modal state
    const [reservingTable, setReservingTable] = useState(null);
    const [reserveNoteInput, setReserveNoteInput] = useState('');

    const fetchTables = useCallback(async (silent = false) => {
        try {
            const branchParam = selectedBranchId ? `?branchId=${encodeURIComponent(selectedBranchId)}` : '';
            const res = await axios.get(`${API_BASE}/api/admin/pos/tables${branchParam}`, {
                headers: getAuthHeaders()
            });
            const rawTables = res.data?.tables || [];
            const rawElements = res.data?.elements || [];
            setTables(rawTables.map(normalizeTableCoords));
            setElements(rawElements);
            setError('');
        } catch (err) {
            if (!silent) {
                setError(err.response?.data?.message || 'Unable to load dining floor tables.');
            }
        } finally {
            setLoading(false);
        }
    }, [selectedBranchId]);

    useEffect(() => {
        let cancelled = false;
        const init = async () => {
            if (cancelled) return;
            setLoading(true);
            setActivePopoverTableId(null);
            await fetchTables(false);
        };
        init();
        return () => {
            cancelled = true;
        };
    }, [fetchTables]);

    useEffect(() => {
        if (!liveRefresh || viewMode === 'edit') return undefined;
        const timer = setInterval(() => {
            fetchTables(true);
        }, 8000);
        return () => clearInterval(timer);
    }, [liveRefresh, viewMode, fetchTables]);

    const enterEditMode = () => {
        setDraftTables(tables.map((t, idx) => normalizeTableCoords(t, idx)));
        setDraftElements(elements.map((el) => ({ ...el })));
        setSelectedItem(null);
        setActivePopoverTableId(null);
        setViewMode('edit');
    };

    const cancelEditMode = () => {
        setSelectedItem(null);
        setViewMode('floor');
    };

    const handleSaveFloorPlan = async () => {
        setIsSavingLayout(true);
        setError('');
        try {
            const branchParam = selectedBranchId ? `?branchId=${encodeURIComponent(selectedBranchId)}` : '';
            await axios.put(
                `${API_BASE}/api/admin/pos/floor-layout${branchParam}`,
                {
                    branchId: selectedBranchId,
                    tables: draftTables.map((t) => ({
                        id: t.id,
                        pos_x: Number(t.pos_x),
                        pos_y: Number(t.pos_y),
                        width_pct: Number(t.width_pct),
                        height_pct: Number(t.height_pct),
                        shape: t.shape || 'rect',
                        rotation: Number(t.rotation || 0)
                    })),
                    elements: draftElements.map((el) => ({
                        id: el.id,
                        element_type: el.element_type || 'label',
                        label: el.label || '',
                        pos_x: Number(el.pos_x),
                        pos_y: Number(el.pos_y),
                        width_pct: Number(el.width_pct),
                        height_pct: Number(el.height_pct),
                        rotation: Number(el.rotation || 0)
                    }))
                },
                { headers: getAuthHeaders() }
            );
            await fetchTables(true);
            setSelectedItem(null);
            setViewMode('floor');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save floor plan layout.');
        } finally {
            setIsSavingLayout(false);
        }
    };

    const handleAddLandmark = (presetKey) => {
        const preset = LANDMARK_PRESETS[presetKey];
        if (!preset) return;
        const seq = landmarkSeqRef.current;
        landmarkSeqRef.current += 1;
        const newEl = {
            id: `el-${presetKey}-${seq}`,
            element_type: preset.element_type,
            label: preset.label,
            pos_x: 40,
            pos_y: 40,
            width_pct: preset.width_pct,
            height_pct: preset.height_pct,
            rotation: 0
        };
        setDraftElements((prev) => [...prev, newEl]);
        setSelectedItem({ kind: 'element', id: newEl.id });
    };

    // Pointer drag handlers for Edit Mode
    const handlePointerDownItem = (e, kind, item) => {
        if (viewMode !== 'edit') return;
        e.stopPropagation();
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        const startX = ((e.clientX - rect.left) / rect.width) * 100;
        const startY = ((e.clientY - rect.top) / rect.height) * 100;
        dragRef.current = {
            kind,
            id: item.id,
            offsetX: startX - Number(item.pos_x || 0),
            offsetY: startY - Number(item.pos_y || 0)
        };
        setSelectedItem({ kind, id: item.id });
        e.currentTarget.setPointerCapture?.(e.pointerId);
    };

    const handlePointerMoveCanvas = (e) => {
        if (!dragRef.current || viewMode !== 'edit') return;
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        const { kind, id, offsetX, offsetY } = dragRef.current;
        const rawX = ((e.clientX - rect.left) / rect.width) * 100 - offsetX;
        const rawY = ((e.clientY - rect.top) / rect.height) * 100 - offsetY;
        const nextX = clampPct(snapVal(rawX, snapToGrid), 0, 95);
        const nextY = clampPct(snapVal(rawY, snapToGrid), 0, 95);

        if (kind === 'table') {
            setDraftTables((prev) =>
                prev.map((t) => (t.id === id ? { ...t, pos_x: nextX, pos_y: nextY } : t))
            );
        } else {
            setDraftElements((prev) =>
                prev.map((el) => (el.id === id ? { ...el, pos_x: nextX, pos_y: nextY } : el))
            );
        }
    };

    const handlePointerUpCanvas = () => {
        dragRef.current = null;
    };

    const selectedDraftObject = useMemo(() => {
        if (!selectedItem) return null;
        if (selectedItem.kind === 'table') {
            return draftTables.find((t) => t.id === selectedItem.id) || null;
        }
        return draftElements.find((el) => el.id === selectedItem.id) || null;
    }, [selectedItem, draftTables, draftElements]);

    const updateSelectedDraft = (patch) => {
        if (!selectedItem) return;
        if (selectedItem.kind === 'table') {
            setDraftTables((prev) =>
                prev.map((t) => (t.id === selectedItem.id ? { ...t, ...patch } : t))
            );
        } else {
            setDraftElements((prev) =>
                prev.map((el) => (el.id === selectedItem.id ? { ...el, ...patch } : el))
            );
        }
    };

    const deleteSelectedDraft = () => {
        if (!selectedItem) return;
        if (selectedItem.kind === 'element') {
            setDraftElements((prev) => prev.filter((el) => el.id !== selectedItem.id));
            setSelectedItem(null);
        } else {
            const target = draftTables.find((t) => t.id === selectedItem.id);
            if (target) handleDeleteTable(target);
        }
    };

    const zones = useMemo(() => {
        const unique = Array.from(new Set(tables.map((t) => (t.zone || 'Main Dining').trim())));
        return ['All', ...unique];
    }, [tables]);

    const filteredTables = useMemo(() => {
        const source = viewMode === 'edit' ? draftTables : tables;
        if (activeZone === 'All') return source;
        return source.filter((t) => (t.zone || 'Main Dining').trim() === activeZone);
    }, [tables, draftTables, activeZone, viewMode]);

    const activePopoverTable = useMemo(
        () => tables.find((t) => t.id === activePopoverTableId) || null,
        [tables, activePopoverTableId]
    );

    const stats = useMemo(() => {
        const total = tables.length;
        let occupied = 0;
        let available = 0;
        let reserved = 0;
        let cleaning = 0;
        let activeRevenue = 0;

        tables.forEach((t) => {
            const st = t.effectiveStatus || t.status || 'available';
            if (st === 'occupied') {
                occupied += 1;
                activeRevenue += Number(t.activeOrder?.total || 0);
            } else if (st === 'reserved') {
                reserved += 1;
            } else if (st === 'cleaning') {
                cleaning += 1;
            } else {
                available += 1;
            }
        });

        return { total, occupied, available, reserved, cleaning, activeRevenue };
    }, [tables]);

    const updateTableStatus = async (table, nextStatus, nextReservedNote = '') => {
        setBusyTableId(table.id);
        setError('');
        try {
            const branchParam = selectedBranchId ? `?branchId=${encodeURIComponent(selectedBranchId)}` : '';
            await axios.put(
                `${API_BASE}/api/admin/pos/tables/${encodeURIComponent(table.id)}${branchParam}`,
                {
                    id: table.id,
                    branchId: selectedBranchId,
                    zone: table.zone,
                    capacity: table.capacity,
                    status: nextStatus,
                    reserved_note: nextStatus === 'reserved' ? nextReservedNote : '',
                    display_order: table.display_order || 0
                },
                { headers: getAuthHeaders() }
            );
            setActivePopoverTableId(null);
            await fetchTables(true);
        } catch (err) {
            setError(err.response?.data?.message || `Failed to update ${table.id}.`);
        } finally {
            setBusyTableId(null);
        }
    };

    const handleConfirmReserve = async (e) => {
        e.preventDefault();
        if (!reservingTable) return;
        await updateTableStatus(reservingTable, 'reserved', reserveNoteInput.trim());
        setReservingTable(null);
        setReserveNoteInput('');
    };

    const handleQuickSettle = async () => {
        if (!settlingTable?.activeOrder?.id) return;
        setIsSettling(true);
        setError('');
        try {
            const order = settlingTable.activeOrder;
            const sub = Number(order.subtotal || order.total || 0);
            const discAmt = settleDiscountPct > 0 ? Number(((sub * settleDiscountPct) / 100).toFixed(2)) : Number(order.discount_amount || 0);
            const discLabel = settleDiscountPct > 0 ? `${settleDiscountPct}% Discount` : (order.discount_label || '');

            await axios.post(
                `${API_BASE}/api/admin/orders/${order.id}/settle`,
                {
                    paymentMethod: settlePaymentMethod,
                    discountAmount: discAmt,
                    discountLabel: discLabel,
                    completeOrder: true
                },
                { headers: getAuthHeaders() }
            );
            setSettlingTable(null);
            setActivePopoverTableId(null);
            setSettlePaymentMethod('cash');
            setSettleDiscountPct(0);
            await fetchTables(true);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to settle table order.');
        } finally {
            setIsSettling(false);
        }
    };

    const openAddTableForm = () => {
        setEditingTable(null);
        setTableForm({
            id: `T-${String(tables.length + 1).padStart(2, '0')}`,
            zone: activeZone !== 'All' ? activeZone : 'Main Dining',
            capacity: 4,
            status: 'available',
            shape: 'rect',
            reserved_note: ''
        });
        setShowManageModal(true);
    };

    const openEditTableForm = (table) => {
        setEditingTable(table);
        setTableForm({
            id: table.id,
            zone: table.zone || 'Main Dining',
            capacity: Number(table.capacity || 4),
            status: table.status || 'available',
            shape: table.shape || 'rect',
            reserved_note: table.reserved_note || ''
        });
        setShowManageModal(true);
    };

    const handleSaveTableConfig = async (e) => {
        e.preventDefault();
        const trimmedId = tableForm.id.trim().toUpperCase();
        if (!trimmedId) return;

        setIsSavingTable(true);
        setError('');
        try {
            const branchParam = selectedBranchId ? `?branchId=${encodeURIComponent(selectedBranchId)}` : '';
            if (editingTable) {
                await axios.put(
                    `${API_BASE}/api/admin/pos/tables/${encodeURIComponent(editingTable.id)}${branchParam}`,
                    {
                        id: editingTable.id,
                        branchId: selectedBranchId,
                        zone: tableForm.zone.trim() || 'Main Dining',
                        capacity: Math.max(1, Number(tableForm.capacity || 2)),
                        status: tableForm.status,
                        shape: tableForm.shape || 'rect',
                        reserved_note: tableForm.status === 'reserved' ? tableForm.reserved_note.trim() : '',
                        display_order: editingTable.display_order || 0
                    },
                    { headers: getAuthHeaders() }
                );
            } else {
                await axios.post(
                    `${API_BASE}/api/admin/pos/tables${branchParam}`,
                    {
                        id: trimmedId,
                        branchId: selectedBranchId,
                        zone: tableForm.zone.trim() || 'Main Dining',
                        capacity: Math.max(1, Number(tableForm.capacity || 2)),
                        status: tableForm.status,
                        shape: tableForm.shape || 'rect',
                        pos_x: 10 + (tables.length % 5) * 16,
                        pos_y: 20 + Math.floor(tables.length / 5) * 20,
                        width_pct: 11,
                        height_pct: 13,
                        reserved_note: tableForm.status === 'reserved' ? tableForm.reserved_note.trim() : '',
                        display_order: tables.length + 1
                    },
                    { headers: getAuthHeaders() }
                );
            }
            setShowManageModal(false);
            await fetchTables(true);
            if (viewMode === 'edit') {
                const res = await axios.get(`${API_BASE}/api/admin/pos/tables${branchParam}`, {
                    headers: getAuthHeaders()
                });
                setDraftTables((res.data?.tables || []).map(normalizeTableCoords));
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save table configuration.');
        } finally {
            setIsSavingTable(false);
        }
    };

    const handleDeleteTable = async (table) => {
        if (table.activeOrder) {
            setError(`Cannot delete ${table.id} while an active order is open.`);
            return;
        }
        if (!window.confirm(`Delete table ${table.id} from dining floor?`)) return;

        setBusyTableId(table.id);
        setError('');
        try {
            const branchParam = selectedBranchId ? `?branchId=${encodeURIComponent(selectedBranchId)}` : '';
            await axios.delete(`${API_BASE}/api/admin/pos/tables/${encodeURIComponent(table.id)}${branchParam}`, {
                headers: getAuthHeaders()
            });
            setShowManageModal(false);
            setActivePopoverTableId(null);
            setDraftTables((prev) => prev.filter((t) => t.id !== table.id));
            if (selectedItem?.kind === 'table' && selectedItem.id === table.id) {
                setSelectedItem(null);
            }
            await fetchTables(true);
        } catch (err) {
            setError(err.response?.data?.message || `Failed to delete ${table.id}.`);
        } finally {
            setBusyTableId(null);
        }
    };

    const settlePreviewTotal = useMemo(() => {
        if (!settlingTable?.activeOrder) return 0;
        const sub = Number(settlingTable.activeOrder.subtotal || settlingTable.activeOrder.total || 0);
        const disc = settleDiscountPct > 0 ? (sub * settleDiscountPct) / 100 : Number(settlingTable.activeOrder.discount_amount || 0);
        return Math.max(0, sub - disc);
    }, [settlingTable, settleDiscountPct]);

    const canvasElements = viewMode === 'edit' ? draftElements : elements;

    return (
        <div className="space-y-5">
            {/* Top KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="card kpi">
                    <small>Total Tables</small>
                    <b className="tabular-nums">{stats.total}</b>
                    <span className="muted text-xs truncate">
                        {activeBranch?.name || 'Configured floor'}
                    </span>
                </div>
                <div className="card kpi">
                    <small>Occupied</small>
                    <b className="tabular-nums">{stats.occupied}</b>
                    <span className="text-xs text-[var(--accent)] font-medium tabular-nums">
                        RM {stats.activeRevenue.toFixed(2)} open tabs
                    </span>
                </div>
                <div className="card kpi">
                    <small>Available</small>
                    <b className="tabular-nums">{stats.available}</b>
                    <span className="text-xs text-[var(--ready)] font-medium">Ready to seat</span>
                </div>
                <div className="card kpi">
                    <small>Reserved / Cleaning</small>
                    <b className="tabular-nums">{stats.reserved + stats.cleaning}</b>
                    <span className="muted text-xs tabular-nums">
                        {stats.reserved} reserved · {stats.cleaning} turn
                    </span>
                </div>
            </div>

            {/* Header Controls: View Mode Toggle + Zone Filters + Live Refresh */}
            <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-[var(--rule)]">
                <div className="flex items-center gap-3 flex-wrap">
                    {/* View Mode Segmented Toggle */}
                    <div className="inline-flex p-0.5 rounded-lg bg-[var(--ground)] border border-[var(--rule)]">
                        {[
                            { id: 'floor', label: 'Floor Plan' },
                            { id: 'grid', label: 'Grid View' },
                            { id: 'edit', label: 'Edit Floor Plan' }
                        ].map((mode) => {
                            const active = viewMode === mode.id;
                            return (
                                <button
                                    key={mode.id}
                                    type="button"
                                    onClick={() => {
                                        if (mode.id === 'edit') enterEditMode();
                                        else {
                                            setSelectedItem(null);
                                            setViewMode(mode.id);
                                        }
                                    }}
                                    className={`h-8 px-3 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                        active
                                            ? 'bg-white text-[var(--ink)] shadow-xs font-semibold'
                                            : 'text-[var(--muted)] hover:text-[var(--ink)]'
                                    }`}
                                >
                                    {mode.label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Zone Filters */}
                    {viewMode !== 'edit' && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                            {zones.map((zone) => (
                                <button
                                    key={zone}
                                    type="button"
                                    onClick={() => setActiveZone(zone)}
                                    className={`chip ${activeZone === zone ? 'on' : ''}`}
                                >
                                    {zone}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {viewMode !== 'edit' && (
                        <>
                            <button
                                type="button"
                                onClick={() => setLiveRefresh((v) => !v)}
                                className={`h-9 px-3 rounded-lg border text-xs font-medium flex items-center gap-2 transition-colors ${
                                    liveRefresh
                                        ? 'bg-[#DDF1E5] border-[#1F7A4D]/30 text-[var(--ready)]'
                                        : 'bg-white border-[var(--rule)] text-[var(--muted)]'
                                }`}
                            >
                                <span className={`w-2 h-2 rounded-full ${liveRefresh ? 'bg-[var(--ready)]' : 'bg-[#BDB5A9]'}`} />
                                Live 8s
                            </button>

                            <button
                                type="button"
                                onClick={() => fetchTables(false)}
                                className="btn outline text-xs"
                                style={{ height: '36px', padding: '0 12px' }}
                            >
                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
                                    <path d="M21 3v5h-5" />
                                </svg>
                                Refresh
                            </button>

                            <button
                                type="button"
                                onClick={openAddTableForm}
                                className="btn primary text-xs"
                                style={{ height: '36px', padding: '0 14px' }}
                            >
                                + Add Table
                            </button>
                        </>
                    )}
                </div>
            </div>

            {error && (
                <div className="tag tl text-xs py-2 px-3 rounded-lg w-full justify-between" role="alert">
                    <span>{error}</span>
                    <button type="button" onClick={() => setError('')} className="underline ml-3">
                        Dismiss
                    </button>
                </div>
            )}

            {/* Edit Floor Plan Toolbar */}
            {viewMode === 'edit' && (
                <div className="bg-white border border-[#e5e2db] rounded-xl p-3 flex items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                        <button
                            type="button"
                            onClick={openAddTableForm}
                            className="btn outline text-xs"
                            style={{ height: '34px', padding: '0 12px' }}
                        >
                            + Add Table
                        </button>
                        <span className="h-5 w-px bg-[var(--rule)] mx-0.5 hidden sm:inline-block" />
                        <span className="text-[11px] font-medium text-[var(--muted)]">Add Landmark:</span>
                        {Object.keys(LANDMARK_PRESETS).map((key) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => handleAddLandmark(key)}
                                className="h-8 px-2.5 rounded-lg border border-[var(--rule)] bg-[var(--ground)] hover:bg-white text-[11px] font-medium text-[var(--ink)] capitalize cursor-pointer"
                            >
                                + {key}
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        <button
                            type="button"
                            onClick={() => setSnapToGrid((v) => !v)}
                            className={`h-8 px-2.5 rounded-lg border text-[11px] font-medium flex items-center gap-1.5 cursor-pointer ${
                                snapToGrid
                                    ? 'bg-[#24140B] text-white border-[#24140B]'
                                    : 'bg-white text-[var(--muted)] border-[var(--rule)]'
                            }`}
                        >
                            Snap {snapToGrid ? 'ON' : 'OFF'}
                        </button>
                        <button
                            type="button"
                            onClick={cancelEditMode}
                            className="btn outline text-xs"
                            style={{ height: '34px', padding: '0 12px' }}
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            disabled={isSavingLayout}
                            onClick={handleSaveFloorPlan}
                            className="btn accent text-xs"
                            style={{ height: '34px', padding: '0 14px' }}
                        >
                            {isSavingLayout ? 'Saving...' : 'Save Floor Plan'}
                        </button>
                    </div>
                </div>
            )}

            {/* Main Content */}
            {loading ? (
                <div className="rounded-2xl border border-[#e5e2db] bg-[#FAF9F6] min-h-[540px] flex items-center justify-center">
                    <p className="text-xs text-[var(--muted)]">Loading floor plan...</p>
                </div>
            ) : viewMode === 'grid' ? (
                /* GRID VIEW */
                filteredTables.length === 0 ? (
                    <div className="card p-10 text-center space-y-2">
                        <p className="text-sm font-semibold text-[var(--ink)]">No tables configured in this zone</p>
                        <p className="text-xs text-[var(--muted)]">Add tables to start tracking live dine-in tabs.</p>
                        <div className="pt-2">
                            <button type="button" onClick={openAddTableForm} className="btn accent text-xs">
                                Add First Table
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {filteredTables.map((table) => {
                            const status = table.effectiveStatus || table.status || 'available';
                            const isOccupied = status === 'occupied';
                            const isAvailable = status === 'available';
                            const isReserved = status === 'reserved';
                            const isCleaning = status === 'cleaning';
                            const order = table.activeOrder || null;
                            const isBusy = busyTableId === table.id;
                            const tagClass = isAvailable ? 't2' : isOccupied ? 't1' : isReserved ? 't0' : 't3';
                            const kitchenMeta = order ? getKitchenStatusMeta(order.status) : null;
                            const itemCount = order?.items
                                ? order.items.reduce((sum, i) => sum + Number(i.quantity || 1), 0)
                                : 0;

                            return (
                                <div
                                    key={table.id}
                                    className={`card p-4 flex flex-col justify-between gap-3 transition-colors ${
                                        isOccupied ? 'border-[var(--accent)]/50' : isAvailable ? 'hover:border-[var(--accent)]' : ''
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <h4 className="font-semibold text-base text-[var(--ink)]">{table.id}</h4>
                                                <span className="text-xs text-[var(--muted)] tabular-nums">{table.capacity} Pax</span>
                                            </div>
                                            <p className="text-xs text-[var(--muted)] truncate mt-0.5">{table.zone}</p>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <span className={`tag ${tagClass} capitalize`}>{status}</span>
                                            <button
                                                type="button"
                                                onClick={() => openEditTableForm(table)}
                                                aria-label={`Edit ${table.id}`}
                                                className="w-7 h-7 rounded-md border border-[var(--rule)] bg-[var(--ground)] text-[var(--muted)] hover:text-[var(--ink)] flex items-center justify-center"
                                            >
                                                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                                                    <path d="M12 20h9" />
                                                    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="py-2.5 px-3 rounded-lg bg-[var(--ground)] text-xs border border-[var(--rule)] min-h-[64px] flex flex-col justify-center">
                                        {isOccupied && order ? (
                                            <div className="space-y-1.5">
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="flex items-center gap-1.5 min-w-0">
                                                        <span className="font-semibold text-[var(--ink)] tabular-nums">
                                                            {order.order_number || `#${order.id}`}
                                                        </span>
                                                        {kitchenMeta && (
                                                            <span className={`tag ${kitchenMeta.cls} text-[10px]`} style={{ height: '20px', padding: '0 6px' }}>
                                                                {kitchenMeta.label}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="font-semibold text-[var(--accent)] tabular-nums shrink-0">
                                                        RM {Number(order.total || 0).toFixed(2)}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between text-[11px] text-[var(--muted)] tabular-nums">
                                                    <span>{itemCount} {itemCount === 1 ? 'item' : 'items'} · {order.dine_in_pax || table.capacity} pax</span>
                                                    <span>{formatElapsedMins(order.created_at)}</span>
                                                </div>
                                            </div>
                                        ) : isOccupied ? (
                                            <p className="text-[11px] text-[var(--cook)] font-medium">Seated · No open kitchen ticket yet</p>
                                        ) : isReserved ? (
                                            <div className="space-y-0.5">
                                                <p className="font-medium text-[var(--ink)] text-[11px]">Reserved</p>
                                                <p className="text-[11px] text-[var(--muted)] truncate">{table.reserved_note || 'Walk-in hold'}</p>
                                            </div>
                                        ) : isCleaning ? (
                                            <p className="text-[11px] text-[var(--muted)] font-medium">Table clearing in progress</p>
                                        ) : (
                                            <p className="text-[var(--ready)] font-medium text-[11px]">Ready for guest walk-in</p>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-2 pt-2 border-t border-[var(--rule)]">
                                        {isAvailable && (
                                            <>
                                                <button type="button" disabled={isBusy} onClick={() => onSelectTable?.(table.id, null)} className="btn accent flex-1 text-xs" style={{ height: '36px', padding: '0 10px' }}>
                                                    New Order
                                                </button>
                                                <button type="button" disabled={isBusy} onClick={() => { setReservingTable(table); setReserveNoteInput(table.reserved_note || ''); }} className="btn outline text-xs" style={{ height: '36px', padding: '0 10px' }}>
                                                    Reserve
                                                </button>
                                                <button type="button" disabled={isBusy} onClick={() => updateTableStatus(table, 'cleaning')} title="Mark Cleaning" className="w-9 h-9 rounded-lg border border-[var(--rule)] bg-white hover:bg-[#F4F1EC] text-[var(--muted)] flex items-center justify-center shrink-0">
                                                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                                                        <path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4" />
                                                    </svg>
                                                </button>
                                            </>
                                        )}
                                        {isOccupied && order && (
                                            <>
                                                <button type="button" disabled={isBusy} onClick={() => onSelectTable?.(table.id, order)} className="btn outline flex-1 text-xs" style={{ height: '36px', padding: '0 10px' }}>
                                                    Recall / Add
                                                </button>
                                                <button type="button" disabled={isBusy} onClick={() => { setSettlingTable(table); setSettlePaymentMethod('cash'); setSettleDiscountPct(0); }} className="btn accent flex-1 text-xs" style={{ height: '36px', padding: '0 10px' }}>
                                                    Quick Settle
                                                </button>
                                            </>
                                        )}
                                        {isOccupied && !order && (
                                            <>
                                                <button type="button" disabled={isBusy} onClick={() => onSelectTable?.(table.id, null)} className="btn accent flex-1 text-xs" style={{ height: '36px', padding: '0 10px' }}>
                                                    Open in POS
                                                </button>
                                                <button type="button" disabled={isBusy} onClick={() => updateTableStatus(table, 'available')} className="btn outline text-xs" style={{ height: '36px', padding: '0 10px' }}>
                                                    Clear
                                                </button>
                                            </>
                                        )}
                                        {isReserved && (
                                            <>
                                                <button type="button" disabled={isBusy} onClick={() => onSelectTable?.(table.id, null)} className="btn accent flex-1 text-xs" style={{ height: '36px', padding: '0 10px' }}>
                                                    Seat & Order
                                                </button>
                                                <button type="button" disabled={isBusy} onClick={() => updateTableStatus(table, 'available')} className="btn outline text-xs" style={{ height: '36px', padding: '0 10px' }}>
                                                    Available
                                                </button>
                                            </>
                                        )}
                                        {isCleaning && (
                                            <button type="button" disabled={isBusy} onClick={() => updateTableStatus(table, 'available')} className="btn outline w-full text-xs" style={{ height: '36px' }}>
                                                Mark Ready
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )
            ) : (
                /* INTERACTIVE FLOOR PLAN VIEW (LIVE & EDIT) */
                <div className="space-y-3">
                    {/* Live Floor Action Bar (always visible above canvas when a table is selected) */}
                    {viewMode === 'floor' && activePopoverTable && (() => {
                        const t = activePopoverTable;
                        const status = t.effectiveStatus || t.status || 'available';
                        const order = t.activeOrder || null;
                        const isBusy = busyTableId === t.id;
                        return (
                            <div className="bg-white border border-[var(--accent)]/40 rounded-xl p-3.5 shadow-sm flex items-center justify-between flex-wrap gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-10 h-10 rounded-xl bg-[var(--ground)] border border-[var(--rule)] flex items-center justify-center font-bold text-sm text-[var(--ink)]">
                                        {t.id}
                                    </div>
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-semibold text-[var(--ink)]">{t.zone}</span>
                                            <span className="text-xs text-[var(--muted)] tabular-nums">{t.capacity} Pax</span>
                                            <span className={`tag capitalize ${status === 'available' ? 't2' : status === 'occupied' ? 't1' : status === 'reserved' ? 't0' : 't3'}`}>
                                                {status}
                                            </span>
                                        </div>
                                        <p className="text-xs text-[var(--muted)] truncate mt-0.5">
                                            {order
                                                ? `${order.order_number || `#${order.id}`} · RM ${Number(order.total || 0).toFixed(2)} · ${formatElapsedMins(order.created_at)}`
                                                : t.reserved_note || (status === 'cleaning' ? 'Clearing in progress' : 'Ready for guest walk-in')}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 flex-wrap">
                                    {status === 'available' && (
                                        <>
                                            <button type="button" disabled={isBusy} onClick={() => onSelectTable?.(t.id, null)} className="btn accent text-xs" style={{ height: '34px', padding: '0 12px' }}>
                                                New Order
                                            </button>
                                            <button type="button" disabled={isBusy} onClick={() => { setReservingTable(t); setReserveNoteInput(t.reserved_note || ''); }} className="btn outline text-xs" style={{ height: '34px', padding: '0 12px' }}>
                                                Reserve
                                            </button>
                                            <button type="button" disabled={isBusy} onClick={() => updateTableStatus(t, 'cleaning')} className="btn outline text-xs" style={{ height: '34px', padding: '0 12px' }}>
                                                Mark Cleaning
                                            </button>
                                        </>
                                    )}
                                    {status === 'occupied' && order && (
                                        <>
                                            <button type="button" disabled={isBusy} onClick={() => onSelectTable?.(t.id, order)} className="btn outline text-xs" style={{ height: '34px', padding: '0 12px' }}>
                                                Recall / Add
                                            </button>
                                            <button type="button" disabled={isBusy} onClick={() => { setSettlingTable(t); setSettlePaymentMethod('cash'); setSettleDiscountPct(0); }} className="btn accent text-xs" style={{ height: '34px', padding: '0 12px' }}>
                                                Quick Settle
                                            </button>
                                        </>
                                    )}
                                    {status === 'occupied' && !order && (
                                        <>
                                            <button type="button" disabled={isBusy} onClick={() => onSelectTable?.(t.id, null)} className="btn accent text-xs" style={{ height: '34px', padding: '0 12px' }}>
                                                Open in POS
                                            </button>
                                            <button type="button" disabled={isBusy} onClick={() => updateTableStatus(t, 'available')} className="btn outline text-xs" style={{ height: '34px', padding: '0 12px' }}>
                                                Clear
                                            </button>
                                        </>
                                    )}
                                    {status === 'reserved' && (
                                        <>
                                            <button type="button" disabled={isBusy} onClick={() => onSelectTable?.(t.id, null)} className="btn accent text-xs" style={{ height: '34px', padding: '0 12px' }}>
                                                Seat & Order
                                            </button>
                                            <button type="button" disabled={isBusy} onClick={() => updateTableStatus(t, 'available')} className="btn outline text-xs" style={{ height: '34px', padding: '0 12px' }}>
                                                Available
                                            </button>
                                        </>
                                    )}
                                    {status === 'cleaning' && (
                                        <button type="button" disabled={isBusy} onClick={() => updateTableStatus(t, 'available')} className="btn outline text-xs" style={{ height: '34px', padding: '0 12px' }}>
                                            Mark Ready
                                        </button>
                                    )}
                                    <button type="button" onClick={() => openEditTableForm(t)} className="btn outline text-xs" style={{ height: '34px', padding: '0 10px' }}>
                                        Edit
                                    </button>
                                    <button type="button" onClick={() => setActivePopoverTableId(null)} className="text-xs text-[var(--muted)] px-2 hover:text-[var(--ink)]">
                                        Close
                                    </button>
                                </div>
                            </div>
                        );
                    })()}
                    {viewMode === 'floor' && !activePopoverTable && (
                        <div className="bg-white/70 border border-dashed border-[#e5e2db] rounded-xl px-4 py-2 text-xs text-[var(--muted)]">
                            Click any table on the floor plan to open actions (New Order, Reserve, Quick Settle, Mark Cleaning, Edit).
                        </div>
                    )}

                    <div
                        ref={canvasRef}
                        onPointerMove={handlePointerMoveCanvas}
                        onPointerUp={handlePointerUpCanvas}
                        onPointerCancel={handlePointerUpCanvas}
                        onClick={() => {
                            if (viewMode === 'edit') setSelectedItem(null);
                            else setActivePopoverTableId(null);
                        }}
                        className="relative w-full min-h-[420px] max-h-[60vh] aspect-[16/9] rounded-2xl border border-[#e5e2db] bg-[#FAF9F6] overflow-hidden select-none"
                        style={{
                            backgroundImage: 'radial-gradient(rgba(36, 20, 11, 0.12) 1px, transparent 1px)',
                            backgroundSize: '20px 20px'
                        }}
                    >
                        {/* Architectural Landmarks */}
                        {canvasElements.map((el) => {
                            const isSelected = viewMode === 'edit' && selectedItem?.kind === 'element' && selectedItem.id === el.id;
                            return (
                                <div
                                    key={el.id}
                                    onPointerDown={(e) => handlePointerDownItem(e, 'element', el)}
                                    onClick={(e) => e.stopPropagation()}
                                    style={{
                                        left: `${el.pos_x}%`,
                                        top: `${el.pos_y}%`,
                                        width: `${el.width_pct || 14}%`,
                                        height: `${el.height_pct || 6}%`,
                                        transform: `rotate(${el.rotation || 0}deg)`
                                    }}
                                    className={`absolute border rounded-lg flex items-center justify-center text-[10px] font-semibold tracking-wide uppercase px-2 text-center transition-shadow ${getLandmarkStyle(el.element_type)} ${
                                        viewMode === 'edit' ? 'cursor-move hover:shadow-md' : 'pointer-events-none'
                                    } ${isSelected ? 'ring-2 ring-[var(--accent)] ring-offset-2 z-20' : 'z-10'}`}
                                >
                                    <span className="truncate">{el.label || el.element_type}</span>
                                </div>
                            );
                        })}

                        {/* Tables */}
                        {filteredTables.map((table) => {
                            const status = table.effectiveStatus || table.status || 'available';
                            const order = table.activeOrder || null;
                            const kitchenMeta = order ? getKitchenStatusMeta(order.status) : null;
                            const isSelected = viewMode === 'edit' && selectedItem?.kind === 'table' && selectedItem.id === table.id;
                            const isPopoverOpen = viewMode === 'floor' && activePopoverTableId === table.id;

                            return (
                                <button
                                    key={table.id}
                                    type="button"
                                    onPointerDown={(e) => handlePointerDownItem(e, 'table', table)}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (viewMode === 'edit') {
                                            setSelectedItem({ kind: 'table', id: table.id });
                                        } else {
                                            setActivePopoverTableId((prev) => (prev === table.id ? null : table.id));
                                        }
                                    }}
                                    style={{
                                        left: `${table.pos_x}%`,
                                        top: `${table.pos_y}%`,
                                        width: `${table.width_pct || 11}%`,
                                        height: `${table.height_pct || 13}%`,
                                        transform: `rotate(${table.rotation || 0}deg)`
                                    }}
                                    className={`absolute border-2 ${getShapeRadiusClass(table.shape)} ${getLiveTableClasses(status)} flex flex-col items-center justify-center p-1.5 text-center transition-shadow ${
                                        viewMode === 'edit' ? 'cursor-move' : 'cursor-pointer'
                                    } ${isSelected || isPopoverOpen ? 'ring-2 ring-[var(--accent)] ring-offset-2 z-30 shadow-md' : 'z-20'}`}
                                >
                                    <span className="text-xs font-bold leading-tight truncate max-w-full">
                                        {table.id}
                                    </span>
                                    <span className="text-[10px] opacity-70 tabular-nums leading-tight">
                                        {table.capacity} pax
                                    </span>
                                    {status === 'occupied' && order && (
                                        <>
                                            <span className="text-[10px] font-bold text-amber-800 tabular-nums leading-tight mt-0.5">
                                                RM {Number(order.total || 0).toFixed(0)}
                                            </span>
                                            <span className="text-[9px] text-amber-700/90 tabular-nums leading-tight">
                                                {formatElapsedMins(order.created_at)}
                                                {kitchenMeta ? ` · ${kitchenMeta.label}` : ''}
                                            </span>
                                        </>
                                    )}
                                    {status === 'reserved' && (
                                        <span className="text-[9px] font-medium text-blue-700 truncate max-w-full mt-0.5">
                                            {table.reserved_note || 'Reserved'}
                                        </span>
                                    )}
                                    {status === 'cleaning' && (
                                        <span className="text-[9px] font-medium text-slate-600 mt-0.5">
                                            Cleaning
                                        </span>
                                    )}
                                </button>
                            );
                        })}

                        {filteredTables.length === 0 && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 pointer-events-none">
                                <p className="text-sm font-semibold text-[var(--ink)]">No tables on this floor plan yet</p>
                                <p className="text-xs text-[var(--muted)] mt-1">Click &ldquo;+ Add Table&rdquo; to place your first table.</p>
                            </div>
                        )}
                    </div>

                    {/* Floating Inspector Bar in Edit Mode */}
                    {viewMode === 'edit' && selectedDraftObject && (
                        <div className="bg-white border border-[#e5e2db] rounded-xl px-4 py-2.5 flex items-center justify-between flex-wrap gap-3 shadow-sm">
                            <div className="flex items-center gap-3 flex-wrap">
                                <span className="text-xs font-bold text-[var(--ink)]">
                                    {selectedItem.kind === 'table' ? `Table ${selectedDraftObject.id}` : 'Landmark'}
                                </span>

                                {selectedItem.kind === 'element' && (
                                    <input
                                        type="text"
                                        value={selectedDraftObject.label || ''}
                                        onChange={(e) => updateSelectedDraft({ label: e.target.value })}
                                        placeholder="Label"
                                        className="h-8 px-2.5 rounded-lg border border-[var(--rule)] text-xs w-40"
                                    />
                                )}

                                {selectedItem.kind === 'table' && (
                                    <div className="flex items-center gap-1">
                                        {['rect', 'round', 'booth'].map((sh) => (
                                            <button
                                                key={sh}
                                                type="button"
                                                onClick={() => updateSelectedDraft({ shape: sh })}
                                                className={`h-7 px-2.5 rounded-md text-[11px] font-medium capitalize border cursor-pointer ${
                                                    (selectedDraftObject.shape || 'rect') === sh
                                                        ? 'bg-[#24140B] text-white border-[#24140B]'
                                                        : 'bg-[var(--ground)] text-[var(--muted)] border-[var(--rule)]'
                                                }`}
                                            >
                                                {sh}
                                            </button>
                                        ))}
                                    </div>
                                )}

                                <div className="flex items-center gap-1">
                                    <span className="text-[11px] text-[var(--muted)] mr-1">Size:</span>
                                    {Object.entries(SIZE_PRESETS).map(([sizeKey, dims]) => (
                                        <button
                                            key={sizeKey}
                                            type="button"
                                            onClick={() => updateSelectedDraft(dims)}
                                            className="h-7 w-7 rounded-md text-[11px] font-semibold border border-[var(--rule)] bg-[var(--ground)] hover:bg-white cursor-pointer"
                                        >
                                            {sizeKey}
                                        </button>
                                    ))}
                                </div>

                                <div className="flex items-center gap-1">
                                    <span className="text-[11px] text-[var(--muted)] mr-1">Rotate:</span>
                                    {[0, 90].map((deg) => (
                                        <button
                                            key={deg}
                                            type="button"
                                            onClick={() => updateSelectedDraft({ rotation: deg })}
                                            className={`h-7 px-2 rounded-md text-[11px] font-medium border cursor-pointer ${
                                                Number(selectedDraftObject.rotation || 0) === deg
                                                    ? 'bg-[#24140B] text-white border-[#24140B]'
                                                    : 'bg-[var(--ground)] text-[var(--muted)] border-[var(--rule)]'
                                            }`}
                                        >
                                            {deg}°
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={deleteSelectedDraft}
                                className="h-7 px-2.5 rounded-md border border-red-200 bg-red-50 text-red-700 text-[11px] font-semibold hover:bg-red-100 cursor-pointer"
                            >
                                Delete
                            </button>
                        </div>
                    )}

                </div>
            )}

            {/* Quick Reserve Modal */}
            {reservingTable && (
                <div className="scrim show flex items-center justify-center p-4" style={{ zIndex: 100 }}>
                    <form onSubmit={handleConfirmReserve} className="card p-5 max-w-sm w-full space-y-4 shadow-xl">
                        <div className="flex items-center justify-between">
                            <h3 className="text-base font-semibold text-[var(--ink)]">Reserve {reservingTable.id}</h3>
                            <button
                                type="button"
                                onClick={() => setReservingTable(null)}
                                className="w-8 h-8 rounded-lg border border-[var(--rule)] flex items-center justify-center text-[var(--muted)]"
                            >
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M18 6 6 18M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <label className="fld">
                            Reservation note
                            <input
                                type="text"
                                value={reserveNoteInput}
                                onChange={(e) => setReserveNoteInput(e.target.value)}
                                placeholder="e.g. 7:30 PM · 4 Pax · Ahmad"
                                autoFocus
                            />
                        </label>
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setReservingTable(null)} className="btn outline text-xs">
                                Cancel
                            </button>
                            <button type="submit" className="btn accent text-xs">
                                Confirm Reserve
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Quick Settle Modal */}
            {settlingTable?.activeOrder && (
                <div className="scrim show flex items-center justify-center p-4" style={{ zIndex: 100 }}>
                    <div className="card p-5 sm:p-6 max-w-md w-full space-y-4 shadow-2xl">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-base font-semibold text-[var(--ink)]">
                                    Settle {settlingTable.id} · {settlingTable.activeOrder.order_number}
                                </h3>
                                <p className="text-xs text-[var(--muted)]">
                                    {settlingTable.activeOrder.customer_name || 'Dine-in Guest'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSettlingTable(null)}
                                className="w-8 h-8 rounded-lg border border-[var(--rule)] flex items-center justify-center text-[var(--muted)]"
                            >
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M18 6 6 18M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="p-3 rounded-lg bg-[var(--ground)] border border-[var(--rule)] space-y-1.5 text-xs">
                            <div className="flex justify-between text-[var(--muted)]">
                                <span>Subtotal</span>
                                <span className="tabular-nums font-medium text-[var(--ink)]">
                                    RM {Number(settlingTable.activeOrder.subtotal || settlingTable.activeOrder.total || 0).toFixed(2)}
                                </span>
                            </div>
                            <div className="flex items-center justify-between pt-1">
                                <span className="text-[var(--muted)]">Discount</span>
                                <div className="flex items-center gap-1">
                                    {[0, 5, 10].map((pct) => (
                                        <button
                                            key={pct}
                                            type="button"
                                            onClick={() => setSettleDiscountPct(pct)}
                                            className={`px-2 py-1 rounded text-[11px] font-medium ${
                                                settleDiscountPct === pct
                                                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/40'
                                                    : 'bg-white border border-[var(--rule)] text-[var(--muted)]'
                                            }`}
                                        >
                                            {pct === 0 ? 'None' : `${pct}%`}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="flex justify-between items-center pt-2 border-t border-dashed border-[var(--rule)] text-sm font-semibold text-[var(--ink)]">
                                <span>Total Due</span>
                                <span className="tabular-nums text-[var(--accent)]">
                                    RM {settlePreviewTotal.toFixed(2)}
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                            {[
                                { id: 'cash', label: 'Cash' },
                                { id: 'qr_code', label: 'DuitNow QR' },
                                { id: 'gateway', label: 'Card / FPX' }
                            ].map((pm) => (
                                <button
                                    key={pm.id}
                                    type="button"
                                    onClick={() => setSettlePaymentMethod(pm.id)}
                                    className={`h-10 rounded-lg border text-xs font-semibold transition-colors ${
                                        settlePaymentMethod === pm.id
                                            ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                                            : 'bg-white border-[var(--rule)] text-[var(--muted)] hover:text-[var(--ink)]'
                                    }`}
                                >
                                    {pm.label}
                                </button>
                            ))}
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                            <button type="button" onClick={() => setSettlingTable(null)} className="btn outline flex-1 text-xs">
                                Cancel
                            </button>
                            <button type="button" disabled={isSettling} onClick={handleQuickSettle} className="btn accent flex-1 text-xs">
                                {isSettling ? 'Settling...' : `Confirm Paid · RM ${settlePreviewTotal.toFixed(2)}`}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add / Edit Floor Table Modal */}
            {showManageModal && (
                <div className="scrim show flex items-center justify-center p-4" style={{ zIndex: 100 }}>
                    <form onSubmit={handleSaveTableConfig} className="card p-5 sm:p-6 max-w-md w-full space-y-4 shadow-2xl">
                        <div className="flex items-center justify-between">
                            <h3 className="text-base font-semibold text-[var(--ink)]">
                                {editingTable ? `Edit Table ${editingTable.id}` : 'Add Floor Table'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setShowManageModal(false)}
                                className="w-8 h-8 rounded-lg border border-[var(--rule)] flex items-center justify-center text-[var(--muted)]"
                            >
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M18 6 6 18M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <label className="fld mb-0">
                                Table ID
                                <input
                                    type="text"
                                    value={tableForm.id}
                                    disabled={Boolean(editingTable)}
                                    onChange={(e) => setTableForm((f) => ({ ...f, id: e.target.value }))}
                                    placeholder="T-13"
                                    required
                                />
                            </label>
                            <label className="fld mb-0">
                                Capacity (Pax)
                                <input
                                    type="number"
                                    min="1"
                                    max="30"
                                    value={tableForm.capacity}
                                    onChange={(e) => setTableForm((f) => ({ ...f, capacity: Number(e.target.value) }))}
                                    required
                                />
                            </label>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <label className="fld mb-0">
                                Zone
                                <input
                                    type="text"
                                    value={tableForm.zone}
                                    onChange={(e) => setTableForm((f) => ({ ...f, zone: e.target.value }))}
                                    placeholder="Main Dining, VIP Room, Patio"
                                    required
                                />
                            </label>
                            <label className="fld mb-0">
                                Shape
                                <select
                                    value={tableForm.shape}
                                    onChange={(e) => setTableForm((f) => ({ ...f, shape: e.target.value }))}
                                >
                                    <option value="rect">Rectangle / Square</option>
                                    <option value="round">Round</option>
                                    <option value="booth">Booth / Pill</option>
                                </select>
                            </label>
                        </div>

                        <label className="fld mb-0">
                            Status
                            <select
                                value={tableForm.status}
                                onChange={(e) => setTableForm((f) => ({ ...f, status: e.target.value }))}
                            >
                                <option value="available">Available</option>
                                <option value="reserved">Reserved</option>
                                <option value="cleaning">Cleaning</option>
                                <option value="occupied">Occupied</option>
                            </select>
                        </label>

                        {tableForm.status === 'reserved' && (
                            <label className="fld mb-0">
                                Reservation Note
                                <input
                                    type="text"
                                    value={tableForm.reserved_note}
                                    onChange={(e) => setTableForm((f) => ({ ...f, reserved_note: e.target.value }))}
                                    placeholder="7:30 PM · 4 Pax · Guest Name"
                                />
                            </label>
                        )}

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--rule)]">
                            {editingTable && !editingTable.activeOrder ? (
                                <button
                                    type="button"
                                    onClick={() => handleDeleteTable(editingTable)}
                                    className="btn outline text-xs text-[var(--late)]"
                                    style={{ height: '38px' }}
                                >
                                    Delete Table
                                </button>
                            ) : (
                                <span />
                            )}
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setShowManageModal(false)}
                                    className="btn outline text-xs"
                                    style={{ height: '38px' }}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSavingTable}
                                    className="btn accent text-xs"
                                    style={{ height: '38px' }}
                                >
                                    {isSavingTable ? 'Saving...' : editingTable ? 'Save Changes' : 'Add Table'}
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
