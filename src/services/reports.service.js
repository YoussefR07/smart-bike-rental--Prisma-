const pool = require('../config/db');
const HttpError = require('../utils/httpError');
const { notify } = require('./billing.service');

async function createReport(reporterId, body = {}) {
    const { bike_id, ride_id, report_type, category, description, photo_url } = body;

    if (!bike_id || !report_type || !category ||
        !description || !String(description).trim()) {
        throw new HttpError(400, 'bike_id, report_type, category and description are required');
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
            (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status IN ('succeeded', 'settled'))
              + (SELECT COALESCE(SUM(price_paid), 0) FROM subscriptions) AS total_payments,
            (SELECT COUNT(*) FROM bike_reports) AS total_reports,
            (SELECT COUNT(*) FROM bike_reports WHERE status = 'open') AS open_reports`
    );

    // last 14 days, including days with no rides
    const daily = await pool.query(
        `SELECT to_char(d, 'DD Mon') AS day, to_char(d, 'YYYY-MM-DD') AS date, COUNT(r.ride_id)::int AS rides
         FROM generate_series(CURRENT_DATE - 13, CURRENT_DATE, INTERVAL '1 day') AS d
         LEFT JOIN rides r ON r.start_time::date = d::date
         GROUP BY d
         ORDER BY d`
    );

    const r = rows[0];
    return {
        rides_by_day: daily.rows,
        total_users: Number(r.total_users),
        total_stations: Number(r.total_stations),
        total_bikes: Number(r.total_bikes),
        total_rides: Number(r.total_rides),
        total_payments: Number(r.total_payments),
        total_reports: Number(r.total_reports),
        open_reports: Number(r.open_reports)
    };
}

async function updateReport(adminId, reportId, status) {
    if (!['open', 'assigned', 'in_progress', 'resolved', 'rejected'].includes(status)) {
        throw new HttpError(400, 'Invalid status');
    }
    const { rows } = await pool.query(
        `UPDATE bike_reports
         SET status = $2::varchar, reviewed_by = $3, assigned_to = $3,
             resolved_at = CASE WHEN $2::varchar IN ('resolved', 'rejected')
                                THEN GREATEST(NOW()::timestamp, created_at) END
         WHERE bike_report_id = $1
         RETURNING *`,
        [reportId, status, adminId]
    );
    if (!rows[0]) throw new HttpError(404, 'Report not found');
    await notify(rows[0].reporter_id,
        `Your report #${reportId} is now ${status.replace('_', ' ')}.`);
    return rows[0];
}

module.exports = { updateReport, createReport, listReports, getAdminStats };