const PERMISSION_CATALOG = [
    {
        group: 'Operations',
        permissions: [
            { key: 'pos:view', label: 'View POS', description: 'Access the point-of-sale terminal' },
            { key: 'pos:operate', label: 'Operate POS', description: 'Create, modify, and settle POS orders' },
            { key: 'pos:discount', label: 'Apply Discounts', description: 'Apply discounts on POS orders' },
            { key: 'orders:view', label: 'View Orders', description: 'View incoming and past orders' },
            { key: 'orders:manage', label: 'Manage Orders', description: 'Update order statuses and delete orders' },
            { key: 'tables:view', label: 'View Tables', description: 'View dining floor and table status' },
            { key: 'tables:manage', label: 'Manage Tables', description: 'Create, edit, and delete POS tables' }
        ]
    },
    {
        group: 'Storefront & Menu',
        permissions: [
            { key: 'menu:view', label: 'View Menu', description: 'View menu items and categories' },
            { key: 'menu:manage', label: 'Manage Menu', description: 'Create, edit, and delete menu items and categories' },
            { key: 'designer:view', label: 'View Storefront Designer', description: 'View landing page, slideshow, featured items, and story' },
            { key: 'designer:manage', label: 'Manage Storefront Designer', description: 'Edit landing page, slideshow, featured items, and story' },
            { key: 'sessions:view', label: 'View Delivery Sessions', description: 'View delivery sessions and templates' },
            { key: 'sessions:manage', label: 'Manage Delivery Sessions', description: 'Create, update, toggle, and reset delivery sessions' }
        ]
    },
    {
        group: 'Finance & Team',
        permissions: [
            { key: 'analytics:view', label: 'View Analytics', description: 'View sales analytics and expenses' },
            { key: 'expenses:manage', label: 'Manage Expenses', description: 'Create and delete operating expenses' },
            { key: 'payment:view', label: 'View Payments', description: 'View payment logs and pending verifications' },
            { key: 'payment:verify', label: 'Verify Payments', description: 'Approve/reject receipts and reconcile Billplz payments' },
            { key: 'payment:settings', label: 'Payment Settings', description: 'Update QR code and payment configuration' },
            { key: 'branches:view', label: 'View Branches', description: 'View restaurant branches' },
            { key: 'branches:manage', label: 'Manage Branches', description: 'Create, edit, and delete branches' },
            { key: 'iam:view', label: 'View Team & Roles', description: 'View staff accounts, groups, and permissions' },
            { key: 'iam:manage', label: 'Manage Team & Roles', description: 'Create, update, and delete staff accounts and permission groups' }
        ]
    }
];

const ALL_PERMISSION_KEYS = new Set(
    PERMISSION_CATALOG.flatMap((group) => group.permissions.map((p) => p.key))
);

const DEFAULT_GROUPS = [
    {
        name: 'Cashier / POS',
        description: 'Operate the POS terminal, view orders, and manage tables',
        permissions: ['pos:view', 'pos:operate', 'orders:view', 'tables:view', 'tables:manage']
    },
    {
        name: 'Kitchen Staff',
        description: 'View and update kitchen order statuses',
        permissions: ['orders:view', 'orders:manage']
    },
    {
        name: 'Store Manager',
        description: 'Full store access except IAM management and payment settings',
        permissions: [...ALL_PERMISSION_KEYS].filter((key) => key !== 'iam:manage' && key !== 'payment:settings')
    }
];

function sanitizePermissions(list) {
    if (!Array.isArray(list)) return [];
    const unique = new Set();
    for (const item of list) {
        if (typeof item === 'string' && ALL_PERMISSION_KEYS.has(item)) {
            unique.add(item);
        }
    }
    return [...unique];
}

module.exports = {
    PERMISSION_CATALOG,
    ALL_PERMISSION_KEYS,
    DEFAULT_GROUPS,
    sanitizePermissions
};
