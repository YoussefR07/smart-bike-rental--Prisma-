module.exports = (err, req, res, next) => {
    // Postgres error codes: 23505 unique violation (e.g. one active ride per rider/bike),
    // 23503 foreign key, 23514 CHECK constraint
    if (err.code === '23505') return res.status(409).json({ error: 'Conflict: already exists or already active' });
    if (['23503', '23514', '23502', '22P02', '22003', '22001'].includes(err.code)) {
        return res.status(400).json({ error: 'Invalid reference or value' });
    }

    const status = err.status || 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'Internal server error' : err.message });
};
