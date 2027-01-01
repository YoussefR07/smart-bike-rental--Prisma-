const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const pool = require('../config/db');

const SCHEMA_DIR = path.join(__dirname, '..', '..', 'schema');
// Only for an empty database: 01 drops the tables before creating them
const FIRST_RUN = ['01_create_tables.sql', '02_constraints_indexes.sql', '03_seed_data.sql', '04_m3_alterations.sql'];
// Safe to run on every start
const ALWAYS = ['06_favorite_stations.sql', '07_pricing_and_costs.sql', '08_features.sql'];

// The whole setup is one transaction, so the scripts' own BEGIN/COMMIT are removed
const readScript = (file) => fs
    .readFileSync(path.join(SCHEMA_DIR, file), 'utf8')
    .replace(/^\s*(BEGIN|COMMIT);\s*$/gm, '');

async function createAdmin(client) {
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return;

    const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
    await client.query(
        `INSERT INTO users (email, password_hash, full_name, role, affiliation,
                            verification_status, status, email_verified_at)
         VALUES ($1, $2, 'Site Admin', 'admin', 'staff', 'verified', 'active', NOW())
         ON CONFLICT DO NOTHING`,
        [ADMIN_EMAIL.trim().toLowerCase(), hash]
    );
}

async function initDatabase() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock(727001)');
        const { rows } = await client.query("SELECT to_regclass('public.users') AS users");
        const files = rows[0].users ? ALWAYS : [...FIRST_RUN, ...ALWAYS];
        for (const file of files) await client.query(readScript(file));
        await createAdmin(client);
        await client.query('COMMIT');
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

module.exports = initDatabase;
