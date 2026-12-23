const db = require('../config/db');

// ==================== SLIDESHOW MANAGEMENT ====================

exports.getSlideshowImages = async (req, res) => {
    try {
        const [images] = await db.query(
            'SELECT * FROM dashboard_slideshow_images WHERE is_active = TRUE ORDER BY position ASC'
        );
        res.json({ images });
    } catch (error) {
        // Table doesn't exist yet - return empty array gracefully
        if (error.code === 'ER_NO_SUCH_TABLE') {
            return res.json({ images: [] });
        }
        console.error('Error fetching slideshow images:', error);
        res.status(500).json({ message: 'Failed to fetch slideshow images' });
    }
};

exports.addSlideshowImage = async (req, res) => {
    try {
        const { alt_text, position } = req.body;
        let image_url;

        // Handle file upload
        if (req.file) {
            image_url = `/uploads/${req.file.filename}`;
        } else if (req.body.image_url) {
            image_url = req.body.image_url;
        } else {
            return res.status(400).json({ message: 'image or image_url is required' });
        }

        const [result] = await db.query(
            'INSERT INTO dashboard_slideshow_images (image_url, alt_text, position) VALUES (?, ?, ?)',
            [image_url, alt_text || '', position || 0]
        );

        res.status(201).json({
            message: 'Slideshow image added successfully',
            image: { id: result.insertId, image_url, alt_text, position }
        });
    } catch (error) {
        console.error('Error adding slideshow image:', error);
        res.status(500).json({ message: 'Failed to add slideshow image' });
    }
};

exports.updateSlideshowImage = async (req, res) => {
    try {
        const { id } = req.params;
        const { image_url, alt_text, position, is_active } = req.body;

        const updates = [];
        const values = [];

        if (image_url !== undefined) {
            updates.push('image_url = ?');
            values.push(image_url);
        }
        if (alt_text !== undefined) {
            updates.push('alt_text = ?');
            values.push(alt_text);
        }
        if (position !== undefined) {
            updates.push('position = ?');
            values.push(position);
        }
        if (is_active !== undefined) {
            updates.push('is_active = ?');
            values.push(is_active);
        }

        if (updates.length === 0) {
            return res.status(400).json({ message: 'No fields to update' });
        }

        values.push(id);
        const query = `UPDATE dashboard_slideshow_images SET ${updates.join(', ')} WHERE id = ?`;
        await db.query(query, values);

        res.json({ message: 'Slideshow image updated successfully' });
    } catch (error) {
        console.error('Error updating slideshow image:', error);
        res.status(500).json({ message: 'Failed to update slideshow image' });
    }
};

exports.deleteSlideshowImage = async (req, res) => {
    try {
        const { id } = req.params;
        await db.query('DELETE FROM dashboard_slideshow_images WHERE id = ?', [id]);
        res.json({ message: 'Slideshow image deleted successfully' });
    } catch (error) {
        console.error('Error deleting slideshow image:', error);
        res.status(500).json({ message: 'Failed to delete slideshow image' });
    }
};

exports.getSlideshowMode = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT slideshow_image_mode FROM dashboard_settings WHERE id = 1 LIMIT 1');
        res.json({ mode: rows[0]?.slideshow_image_mode || 'fill' });
    } catch (error) {
        if (error.code === 'ER_NO_SUCH_TABLE') {
            return res.json({ mode: 'fill' });
        }
        console.error('Error fetching slideshow mode:', error);
        res.status(500).json({ message: 'Failed to fetch slideshow mode' });
    }
};

exports.updateSlideshowMode = async (req, res) => {
    try {
        const { mode } = req.body;
        if (!mode || !['fit', 'fill'].includes(mode)) {
            return res.status(400).json({ message: "mode must be either 'fit' or 'fill'" });
        }

        await db.query(
            `INSERT INTO dashboard_settings (id, slideshow_image_mode)
             VALUES (1, ?)
             ON DUPLICATE KEY UPDATE slideshow_image_mode = VALUES(slideshow_image_mode)`,
            [mode]
        );

        res.json({ message: 'Slideshow mode updated successfully', mode });
    } catch (error) {
        console.error('Error updating slideshow mode:', error);
        res.status(500).json({ message: 'Failed to update slideshow mode' });
    }
};

// ==================== FEATURED ITEMS MANAGEMENT ====================

