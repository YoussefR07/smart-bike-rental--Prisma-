const pool = require('../config/db');
const HttpError = require('../utils/httpError');
const { positiveId } = require('../utils/validation');

async function createReport(reporterId, body = {}) {
    const { bike_id, ride_id, report_type, category, description, photo_url } = body;
    positiveId(bike_id, 'bike_id');
    if (ride_id !== undefined && ride_id !== null) positiveId(ride_id, 'ride_id');
    if (typeof description !== 'string' || !description.trim()) {
        throw new HttpError(400, 'description must be a non-empty string');
    }
    if (photo_url !== undefined && photo_url !== null &&
        (typeof photo_url !== 'string' || photo_url.length > 500)) {
        throw new HttpError(400, 'photo_url must be a string of at most 500 characters');
    }

    if (!bike_id || !report_type || !category ||
        !description || !String(description).trim()) {
        throw new HttpError(400, 'bike_id, report_type, category and description are required');
    }

    if (ride_id !== undefined && ride_id !== null) {
        const { rows } = await pool.query(
            'SELECT ride_id FROM rides WHERE ride_id = $1 AND user_id = $2 AND bike_id = $3',
            [ride_id, reporterId, bike_id]
        );
        if (!rows[0]) throw new HttpError(400, 'ride_id must refer to your ride on this bike');
    }

    try {
        const { rows } = await pool.query(
            `INSERT INTO bike_reports
                (bike_id, reporter_id, ride_id, report_type, category, description, photo_url)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [bike_id, reporterId, ride_id || null, report_type, category,
             String(description).trim(), photo_url || null]
        );
        return rows[0];
    } catch (err) {
        if (err.code === '23514') {
            throw new HttpError(400, 'Invalid report_type, category or description');
        }
        if (err.code === '23503') {
            throw new HttpError(400, 'bike_id or ride_id does not exist');
        }
        throw err;
    }
}

async function listReports({ userId, isAdmin, status }) {
    const where = [];
    const params = [];

    if (!isAdmin) {
        params.push(userId);
        where.push(`reporter_id = $${params.length}`);
    }
    if (status) {
        params.push(status);
        where.push(`status = $${params.length}`);
    }

    const { rows } = await pool.query(
        `SELECT bike_report_id, bike_id, reporter_id, ride_id, report_type, category,
                description, photo_url, status, assigned_to, reviewed_by,
                created_at, resolved_at
         FROM bike_reports
         ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
         ORDER BY created_at DESC`,
        params
    );
    return rows;
}

async function getAdminStats() {
    const { rows } = await pool.query(
        `SELECT
            (SELECT COUNT(*) FROM users)    AS total_users,
            (SELECT COUNT(*) FROM stations) AS total_stations,
            (SELECT COUNT(*) FROM bikes)    AS total_bikes,
            (SELECT COUNT(*) FROM rides)    AS total_rides,
            (SELECT COALESCE(SUM(amount), 0) FROM payments) AS total_payments,
            (SELECT COUNT(*) FROM bike_reports) AS total_reports,
            (SELECT COUNT(*) FROM bike_reports WHERE status = 'open') AS open_reports`
    );

    const r = rows[0];
    return {
        total_users: Number(r.total_users),
        total_stations: Number(r.total_stations),
        total_bikes: Number(r.total_bikes),
        total_rides: Number(r.total_rides),
        total_payments: Number(r.total_payments),
        total_reports: Number(r.total_reports),
        open_reports: Number(r.open_reports)
    };
}

module.exports = { createReport, listReports, getAdminStats };
