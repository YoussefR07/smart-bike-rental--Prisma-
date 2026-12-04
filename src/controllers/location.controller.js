
const locationService = require('../services/location.service');

async function updateLocation(req, res) {
    const result = await locationService.updateLocation(
        req.params.id,
        req.body
    );

    res.json(result);
}

async function getLocation(req, res) {
    const result = await locationService.getLocation(req.params.id);

    res.json(result);
}

module.exports = { updateLocation, getLocation };
