import { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

const GROUP_PILL_COLORS = [
    'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]',
    'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
    'bg-[#F3E8FF] text-[#6B21A8] border-[#E9D5FF]',
    'bg-[#FFE4E6] text-[#9F1239] border-[#FECDD3]',
];

const DEFAULT_SECTION_ORDER = ['Operations', 'Storefront & Menu', 'Finance & Team'];

const ROLE_LABELS = {
    superadmin: 'Superadmin',
    admin: 'Admin',
    staff: 'Staff',
};

const ROLE_BADGE_CLASSES = {
    superadmin: 'bg-[#24140B] text-[#FDE68A]',
    admin: 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]',
    staff: 'bg-[#F3F4F6] text-[#374151] border border-[#E5E7EB]',
};

function getAuthHeaders() {
    const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
}

function normalizeSection(perm) {
    const raw = (perm.category || perm.section || perm.group || '').toLowerCase();
    if (raw.includes('operat') || raw.includes('pos') || raw.includes('order') || raw.includes('table')) {
        return 'Operations';
    }
    if (raw.includes('store') || raw.includes('menu') || raw.includes('design') || raw.includes('deliver') || raw.includes('session')) {
        return 'Storefront & Menu';
    }
    if (raw.includes('finan') || raw.includes('team') || raw.includes('iam') || raw.includes('analytic') || raw.includes('pay') || raw.includes('branch')) {
        return 'Finance & Team';
    }
    const key = (perm.key || perm.code || '').toLowerCase();
    if (key.startsWith('pos:') || key.startsWith('orders:') || key.startsWith('tables:')) return 'Operations';
    if (key.startsWith('menu:') || key.startsWith('designer:') || key.startsWith('sessions:')) return 'Storefront & Menu';
    return 'Finance & Team';
}

function getPermissionKey(perm) {
    return typeof perm === 'string' ? perm : perm.key || perm.code || perm.id;
}

function getPermissionLabel(perm) {
    if (typeof perm === 'string') return perm;
    return perm.label || perm.name || perm.key || perm.code;
}