exports.getFeaturedItems = async (req, res) => {
    try {
        const [items] = await db.query(`
            SELECT 
                dfi.id,
                dfi.menu_item_id,
                dfi.position,
                dfi.is_active,
                mi.name,
                mi.description,
                mi.price,
                mi.category,
                mi.image_url
            FROM dashboard_featured_items dfi
            JOIN menu_items mi ON dfi.menu_item_id = mi.id
            WHERE dfi.is_active = TRUE
            ORDER BY dfi.position ASC
        `);
        res.json({ items });
    } catch (error) {
        // Table doesn't exist yet - return empty array gracefully
        if (error.code === 'ER_NO_SUCH_TABLE') {
            return res.json({ items: [] });
        }
        console.error('Error fetching featured items:', error);
        res.status(500).json({ message: 'Failed to fetch featured items' });
    }
};

exports.addFeaturedItem = async (req, res) => {
    try {
        const { menu_item_id, position } = req.body;

        if (!menu_item_id) {
            return res.status(400).json({ message: 'menu_item_id is required' });
        }

        // Check if item already exists in featured items
        const [existing] = await db.query(
            'SELECT id FROM dashboard_featured_items WHERE menu_item_id = ?',
            [menu_item_id]
        );

        if (existing.length > 0) {
            return res.status(400).json({ message: 'This menu item is already featured' });
        }

        // Check if we already have 5 featured items
        const [count] = await db.query('SELECT COUNT(*) as count FROM dashboard_featured_items WHERE is_active = TRUE');
        if (count[0].count >= 5) {
            return res.status(400).json({ message: 'Maximum 5 featured items allowed' });
        }

        const [result] = await db.query(
            'INSERT INTO dashboard_featured_items (menu_item_id, position) VALUES (?, ?)',
            [menu_item_id, position || count[0].count]
        );

        res.status(201).json({
            message: 'Featured item added successfully',
            id: result.insertId
        });
    } catch (error) {
        console.error('Error adding featured item:', error);
        res.status(500).json({ message: 'Failed to add featured item' });
    }
};

exports.updateFeaturedItem = async (req, res) => {
    try {
        const { id } = req.params;
        const { position, is_active } = req.body;

        const updates = [];
        const values = [];

        if (position !== undefined) {
            updates.push('position = ?');
            values.push(position);
        }
        if (is_active !== undefined) {
            updates.push('is_active = ?');
            values.push(is_active);
        }

        if (updates.length === 0) {
            return res.status(400).json({ message: 'No fields to update' });
        }

        values.push(id);
        const query = `UPDATE dashboard_featured_items SET ${updates.join(', ')} WHERE id = ?`;
        await db.query(query, values);

        res.json({ message: 'Featured item updated successfully' });
    } catch (error) {
        console.error('Error updating featured item:', error);
        res.status(500).json({ message: 'Failed to update featured item' });
    }
};

exports.removeFeaturedItem = async (req, res) => {
    try {
        const { id } = req.params;
        await db.query('DELETE FROM dashboard_featured_items WHERE id = ?', [id]);
        res.json({ message: 'Featured item removed successfully' });
    } catch (error) {
        console.error('Error removing featured item:', error);
        res.status(500).json({ message: 'Failed to remove featured item' });
    }
};

// ==================== COMPANY STORY MANAGEMENT ====================

exports.getCompanyStory = async (req, res) => {
    try {
        const isFull = req.query.type === 'full';
        if (isFull) {
            const [stories] = await db.query('SELECT * FROM dashboard_company_story WHERE id > 1 AND is_active = TRUE ORDER BY id ASC');
            res.json({ story: stories });
        } else {
            const [story] = await db.query('SELECT * FROM dashboard_company_story WHERE id = 1 AND is_active = TRUE LIMIT 1');
            res.json({ story: story[0] || null });
        }
    } catch (error) {
        // Table doesn't exist yet - return null gracefully
        if (error.code === 'ER_NO_SUCH_TABLE') {
            return res.json({ story: null });
        }
        console.error('Error fetching company story:', error);
        res.status(500).json({ message: 'Failed to fetch company story' });
    }
};

