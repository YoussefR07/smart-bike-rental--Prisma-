const router = require('express').Router();
const ctrl = require('../controllers/stations.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, ctrl.list);
router.post('/', authenticate, authorize('admin'), ctrl.create);
router.delete('/:id', authenticate, authorize('admin'), ctrl.remove);
router.patch('/:id', authenticate, authorize('admin'), async (req, res) => {
  await require('../services/stations.service').updateStation(req.params.id, req.body);
  res.status(204).end();
});
router.get('/favorites', authenticate, ctrl.listFavorites);
router.put('/:id/favorite', authenticate, ctrl.addFavorite);
router.delete('/:id/favorite', authenticate, ctrl.removeFavorite);

module.exports = router;