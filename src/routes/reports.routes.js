const router = require('express').Router();
const adminRouter = require('express').Router();
const ctrl = require('../controllers/reports.controller');
const { authenticate } = require('../middleware/auth');

router.post('/', authenticate, ctrl.createReport);
router.get('/', authenticate, ctrl.listReports);

adminRouter.get('/stats', authenticate, ctrl.adminStats);

router.adminRouter = adminRouter;
module.exports = router;