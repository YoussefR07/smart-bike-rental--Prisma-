const usersService = require('../services/users.service');

async function getMe(req, res, next) {
  try {
    res.json(await usersService.getProfile(req.user.id));
  } catch (err) {
    next(err);
  }
}

async function updateMe(req, res, next) {
  try {
    res.json(await usersService.updateProfile(req.user.id, req.body));
  } catch (err) {
    next(err);
  }
}

async function getMyStats(req, res, next) {
  try {
    res.json(await usersService.getStats(req.user.id));
  } catch (err) {
    next(err);
  }
}

module.exports = { getMe, updateMe, getMyStats };