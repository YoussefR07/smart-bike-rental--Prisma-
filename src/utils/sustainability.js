
// Estimated factors used for project calculations.
// These are assumptions, not actual measured values.

const CO2_SAVED_PER_KM = 120; // grams of CO2 avoided per km
const CALORIES_PER_KM = 30;   // estimated calories burned per km

function calculateSustainability(distanceM) {
    if (!Number.isFinite(distanceM) || distanceM < 0) {
        throw new Error('Distance must be a valid non-negative number');
    }

    const distanceKm = distanceM / 1000;

    const co2Saved = distanceKm * CO2_SAVED_PER_KM;
    const caloriesBurned = distanceKm * CALORIES_PER_KM;

    return {
        co2_saved_g: Number(co2Saved.toFixed(2)),
        calories_burned: Number(caloriesBurned.toFixed(2))
    };
}

module.exports = { calculateSustainability };