exports.updateCompanyStory = async (req, res) => {
    try {
        const { id, title, description, type, action, layout, eyebrow, text_alignment, image_position, overlay } = req.body;
        const choices = { layout: ['background', 'side', 'side_right', 'card', 'quote'], text_alignment: ['left', 'center', 'right'], image_position: ['left', 'center', 'right'], overlay: ['dark', 'soft'] };
        for (const [key, allowed] of Object.entries(choices)) {
            if (req.body[key] !== undefined && !allowed.includes(req.body[key])) return res.status(400).json({ message: `Invalid ${key}` });
        }
        if (eyebrow !== undefined && (typeof eyebrow !== 'string' || eyebrow.length > 100)) return res.status(400).json({ message: 'Invalid eyebrow' });
        let image_url;

        // Handle delete action (injected via PUT to avoid needing new routes)
        if (action === 'delete' && id) {
            if (id == 1) return res.status(400).json({ message: 'Cannot delete home story' });
            await db.query('DELETE FROM dashboard_company_story WHERE id = ?', [id]);
            return res.json({ message: 'Story section deleted successfully' });
        }

        // Handle file upload
        if (req.file) {
            image_url = `/uploads/${req.file.filename}`;
        } else if (req.body.image_url) {
            image_url = req.body.image_url;
        }

        const isFull = type === 'full' || req.query.type === 'full';

        if (isFull) {
            if (id && Number(id) <= 1) return res.status(400).json({ message: 'Invalid story section' });
            if (id) {
                // Update existing full story section
            const updates = [];
            const values = [];

            if (title !== undefined && title) {
                updates.push('title = ?');
                values.push(title);
            }
            if (description !== undefined && description) {
                updates.push('description = ?');
                values.push(description);
            }
            if (image_url !== undefined) {
                updates.push('image_url = ?');
                values.push(image_url);
            }
            if (layout !== undefined && layout) {
                updates.push('layout = ?');
                values.push(layout);
            }

            for (const [key, value] of Object.entries({ eyebrow, text_alignment, image_position, overlay })) { if (value !== undefined) { updates.push(`${key} = ?`); values.push(value); } }
            if (updates.length === 0) {
                return res.status(400).json({ message: 'No fields to update' });
            }

                values.push(id);
            const query = `UPDATE dashboard_company_story SET ${updates.join(', ')} WHERE id = ?`;
            await db.query(query, values);

            res.json({ message: 'Company story updated successfully' });
        } else {
                // Reserve the home story ID before allocating full story sections.
            await db.query("INSERT IGNORE INTO dashboard_company_story (id, title, description, layout, is_active) VALUES (1, 'Our Story', '', 'background', TRUE)");
            const [result] = await db.query(
                    'INSERT INTO dashboard_company_story (title, description, image_url, layout, eyebrow, text_alignment, image_position, overlay, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE)',
                    [title || 'Our Story', description || '', image_url || '', layout || 'background', eyebrow || '', text_alignment || 'center', image_position || 'center', overlay || 'dark']
            );

            res.status(201).json({
                message: 'Company story created successfully',
                id: result.insertId
            });
        }
        } else {
            // Update Home story (id = 1)
            const [existing] = await db.query('SELECT id FROM dashboard_company_story WHERE id = 1');
            if (existing.length > 0) {
                const updates = [];
                const values = [];
                if (title !== undefined) { updates.push('title = ?'); values.push(title); }
                if (description !== undefined) { updates.push('description = ?'); values.push(description); }
                if (image_url !== undefined) { updates.push('image_url = ?'); values.push(image_url); }
                if (layout !== undefined) { updates.push('layout = ?'); values.push(layout); }
                if (updates.length > 0) {
                    values.push(1);
                    await db.query(`UPDATE dashboard_company_story SET ${updates.join(', ')} WHERE id = ?`, values);
                }
                res.json({ message: 'Home story updated successfully' });
            } else {
                await db.query(
                    'INSERT INTO dashboard_company_story (id, title, description, image_url, layout, is_active) VALUES (1, ?, ?, ?, ?, TRUE)',
                    [title || 'Our Story', description || '', image_url || '', layout || 'background']
                );
                res.status(201).json({ message: 'Home story created successfully' });
            }
        }
    } catch (error) {
        console.error('Error updating company story:', error);
        res.status(500).json({ message: 'Failed to update company story' });
    }
};

