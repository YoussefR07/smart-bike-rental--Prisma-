const pool = require('../config/db');
const { calculateSustainability } = require('../utils/sustainability');

const CO2_PER_METRE = calculateSustainability(1000).co2_saved_g / 1000;

// Points: 10 for every completed ride plus 10 for every full kilometre.
// The ranking itself is by CO2 saved.
async function getLeaderboard(userId) {
  const { rows } = await pool.query(
    `WITH totals AS (
       SELECT u.user_id, u.full_name,
              COUNT(*)::int AS rides,
              -- older rides have a distance but no stored CO2 figure
              COALESCE(SUM(COALESCE(r.co2_saved_g, r.distance_m * $2::numeric)), 0)::float AS co2_saved_g,
              COALESCE(SUM(r.distance_m), 0)::float / 1000 AS km
         FROM rides r
         JOIN users u ON u.user_id = r.user_id
        WHERE r.status = 'completed' AND u.role = 'rider' AND u.status = 'active'
        GROUP BY u.user_id),
     ranked AS (
       SELECT *, (rides * 10 + FLOOR(km)::int * 10) AS points,
              RANK() OVER (ORDER BY co2_saved_g DESC)::int AS rank
         FROM totals)
     SELECT * FROM ranked WHERE rank <= 20 OR user_id = $1 ORDER BY rank, user_id`,
    [userId, CO2_PER_METRE]);

  // other riders only see a first name and an initial
  const publicName = (name) => {
    const [first, ...rest] = String(name).trim().split(/\s+/);
    return rest.length ? `${first} ${rest.at(-1)[0]}.` : first;
  };
  const entries = rows.map(({ user_id, full_name, ...row }) => ({
    ...row,
    name: publicName(full_name),
    is_me: String(user_id) === String(userId),
  }));
  return {
    top: entries.filter((e) => e.rank <= 20),
    me: entries.find((e) => e.is_me) ?? null,
  };
}

module.exports = { getLeaderboard };
