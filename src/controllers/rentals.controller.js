
const rentalsService = require('../services/rentals.service');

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
        const rideId = Number(req.params.id);
        const userId = req.user.id;
        const endStationId = Number(req.body.end_station_id);

        if (!Number.isInteger(rideId) || rideId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid ride ID'
            });
        }

        if (!Number.isInteger(endStationId) || endStationId <= 0) {
            return res.status(400).json({
                success: false,
                message: 'A valid end_station_id is required'
            });
        }

        const ride = await rentalsService.endRide(
            rideId,
            userId,
            endStationId,
            req.body.distance_m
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