// Text and presentation settings are an allowlisted JSON object; defaults live in the frontend.
const landingTextFields = new Set([
    'heroEyebrow', 'heroTitle', 'heroAccent', 'heroDescription', 'heroOrderButton', 'heroMenuButton', 'heroRibbon', 'heroScroll',
    'orderEyebrow', 'orderTitle', 'orderAccent', 'orderDescription', 'deliveryTitle', 'deliveryDescription', 'pickupTitle', 'pickupDescription', 'dineInTitle', 'dineInDescription',
    'menuEyebrow', 'menuTitle', 'menuAccent', 'menuDescription', 'menuButton', 'menuAll', 'menuOrderButton',
    'storyEyebrow', 'storyButton', 'storyHeroTitle', 'storyHeroDescription', 'storyQuote', 'storyQuoteAuthor',
    'plannerTitle', 'plannerDescription', 'reservationTitle', 'reservationDescription',
    'footerTagline', 'footerStory', 'footerTrack', 'footerOrder',
    'announcementText', 'heroDishName', 'heroDishPrice', 'heroDishDesc',
    'stripItem1Title', 'stripItem1Sub', 'stripItem2Title', 'stripItem2Sub', 'stripItem3Title', 'stripItem3Sub'
]);
const landingBooleanFields = new Set([
    'showOrderSection', 'showMenuSection', 'showStorySection', 'autoplay',
    'showAnnouncement', 'showHero', 'showStrip', 'showMealPlanner', 'showReservation', 'showVisit'
]);

const BRAND_TOKEN_KEYS = new Set([
    'bg', 'surface', 'ink', 'muted', 'accent', 'accentText',
    'headerBg', 'headerInk', 'fontHeading', 'fontBody',
    'radius', 'maxWidth', 'sectionGap'
]);

const CANVAS_BLOCK_TYPES = new Set([
    'heading_text', 'image', 'slideshow', 'button', 'quote', 'stat_card', 'divider',
    'dish_spotlight', 'live_menu', 'order_methods', 'reservation_form', 'hours_location', 'announcement',
    'marquee', 'bento_showcase', 'story_hero', 'story_chapter', 'kitchen_timeline',
    'kitchen_strip', 'ambience_strip', 'story_note', 'store_footer'
]);

