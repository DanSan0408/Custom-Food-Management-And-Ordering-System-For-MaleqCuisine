export const IMAGE_SLOT_PRESETS = {
    hero: { width: 1600, height: 900, label: 'Hero 16:9 (1600×900)' },
    kitchen_card: { width: 800, height: 1000, label: 'Kitchen Portrait 4:5 (800×1000)' },
    menu_photo: { width: 1000, height: 750, label: 'Menu Dish 4:3 (1000×750)' },
    story_hero: { width: 1600, height: 840, label: 'Story Hero (1600×840)' },
    story_chapter: { width: 1200, height: 900, label: 'Story Photo 4:3 (1200×900)' },
    ambience: { width: 1200, height: 900, label: 'Ambience 4:3 (1200×900)' },
    square: { width: 1000, height: 1000, label: 'Square 1:1 (1000×1000)' }
};

function loadImage(objectUrl) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => resolve(img);
        img.onerror = (err) => reject(err);
        img.src = objectUrl;
    });
}

function canvasToBlob(canvas, mime, quality) {
    return new Promise((resolve) => {
        canvas.toBlob((blob) => resolve(blob), mime, quality);
    });
}

export async function autoFitImageFile(inputFile, presetKey = 'menu_photo', options = {}) {
    if (!inputFile || !(inputFile instanceof Blob)) {
        return {
            file: inputFile,
            width: 0,
            height: 0,
            format: 'original',
            modeUsed: 'passthrough',
            summary: 'Original image kept'
        };
    }

    const { mode = 'whole', quality = 0.9 } = options;
    const preset = IMAGE_SLOT_PRESETS[presetKey] || IMAGE_SLOT_PRESETS.menu_photo;
    const targetW = preset.width;
    const targetH = preset.height;

    const objectUrl = URL.createObjectURL(inputFile);

    try {
        const img = await loadImage(objectUrl);
        if (!img.naturalWidth || !img.naturalHeight) {
            throw new Error('Image has invalid dimensions');
        }

        const srcRatio = img.naturalWidth / img.naturalHeight;
        const dstRatio = targetW / targetH;
        const ratioDiff = Math.abs(srcRatio - dstRatio) / dstRatio;

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            throw new Error('Canvas 2D context unavailable');
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        let modeUsed = 'exact-fit';

        if (mode === 'cover' || ratioDiff <= 0.14) {
            const coverScale = Math.max(targetW / img.naturalWidth, targetH / img.naturalHeight);
            const drawW = img.naturalWidth * coverScale;
            const drawH = img.naturalHeight * coverScale;
            const dx = (targetW - drawW) / 2;
            const dy = (targetH - drawH) / 2;
            ctx.drawImage(img, dx, dy, drawW, drawH);
            modeUsed = ratioDiff <= 0.14 ? 'exact-fit' : 'cover';
        } else {
            // 1. Seamless ambient blurred backdrop derived from the exact same image
            const bgScale = Math.max(targetW / img.naturalWidth, targetH / img.naturalHeight) * 1.12;
            const bgW = img.naturalWidth * bgScale;
            const bgH = img.naturalHeight * bgScale;
            const bgX = (targetW - bgW) / 2;
            const bgY = (targetH - bgH) / 2;

            ctx.save();
            ctx.filter = 'blur(34px) saturate(1.12) brightness(0.88)';
            ctx.drawImage(img, bgX, bgY, bgW, bgH);
            ctx.filter = 'none';
            ctx.restore();

            // 2. Contain-fit dimensions so 100% of the uploaded image is preserved
            const containScale = Math.min(targetW / img.naturalWidth, targetH / img.naturalHeight);
            const drawW = img.naturalWidth * containScale;
            const drawH = img.naturalHeight * containScale;
            const dx = (targetW - drawW) / 2;
            const dy = (targetH - drawH) / 2;

            // 3. Soft elevation shadow behind the razor-sharp full image
            ctx.save();
            ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
            ctx.shadowBlur = 28;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 8;
            ctx.drawImage(img, dx, dy, drawW, drawH);
            ctx.restore();

            modeUsed = 'ambient-contain';
        }

        let mime = 'image/webp';
        let ext = 'webp';
        let blob = await canvasToBlob(canvas, mime, quality);

        if (!blob) {
            mime = 'image/jpeg';
            ext = 'jpg';
            blob = await canvasToBlob(canvas, mime, quality);
        }

        if (!blob) {
            throw new Error('Failed to encode image');
        }

        const rawName = inputFile.name || 'image';
        const dotIndex = rawName.lastIndexOf('.');
        const baseName = dotIndex > 0 ? rawName.slice(0, dotIndex) : rawName;
        const outputFile = new File([blob], `${baseName}.${ext}`, { type: mime });

        return {
            file: outputFile,
            width: targetW,
            height: targetH,
            format: ext,
            modeUsed,
            summary: `Auto-formatted to ${targetW}×${targetH} ${ext.toUpperCase()}${modeUsed === 'ambient-contain' ? ' (whole image preserved)' : ''}`
        };
    } catch {
        return {
            file: inputFile,
            width: 0,
            height: 0,
            format: 'original',
            modeUsed: 'passthrough',
            summary: 'Original image kept'
        };
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
}
