import { useCallback, useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export default function RestaurantManagement() {
    const [branches, setBranches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        address: '',
        latitude: '',
        longitude: '',
        phone: '',
        is_active: true
    });

    const token = localStorage.getItem('accessToken') || localStorage.getItem('token');

    const fetchBranches = useCallback(async () => {
        try {
            setLoading(true);
            const response = await axios.get(`${API_BASE}/api/admin/branches`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            setBranches(response.data.branches || []);
            setError(null);
        } catch (err) {
            setError('Failed to load branches');
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        fetchBranches();
    }, [fetchBranches]);

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        try {
            if (editingId) {
                await axios.put(
                    `${API_BASE}/api/admin/branches/${editingId}`,
                    formData,
                    { headers: { 'Authorization': `Bearer ${token}` } }
                );
            } else {
                await axios.post(
                    `${API_BASE}/api/admin/branches`,
                    formData,
                    { headers: { 'Authorization': `Bearer ${token}` } }
                );
            }
            
            setFormData({
                name: '',
                address: '',
                latitude: '',
                longitude: '',
                phone: '',
                is_active: true
            });
            setEditingId(null);
            setShowForm(false);
            fetchBranches();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save branch');
        }
    };

    const handleEdit = (branch) => {
        setFormData(branch);
        setEditingId(branch.id);
        setShowForm(true);
    };

    const handleDelete = async (branchId) => {
        if (window.confirm('Are you sure you want to delete this branch?')) {
            try {
                await axios.delete(
                    `${API_BASE}/api/admin/branches/${branchId}`,
                    { headers: { 'Authorization': `Bearer ${token}` } }
                );
                fetchBranches();
            } catch {
                setError('Failed to delete branch');
            }
        }
    };

    const handleCancel = () => {
        setShowForm(false);
        setEditingId(null);
        setFormData({
            name: '',
            address: '',
            latitude: '',
            longitude: '',
            phone: '',
            is_active: true
        });
    };

    if (loading) {
        return (
            <div className="card p-12 text-center text-[var(--muted)]">
                <p>Loading restaurant branches…</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-semibold text-[var(--ink)]">Restaurant outlets</h2>
                    <p className="text-sm text-[var(--muted)]">Manage pickup locations, contact numbers and map coordinates.</p>
                </div>
                <button
                    type="button"
                    onClick={() => setShowForm(!showForm)}
                    className="btn accent"
                >
                    {showForm ? 'Cancel' : '+ Add outlet'}
                </button>
            </div>

            {error && (
                <div className="tag tl text-sm py-2 px-3 rounded w-full justify-between">
                    <span>{error}</span>
                    <button onClick={() => setError(null)} className="font-bold">✕</button>
                </div>
            )}

            {/* Add / Edit Form */}
            {showForm && (
                <div className="card p-6 space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
                        <h3 className="font-semibold text-base text-[var(--ink)]">
                            {editingId ? 'Edit Branch' : 'Add New Branch'}
                        </h3>
                        <button type="button" onClick={handleCancel} className="text-xs text-[var(--muted)] hover:text-[var(--ink)]">
                            Cancel
                        </button>
                    </div>
                    
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <label className="fld">
                                Branch name *
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    placeholder="e.g. Main Campus Dining Hall"
                                    required
                                />
                            </label>

                            <label className="fld">
                                Contact phone
                                <input
                                    type="tel"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleInputChange}
                                    placeholder="+60 12 345 6789"
                                />
                            </label>
                        </div>

                        <label className="fld">
                            Full street address *
                            <input
                                type="text"
                                name="address"
                                value={formData.address}
                                onChange={handleInputChange}
                                placeholder="e.g. Ground Floor, Student Union Complex"
                                required
                            />
                        </label>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <label className="fld">
                                Latitude
                                <input
                                    type="number"
                                    step="0.000001"
                                    name="latitude"
                                    value={formData.latitude}
                                    onChange={handleInputChange}
                                    placeholder="3.1390"
                                />
                            </label>

                            <label className="fld">
                                Longitude
                                <input
                                    type="number"
                                    step="0.000001"
                                    name="longitude"
                                    value={formData.longitude}
                                    onChange={handleInputChange}
                                    placeholder="101.6869"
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
                                Active outlet for customer pickup
                            </label>
                        </div>

                        <div className="flex gap-2.5 pt-3 border-t border-[var(--rule)]">
                            <button
                                type="submit"
                                className="btn accent"
                            >
                                {editingId ? 'Update branch' : 'Save branch'}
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

            {/* Outlets Table */}
            <div className="card p-0 overflow-hidden">
                <table>
                    <thead>
                        <tr>
                            <th>Branch Name</th>
                            <th>Address</th>
                            <th>Phone</th>
                            <th>Status</th>
                            <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {branches.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="text-center text-[var(--muted)] py-12">
                                    No branches configured. Click "+ Add outlet" to add your first branch.
                                </td>
                            </tr>
                        ) : (
                            branches.map(branch => (
                                <tr key={branch.id}>
                                    <td className="font-semibold text-[var(--ink)]">
                                        {branch.name}
                                    </td>
                                    <td className="text-xs text-[var(--muted)] max-w-xs truncate">
                                        {branch.address}
                                    </td>
                                    <td className="text-xs text-[var(--muted)]">
                                        {branch.phone || '—'}
                                    </td>
                                    <td>
                                        <span className={`tag ${branch.is_active ? 't2' : 'tl'}`}>
                                            {branch.is_active ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td style={{ textAlign: 'right' }}>
                                        <div className="inline-flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => handleEdit(branch)}
                                                className="btn outline text-xs"
                                                style={{ height: '32px', padding: '0 12px' }}
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(branch.id)}
                                                className="btn outline text-xs text-red-600 hover:text-red-700"
                                                style={{ height: '32px', padding: '0 12px' }}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