function isPlainObject(val) {
    return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function validateBrandTokens(tokens) {
    if (!isPlainObject(tokens)) {
        return { ok: false, message: 'brandTokens must be an object' };
    }
    for (const [key, value] of Object.entries(tokens)) {
        if (!BRAND_TOKEN_KEYS.has(key)) {
            return { ok: false, message: `Unknown brandToken: ${key}` };
        }
        if (typeof value === 'string') {
            if (value.length > 80) {
                return { ok: false, message: `brandTokens.${key} exceeds 80 characters` };
            }
        } else if (typeof value === 'number') {
            if (!Number.isFinite(value) || value < 0 || value > 2400) {
                return { ok: false, message: `brandTokens.${key} must be between 0 and 2400` };
            }
        } else {
            return { ok: false, message: `Invalid type for brandTokens.${key}` };
        }
    }
    return { ok: true };
}

function validateCanvasDoc(doc, fieldName) {
    if (!isPlainObject(doc)) {
        return { ok: false, message: `${fieldName} must be an object` };
    }
    if (doc.version !== 1) {
        return { ok: false, message: `${fieldName}.version must be 1` };
    }
    if (typeof doc.useCanvas !== 'boolean') {
        return { ok: false, message: `${fieldName}.useCanvas must be a boolean` };
    }
    if (!Array.isArray(doc.sections)) {
        return { ok: false, message: `${fieldName}.sections must be an array` };
    }
    if (doc.sections.length > 30) {
        return { ok: false, message: `${fieldName}.sections cannot exceed 30 sections` };
    }

    for (let i = 0; i < doc.sections.length; i++) {
        const sec = doc.sections[i];
        const prefix = `${fieldName}.sections[${i}]`;
        if (!isPlainObject(sec)) {
            return { ok: false, message: `${prefix} must be an object` };
        }
        if (typeof sec.id !== 'string' || !sec.id.trim()) {
            return { ok: false, message: `${prefix}.id must be a non-empty string` };
        }
        if (typeof sec.name !== 'string') {
            return { ok: false, message: `${prefix}.name must be a string` };
        }
        if (typeof sec.visible !== 'boolean') {
            return { ok: false, message: `${prefix}.visible must be a boolean` };
        }
        if (sec.bgType !== undefined && !['solid', 'image', 'gradient'].includes(sec.bgType)) {
            return { ok: false, message: `${prefix}.bgType is invalid` };
        }
        if (sec.bgColor !== undefined && typeof sec.bgColor !== 'string') {
            return { ok: false, message: `${prefix}.bgColor must be a string` };
        }
        if (sec.bgGradient !== undefined && typeof sec.bgGradient !== 'string') {
            return { ok: false, message: `${prefix}.bgGradient must be a string` };
        }
        if (sec.bgImage !== undefined && typeof sec.bgImage !== 'string') {
            return { ok: false, message: `${prefix}.bgImage must be a string` };
        }
        if (sec.overlayOpacity !== undefined && (typeof sec.overlayOpacity !== 'number' || !Number.isFinite(sec.overlayOpacity) || sec.overlayOpacity < 0 || sec.overlayOpacity > 1)) {
            return { ok: false, message: `${prefix}.overlayOpacity must be between 0 and 1` };
        }
        if (sec.textTone !== undefined && !['auto', 'light', 'dark'].includes(sec.textTone)) {
            return { ok: false, message: `${prefix}.textTone is invalid` };
        }
        if (sec.paddingY !== undefined && (typeof sec.paddingY !== 'number' || !Number.isFinite(sec.paddingY) || sec.paddingY < 0 || sec.paddingY > 300)) {
            return { ok: false, message: `${prefix}.paddingY must be between 0 and 300` };
        }
        if (sec.minHeight !== undefined && (typeof sec.minHeight !== 'number' || !Number.isFinite(sec.minHeight) || sec.minHeight < 0 || sec.minHeight > 2000)) {
            return { ok: false, message: `${prefix}.minHeight must be between 0 and 2000` };
        }
        if (sec.fullBleed !== undefined && typeof sec.fullBleed !== 'boolean') {
            return { ok: false, message: `${prefix}.fullBleed must be a boolean` };
        }
        if (sec.rowHeight !== undefined && (typeof sec.rowHeight !== 'number' || !Number.isFinite(sec.rowHeight) || sec.rowHeight < 20 || sec.rowHeight > 200)) {
            return { ok: false, message: `${prefix}.rowHeight must be between 20 and 200` };
        }
        if (sec.compactMode !== undefined && !['free', 'vertical'].includes(sec.compactMode)) {
            return { ok: false, message: `${prefix}.compactMode is invalid` };
        }

        if (!Array.isArray(sec.blocks)) {
            return { ok: false, message: `${prefix}.blocks must be an array` };
        }
        if (sec.blocks.length > 40) {
            return { ok: false, message: `${prefix}.blocks cannot exceed 40 blocks` };
        }

        for (let j = 0; j < sec.blocks.length; j++) {
            const blk = sec.blocks[j];
            const bPrefix = `${prefix}.blocks[${j}]`;
            if (!isPlainObject(blk)) {
                return { ok: false, message: `${bPrefix} must be an object` };
            }
            if (typeof blk.id !== 'string' || !blk.id.trim()) {
                return { ok: false, message: `${bPrefix}.id must be a non-empty string` };
            }
            if (typeof blk.type !== 'string' || !CANVAS_BLOCK_TYPES.has(blk.type)) {
                return { ok: false, message: `${bPrefix}.type is invalid` };
            }
            if (!Number.isInteger(blk.x) || blk.x < 0 || blk.x > 11) {
                return { ok: false, message: `${bPrefix}.x must be an integer between 0 and 11` };
            }
            if (!Number.isInteger(blk.y) || blk.y < 0 || blk.y > 300) {
                return { ok: false, message: `${bPrefix}.y must be an integer between 0 and 300` };
            }
            if (!Number.isInteger(blk.w) || blk.w < 1 || blk.w > 12) {
                return { ok: false, message: `${bPrefix}.w must be an integer between 1 and 12` };
            }
            if (!Number.isInteger(blk.h) || blk.h < 1 || blk.h > 80) {
                return { ok: false, message: `${bPrefix}.h must be an integer between 1 and 80` };
            }
            if (blk.x + blk.w > 12) {
                return { ok: false, message: `${bPrefix} exceeds 12-column grid (x + w <= 12)` };
            }
            if (!isPlainObject(blk.props)) {
                return { ok: false, message: `${bPrefix}.props must be an object` };
            }
        }
    }

    return { ok: true };
}

function validateCanvasPayload(content) {
    if (!isPlainObject(content)) {
        return { ok: false, message: 'Invalid landing content' };
    }
    const serialized = JSON.stringify(content);
    if (serialized.length > 250000) {
        return { ok: false, message: 'Landing content payload exceeds 250KB limit' };
    }
    for (const [key, value] of Object.entries(content)) {
        if (landingTextFields.has(key)) {
            if (typeof value !== 'string' || !value.trim() || value.length > 600) {
                return { ok: false, message: `Invalid ${key}` };
            }
        } else if (landingBooleanFields.has(key)) {
            if (typeof value !== 'boolean') {
                return { ok: false, message: `Invalid ${key}` };
            }
        } else if (key === 'slideSeconds') {
            if (!Number.isInteger(value) || value < 3 || value > 30) {
                return { ok: false, message: 'Slide duration must be between 3 and 30 seconds' };
            }
        } else if (key === 'brandTokens') {
            const check = validateBrandTokens(value);
            if (!check.ok) return check;
        } else if (key === 'homeCanvas' || key === 'storyCanvas') {
            const check = validateCanvasDoc(value, key);
            if (!check.ok) return check;
        } else {
            return { ok: false, message: `Unknown setting: ${key}` };
        }
    }
    return { ok: true };
}

exports.validateCanvasPayload = validateCanvasPayload;

exports.updateLandingContent = async (req, res) => {
    const content = req.body;
    const validation = validateCanvasPayload(content);
    if (!validation.ok) {
        return res.status(400).json({ message: validation.message });
    }
    try {
        await db.query('INSERT INTO dashboard_landing_content (id, content_json) VALUES (1, ?) ON DUPLICATE KEY UPDATE content_json = VALUES(content_json)', [JSON.stringify(content)]);
        res.json({ message: 'Landing page settings saved' });
    } catch (error) { console.error('Failed to save landing content:', error); res.status(500).json({ message: 'Failed to save landing page settings' }); }
};

exports.uploadCanvasAsset = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ success: false, message: 'Image file is required' });
    }
    return res.status(201).json({
        success: true,
        url: `/uploads/${req.file.filename}`
    });
};

