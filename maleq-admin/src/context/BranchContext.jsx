import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';
const STORAGE_KEY = 'maleq_active_branch_id';

const BranchContext = createContext(null);

export function BranchProvider({ children }) {
    const [branches, setBranches] = useState([]);
    const [loadingBranches, setLoadingBranches] = useState(true);
    const [selectedBranchId, setSelectedBranchIdState] = useState(() => {
        const stored = localStorage.getItem(STORAGE_KEY);
        const parsed = stored ? Number(stored) : NaN;
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    });

    const setSelectedBranchId = useCallback((id) => {
        const numericId = Number(id);
        if (!Number.isFinite(numericId) || numericId <= 0) return;
        setSelectedBranchIdState(numericId);
        localStorage.setItem(STORAGE_KEY, String(numericId));
    }, []);

    const refreshBranches = useCallback(async () => {
        const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
        if (!token) {
            setLoadingBranches(false);
            return;
        }
        setLoadingBranches(true);
        try {
            const res = await axios.get(`${API_BASE}/api/admin/branches`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const list = res.data?.branches || res.data || [];
            const normalized = Array.isArray(list) ? list : [];
            setBranches(normalized);

            if (normalized.length > 0) {
                const stored = Number(localStorage.getItem(STORAGE_KEY));
                const match = normalized.find((b) => Number(b.id) === stored);
                const nextId = match ? Number(match.id) : Number(normalized[0].id);
                setSelectedBranchIdState(nextId);
                localStorage.setItem(STORAGE_KEY, String(nextId));
            }
        } catch (err) {
            console.error('Failed to fetch branches:', err);
        } finally {
            setLoadingBranches(false);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        const init = async () => {
            if (cancelled) return;
            await refreshBranches();
        };
        init();
        return () => {
            cancelled = true;
        };
    }, [refreshBranches]);

    const activeBranch = useMemo(() => {
        if (branches.length === 0) return null;
        return branches.find((b) => Number(b.id) === Number(selectedBranchId)) || branches[0];
    }, [branches, selectedBranchId]);

    const value = useMemo(
        () => ({
            branches,
            activeBranch,
            selectedBranchId,
            setSelectedBranchId,
            loadingBranches,
            refreshBranches
        }),
        [branches, activeBranch, selectedBranchId, setSelectedBranchId, loadingBranches, refreshBranches]
    );

    return <BranchContext.Provider value={value}>{children}</BranchContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useBranch() {
    const ctx = useContext(BranchContext);
    if (!ctx) {
        throw new Error('useBranch must be used within a BranchProvider');
    }
    return ctx;
}
