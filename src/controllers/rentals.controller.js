
const rentalsService = require('../services/rentals.service');
const { positiveId } = require('../utils/validation');

// GET /api/rentals/history
async function getRideHistory(req, res, next) {
    try {
        const userId = req.user.id;

        const rides = await rentalsService.getRideHistory(userId);

        res.status(200).json({
            success: true,
            count: rides.length,
            data: rides
        });
    } catch (error) {
        next(error);
    }
}

// POST /api/rentals/:id/end
async function endRide(req, res, next) {
    try {
        const rideId = positiveId(req.params.id, 'ride ID');
        const userId = req.user.id;
        const endStationId = positiveId(req.body.end_station_id, 'end_station_id');

        const ride = await rentalsService.endRide(
            rideId,
            userId,
            endStationId
        );

        res.status(200).json({
            success: true,
            message: 'Ride ended successfully',
            data: ride
        });
    } catch (error) {
        next(error);
    }
}

module.exports = { getRideHistory, endRide };
