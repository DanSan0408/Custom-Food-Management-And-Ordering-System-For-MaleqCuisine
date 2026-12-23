import { useCallback, useState, useEffect } from 'react';
import axios from 'axios';
import { useBranch } from '../context/BranchContext';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

const getTodayDate = () => new Date().toISOString().split('T')[0];

export default function SessionManagement() {
    const branchContext = useBranch();
    const selectedBranchId = branchContext?.selectedBranchId ?? 1;
    const selectedBranchName =
        branchContext?.selectedBranch?.name ||
        branchContext?.selectedBranchName ||
        branchContext?.branches?.find((b) => String(b.id) === String(selectedBranchId))?.name ||
        `Branch #${selectedBranchId}`;

    const [sessions, setSessions] = useState([]);
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [savingTemplateType, setSavingTemplateType] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formSaving, setFormSaving] = useState(false);
    const [formData, setFormData] = useState({
        session_type: 'morning',
        start_time: '11:30',
        end_time: '13:00',
        max_orders: 8,
        current_orders: 0,
        date: getTodayDate(),
        is_active: true
    });

    const token = localStorage.getItem('accessToken') || localStorage.getItem('token');

    const fetchSessions = useCallback(async () => {
        try {
            const response = await axios.get(
                `${API_BASE}/api/admin/sessions?branchId=${selectedBranchId}`,
                { headers: { 'Authorization': `Bearer ${token}` } }
            );
            setSessions(response.data.sessions || []);
        } catch (err) {
            console.error('Failed to load sessions', err);
            throw err;
        }
    }, [token, selectedBranchId]);

    const fetchTemplates = useCallback(async () => {
        try {
            const response = await axios.get(
                `${API_BASE}/api/admin/sessions/templates?branchId=${selectedBranchId}`,
                { headers: { 'Authorization': `Bearer ${token}` } }
            );
            setTemplates(response.data.templates || []);
        } catch (err) {
            console.error('Failed to load templates', err);
            throw err;
        }
    }, [token, selectedBranchId]);

    const fetchAllData = useCallback(async () => {
        try {
            setLoading(true);
            await Promise.all([fetchSessions(), fetchTemplates()]);
            setError(null);
        } catch {
            setError('Failed to load delivery hours data');
        } finally {
            setLoading(false);
        }
    }, [fetchSessions, fetchTemplates]);

    useEffect(() => {
        const init = async () => {
            await fetchAllData();
        };
        init();
    }, [fetchAllData]);

    const getTemplateByType = (sessionType) => {
        const existing = templates.find((item) => item.session_type === sessionType);
        if (existing) return existing;

        if (sessionType === 'morning') {
            return { session_type: 'morning', start_time: '11:30', end_time: '13:00', max_orders: 8 };
        }

        return { session_type: 'evening', start_time: '14:00', end_time: '16:00', max_orders: 8 };
    };

    const handleTemplateChange = (sessionType, field, value) => {
        const fallback = getTemplateByType(sessionType);
        const normalized = field === 'max_orders' ? (value === '' ? '' : parseInt(value, 10) || 0) : value;

        setTemplates((prev) => {
            const hasTemplate = prev.some((item) => item.session_type === sessionType);
            if (!hasTemplate) {
                return [...prev, { ...fallback, [field]: normalized }];
            }

            return prev.map((item) => (
                item.session_type === sessionType
                    ? { ...item, [field]: normalized }
                    : item
            ));
        });
    };

    const handleTemplateSave = async (sessionType) => {
        const template = getTemplateByType(sessionType);

        if (!template.start_time || !template.end_time || !template.max_orders || template.max_orders < 1) {
            setError('Daily template requires start time, end time, and a valid max orders count.');
            return;
        }

        try {
            setSavingTemplateType(sessionType);
            await axios.put(
                `${API_BASE}/api/admin/sessions/templates/${sessionType}?branchId=${selectedBranchId}`,
                {
                    branch_id: selectedBranchId,
                    branchId: selectedBranchId,
                    start_time: template.start_time,
                    end_time: template.end_time,
                    max_orders: Number(template.max_orders)
                },
                { headers: { 'Authorization': `Bearer ${token}` } }
            );
            await fetchAllData();
            setError(null);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save template');
        } finally {
            setSavingTemplateType(null);
        }
    };

    const handleEnsureDaily = async () => {
        try {
            setLoading(true);
            await axios.post(
                `${API_BASE}/api/admin/sessions/ensure-daily?branchId=${selectedBranchId}`,
                { branch_id: selectedBranchId, branchId: selectedBranchId },
                { headers: { 'Authorization': `Bearer ${token}` } }
            );
            await fetchAllData();
            setError(null);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to generate today\'s slots');
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox'
                ? checked
                : (type === 'number' ? (value === '' ? '' : parseInt(value, 10) || 0) : value)
        }));
    };

    const openCreateModal = () => {
        setEditingId(null);
        setFormData({
            session_type: 'morning',
            start_time: '11:30',
            end_time: '13:00',
            max_orders: 8,
            current_orders: 0,
            date: getTodayDate(),
            is_active: true
        });
        setShowModal(true);
    };

    const openEditModal = (session) => {
        setEditingId(session.id);
        setFormData({
            session_type: session.session_type || 'morning',
            start_time: session.start_time || '11:30',
            end_time: session.end_time || '13:00',
            max_orders: session.max_orders ?? 8,
            current_orders: session.current_orders ?? 0,
            date: session.date || getTodayDate(),
            is_active: Boolean(session.is_active)
        });
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingId(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const payload = {
            ...formData,
            branch_id: selectedBranchId,
            branchId: selectedBranchId,
            max_orders: Number(formData.max_orders) || 1,
            current_orders: Number(formData.current_orders) || 0
        };

        try {
            setFormSaving(true);
            if (editingId) {
                await axios.put(
                    `${API_BASE}/api/admin/sessions/${editingId}`,
                    payload,
                    { headers: { 'Authorization': `Bearer ${token}` } }
                );
            } else {
                await axios.post(
                    `${API_BASE}/api/admin/sessions?branchId=${selectedBranchId}`,
                    payload,
                    { headers: { 'Authorization': `Bearer ${token}` } }
                );
            }

            closeModal();
            await fetchSessions();
            setError(null);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save delivery slot');
        } finally {
            setFormSaving(false);
        }
    };

    const handleToggleStatus = async (sessionId, currentStatus) => {
        try {
            await axios.patch(
                `${API_BASE}/api/admin/sessions/${sessionId}/toggle`,
                { is_active: !currentStatus },
                { headers: { 'Authorization': `Bearer ${token}` } }
            );
            await fetchSessions();
        } catch {
            setError('Failed to update delivery window status');
        }
    };

    const handleResetCapacity = async (sessionId) => {
        if (!window.confirm('Reset the order count to 0 for this delivery window?')) return;
        try {
            await axios.patch(
                `${API_BASE}/api/admin/sessions/${sessionId}/reset-capacity`,
                {},
                { headers: { 'Authorization': `Bearer ${token}` } }
            );
            await fetchSessions();
        } catch {
            setError('Failed to reset order count');
        }
    };

    const handleDelete = async (sessionId) => {
        if (!window.confirm('Delete this scheduled delivery window?')) return;
        try {
            await axios.delete(
                `${API_BASE}/api/admin/sessions/${sessionId}`,
                { headers: { 'Authorization': `Bearer ${token}` } }
            );
            await fetchSessions();
        } catch {
            setError('Failed to delete delivery window');
        }
    };

    if (loading) {
        return (
            <div className="min-h-[320px] rounded-2xl bg-white border border-[#e5e2db] p-12 flex items-center justify-center text-[#6B5B4B]">
                <p className="text-sm font-medium">Loading delivery hours…</p>
            </div>
        );
    }

    return (
        <div className="space-y-8 bg-[#FAF9F6] rounded-2xl p-6 sm:p-8 border border-[#e5e2db]">
            {/* Page Header */}
            <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-6 border-b border-[#e5e2db]">
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                        <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#24140B]">
                            Delivery Hours
                        </h2>
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300">
                            {selectedBranchName}
                        </span>
                    </div>
                    <p className="text-sm text-[#6B5B4B] max-w-2xl">
                        Configure recurring morning and evening windows and manage daily delivery slot capacity for this branch.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        onClick={handleEnsureDaily}
                        className="px-4 py-2.5 rounded-xl text-sm font-medium bg-white text-[#24140B] border border-[#e5e2db] hover:border-[#C88A04] transition-colors cursor-pointer"
                    >
                        Generate Today&apos;s Slots
                    </button>
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#24140B] text-white hover:bg-[#3a2214] transition-colors cursor-pointer"
                    >
                        + Add Custom Slot
                    </button>
                </div>
            </header>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-3">
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => setError(null)}
                        className="font-bold text-red-800 hover:text-red-950"
                        aria-label="Dismiss error"
                    >
                        ✕
                    </button>
                </div>
            )}

            {/* Section 1 — Daily Recurring Templates */}
            <section className="space-y-4">
                <div>
                    <h3 className="text-lg font-semibold text-[#24140B]">Daily Recurring Templates</h3>
                    <p className="text-xs text-[#6B5B4B] mt-0.5">
                        Default schedules automatically generated each day for {selectedBranchName}.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {['morning', 'evening'].map((sessionType) => {
                        const template = getTemplateByType(sessionType);
                        const isMorning = sessionType === 'morning';
                        const title = isMorning ? 'Morning Window' : 'Evening Window';
                        const subtitle = isMorning ? 'Lunch & midday deliveries' : 'Afternoon & dinner deliveries';
                        const isSaving = savingTemplateType === sessionType;

                        return (
                            <div
                                key={sessionType}
                                className="p-6 rounded-2xl bg-white border border-[#e5e2db] shadow-xs flex flex-col justify-between space-y-5"
                            >
                                <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#e5e2db]">
                                    <div>
                                        <h4 className="text-base font-semibold text-[#24140B]">{title}</h4>
                                        <p className="text-xs text-[#6B5B4B] mt-0.5">{subtitle}</p>
                                    </div>
                                    <span
                                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                                            isMorning
                                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                                : 'bg-stone-100 text-[#24140B] border-[#e5e2db]'
                                        }`}
                                    >
                                        {isMorning ? 'Morning' : 'Evening'}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <label className="flex flex-col gap-1.5 text-xs font-medium text-[#24140B]">
                                        Start Time
                                        <input
                                            type="time"
                                            value={template.start_time || ''}
                                            onChange={(e) => handleTemplateChange(sessionType, 'start_time', e.target.value)}
                                            className="h-11 rounded-xl border border-[#e5e2db] bg-[#FAF9F6] px-3 text-sm text-[#24140B] outline-none focus:border-[#C88A04]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1.5 text-xs font-medium text-[#24140B]">
                                        End Time
                                        <input
                                            type="time"
                                            value={template.end_time || ''}
                                            onChange={(e) => handleTemplateChange(sessionType, 'end_time', e.target.value)}
                                            className="h-11 rounded-xl border border-[#e5e2db] bg-[#FAF9F6] px-3 text-sm text-[#24140B] outline-none focus:border-[#C88A04]"
                                        />
                                    </label>
                                </div>

                                <label className="flex flex-col gap-1.5 text-xs font-medium text-[#24140B]">
                                    Max Orders
                                    <input
                                        type="number"
                                        min="1"
                                        value={template.max_orders ?? ''}
                                        onChange={(e) => handleTemplateChange(sessionType, 'max_orders', e.target.value)}
                                        className="h-11 rounded-xl border border-[#e5e2db] bg-[#FAF9F6] px-3 text-sm text-[#24140B] outline-none focus:border-[#C88A04]"
                                    />
                                </label>

                                <button
                                    type="button"
                                    onClick={() => handleTemplateSave(sessionType)}
                                    disabled={isSaving}
                                    className="w-full h-11 rounded-xl text-sm font-semibold bg-[#C88A04] text-white hover:bg-[#a97403] disabled:opacity-60 transition-colors cursor-pointer"
                                >
                                    {isSaving ? 'Saving…' : 'Save Template'}
                                </button>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* Section 2 — Scheduled Delivery Windows */}
            <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                        <h3 className="text-lg font-semibold text-[#24140B]">Scheduled Delivery Windows</h3>
                        <p className="text-xs text-[#6B5B4B] mt-0.5">
                            Live capacity tracking and controls for upcoming delivery slots.
                        </p>
                    </div>
                    <span className="text-xs font-medium text-[#6B5B4B] tabular-nums">
                        {sessions.length} {sessions.length === 1 ? 'window' : 'windows'} scheduled
                    </span>
                </div>

                {sessions.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-[#e5e2db] p-12 text-center space-y-2">
                        <p className="text-base font-semibold text-[#24140B]">No delivery windows scheduled</p>
                        <p className="text-xs text-[#6B5B4B]">
                            Click &ldquo;Generate Today&apos;s Slots&rdquo; or &ldquo;+ Add Custom Slot&rdquo; to open ordering for this branch.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {sessions.map((session) => {
                            const maxOrders = Number(session.max_orders) || 1;
                            const currentOrders = Number(session.current_orders) || 0;
                            const capacityPercent = Math.min(Math.round((currentOrders / maxOrders) * 100), 100);
                            const isFull = currentOrders >= maxOrders;
                            const isMorning = session.session_type === 'morning';

                            return (
                                <div
                                    key={session.id}
                                    className="p-5 sm:p-6 rounded-2xl bg-white border border-[#e5e2db] shadow-xs flex flex-col gap-5"
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div className="space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-base font-semibold text-[#24140B] tabular-nums">
                                                    {session.date}
                                                </span>
                                                <span
                                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border capitalize ${
                                                        isMorning
                                                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                                                            : 'bg-stone-100 text-[#24140B] border-[#e5e2db]'
                                                    }`}
                                                >
                                                    {session.session_type}
                                                </span>
                                                <span
                                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                                                        session.is_active
                                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                            : 'bg-stone-100 text-stone-600 border-stone-200'
                                                    }`}
                                                >
                                                    {session.is_active ? 'Active' : 'Paused'}
                                                </span>
                                            </div>
                                            <p className="text-sm font-medium text-[#6B5B4B] tabular-nums">
                                                {session.start_time} – {session.end_time}
                                            </p>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => handleToggleStatus(session.id, session.is_active)}
                                                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                                                    session.is_active
                                                        ? 'bg-white text-[#24140B] border-[#e5e2db] hover:border-[#C88A04]'
                                                        : 'bg-[#24140B] text-white border-[#24140B] hover:bg-[#3a2214]'
                                                }`}
                                            >
                                                {session.is_active ? 'Pause' : 'Resume'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleResetCapacity(session.id)}
                                                className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white text-[#24140B] border border-[#e5e2db] hover:border-[#C88A04] transition-colors cursor-pointer"
                                            >
                                                Reset Count
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => openEditModal(session)}
                                                className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white text-[#24140B] border border-[#e5e2db] hover:border-[#C88A04] transition-colors cursor-pointer"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(session.id)}
                                                className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white text-red-600 border border-red-200 hover:bg-red-50 transition-colors cursor-pointer"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>

                                    {/* Capacity Progress Bar */}
                                    <div className="space-y-1.5 pt-3 border-t border-[#e5e2db]">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-[#6B5B4B] font-medium">Capacity</span>
                                            <span className={`font-semibold tabular-nums ${isFull ? 'text-[#C88A04]' : 'text-[#24140B]'}`}>
                                                {currentOrders} / {maxOrders} orders ({capacityPercent}%)
                                            </span>
                                        </div>
                                        <div className="w-full h-2.5 rounded-full bg-[#EFECE5] overflow-hidden">
                                            <div
                                                className="h-full rounded-full transition-all duration-300"
                                                style={{
                                                    width: `${capacityPercent}%`,
                                                    backgroundColor: isFull ? '#C88A04' : '#24140B'
                                                }}
                                            />
                                        </div>
                                        {isFull && session.is_active && (
                                            <p className="text-[11px] font-medium text-[#C88A04]">
                                                At full capacity — new orders for this slot are blocked until reset or increased.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* Add / Edit Slot Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px] p-4">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="slot-modal-title"
                        className="w-full max-w-lg rounded-2xl bg-white border border-[#e5e2db] shadow-xl p-6 space-y-5"
                    >
                        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#e5e2db]">
                            <div>
                                <h3 id="slot-modal-title" className="text-lg font-semibold text-[#24140B]">
                                    {editingId ? 'Edit Delivery Slot' : 'Add Custom Delivery Slot'}
                                </h3>
                                <p className="text-xs text-[#6B5B4B] mt-0.5">
                                    Branch: <span className="font-medium text-[#C88A04]">{selectedBranchName}</span>
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="text-sm text-[#6B5B4B] hover:text-[#24140B] px-1"
                                aria-label="Close modal"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <label className="flex flex-col gap-1.5 text-xs font-medium text-[#24140B]">
                                    Session Type *
                                    <select
                                        name="session_type"
                                        value={formData.session_type}
                                        onChange={handleInputChange}
                                        className="h-11 rounded-xl border border-[#e5e2db] bg-[#FAF9F6] px-3 text-sm text-[#24140B] outline-none focus:border-[#C88A04]"
                                        required
                                    >
                                        <option value="morning">Morning Window</option>
                                        <option value="evening">Evening Window</option>
                                    </select>
                                </label>

                                <label className="flex flex-col gap-1.5 text-xs font-medium text-[#24140B]">
                                    Date *
                                    <input
                                        type="date"
                                        name="date"
                                        value={formData.date}
                                        onChange={handleInputChange}
                                        className="h-11 rounded-xl border border-[#e5e2db] bg-[#FAF9F6] px-3 text-sm text-[#24140B] outline-none focus:border-[#C88A04]"
                                        required
                                    />
                                </label>

                                <label className="flex flex-col gap-1.5 text-xs font-medium text-[#24140B]">
                                    Start Time *
                                    <input
                                        type="time"
                                        name="start_time"
                                        value={formData.start_time}
                                        onChange={handleInputChange}
                                        className="h-11 rounded-xl border border-[#e5e2db] bg-[#FAF9F6] px-3 text-sm text-[#24140B] outline-none focus:border-[#C88A04]"
                                        required
                                    />
                                </label>

                                <label className="flex flex-col gap-1.5 text-xs font-medium text-[#24140B]">
                                    End Time *
                                    <input
                                        type="time"
                                        name="end_time"
                                        value={formData.end_time}
                                        onChange={handleInputChange}
                                        className="h-11 rounded-xl border border-[#e5e2db] bg-[#FAF9F6] px-3 text-sm text-[#24140B] outline-none focus:border-[#C88A04]"
                                        required
                                    />
                                </label>

                                <label className="flex flex-col gap-1.5 text-xs font-medium text-[#24140B]">
                                    Max Orders *
                                    <input
                                        type="number"
                                        name="max_orders"
                                        value={formData.max_orders}
                                        onChange={handleInputChange}
                                        min="1"
                                        className="h-11 rounded-xl border border-[#e5e2db] bg-[#FAF9F6] px-3 text-sm text-[#24140B] outline-none focus:border-[#C88A04]"
                                        required
                                    />
                                </label>

                                <label className="flex flex-col gap-1.5 text-xs font-medium text-[#24140B]">
                                    Current Order Count
                                    <input
                                        type="number"
                                        name="current_orders"
                                        value={formData.current_orders}
                                        onChange={handleInputChange}
                                        min="0"
                                        className="h-11 rounded-xl border border-[#e5e2db] bg-[#FAF9F6] px-3 text-sm text-[#24140B] outline-none focus:border-[#C88A04]"
                                    />
                                </label>
                            </div>

                            <label className="flex items-center gap-2.5 pt-1 text-sm font-medium text-[#24140B] cursor-pointer">
                                <input
                                    type="checkbox"
                                    name="is_active"
                                    checked={formData.is_active}
                                    onChange={handleInputChange}
                                    className="w-4 h-4 accent-[#C88A04]"
                                />
                                Active for customer ordering
                            </label>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#e5e2db]">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="px-4 py-2.5 rounded-xl text-sm font-medium bg-white text-[#24140B] border border-[#e5e2db] hover:border-[#24140B] cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={formSaving}
                                    className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#24140B] text-white hover:bg-[#3a2214] disabled:opacity-60 cursor-pointer"
                                >
                                    {formSaving ? 'Saving…' : (editingId ? 'Save Changes' : 'Create Slot')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
