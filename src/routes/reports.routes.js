const router = require('express').Router();
const adminRouter = require('express').Router();
const ctrl = require('../controllers/reports.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.post('/', authenticate, ctrl.createReport);
router.get('/', authenticate, authorize('admin'), ctrl.listReports);

router.patch('/:id', authenticate, authorize('admin'), async (req, res) =>
  res.json(await require('../services/reports.service')
    .updateReport(req.user.id, Number(req.params.id) || 0, req.body?.status)));

adminRouter.get('/stats', authenticate, authorize('admin'), ctrl.adminStats);

router.adminRouter = adminRouter;
module.exports = router;
