const reportsService = require('../services/reports.service');
const HttpError = require('../utils/httpError');

function currentUserId(req) {
    return req.user.user_id ?? req.user.id ?? req.user.userId;
}

function isAdmin(req) {
    return !!req.user && req.user.role === 'admin';
}

async function createReport(req, res) {
    const result = await reportsService.createReport(currentUserId(req), req.body);
    res.status(201).json(result);
}

async function listReports(req, res) {
    if (!isAdmin(req)) {
        throw new HttpError(403, 'Admin only');
    }
    const result = await reportsService.listReports({
        userId: currentUserId(req),
        isAdmin: true,
        status: req.query.status
    });
    res.json(result);
}

async function adminStats(req, res) {
    if (!isAdmin(req)) {
        throw new HttpError(403, 'Admin only');
    }
    const result = await reportsService.getAdminStats();
    res.json(result);
}

module.exports = { createReport, listReports, adminStats };
