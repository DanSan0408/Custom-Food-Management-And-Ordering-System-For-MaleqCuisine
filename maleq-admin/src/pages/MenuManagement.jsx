import { useCallback, useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export default function MenuManagement() {
    const [menuItems, setMenuItems] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [showCategoryForm, setShowCategoryForm] = useState(false);
    const [categoryName, setCategoryName] = useState('');
    const [categoryError, setCategoryError] = useState('');
    const [imagePreview, setImagePreview] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        price: '',
        category: '',
        quantity: 999,
        image: null,
        available: true
    });

    const token = localStorage.getItem('accessToken') || localStorage.getItem('token');

    const fetchMenuItems = useCallback(async () => {
        try {
            setLoading(true);
            const response = await axios.get(`${API_BASE}/api/admin/menu`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            setMenuItems(response.data.items || []);
            setError(null);
        } catch (err) {
            setError('Failed to load menu items');
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [token]);

    const fetchCategories = useCallback(async () => {
        try {
            const response = await axios.get(`${API_BASE}/api/admin/categories`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            setCategories(response.data.categories || []);
        } catch {
            console.error('Failed to load categories');
        }
    }, [token]);

    useEffect(() => {
        fetchMenuItems();
        fetchCategories();
    }, [fetchMenuItems, fetchCategories]);

    const sortedItems = [...menuItems].sort((left, right) => {
        const leftIndex = categories.findIndex(category => category.name === left.category);
        const rightIndex = categories.findIndex(category => category.name === right.category);
        const safeLeftIndex = leftIndex === -1 ? Number.MAX_SAFE_INTEGER : leftIndex;
        const safeRightIndex = rightIndex === -1 ? Number.MAX_SAFE_INTEGER : rightIndex;

        if (safeLeftIndex !== safeRightIndex) {
            return safeLeftIndex - safeRightIndex;
        }

        const leftSection = left.category || 'Uncategorized';
        const rightSection = right.category || 'Uncategorized';

        if (leftSection !== rightSection) {
            return leftSection.localeCompare(rightSection);
        }

        return (left.name || '').localeCompare(right.name || '');
    });

    const handleCreateCategory = async (e) => {
        e.preventDefault();

        if (!categoryName.trim()) {
            setCategoryError('Section name is required');
            return;
        }

        try {
            await axios.post(
                `${API_BASE}/api/admin/categories`,
                { name: categoryName.trim() },
                { headers: { 'Authorization': `Bearer ${token}` } }
            );
            setCategoryName('');
            setCategoryError('');
            setShowCategoryForm(false);
            fetchCategories();
        } catch (err) {
            setCategoryError(err.response?.data?.message || 'Failed to create section');
        }
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : (type === 'number' ? parseFloat(value) : value)
        }));
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setFormData(prev => ({
                ...prev,
                image: file
            }));
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        try {
            const formDataToSend = new FormData();
            formDataToSend.append('name', formData.name);
            formDataToSend.append('description', formData.description);
            formDataToSend.append('price', formData.price);
            formDataToSend.append('category', formData.category);
            formDataToSend.append('quantity', formData.quantity);
            formDataToSend.append('available', formData.available);
            if (formData.image instanceof File) {
                formDataToSend.append('image', formData.image);
            }

            if (editingId) {
                await axios.put(
                    `${API_BASE}/api/admin/menu/${editingId}`,
                    formDataToSend,
                    { 
                        headers: { 
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'multipart/form-data'
                        } 
                    }
                );
            } else {
                await axios.post(
                    `${API_BASE}/api/admin/menu`,
                    formDataToSend,
                    { 
                        headers: { 
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'multipart/form-data'
                        } 
                    }
                );
            }
            
            setFormData({
                name: '',
                description: '',
                price: '',
                category: '',
                quantity: 999,
                image: null,
                available: true
            });
            setImagePreview(null);
            setEditingId(null);
            setShowForm(false);
            fetchMenuItems();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save menu item');
        }
    };

    const handleEdit = (item) => {
        setFormData({
            name: item.name,
            description: item.description || '',
            price: item.price,
            category: item.category || '',
            quantity: item.quantity || 999,
            image: null,
            available: item.available ?? item.is_available ?? true
        });
        if (item.image_url) {
            setImagePreview(`${API_BASE}${item.image_url}`);
        }
        setEditingId(item.id);
        setShowForm(true);
    };

    const handleDelete = async (itemId) => {
        if (window.confirm('Are you sure you want to delete this menu item?')) {
            try {
                await axios.delete(
                    `${API_BASE}/api/admin/menu/${itemId}`,
                    { headers: { 'Authorization': `Bearer ${token}` } }
                );
                fetchMenuItems();
            } catch {
                setError('Failed to delete menu item');
            }
        }
    };

    const handleCancel = () => {
        setShowForm(false);
        setEditingId(null);
        setFormData({
            name: '',
            description: '',
            price: '',
            category: '',
            quantity: 999,
            image: null,
            available: true
        });
        setImagePreview(null);
    };

    const renderItemCard = (item) => (
        <article key={item.id} className="card p-3 flex flex-col justify-between hover:border-[var(--accent)] transition-colors">
            <div className="img mb-3">
                {item.image_url ? (
                    <img
                        src={`${API_BASE}${item.image_url}`}
                        alt={item.name}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className="text-xs text-[var(--muted)] font-medium">No photo</div>
                )}
            </div>

            <div className="space-y-1">
                {item.category && (
                    <span className="text-[11px] font-semibold text-[var(--accent)] uppercase tracking-wider">
                        {item.category}
                    </span>
                )}
                <h4 className="font-semibold text-sm text-[var(--ink)] leading-snug truncate" title={item.name}>
                    {item.name}
                </h4>

                {item.description && (
                    <p className="text-xs text-[var(--muted)] line-clamp-2 min-h-[32px]">
                        {item.description}
                    </p>
                )}
            </div>

            <div className="pt-3 mt-2 border-t border-[var(--rule)] space-y-2.5">
                <div className="flex justify-between items-center text-sm">
                    <span className="font-semibold text-[var(--ink)]">
                        RM {Number(item.price).toFixed(2)}
                    </span>
                    <div className="flex items-center gap-1.5">
                        <span className={`tag ${(item.available ?? item.is_available) ? 't2' : 'tl'}`}>
                            {(item.available ?? item.is_available) ? 'Available' : 'Unavailable'}
                        </span>
                        {item.quantity < 100 && (
                            <span className="tag t1">
                                Stock: {item.quantity}
                            </span>
                        )}
                    </div>
                </div>

                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => handleEdit(item)}
                        className="btn outline flex-1 text-xs"
                        style={{ height: '34px' }}
                    >
                        Edit
                    </button>
                    <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="btn outline flex-1 text-xs text-red-600 hover:text-red-700"
                        style={{ height: '34px' }}
                    >
                        Delete
                    </button>
                </div>
            </div>
        </article>
    );

    if (loading) {
        return (
            <div className="card p-12 text-center text-[var(--muted)]">
                <p>Loading menu items…</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-semibold text-[var(--ink)]">Menu catalog</h2>
                    <p className="text-sm text-[var(--muted)]">Manage dishes, pricing, inventory and menu categories.</p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                    <button
                        type="button"
                        onClick={() => setShowCategoryForm((prev) => !prev)}
                        className="btn outline"
                    >
                        {showCategoryForm ? 'Close sections' : '+ New section'}
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowForm(!showForm)}
                        className="btn accent"
                    >
                        {showForm ? 'Cancel' : '+ Add dish'}
                    </button>
                </div>
            </div>

            {error && (
                <div className="tag tl text-sm py-2 px-3 rounded w-full justify-between">
                    <span>{error}</span>
                    <button onClick={() => setError(null)} className="font-bold">✕</button>
                </div>
            )}

            {/* Add Category Section Form */}
            {showCategoryForm && (
                <div className="card p-5 space-y-4">
                    <div>
                        <h3 className="font-semibold text-base text-[var(--ink)]">Create Menu Section</h3>
                        <p className="text-xs text-[var(--muted)]">e.g. Signature Rice, Appetizers, Warm Drinks, Desserts</p>
                    </div>
                    {categoryError && (
                        <div className="tag tl text-xs py-1 px-2 rounded">
                            {categoryError}
                        </div>
                    )}
                    <form onSubmit={handleCreateCategory} className="flex flex-col sm:flex-row gap-3">
                        <label className="fld flex-1 mb-0">
                            Section name
                            <input
                                type="text"
                                value={categoryName}
                                onChange={(e) => setCategoryName(e.target.value)}
                                placeholder="e.g. Signature Rice"
                                required
                            />
                        </label>
                        <div className="flex items-end">
                            <button type="submit" className="btn accent" style={{ height: '44px' }}>
                                Save section
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Available Categories Strip */}
            <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[var(--muted)] uppercase tracking-wider">Sections:</span>
                    <div className="flex flex-wrap gap-1.5">
                        {categories.length === 0 ? (
                            <span className="text-xs text-[var(--muted)]">No sections created yet.</span>
                        ) : (
                            categories.map(c => (
                                <span key={c.id} className="chip text-xs" style={{ height: '32px', padding: '0 12px' }}>
                                    {c.name}
                                </span>
                            ))
                        )}
                    </div>
                </div>
                <span className="text-xs text-[var(--muted)]">{categories.length} sections defined</span>
            </div>

            {/* Add / Edit Dish Form Modal or Inline Card */}
            {showForm && (
                <div className="card p-6 space-y-5">
                    <div className="flex items-center justify-between pb-3 border-b border-[var(--rule)]">
                        <h3 className="text-lg font-semibold text-[var(--ink)]">
                            {editingId ? 'Edit Dish' : 'Add New Dish'}
                        </h3>
                        <button type="button" onClick={handleCancel} className="text-sm text-[var(--muted)] hover:text-[var(--ink)]">
                            Cancel
                        </button>
                    </div>
                    
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* Image file input */}
                        <div className="card p-4 border-dashed flex flex-col sm:flex-row items-center gap-4 bg-[var(--ground)]">
                            {imagePreview ? (
                                <div className="flex items-center gap-4 w-full">
                                    <img 
                                        src={imagePreview} 
                                        alt="Preview" 
                                        className="h-24 w-32 object-cover rounded-lg border border-[var(--rule)]"
                                    />
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold text-[var(--ink)] block">Change image</label>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleImageChange}
                                            className="text-xs text-[var(--muted)]"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setImagePreview(null);
                                                setFormData(prev => ({ ...prev, image: null }));
                                            }}
                                            className="text-xs text-red-600 block hover:underline"
                                        >
                                            Remove image
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center w-full py-4 space-y-1">
                                    <p className="text-sm font-medium text-[var(--ink)]">Dish Photo (4:3 recommended)</p>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleImageChange}
                                        className="text-xs text-[var(--muted)]"
                                    />
                                    <p className="text-[11px] text-[var(--muted)]">PNG, JPG or WebP up to 5MB</p>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <label className="fld">
                                Item name *
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    placeholder="e.g. Nasi Ayam Bakar Berempah"
                                    required
                                />
                            </label>

                            <label className="fld">
                                Price (RM) *
                                <input
                                    type="number"
                                    step="0.10"
                                    name="price"
                                    value={formData.price}
                                    onChange={handleInputChange}
                                    placeholder="14.50"
                                    required
                                />
                            </label>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <label className="fld">
                                Section / Category
                                <select
                                    name="category"
                                    value={formData.category}
                                    onChange={handleInputChange}
                                    className="h-[44px] border border-[#cfc9c0] rounded-lg px-3 bg-white text-sm"
                                >
                                    <option value="">Select a section</option>
                                    {categories.map(cat => (
                                        <option key={cat.id} value={cat.name}>{cat.name}</option>
                                    ))}
                                </select>
                            </label>

                            <label className="fld">
                                Stock quantity
                                <input
                                    type="number"
                                    name="quantity"
                                    value={formData.quantity}
                                    onChange={handleInputChange}
                                    min="0"
                                    placeholder="999"
                                />
                            </label>
                        </div>

                        <label className="fld">
                            Description & ingredients
                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleInputChange}
                                placeholder="Details about dish preparation, key spices, sides..."
                                rows="3"
                                className="border border-[#cfc9c0] rounded-lg p-3 text-sm outline-none focus:border-[var(--accent)]"
                            />
                        </label>

                        <div className="flex items-center gap-2 pt-1">
                            <input
                                type="checkbox"
                                id="available"
                                name="available"
                                checked={formData.available}
                                onChange={handleInputChange}
                                className="w-4 h-4 accent-[var(--accent)]"
                            />
                            <label htmlFor="available" className="text-sm font-medium text-[var(--ink)] cursor-pointer">
                                Available for customer ordering
                            </label>
                        </div>

                        <div className="flex gap-2.5 pt-3 border-t border-[var(--rule)]">
                            <button
                                type="submit"
                                className="btn accent"
                            >
                                {editingId ? 'Update dish' : 'Save dish'}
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

            {/* Menu Items grouped by Section */}
            <div className="space-y-8">
                {menuItems.length === 0 ? (
                    <div className="card p-12 text-center text-[var(--muted)]">
                        No menu items found. Click "+ Add dish" to start building your catalog.
                    </div>
                ) : (
                    categories.length > 0 ? (
                        <>
                            {categories.map(category => {
                                const items = sortedItems.filter(item => item.category === category.name);
                                return (
                                    <section key={category.id} className="space-y-3">
                                        <div className="flex items-center justify-between pb-1 border-b border-[var(--rule)]">
                                            <h3 className="font-semibold text-lg text-[var(--ink)]">{category.name}</h3>
                                            <span className="text-xs text-[var(--muted)]">{items.length} items</span>
                                        </div>

                                        {items.length === 0 ? (
                                            <div className="card p-6 text-xs text-[var(--muted)] text-center bg-[var(--ground)]">
                                                No dishes assigned to this section yet.
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                                {items.map(renderItemCard)}
                                            </div>
                                        )}
                                    </section>
                                );
                            })}

                            {sortedItems.some(item => !item.category) && (
                                <section className="space-y-3">
                                    <div className="flex items-center justify-between pb-1 border-b border-[var(--rule)]">
                                        <h3 className="font-semibold text-lg text-[var(--ink)]">Uncategorized</h3>
                                        <span className="text-xs text-[var(--muted)]">
                                            {sortedItems.filter(item => !item.category).length} items
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                        {sortedItems.filter(item => !item.category).map(renderItemCard)}
                                    </div>
                                </section>
                            )}
                        </>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {sortedItems.map(renderItemCard)}
                        </div>
                    )
                )}
            </div>
        </div>
    );
}
