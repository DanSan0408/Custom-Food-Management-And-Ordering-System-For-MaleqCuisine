import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

const AuthContext = createContext(null);

function parsePermissions(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function readInitialUser() {
    const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
    if (!token) return null;
    const role = localStorage.getItem('role') || '';
    const fullName = localStorage.getItem('fullName') || '';
    const email = localStorage.getItem('email') || '';
    const permissions = parsePermissions(localStorage.getItem('permissions'));
    return {
        id: localStorage.getItem('userId') || null,
        email,
        fullName,
        role,
        groups: [],
        permissions,
    };
}

export function AuthProvider({ children }) {
    const [user, setUser] = useState(readInitialUser);
    const [loading, setLoading] = useState(() => {
        return Boolean(localStorage.getItem('accessToken') || localStorage.getItem('token'));
    });

    const clearStorage = useCallback(() => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        localStorage.removeItem('permissions');
        localStorage.removeItem('fullName');
        localStorage.removeItem('email');
        localStorage.removeItem('userId');
    }, []);

    const logout = useCallback(() => {
        clearStorage();
        setUser(null);
    }, [clearStorage]);

    const persistUser = useCallback((profile, token) => {
        if (token) {
            localStorage.setItem('accessToken', token);
            localStorage.setItem('token', token);
        }
        const role = profile?.role || '';
        const permissions = Array.isArray(profile?.permissions) ? profile.permissions : [];
        const fullName = profile?.fullName || profile?.full_name || '';
        const email = profile?.email || '';
        const id = profile?.id ?? null;

        localStorage.setItem('role', role);
        localStorage.setItem('permissions', JSON.stringify(permissions));
        if (fullName) localStorage.setItem('fullName', fullName);
        if (email) localStorage.setItem('email', email);
        if (id !== null) localStorage.setItem('userId', String(id));

        setUser({
            id,
            email,
            fullName,
            role,
            groups: Array.isArray(profile?.groups) ? profile.groups : [],
            permissions,
        });
    }, []);

    const setSession = useCallback(
        (sessionData) => {
            const token = sessionData?.accessToken || sessionData?.token;
            const profile = {
                id: sessionData?.id ?? sessionData?.user?.id ?? null,
                email: sessionData?.email ?? sessionData?.user?.email ?? '',
                fullName: sessionData?.fullName ?? sessionData?.full_name ?? sessionData?.user?.fullName ?? '',
                role: sessionData?.role ?? sessionData?.user?.role ?? '',
                groups: sessionData?.groups ?? sessionData?.user?.groups ?? [],
                permissions: sessionData?.permissions ?? sessionData?.user?.permissions ?? [],
            };
            persistUser(profile, token);
            setLoading(false);
        },
        [persistUser]
    );

    const refreshAuth = useCallback(async () => {
        const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
        if (!token) {
            setUser(null);
            setLoading(false);
            return null;
        }
        try {
            const res = await axios.get(`${API_BASE}/api/auth/me`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const profile = res.data?.user || res.data;
            persistUser(profile, token);
            setLoading(false);
            return profile;
        } catch (err) {
            const status = err?.response?.status;
            if (status === 401 || status === 403) {
                clearStorage();
                setUser(null);
            }
            setLoading(false);
            return null;
        }
    }, [persistUser, clearStorage]);

    useEffect(() => {
        const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
        if (!token) return;
        const sync = async () => {
            await refreshAuth();
        };
        sync();
    }, [refreshAuth]);

    const role = user?.role || '';
    const permissions = useMemo(() => (Array.isArray(user?.permissions) ? user.permissions : []), [user]);

    const isAuthenticated = Boolean(user && (localStorage.getItem('accessToken') || localStorage.getItem('token')));
    const isAdminOrStaff = ['admin', 'superadmin', 'staff'].includes(role);

    const hasPermission = useCallback(
        (perm) => {
            if (!user) return false;
            if (role === 'admin' || role === 'superadmin') return true;
            if (permissions.includes('*')) return true;
            if (!perm) return false;
            return permissions.includes(perm);
        },
        [user, role, permissions]
    );

    const hasAnyPermission = useCallback(
        (perms) => {
            if (!user) return false;
            if (!Array.isArray(perms)) return hasPermission(perms);
            return perms.some((p) => hasPermission(p));
        },
        [user, hasPermission]
    );

    const value = useMemo(
        () => ({
            user,
            loading,
            isAuthenticated,
            isAdminOrStaff,
            hasPermission,
            hasAnyPermission,
            refreshAuth,
            setSession,
            logout,
        }),
        [user, loading, isAuthenticated, isAdminOrStaff, hasPermission, hasAnyPermission, refreshAuth, setSession, logout]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return ctx;
}
