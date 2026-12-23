const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { requirePermission } = require('../middleware/authMiddleware');
const dashboardConfigController = require('../controllers/dashboardConfigController');

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, '../public/uploads'));
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'dashboard-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif|webp/;
        const ext = path.extname(file.originalname).toLowerCase();
        if (allowedTypes.test(ext)) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'), false);
        }
    },
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB max
});

// ==================== PUBLIC ENDPOINTS ====================

// Get complete dashboard configuration (for customers)
router.get('/config', dashboardConfigController.getDashboardConfig);

// ==================== ADMIN ENDPOINTS (Protected) ====================

router.put('/landing', requirePermission('designer:manage'), dashboardConfigController.updateLandingContent);
router.post('/upload', requirePermission('designer:manage'), upload.single('image'), dashboardConfigController.uploadCanvasAsset);

// Slideshow Images
router.get('/slideshow', requirePermission('designer:view', 'designer:manage'), dashboardConfigController.getSlideshowImages);
router.get('/slideshow-mode', requirePermission('designer:view', 'designer:manage'), dashboardConfigController.getSlideshowMode);
router.put('/slideshow-mode', requirePermission('designer:manage'), dashboardConfigController.updateSlideshowMode);
router.post('/slideshow', requirePermission('designer:manage'), upload.single('image'), dashboardConfigController.addSlideshowImage);
router.put('/slideshow/:id', requirePermission('designer:manage'), dashboardConfigController.updateSlideshowImage);
router.delete('/slideshow/:id', requirePermission('designer:manage'), dashboardConfigController.deleteSlideshowImage);

// Featured Items
router.get('/featured', requirePermission('designer:view', 'designer:manage'), dashboardConfigController.getFeaturedItems);
router.post('/featured', requirePermission('designer:manage'), dashboardConfigController.addFeaturedItem);
router.put('/featured/:id', requirePermission('designer:manage'), dashboardConfigController.updateFeaturedItem);
router.delete('/featured/:id', requirePermission('designer:manage'), dashboardConfigController.removeFeaturedItem);

// Company Story
router.get('/story', requirePermission('designer:view', 'designer:manage'), dashboardConfigController.getCompanyStory);
router.put('/story', requirePermission('designer:manage'), upload.single('image'), dashboardConfigController.updateCompanyStory);

module.exports = router;