// ==================== GET ALL DASHBOARD CONFIG (for customers) ====================

exports.getDashboardConfig = async (req, res) => {
    try {
        // Get slideshow images
        const [slideshow] = await db.query(
            'SELECT * FROM dashboard_slideshow_images WHERE is_active = TRUE ORDER BY position ASC'
        );

        // Get featured items with full menu item details
        const [featured] = await db.query(`
            SELECT 
                dfi.id,
                dfi.menu_item_id,
                dfi.position,
                mi.name,
                mi.description,
                mi.price,
                mi.category,
                mi.image_url
            FROM dashboard_featured_items dfi
            JOIN menu_items mi ON dfi.menu_item_id = mi.id
            WHERE dfi.is_active = TRUE
            ORDER BY dfi.position ASC
            LIMIT 5
        `);

        // Get company story
        const [story] = await db.query(
            'SELECT * FROM dashboard_company_story WHERE id = 1 AND is_active = TRUE LIMIT 1'
        );

        // Get full company story
        const [fullStories] = await db.query(
            'SELECT * FROM dashboard_company_story WHERE id > 1 AND is_active = TRUE ORDER BY id ASC'
        );

        const [settings] = await db.query(
            'SELECT slideshow_image_mode FROM dashboard_settings WHERE id = 1 LIMIT 1'
        );

        const [landingRows] = await db.query('SELECT content_json FROM dashboard_landing_content WHERE id = 1 LIMIT 1');
        const savedLanding = landingRows[0]?.content_json;
        const landing = typeof savedLanding === 'string' ? JSON.parse(savedLanding) : (savedLanding || {});
        res.json({
            landing,
            slideshow,
            featured,
            story: story[0] || null,
            fullStory: fullStories || [],
            slideshowMode: settings[0]?.slideshow_image_mode || 'fill'
        });
    } catch (error) {
        console.error('Error fetching dashboard config:', error);
        res.status(500).json({ message: 'Failed to fetch dashboard configuration' });
    }
};
