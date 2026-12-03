const { Pool } = require('pg');
const { types } = require('pg');

// NUMERIC (oid 1700) comes back from pg as a string by default.
// Parse it globally so prices, distances etc. are real numbers in every module.
types.setTypeParser(1700, parseFloat);

module.exports = new Pool({ connectionString: process.env.DATABASE_URL });