// Per-process limits; use a shared store when running multiple instances.
module.exports = function rateLimit({ windowMs, max }) {
    const clients = new Map();
    return (req, res, next) => {
        const now = Date.now();
        for (const [key, entry] of clients) if (entry.reset <= now) clients.delete(key);
        const key = req.ip;
        let entry = clients.get(key);
        if (!entry) { entry = { count: 0, reset: now + windowMs }; clients.set(key, entry); }
        if (++entry.count > max) {
            res.set('Retry-After', String(Math.ceil((entry.reset - now) / 1000)));
            return res.status(429).json({ message: 'Too many requests. Please try again later.' });
        }
        next();
    };
};
