import { useCallback, useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export default function SessionManagement() {
    const [sessions, setSessions] = useState([]);
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [templateSaving, setTemplateSaving] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        session_type: 'morning',
        start_time: '11:30',
        end_time: '13:00',
        max_orders: 8,
        current_orders: 0,
        date: new Date().toISOString().split('T')[0],
        is_active: true
    });

    const token = localStorage.getItem('accessToken') || localStorage.getItem('token');

    const fetchSessions = useCallback(async () => {
        try {
            const response = await axios.get(`${API_BASE}/api/admin/sessions`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            setSessions(response.data.sessions || []);
        } catch (err) {
            console.error('Failed to load sessions', err);
            throw err;
        }
    }, [token]);

    const fetchTemplates = useCallback(async () => {
        try {
            const response = await axios.get(`${API_BASE}/api/admin/sessions/templates`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            setTemplates(response.data.templates || []);
        } catch (err) {
            console.error('Failed to load templates', err);
            throw err;
        }
    }, [token]);

    const fetchAllData = useCallback(async () => {
        try {
            setLoading(true);
            await Promise.all([fetchSessions(), fetchTemplates()]);
            setError(null);
        } catch {
            setError('Failed to load session data');
        } finally {
            setLoading(false);
        }
    }, [fetchSessions, fetchTemplates]);

    useEffect(() => {
        fetchAllData();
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
        const normalized = field === 'max_orders' ? parseInt(value, 10) || 0 : value;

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

        if (!template.start_time || !template.end_time || !template.max_orders) {
            setError('Daily template requires start time, end time and max orders');
            return;
        }

        try {
            setTemplateSaving(true);
            await axios.put(
                `${API_BASE}/api/admin/sessions/templates/${sessionType}`,
                {
                    start_time: template.start_time,
                    end_time: template.end_time,
                    max_orders: template.max_orders
                },
                { headers: { 'Authorization': `Bearer ${token}` } }
            );
            await fetchAllData();
            setError(null);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save template');
        } finally {
            setTemplateSaving(false);
        }
    };

    const handleEnsureToday = async () => {
        try {
            setLoading(true);
            await axios.post(
                `${API_BASE}/api/admin/sessions/ensure-today`,
                {},
                { headers: { 'Authorization': `Bearer ${token}` } }
            );
            await fetchAllData();
            setError(null);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to ensure daily sessions');
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : (type === 'number' ? parseInt(value, 10) : value)
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        try {
            if (editingId) {
                await axios.put(
                    `${API_BASE}/api/admin/sessions/${editingId}`,
                    formData,
                    { headers: { 'Authorization': `Bearer ${token}` } }
                );
            } else {
                await axios.post(
                    `${API_BASE}/api/admin/sessions`,
                    formData,
                    { headers: { 'Authorization': `Bearer ${token}` } }
                );
            }
            
            setFormData({
                session_type: 'morning',
                start_time: '11:30',
                end_time: '13:00',
                max_orders: 8,
                current_orders: 0,
                date: new Date().toISOString().split('T')[0],
                is_active: true
            });
            setEditingId(null);
            setShowForm(false);
            fetchSessions();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save session');
        }
    };

    const handleEdit = (session) => {
        setFormData(session);
        setEditingId(session.id);
        setShowForm(true);
    };

    const handleToggleStatus = async (sessionId, currentStatus) => {
        try {
            await axios.patch(
                `${API_BASE}/api/admin/sessions/${sessionId}/toggle`,
                { is_active: !currentStatus },
                { headers: { 'Authorization': `Bearer ${token}` } }
            );
            fetchSessions();
        } catch {
            setError('Failed to update session status');
        }
    };

    const handleResetCapacity = async (sessionId) => {
        if (window.confirm('Are you sure you want to reset the order count for this session?')) {
            try {
                await axios.patch(
                    `${API_BASE}/api/admin/sessions/${sessionId}/reset-capacity`,
                    {},
                    { headers: { 'Authorization': `Bearer ${token}` } }
                );
                fetchSessions();
            } catch {
                setError('Failed to reset session capacity');
            }
        }
    };

    const handleCancel = () => {
        setShowForm(false);
        setEditingId(null);
        setFormData({
            session_type: 'morning',
            start_time: '11:30',
            end_time: '13:00',
            max_orders: 8,
            current_orders: 0,
            date: new Date().toISOString().split('T')[0],
            is_active: true
        });
    };

    if (loading) {
        return (
            <div className="card p-12 text-center text-[var(--muted)]">
                <p>Loading delivery session settings…</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-semibold text-[var(--ink)]">Delivery sessions</h2>
                    <p className="text-sm text-[var(--muted)]">Manage daily delivery slots, capacity limits, and routine schedules.</p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                    <button
                        type="button"
                        onClick={handleEnsureToday}
                        className="btn outline"
                    >
                        Ensure today's slots
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowForm(!showForm)}
                        className="btn accent"
                    >
                        {showForm ? 'Cancel' : '+ New session'}
                    </button>
                </div>
            </div>

            {error && (
                <div className="tag tl text-sm py-2 px-3 rounded w-full justify-between">
                    <span>{error}</span>
                    <button onClick={() => setError(null)} className="font-bold">✕</button>
                </div>
            )}

            {/* Daily Routine Templates */}
            <div className="card pn space-y-4">
                <div>
                    <h3 className="font-semibold text-base text-[var(--ink)]">Everyday default session templates</h3>
                    <p className="text-xs text-[var(--muted)]">These templates are auto-instantiated every day for customer ordering.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {['morning', 'evening'].map((sessionType) => {
                        const template = getTemplateByType(sessionType);
                        const title = sessionType === 'morning' ? 'Morning / Lunch Slot' : 'Evening / Dinner Slot';

                        return (
                            <div key={sessionType} className="card p-4 space-y-3 bg-[var(--ground)]">
                                <h4 className="font-semibold text-sm text-[var(--ink)]">{title}</h4>

                                <div className="grid grid-cols-2 gap-3">
                                    <label className="fld mb-0">
                                        Start time
                                        <input
                                            type="time"
                                            value={template.start_time}
                                            onChange={(e) => handleTemplateChange(sessionType, 'start_time', e.target.value)}
                                        />
                                    </label>
                                    <label className="fld mb-0">
                                        End time
                                        <input
                                            type="time"
                                            value={template.end_time}
                                            onChange={(e) => handleTemplateChange(sessionType, 'end_time', e.target.value)}
                                        />
                                    </label>
                                </div>

                                <label className="fld mb-0">
                                    Order limit (Max capacity)
                                    <input
                                        type="number"
                                        min="1"
                                        value={template.max_orders}
                                        onChange={(e) => handleTemplateChange(sessionType, 'max_orders', e.target.value)}
                                    />
                                </label>

                                <button
                                    type="button"
                                    onClick={() => handleTemplateSave(sessionType)}
                                    disabled={templateSaving}
                                    className="btn primary w-full text-xs"
                                    style={{ height: '36px' }}
                                >
                                    Save {sessionType === 'morning' ? 'morning' : 'evening'} default
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Add / Edit Form Modal/Card */}
            {showForm && (
                <div className="card p-6 space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
                        <h3 className="font-semibold text-base text-[var(--ink)]">
                            {editingId ? 'Edit Session' : 'Create Specific Delivery Session'}
                        </h3>
                        <button type="button" onClick={handleCancel} className="text-xs text-[var(--muted)] hover:text-[var(--ink)]">
                            Cancel
                        </button>
                    </div>
                    
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <label className="fld">
                                Session type *
                                <select
                                    name="session_type"
                                    value={formData.session_type}
                                    onChange={handleInputChange}
                                    className="h-[44px] border border-[#cfc9c0] rounded-lg px-3 bg-white text-sm"
                                    required
                                >
                                    <option value="morning">Morning / Lunch Slot</option>
                                    <option value="evening">Evening / Dinner Slot</option>
                                </select>
                            </label>

                            <label className="fld">
                                Date *
                                <input
                                    type="date"
                                    name="date"
                                    value={formData.date}
                                    onChange={handleInputChange}
                                    required
                                />
                            </label>

                            <label className="fld">
                                Start time *
                                <input
                                    type="time"
                                    name="start_time"
                                    value={formData.start_time}
                                    onChange={handleInputChange}
                                    required
                                />
                            </label>

                            <label className="fld">
                                End time *
                                <input
                                    type="time"
                                    name="end_time"
                                    value={formData.end_time}
                                    onChange={handleInputChange}
                                    required
                                />
                            </label>

                            <label className="fld">
                                Max capacity (Orders) *
                                <input
                                    type="number"
                                    name="max_orders"
                                    value={formData.max_orders}
                                    onChange={handleInputChange}
                                    min="1"
                                    required
                                />
                            </label>

                            <label className="fld">
                                Current order count
                                <input
                                    type="number"
                                    name="current_orders"
                                    value={formData.current_orders}
                                    onChange={handleInputChange}
                                    min="0"
                                />
                            </label>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                            <input
                                type="checkbox"
                                id="is_active"
                                name="is_active"
                                checked={formData.is_active}
                                onChange={handleInputChange}
                                className="w-4 h-4 accent-[var(--accent)]"
                            />
                            <label htmlFor="is_active" className="text-sm font-medium text-[var(--ink)] cursor-pointer">
                                Open for customer checkout
                            </label>
                        </div>

                        <div className="flex gap-2.5 pt-3 border-t border-[var(--rule)]">
                            <button
                                type="submit"
                                className="btn accent"
                            >
                                {editingId ? 'Update session' : 'Create session'}
                            </button>
                            <button
                                type="button"
                                onClick={handleCancel}
                                className="btn outline"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Sessions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sessions.length === 0 ? (
                    <div className="col-span-full card p-12 text-center text-[var(--muted)] bg-[var(--ground)]">
                        <p className="font-semibold text-base text-[var(--ink)]">No delivery sessions scheduled</p>
                        <p className="text-xs mt-1">Create a new session or click "Ensure today's slots".</p>
                    </div>
                ) : (
                    sessions.map(session => {
                        const capacityPercent = (session.current_orders / session.max_orders) * 100;
                        const isFull = session.current_orders >= session.max_orders;
                        
                        return (
                            <div key={session.id} className="card p-5 flex flex-col justify-between space-y-4">
                                <div className="flex justify-between items-start pb-3 border-b border-[var(--rule)]">
                                    <div>
                                        <h4 className="font-semibold text-base text-[var(--ink)] capitalize">
                                            {session.session_type} Slot
                                        </h4>
                                        <p className="text-xs text-[var(--muted)] mt-0.5">{session.date}</p>
                                        <p className="text-xs font-medium text-[var(--ink)] mt-1">
                                            {session.start_time} to {session.end_time}
                                        </p>
                                    </div>
                                    <span className={`tag ${session.is_active ? 't2' : 'tl'}`}>
                                        {session.is_active ? 'Open' : 'Closed'}
                                    </span>
                                </div>

                                {/* Capacity Bar */}
                                <div>
                                    <div className="flex justify-between text-xs mb-1.5">
                                        <span className="text-[var(--muted)]">Capacity utilization</span>
                                        <span className={`font-semibold ${isFull ? 'text-[var(--accent)]' : 'text-[var(--ink)]'}`}>
                                            {session.current_orders} / {session.max_orders} orders
                                        </span>
                                    </div>
                                    <div className="w-full bg-[#EAE6DF] rounded-full h-2 overflow-hidden">
                                        <div
                                            className="h-2 rounded-full transition-all"
                                            style={{
                                                width: `${Math.min(capacityPercent, 100)}%`,
                                                backgroundColor: isFull ? 'var(--accent)' : 'var(--ready)'
                                            }}
                                        />
                                    </div>
                                    {isFull && session.is_active && (
                                        <p className="text-[11px] text-[var(--accent)] font-medium mt-1">
                                            ⚠️ Session is at full capacity
                                        </p>
                                    )}
                                </div>

                                {/* Actions */}
                                <div className="flex items-center gap-2 pt-2 border-t border-[var(--rule)]">
                                    <button
                                        type="button"
                                        onClick={() => handleToggleStatus(session.id, session.is_active)}
                                        className={`btn ${session.is_active ? 'outline' : 'accent'} flex-1 text-xs`}
                                        style={{ height: '34px' }}
                                    >
                                        {session.is_active ? 'Close' : 'Open'}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleResetCapacity(session.id)}
                                        className="btn outline text-xs"
                                        style={{ height: '34px' }}
                                        title="Reset order count to 0"
                                    >
                                        Reset
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleEdit(session)}
                                        className="btn outline text-xs"
                                        style={{ height: '34px' }}
                                    >
                                        Edit
                                    </button>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
