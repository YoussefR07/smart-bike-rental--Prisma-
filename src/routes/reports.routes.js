const router = require('express').Router();
const adminRouter = require('express').Router();
const ctrl = require('../controllers/reports.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.post('/', authenticate, ctrl.createReport);
router.get('/', authenticate, authorize('admin'), ctrl.listReports);

adminRouter.get('/stats', authenticate, authorize('admin'), ctrl.adminStats);

router.adminRouter = adminRouter;
module.exports = router;