export default function IamManagement() {
    const { hasPermission } = useAuth();
    const canManage = hasPermission('iam:manage');

    const [activeSubTab, setActiveSubTab] = useState('staff');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [staffList, setStaffList] = useState([]);
    const [groups, setGroups] = useState([]);
    const [permissionsCatalog, setPermissionsCatalog] = useState([]);

    const [banner, setBanner] = useState(null);

    // Staff modal state
    const [staffModalOpen, setStaffModalOpen] = useState(false);
    const [editingStaff, setEditingStaff] = useState(null);
    const [staffForm, setStaffForm] = useState({
        fullName: '',
        email: '',
        password: '',
        role: 'staff',
        groupIds: [],
        isActive: true,
    });

    // Group modal state
    const [groupModalOpen, setGroupModalOpen] = useState(false);
    const [editingGroup, setEditingGroup] = useState(null);
    const [groupForm, setGroupForm] = useState({
        name: '',
        description: '',
        permissions: [],
    });

    const showBanner = useCallback((type, text) => {
        setBanner({ type, text });
        setTimeout(() => {
            setBanner((prev) => (prev?.text === text ? null : prev));
        }, 4500);
    }, []);

    const fetchAll = useCallback(async () => {
        setLoading(true);
        try {
            const headers = getAuthHeaders();
            const [usersRes, groupsRes, permsRes] = await Promise.allSettled([
                axios.get(`${API_BASE}/api/admin/iam/users`, { headers }),
                axios.get(`${API_BASE}/api/admin/iam/groups`, { headers }),
                axios.get(`${API_BASE}/api/admin/iam/permissions`, { headers }),
            ]);

            if (usersRes.status === 'fulfilled') {
                const data = usersRes.value.data;
                setStaffList(Array.isArray(data) ? data : data?.users || data?.staff || []);
            } else {
                showBanner('error', 'Could not load staff accounts.');
            }

            if (groupsRes.status === 'fulfilled') {
                const data = groupsRes.value.data;
                setGroups(Array.isArray(data) ? data : data?.groups || []);
            } else {
                showBanner('error', 'Could not load access groups.');
            }

            if (permsRes.status === 'fulfilled') {
                const data = permsRes.value.data;
                setPermissionsCatalog(Array.isArray(data) ? data : data?.permissions || []);
            }
        } catch {
            showBanner('error', 'Unable to connect to the server. Please try again.');
        } finally {
            setLoading(false);
        }
    }, [showBanner]);

    useEffect(() => {
        const init = async () => {
            await fetchAll();
        };
        init();
    }, [fetchAll]);

    const groupedPermissions = useMemo(() => {
        const buckets = {
            Operations: [],
            'Storefront & Menu': [],
            'Finance & Team': [],
        };
        permissionsCatalog.forEach((perm) => {
            const section = normalizeSection(perm);
            if (!buckets[section]) buckets[section] = [];
            buckets[section].push(perm);
        });
        return DEFAULT_SECTION_ORDER.map((section) => ({
            section,
            items: buckets[section] || [],
        })).filter((s) => s.items.length > 0);
    }, [permissionsCatalog]);

    const openCreateStaff = () => {
        setEditingStaff(null);
        setStaffForm({
            fullName: '',
            email: '',
            password: '',
            role: 'staff',
            groupIds: [],
            isActive: true,
        });
        setStaffModalOpen(true);
    };

    const openEditStaff = (member) => {
        setEditingStaff(member);
        const existingGroupIds = Array.isArray(member.groups)
            ? member.groups.map((g) => (typeof g === 'object' ? g.id : g))
            : Array.isArray(member.groupIds)
              ? member.groupIds
              : [];
        setStaffForm({
            fullName: member.fullName || member.full_name || '',
            email: member.email || '',
            password: '',
            role: member.role === 'admin' ? 'admin' : 'staff',
            groupIds: existingGroupIds,
            isActive: member.isActive !== false && member.is_active !== false && member.status !== 'disabled',
        });
        setStaffModalOpen(true);
    };

    const toggleStaffGroup = (groupId) => {
        setStaffForm((prev) => ({
            ...prev,
            groupIds: prev.groupIds.includes(groupId)
                ? prev.groupIds.filter((id) => id !== groupId)
                : [...prev.groupIds, groupId],
        }));
    };

    const handleSaveStaff = async (e) => {
        e.preventDefault();
        if (!staffForm.fullName.trim() || !staffForm.email.trim()) {
            showBanner('error', 'Please enter both a full name and an email address.');
            return;
        }
        if (!editingStaff && !staffForm.password.trim()) {
            showBanner('error', 'Please set an initial password for this staff account.');
            return;
        }

        setSaving(true);
        try {
            const headers = getAuthHeaders();
            const payload = {
                fullName: staffForm.fullName.trim(),
                email: staffForm.email.trim(),
                role: staffForm.role,
                groupIds: staffForm.role === 'staff' ? staffForm.groupIds : [],
                isActive: staffForm.isActive,
            };
            if (staffForm.password.trim()) {
                payload.password = staffForm.password.trim();
            }

            if (editingStaff) {
                await axios.put(`${API_BASE}/api/admin/iam/users/${editingStaff.id}`, payload, { headers });
                showBanner('success', `Updated ${payload.fullName}'s account.`);
            } else {
                await axios.post(`${API_BASE}/api/admin/iam/users`, payload, { headers });
                showBanner('success', `Added ${payload.fullName} to your team.`);
            }

            setStaffModalOpen(false);
            await fetchAll();
        } catch (err) {
            showBanner('error', err?.response?.data?.message || 'Could not save staff account.');
        } finally {
            setSaving(false);
        }
    };

    const handleToggleStaffActive = async (member) => {
        const currentlyActive = member.isActive !== false && member.is_active !== false && member.status !== 'disabled';
        try {
            await axios.put(
                `${API_BASE}/api/admin/iam/users/${member.id}`,
                { isActive: !currentlyActive },
                { headers: getAuthHeaders() }
            );
            showBanner(
                'success',
                `${member.fullName || member.full_name || member.email} is now ${!currentlyActive ? 'active' : 'disabled'}.`
            );
            await fetchAll();
        } catch (err) {
            showBanner('error', err?.response?.data?.message || 'Could not update account status.');
        }
    };

    const handleDeleteStaff = async (member) => {
        const displayName = member.fullName || member.full_name || member.email;
        if (!window.confirm(`Remove ${displayName} from staff access? This cannot be undone.`)) return;
        try {
            await axios.delete(`${API_BASE}/api/admin/iam/users/${member.id}`, {
                headers: getAuthHeaders(),
            });
            showBanner('success', `Removed ${displayName}.`);
            await fetchAll();
        } catch (err) {
            showBanner('error', err?.response?.data?.message || 'Could not delete staff account.');
        }
    };

    const openCreateGroup = () => {
        setEditingGroup(null);
        setGroupForm({ name: '', description: '', permissions: [] });
        setGroupModalOpen(true);
    };

    const openEditGroup = (group) => {
        setEditingGroup(group);
        const perms = Array.isArray(group.permissions)
            ? group.permissions.map((p) => getPermissionKey(p))
            : [];
        setGroupForm({
            name: group.name || '',
            description: group.description || '',
            permissions: perms,
        });
        setGroupModalOpen(true);
    };

    const toggleGroupPermission = (permKey) => {
        setGroupForm((prev) => ({
            ...prev,
            permissions: prev.permissions.includes(permKey)
                ? prev.permissions.filter((k) => k !== permKey)
                : [...prev.permissions, permKey],
        }));
    };

    const setSectionPermissions = (items, selectAll) => {
        const keys = items.map(getPermissionKey);
        setGroupForm((prev) => {
            if (selectAll) {
                const next = new Set([...prev.permissions, ...keys]);
                return { ...prev, permissions: Array.from(next) };
            }
            return { ...prev, permissions: prev.permissions.filter((k) => !keys.includes(k)) };
        });
    };

    const handleSaveGroup = async (e) => {
        e.preventDefault();
        if (!groupForm.name.trim()) {
            showBanner('error', 'Please enter a group name.');
            return;
        }
        setSaving(true);
        try {
            const headers = getAuthHeaders();
            const payload = {
                name: groupForm.name.trim(),
                description: groupForm.description.trim(),
                permissions: groupForm.permissions,
            };
            if (editingGroup) {
                await axios.put(`${API_BASE}/api/admin/iam/groups/${editingGroup.id}`, payload, { headers });
                showBanner('success', `Saved permissions for ${payload.name}.`);
            } else {
                await axios.post(`${API_BASE}/api/admin/iam/groups`, payload, { headers });
                showBanner('success', `Created access group "${payload.name}".`);
            }
            setGroupModalOpen(false);
            await fetchAll();
        } catch (err) {
            showBanner('error', err?.response?.data?.message || 'Could not save access group.');
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteGroup = async (group) => {
        if (!window.confirm(`Delete the "${group.name}" group? Assigned staff will lose permissions from this group.`)) {
            return;
        }
        try {
            await axios.delete(`${API_BASE}/api/admin/iam/groups/${group.id}`, {
                headers: getAuthHeaders(),
            });
            showBanner('success', `Deleted "${group.name}".`);
            await fetchAll();
        } catch (err) {
            showBanner('error', err?.response?.data?.message || 'Could not delete access group.');
        }
    };

    return (
        <div className="max-w-6xl pb-12 space-y-5">
            {/* Banner Notification */}
            {banner && (
                <div
                    role="status"
                    className={`rounded-xl px-4 py-3 text-xs font-medium flex items-center justify-between border ${
                        banner.type === 'error'
                            ? 'bg-[#FCE4E1] border-[#F5B7B1] text-[#922B21]'
                            : 'bg-[#DCFCE7] border-[#BBF7D0] text-[#166534]'
                    }`}
                >
                    <span>{banner.text}</span>
                    <button
                        type="button"
                        onClick={() => setBanner(null)}
                        className="ml-4 font-bold opacity-70 hover:opacity-100 cursor-pointer"
                        aria-label="Dismiss notification"
                    >
                        ×
                    </button>
                </div>
            )}

            {/* Top Header & Sub-tabs */}
            <div className="bg-white border border-[#e5e2db] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h2 className="text-lg font-semibold text-[#24140B] tracking-tight">Staff & Access</h2>
                    <p className="text-xs text-[#24140B]/60 mt-0.5">
                        Manage team accounts, assign roles, and control which tools each group can use.
                    </p>
                </div>
                <div className="inline-flex bg-[#FAF9F6] border border-[#e5e2db] rounded-xl p-1 self-start sm:self-auto">
                    <button
                        type="button"
                        onClick={() => setActiveSubTab('staff')}
                        className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            activeSubTab === 'staff'
                                ? 'bg-[#24140B] text-white shadow-xs'
                                : 'text-[#24140B]/70 hover:text-[#24140B]'
                        }`}
                    >
                        Staff Members
                        <span className="ml-1.5 opacity-75">({staffList.length})</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveSubTab('groups')}
                        className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            activeSubTab === 'groups'
                                ? 'bg-[#24140B] text-white shadow-xs'
                                : 'text-[#24140B]/70 hover:text-[#24140B]'
                        }`}
                    >
                        Access Groups
                        <span className="ml-1.5 opacity-75">({groups.length})</span>
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="bg-white border border-[#e5e2db] rounded-2xl p-10 text-center text-sm text-[#24140B]/60">
                    Loading team & access settings…
                </div>
            ) : activeSubTab === 'staff' ? (
                /* STAFF MEMBERS TAB */
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <p className="text-xs text-[#24140B]/65">
                            {staffList.length} team {staffList.length === 1 ? 'account' : 'accounts'} registered
                        </p>
                        {canManage && (
                            <button
                                type="button"
                                onClick={openCreateStaff}
                                className="px-4 py-2 rounded-xl bg-[#C88A04] hover:bg-[#B07A03] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                            >
                                + Add Staff
                            </button>
                        )}
                    </div>

                    <div className="bg-white border border-[#e5e2db] rounded-2xl overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-[#FAF9F6] border-b border-[#e5e2db] text-[11px] font-semibold text-[#24140B]/60 uppercase tracking-wider">
                                        <th className="py-3 px-4">Name & Email</th>
                                        <th className="py-3 px-4">Role</th>
                                        <th className="py-3 px-4">Assigned Groups</th>
                                        <th className="py-3 px-4">Status</th>
                                        {canManage && <th className="py-3 px-4 text-right">Actions</th>}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#e5e2db]/70 text-xs">
                                    {staffList.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={canManage ? 5 : 4}
                                                className="py-10 text-center text-[#24140B]/55"
                                            >
                                                No staff members found yet. Click <strong>+ Add Staff</strong> to invite your team.
                                            </td>
                                        </tr>
                                    ) : (
                                        staffList.map((member) => {
                                            const isSuper = member.role === 'superadmin';
                                            const isActive =
                                                member.isActive !== false &&
                                                member.is_active !== false &&
                                                member.status !== 'disabled';
                                            const displayName = member.fullName || member.full_name || 'Unnamed Staff';
                                            const assignedGroups = Array.isArray(member.groups) ? member.groups : [];

                                            return (
                                                <tr key={member.id} className="hover:bg-[#FAF9F6]/60 transition-colors">
                                                    <td className="py-3.5 px-4">
                                                        <div className="font-semibold text-[#24140B]">{displayName}</div>
                                                        <div className="text-[11px] text-[#24140B]/60">{member.email}</div>
                                                    </td>
                                                    <td className="py-3.5 px-4">
                                                        <span
                                                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                                                ROLE_BADGE_CLASSES[member.role] || ROLE_BADGE_CLASSES.staff
                                                            }`}
                                                        >
                                                            {ROLE_LABELS[member.role] || member.role}
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5 px-4">
                                                        {member.role === 'admin' || isSuper ? (
                                                            <span className="text-[11px] text-[#24140B]/55 italic">
                                                                Full access
                                                            </span>
                                                        ) : assignedGroups.length === 0 ? (
                                                            <span className="text-[11px] text-[#24140B]/45">
                                                                No groups assigned
                                                            </span>
                                                        ) : (
                                                            <div className="flex flex-wrap gap-1.5">
                                                                {assignedGroups.map((grp, idx) => {
                                                                    const label = typeof grp === 'object' ? grp.name : grp;
                                                                    const key = typeof grp === 'object' ? grp.id : `${member.id}-${grp}`;
                                                                    const color = GROUP_PILL_COLORS[idx % GROUP_PILL_COLORS.length];
                                                                    return (
                                                                        <span
                                                                            key={key}
                                                                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${color}`}
                                                                        >
                                                                            {label}
                                                                        </span>
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="py-3.5 px-4">
                                                        <span
                                                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                                                isActive
                                                                    ? 'bg-[#DCFCE7] text-[#166534]'
                                                                    : 'bg-[#F3F4F6] text-[#6B7280]'
                                                            }`}
                                                        >
                                                            <span
                                                                className={`w-1.5 h-1.5 rounded-full ${
                                                                    isActive ? 'bg-[#16A34A]' : 'bg-[#9CA3AF]'
                                                                }`}
                                                            />
                                                            {isActive ? 'Active' : 'Disabled'}
                                                        </span>
                                                    </td>
                                                    {canManage && (
                                                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                                            {isSuper ? (
                                                                <span className="text-[11px] text-[#24140B]/45 italic">
                                                                    Protected
                                                                </span>
                                                            ) : (
                                                                <div className="inline-flex items-center gap-1.5">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openEditStaff(member)}
                                                                        className="px-2.5 py-1 rounded-lg border border-[#e5e2db] text-[#24140B] hover:bg-[#FAF9F6] font-medium cursor-pointer"
                                                                    >
                                                                        Edit
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleToggleStaffActive(member)}
                                                                        className="px-2.5 py-1 rounded-lg border border-[#e5e2db] text-[#24140B]/80 hover:bg-[#FAF9F6] font-medium cursor-pointer"
                                                                    >
                                                                        {isActive ? 'Disable' : 'Enable'}
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleDeleteStaff(member)}
                                                                        className="px-2.5 py-1 rounded-lg border border-[#F5B7B1] text-[#922B21] hover:bg-[#FCE4E1] font-medium cursor-pointer"
                                                                    >
                                                                        Delete
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </td>
                                                    )}
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            ) : (
                /* ACCESS GROUPS TAB */
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <p className="text-xs text-[#24140B]/65">
                            Group staff by job function so everyone sees only the tools they need.
                        </p>
                        {canManage && (
                            <button
                                type="button"
                                onClick={openCreateGroup}
                                className="px-4 py-2 rounded-xl bg-[#C88A04] hover:bg-[#B07A03] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                            >
                                + Create Group
                            </button>
                        )}
                    </div>

                    {groups.length === 0 ? (
                        <div className="bg-white border border-[#e5e2db] rounded-2xl p-10 text-center text-sm text-[#24140B]/55">
                            No access groups created yet. Click <strong>+ Create Group</strong> to define a role like
                            &ldquo;Cashier&rdquo; or &ldquo;Kitchen Lead&rdquo;.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {groups.map((group) => {
                                const memberCount =
                                    group.memberCount ?? group.member_count ?? group.members?.length ?? 0;
                                const permCount = Array.isArray(group.permissions) ? group.permissions.length : 0;

                                return (
                                    <div
                                        key={group.id}
                                        className="bg-white border border-[#e5e2db] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#C88A04]/50 transition-colors"
                                    >
                                        <div className="space-y-2">
                                            <div className="flex items-start justify-between gap-2">
                                                <h3 className="text-sm font-semibold text-[#24140B]">{group.name}</h3>
                                                <span className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FAF9F6] border border-[#e5e2db] text-[#24140B]/70">
                                                    {memberCount} {memberCount === 1 ? 'member' : 'members'}
                                                </span>
                                            </div>
                                            <p className="text-xs text-[#24140B]/60 leading-relaxed min-h-[32px]">
                                                {group.description || 'Custom permission set for assigned staff.'}
                                            </p>
                                            <div>
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]">
                                                    {permCount} {permCount === 1 ? 'permission' : 'permissions'}
                                                </span>
                                            </div>
                                        </div>

                                        {canManage && (
                                            <div className="pt-3 border-t border-[#e5e2db]/70 flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditGroup(group)}
                                                    className="flex-1 py-1.5 px-3 rounded-lg bg-[#FAF9F6] hover:bg-[#e5e2db]/60 border border-[#e5e2db] text-xs font-semibold text-[#24140B] transition-colors cursor-pointer"
                                                >
                                                    Edit Permissions
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteGroup(group)}
                                                    className="py-1.5 px-3 rounded-lg border border-[#F5B7B1] text-xs font-medium text-[#922B21] hover:bg-[#FCE4E1] transition-colors cursor-pointer"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* ADD / EDIT STAFF MODAL */}
            {staffModalOpen && (
                <div className="fixed inset-0 z-50 bg-[#24140B]/40 backdrop-blur-[1px] flex items-center justify-center p-4">
                    <div className="bg-white border border-[#e5e2db] rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
                        <div className="px-6 py-4 border-b border-[#e5e2db] flex items-center justify-between bg-[#FAF9F6]">
                            <div>
                                <h3 className="text-base font-semibold text-[#24140B]">
                                    {editingStaff ? 'Edit Staff Account' : 'Add Staff Member'}
                                </h3>
                                <p className="text-[11px] text-[#24140B]/60">
                                    {editingStaff
                                        ? 'Update account details and assigned access groups.'
                                        : 'Create a sign-in account for a team member.'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setStaffModalOpen(false)}
                                className="w-8 h-8 rounded-lg hover:bg-[#e5e2db]/60 text-[#24140B]/70 flex items-center justify-center text-lg cursor-pointer"
                                aria-label="Close modal"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleSaveStaff} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[#24140B] mb-1">Full Name</label>
                                    <input
                                        type="text"
                                        required
                                        value={staffForm.fullName}
                                        onChange={(e) => setStaffForm((p) => ({ ...p, fullName: e.target.value }))}
                                        placeholder="e.g. Aina Rahman"
                                        className="w-full px-3 py-2 rounded-xl border border-[#e5e2db] bg-[#FAF9F6] text-xs text-[#24140B] focus:outline-none focus:border-[#C88A04]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[#24140B] mb-1">
                                        Email Address
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        value={staffForm.email}
                                        onChange={(e) => setStaffForm((p) => ({ ...p, email: e.target.value }))}
                                        placeholder="aina@maleqcuisine.com"
                                        className="w-full px-3 py-2 rounded-xl border border-[#e5e2db] bg-[#FAF9F6] text-xs text-[#24140B] focus:outline-none focus:border-[#C88A04]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#24140B] mb-1">
                                    {editingStaff ? 'New Password (optional)' : 'Password'}
                                </label>
                                <input
                                    type="password"
                                    required={!editingStaff}
                                    value={staffForm.password}
                                    onChange={(e) => setStaffForm((p) => ({ ...p, password: e.target.value }))}
                                    placeholder={editingStaff ? 'Leave blank to keep current password' : 'Set a secure password'}
                                    className="w-full px-3 py-2 rounded-xl border border-[#e5e2db] bg-[#FAF9F6] text-xs text-[#24140B] focus:outline-none focus:border-[#C88A04]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#24140B] mb-1.5">Account Type</label>
                                <div className="grid grid-cols-2 gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => setStaffForm((p) => ({ ...p, role: 'staff' }))}
                                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                                            staffForm.role === 'staff'
                                                ? 'border-[#C88A04] bg-[#FEF3C7]/40'
                                                : 'border-[#e5e2db] bg-white hover:bg-[#FAF9F6]'
                                        }`}
                                    >
                                        <div className="text-xs font-semibold text-[#24140B]">Staff</div>
                                        <div className="text-[11px] text-[#24140B]/60">Group permissions only</div>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setStaffForm((p) => ({ ...p, role: 'admin' }))}
                                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                                            staffForm.role === 'admin'
                                                ? 'border-[#C88A04] bg-[#FEF3C7]/40'
                                                : 'border-[#e5e2db] bg-white hover:bg-[#FAF9F6]'
                                        }`}
                                    >
                                        <div className="text-xs font-semibold text-[#24140B]">Full Admin</div>
                                        <div className="text-[11px] text-[#24140B]/60">Unrestricted dashboard access</div>
                                    </button>
                                </div>
                            </div>

                            {staffForm.role === 'staff' && (
                                <div>
                                    <label className="block text-xs font-semibold text-[#24140B] mb-1.5">
                                        Assign Access Groups
                                    </label>
                                    {groups.length === 0 ? (
                                        <p className="text-xs text-[#24140B]/55 bg-[#FAF9F6] border border-[#e5e2db] rounded-xl p-3">
                                            No groups yet. Switch to the Access Groups tab to create one first.
                                        </p>
                                    ) : (
                                        <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                                            {groups.map((grp) => {
                                                const checked = staffForm.groupIds.includes(grp.id);
                                                return (
                                                    <label
                                                        key={grp.id}
                                                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                                                            checked
                                                                ? 'border-[#C88A04] bg-[#FEF3C7]/30'
                                                                : 'border-[#e5e2db] bg-white hover:bg-[#FAF9F6]'
                                                        }`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={checked}
                                                            onChange={() => toggleStaffGroup(grp.id)}
                                                            className="mt-0.5 accent-[#C88A04]"
                                                        />
                                                        <div className="min-w-0">
                                                            <div className="text-xs font-semibold text-[#24140B]">
                                                                {grp.name}
                                                            </div>
                                                            {grp.description && (
                                                                <div className="text-[11px] text-[#24140B]/60">
                                                                    {grp.description}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}

                            <label className="flex items-center justify-between p-3 rounded-xl bg-[#FAF9F6] border border-[#e5e2db] cursor-pointer">
                                <div>
                                    <div className="text-xs font-semibold text-[#24140B]">Account Active</div>
                                    <div className="text-[11px] text-[#24140B]/60">
                                        Allow this person to sign in to the dashboard
                                    </div>
                                </div>
                                <input
                                    type="checkbox"
                                    checked={staffForm.isActive}
                                    onChange={(e) => setStaffForm((p) => ({ ...p, isActive: e.target.checked }))}
                                    className="w-4 h-4 accent-[#C88A04]"
                                />
                            </label>

                            <div className="pt-2 flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setStaffModalOpen(false)}
                                    className="px-4 py-2 rounded-xl border border-[#e5e2db] text-xs font-medium text-[#24140B] hover:bg-[#FAF9F6] cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-5 py-2 rounded-xl bg-[#C88A04] hover:bg-[#B07A03] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                                >
                                    {saving ? 'Saving…' : editingStaff ? 'Save Changes' : 'Create Account'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* CREATE / EDIT GROUP MODAL */}
            {groupModalOpen && (
                <div className="fixed inset-0 z-50 bg-[#24140B]/40 backdrop-blur-[1px] flex items-center justify-center p-4">
                    <div className="bg-white border border-[#e5e2db] rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden">
                        <div className="px-6 py-4 border-b border-[#e5e2db] flex items-center justify-between bg-[#FAF9F6]">
                            <div>
                                <h3 className="text-base font-semibold text-[#24140B]">
                                    {editingGroup ? `Edit "${editingGroup.name}"` : 'Create Access Group'}
                                </h3>
                                <p className="text-[11px] text-[#24140B]/60">
                                    Choose what staff in this group can view and manage.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setGroupModalOpen(false)}
                                className="w-8 h-8 rounded-lg hover:bg-[#e5e2db]/60 text-[#24140B]/70 flex items-center justify-center text-lg cursor-pointer"
                                aria-label="Close modal"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleSaveGroup} className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[#24140B] mb-1">Group Name</label>
                                    <input
                                        type="text"
                                        required
                                        value={groupForm.name}
                                        onChange={(e) => setGroupForm((p) => ({ ...p, name: e.target.value }))}
                                        placeholder="e.g. Counter Cashiers"
                                        className="w-full px-3 py-2 rounded-xl border border-[#e5e2db] bg-[#FAF9F6] text-xs text-[#24140B] focus:outline-none focus:border-[#C88A04]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[#24140B] mb-1">Description</label>
                                    <input
                                        type="text"
                                        value={groupForm.description}
                                        onChange={(e) => setGroupForm((p) => ({ ...p, description: e.target.value }))}
                                        placeholder="Short summary of this role"
                                        className="w-full px-3 py-2 rounded-xl border border-[#e5e2db] bg-[#FAF9F6] text-xs text-[#24140B] focus:outline-none focus:border-[#C88A04]"
                                    />
                                </div>
                            </div>

                            {/* Permission Matrix */}
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-semibold text-[#24140B]">Permissions Matrix</h4>
                                    <span className="text-[11px] font-medium text-[#24140B]/60">
                                        {groupForm.permissions.length} selected
                                    </span>
                                </div>

                                {groupedPermissions.length === 0 ? (
                                    <p className="text-xs text-[#24140B]/55 bg-[#FAF9F6] border border-[#e5e2db] rounded-xl p-4">
                                        No permission options were loaded from the server.
                                    </p>
                                ) : (
                                    groupedPermissions.map(({ section, items }) => (
                                        <div
                                            key={section}
                                            className="border border-[#e5e2db] rounded-xl overflow-hidden"
                                        >
                                            <div className="px-4 py-2.5 bg-[#FAF9F6] border-b border-[#e5e2db] flex items-center justify-between">
                                                <span className="text-xs font-semibold text-[#24140B]">{section}</span>
                                                <div className="flex items-center gap-2 text-[11px]">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSectionPermissions(items, true)}
                                                        className="font-semibold text-[#C88A04] hover:underline cursor-pointer"
                                                    >
                                                        Select All
                                                    </button>
                                                    <span className="text-[#24140B]/25">|</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => setSectionPermissions(items, false)}
                                                        className="font-medium text-[#24140B]/60 hover:text-[#24140B] cursor-pointer"
                                                    >
                                                        Clear
                                                    </button>
                                                </div>
                                            </div>
                                            <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                {items.map((perm) => {
                                                    const key = getPermissionKey(perm);
                                                    const label = getPermissionLabel(perm);
                                                    const checked = groupForm.permissions.includes(key);
                                                    return (
                                                        <label
                                                            key={key}
                                                            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                                                                checked
                                                                    ? 'border-[#C88A04]/70 bg-[#FEF3C7]/35 text-[#24140B] font-medium'
                                                                    : 'border-[#e5e2db]/80 bg-white text-[#24140B]/80 hover:bg-[#FAF9F6]'
                                                            }`}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={checked}
                                                                onChange={() => toggleGroupPermission(key)}
                                                                className="accent-[#C88A04]"
                                                            />
                                                            <span className="truncate">{label}</span>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#e5e2db]">
                                <button
                                    type="button"
                                    onClick={() => setGroupModalOpen(false)}
                                    className="px-4 py-2 rounded-xl border border-[#e5e2db] text-xs font-medium text-[#24140B] hover:bg-[#FAF9F6] cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-5 py-2 rounded-xl bg-[#C88A04] hover:bg-[#B07A03] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                                >
                                    {saving ? 'Saving…' : editingGroup ? 'Save Permissions' : 'Create Group'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
