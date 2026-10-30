const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: './keyes.env' });
const db = require('./config/db');
const deliverySessions = require('./utils/deliverySessions');

const app = express();
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173').split(',').map(value => value.trim());
app.use(cors({ origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)) }));
app.use((req, res, next) => { res.set('X-Content-Type-Options', 'nosniff'); res.set('Referrer-Policy', 'no-referrer'); next(); });
app.use(express.json()); // parses application/json

// Serve static files for uploads
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// Routes
const authRoutes = require('./routes/authRoutes');
const superadminRoutes = require('./routes/superadminRoutes');
const adminRoutes = require('./routes/adminRoutes');
const orderRoutes = require('./routes/orderRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const paymentController = require('./controllers/paymentController');

app.use('/api/auth', authRoutes);
app.use('/api/superadmin', superadminRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/payment', paymentRoutes);

const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        if (typeof db.ensureDashboardTables === 'function') {
            await db.ensureDashboardTables();
        }

        if (typeof db.ensureOrderTables === 'function') {
            await db.ensureOrderTables();
        }

        await paymentController.migrateReceipts();
        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}.`);
            // Run cleanup once on startup and then every 24 hours
            paymentController.cleanupOldReceipts();
            deliverySessions.cleanupOldDeliverySessions(db).catch(err => console.error('Failed to cleanup delivery sessions', err));
            setInterval(() => {
                paymentController.cleanupOldReceipts();
                deliverySessions.cleanupOldDeliverySessions(db).catch(err => console.error('Failed to cleanup delivery sessions', err));
            }, 24 * 60 * 60 * 1000);
        });
    } catch (error) {
        console.error('Failed to initialize dashboard tables:', error);
        process.exit(1);
    }
}

startServer();