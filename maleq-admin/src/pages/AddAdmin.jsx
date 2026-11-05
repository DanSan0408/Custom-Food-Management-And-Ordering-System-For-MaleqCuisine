import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export default function AddAdmin() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleAddAdmin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
            await axios.post(`${API_BASE}/api/superadmin/add-admin`, 
                { email, password },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            navigate('/superadmin/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || "Failed to add admin");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[var(--ground)] text-[var(--text)] px-4 py-12 flex flex-col items-center justify-center">
            <div className="w-full max-w-md card p-8 space-y-6">
                <div>
                    <span className="tag tm mb-2">Superadmin action</span>
                    <h2 className="text-2xl font-semibold text-[var(--ink)]">Add new administrator</h2>
                    <p className="text-xs text-[var(--muted)] mt-1">Grant kitchen and management access to staff.</p>
                </div>

                {error && (
                    <div className="tag tl text-xs py-2 px-3 rounded w-full justify-center">
                        {error}
                    </div>
                )}

                <form onSubmit={handleAddAdmin} className="space-y-4">
                    <label className="fld mb-0">
                        Admin email address
                        <input 
                            type="email" 
                            placeholder="staff@maleqcuisine.com" 
                            value={email} 
                            onChange={e => setEmail(e.target.value)} 
                            required 
                        />
                    </label>

                    <label className="fld mb-0">
                        Temporary password
                        <input 
                            type="password" 
                            placeholder="At least 6 characters" 
                            value={password} 
                            onChange={e => setPassword(e.target.value)} 
                            required 
                        />
                    </label>

                    <button 
                        type="submit" 
                        disabled={loading} 
                        className="btn accent lg w-full"
                    >
                        {loading ? 'Creating account…' : 'Create admin account'}
                    </button>
                </form>

                <div className="text-center pt-2 border-t border-[var(--rule)]">
                    <Link to="/superadmin/dashboard" className="text-xs text-[var(--muted)] hover:text-[var(--ink)]">
                        ← Back to superadmin directory
                    </Link>
                </div>
            </div>
        </div>
    );
}
