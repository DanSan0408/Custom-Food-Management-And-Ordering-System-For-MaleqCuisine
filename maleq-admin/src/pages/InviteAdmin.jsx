import { useState } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export default function InviteAdmin({ onCancel }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleInvite = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
            await axios.post(`${API_BASE}/api/admin/invite`, 
                { email, password },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            if (onCancel) onCancel(true);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to invite admin");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card p-6 space-y-5">
            <div>
                <span className="tag tm mb-2">Team expansion</span>
                <h2 className="text-xl font-semibold text-[var(--ink)]">Invite administrator</h2>
                <p className="text-xs text-[var(--muted)] mt-1">Send access credentials to a staff member.</p>
            </div>

            {error && (
                <div className="tag tl text-xs py-2 px-3 rounded w-full justify-center">
                    {error}
                </div>
            )}

            <form onSubmit={handleInvite} className="space-y-4">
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
                    Set temporary password
                    <input 
                        type="password" 
                        placeholder="Choose password" 
                        value={password} 
                        onChange={e => setPassword(e.target.value)} 
                        required 
                    />
                </label>

                <div className="flex gap-2.5 pt-2">
                    <button 
                        type="submit" 
                        disabled={loading} 
                        className="btn accent flex-1"
                    >
                        {loading ? 'Sending…' : 'Send invitation'}
                    </button>
                    {onCancel && (
                        <button 
                            type="button" 
                            onClick={() => onCancel(false)} 
                            className="btn outline"
                        >
                            Cancel
                        </button>
                    )}
                </div>
            </form>
        </div>
    );
}
