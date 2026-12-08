const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');
require('dotenv').config({ quiet: true });

let admin, pool, server, baseUrl, riderToken, adminToken, otherToken;
let databaseCreated = false;
const databaseName = `bike_api_test_${process.pid}`;

async function request(method, route, { body, token = riderToken, device = false } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (device) headers['x-device-key'] = process.env.DEVICE_KEY;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(baseUrl + route, {
    method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(10000)
  });
  return { status: response.status, json: await response.json() };
}

before(async () => {
  const url = new URL(process.env.DATABASE_URL);
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname), 'Tests require local PostgreSQL');
  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';
  admin = new Client({ connectionString: adminUrl.href });
  await admin.connect();
  await admin.query(`CREATE DATABASE "${databaseName}"`);
  databaseCreated = true;
  url.pathname = '/' + databaseName;
  process.env.DATABASE_URL = url.href;
  process.env.DEVICE_KEY = 'bike-device-demo-key';
  process.env.JWT_SECRET = 'isolated-integration-test-secret';
  pool = require('../src/config/db');
  for (const file of fs.readdirSync(path.join(__dirname, '../schema')).filter(f => /^0[1-5]_.*\.sql$/.test(f)).sort()) {
    await pool.query(fs.readFileSync(path.join(__dirname, '../schema', file), 'utf8'));
  }
  const app = require('../src/app');
  server = await new Promise(resolve => {
    const listening = app.listen(0, '127.0.0.1', () => resolve(listening));
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  riderToken = (await request('POST', '/auth/login', { token: null, body: { email: 'rider@test.com', password: 'password123' } })).json.token;
  adminToken = (await request('POST', '/auth/login', { token: null, body: { email: 'admin@test.com', password: 'password123' } })).json.token;
  assert.ok(riderToken && adminToken, 'Demo seed logins work');
  const registration = await request('POST', '/auth/register', { token: null, body: {
    full_name: 'Other Rider', email: 'other@test.com', password: 'password123', affiliation: 'student', role: 'admin'
  } });
  assert.equal(registration.status, 201);
  assert.equal(registration.json.role, 'rider', 'Registration cannot grant admin access');
  otherToken = (await request('POST', '/auth/login', { token: null, body: { email: 'other@test.com', password: 'password123' } })).json.token;
});

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  if (pool) await pool.end();
  if (databaseCreated) {
    assert.match(databaseName, /^bike_api_test_\d+$/);
    await admin.query(`DROP DATABASE "${databaseName}"`);
  }
  if (admin) await admin.end();
});

test('health, seeded logins, profile privacy and duplicate registration', async () => {
  assert.deepEqual(await request('GET', '/health', { token: null }), { status: 200, json: { status: 'ok' } });
  const profile = await request('GET', '/users/me');
  assert.equal(profile.status, 200);
  assert.equal(profile.json.email, 'rider@test.com');
  assert.equal(profile.json.password_hash, undefined);
  assert.equal((await request('POST', '/auth/register', { token: null, body: {
    full_name: 'Duplicate', email: 'RIDER@test.com', password: 'password123'
  } })).status, 409);
});

test('every body endpoint rejects missing bodies instead of crashing', async t => {
  for (const [method, route, token, device] of [
    ['POST', '/auth/login', null], ['POST', '/auth/register', null],
    ['PATCH', '/users/me', riderToken], ['POST', '/stations', adminToken],
    ['POST', '/bikes', adminToken], ['PATCH', '/bikes/1/status', adminToken],
    ['POST', '/bikes/1/unlock', riderToken], ['POST', '/bikes/1/location', null, true],
    ['POST', '/reports', riderToken], ['POST', '/rentals/1/end', riderToken]
  ]) await t.test(`${method} ${route}`, async () => {
    assert.equal((await request(method, route, { token, device })).status, 400);
  });
});

test('authentication rejects malformed values, wrong passwords and missing credentials', async t => {
  for (const body of [{ email: 123, password: 'password123' }, { email: 'rider@test.com', password: {} },
    { email: 'rider@test.com', password: 'x'.repeat(73) }]) {
    await t.test(JSON.stringify(body), async () => assert.equal((await request('POST', '/auth/login', { token: null, body })).status, 400));
  }
  assert.equal((await request('POST', '/auth/login', { token: null, body: { email: 'rider@test.com', password: 'wrong' } })).status, 401);
  for (const token of [null, 'invalid.token.value']) assert.equal((await request('GET', '/users/me', { token })).status, 401);
  assert.equal((await request('POST', '/auth/register', { body: { full_name: {}, email: 'invalid', password: 123 } })).status, 400);
});

test('malformed IDs and query values return 400 without database details', async t => {
  for (const id of ['abc', '-1', '1.5', '2147483648', '99999999999999999999']) {
    for (const [method, route, body, token, device] of [
      ['GET', `/bikes/${id}/location`, undefined, riderToken],
      ['GET', `/bikes/${id}/lock-status`, undefined, null, true],
      ['PATCH', `/bikes/${id}/status`, { status: 'available' }, adminToken],
      ['POST', `/bikes/${id}/unlock`, { qr_payload: 'QR-GIU-B001' }, riderToken],
      ['POST', `/rentals/${id}/end`, { end_station_id: 1 }, riderToken]
    ]) await t.test(`${method} ${route}`, async () => {
      const result = await request(method, route, { body, token, device });
      assert.equal(result.status, 400);
      assert.doesNotMatch(result.json.error || result.json.message, /syntax|constraint|SELECT|UPDATE/i);
    });
  }
  for (const query of ['station_id=abc', 'station_id=0', 'station_id=2147483648', 'status=bogus', 'station_id=1&station_id=2']) {
    assert.equal((await request('GET', '/bikes?' + query)).status, 400);
  }
});

test('bike creation validates codes, station references and access', async () => {
  for (const bike_code of ['X', '12345', 'A!!1', {}, 1234]) {
    assert.equal((await request('POST', '/bikes', { token: adminToken, body: { bike_code, current_station_id: 1 } })).status, 400);
  }
  assert.equal((await request('POST', '/bikes', { token: adminToken, body: { bike_code: 'T001', current_station_id: 9999 } })).status, 400);
  assert.equal((await request('POST', '/bikes', { body: { bike_code: 'T001', current_station_id: 1 } })).status, 403);
  assert.equal((await request('POST', '/bikes', { token: adminToken, body: { bike_code: 'T001', current_station_id: 1 } })).status, 201);
  assert.equal((await request('POST', '/bikes', { token: adminToken, body: { bike_code: 'T001', current_station_id: 1 } })).status, 409);
});

test('profile fields and GPS coordinates reject unintended type coercion', async () => {
  for (const body of [{ full_name: null }, { full_name: {} }, { full_name: 'x'.repeat(101) }, { phone: 123 }, { phone: '1'.repeat(21) }]) {
    assert.equal((await request('PATCH', '/users/me', { body })).status, 400);
  }
  for (const lat of [true, [], {}, ' ', 999]) {
    assert.equal((await request('POST', '/bikes/1/location', { token: null, device: true, body: { lat, lng: 31.2 } })).status, 400);
  }
  assert.equal((await request('POST', '/bikes/1/location', { token: null, device: true, body: { lat: 30.1, lng: 31.2 } })).status, 200);
  assert.equal((await request('GET', '/bikes/1/location')).json.lat, 30.1);
  assert.equal((await request('GET', '/bikes/1/lock-status', { token: null })).status, 401);
});

test('reports and station validation do not expose SQL errors', async () => {
  for (const body of [{ bike_id: 'abc', description: 'test', report_type: 'damage', category: 'brakes' },
    { bike_id: 1, description: {}, report_type: 'damage', category: 'brakes' }]) {
    assert.equal((await request('POST', '/reports', { body })).status, 400);
  }
  assert.equal((await request('POST', '/stations', { token: adminToken, body: {
    name: 'x'.repeat(101), latitude: 30, longitude: 31, dock_capacity: 10
  } })).status, 400);
  assert.equal((await request('GET', '/reports')).status, 403);
  assert.equal((await request('GET', '/admin/stats')).status, 403);
  assert.equal((await request('GET', '/admin/stats', { token: adminToken })).status, 200);
  assert.equal((await request('POST', '/reports', { body: {
    bike_id: 4, ride_id: 4, report_type: 'damage', category: 'brakes', description: 'Other rider history'
  } })).status, 400, 'A report cannot be linked to another rider\'s ride');
});

test('unlock ownership, conflict rollback and completed ride persistence', async () => {
  const unlock = await request('POST', '/bikes/1/unlock', { body: { qr_payload: 'QR-GIU-B001' } });
  assert.equal(unlock.status, 201);
  const ride = unlock.json.rental;
  const bike = (await pool.query('SELECT * FROM bikes WHERE bike_id = 1')).rows[0];
  assert.equal(bike.status, 'in_use');
  assert.equal(bike.lock_state, 'UNLOCKED');
  assert.equal(bike.current_station_id, null);
  assert.equal(Number(ride.unit_price_applied), 10);
  assert.equal((await request('POST', `/rentals/${ride.ride_id}/end`, { token: otherToken, body: { end_station_id: 1 } })).status, 404);
  assert.equal((await request('POST', '/bikes/2/unlock', { body: { qr_payload: 'QR-GIU-B002' } })).status, 409);
  assert.equal((await pool.query('SELECT lock_state FROM bikes WHERE bike_id = 2')).rows[0].lock_state, 'LOCKED');
  assert.equal((await request('POST', `/rentals/${ride.ride_id}/end`, { body: { end_station_id: 9999 } })).status, 400);
  assert.equal((await pool.query('SELECT status FROM rides WHERE ride_id = $1', [ride.ride_id])).rows[0].status, 'active');
  const fullStation = await request('POST', '/stations', { token: adminToken, body: {
    name: 'Full test station', latitude: 30, longitude: 31, dock_capacity: 1
  } });
  assert.equal(fullStation.status, 201);
  assert.equal((await request('POST', '/bikes', { token: adminToken, body: {
    bike_code: 'T002', current_station_id: fullStation.json.station_id
  } })).status, 201);
  assert.equal((await request('POST', `/rentals/${ride.ride_id}/end`, { body: {
    end_station_id: fullStation.json.station_id
  } })).status, 409, 'Full station rejects return without ending the ride');
  assert.equal((await pool.query('SELECT status FROM rides WHERE ride_id = $1', [ride.ride_id])).rows[0].status, 'active');
  const end = await request('POST', `/rentals/${ride.ride_id}/end`, { body: { end_station_id: 1 } });
  assert.equal(end.status, 200);
  assert.equal(end.json.data.co2_saved_g, 720);
  assert.equal(end.json.data.calories_burned, 180);
  assert.equal((await request('POST', `/rentals/${ride.ride_id}/end`, { body: { end_station_id: 1 } })).status, 409);
});

test('concurrent riders cannot unlock the same bike twice', async () => {
  const results = await Promise.all([riderToken, otherToken].map(token => request('POST', '/bikes/2/unlock', {
    token, body: { qr_payload: 'QR-GIU-B002' }
  })));
  assert.deepEqual(results.map(r => r.status).sort(), [201, 409]);
  const winner = results.findIndex(r => r.status === 201);
  const id = results[winner].json.rental.ride_id;
  assert.equal((await request('POST', `/rentals/${id}/end`, { token: [riderToken, otherToken][winner], body: { end_station_id: 1 } })).status, 200);
});

test('admin status update cannot overwrite a concurrent unlock', async () => {
  const locker = await pool.connect();
  let pending;
  try {
    await locker.query('BEGIN');
    await locker.query('SELECT bike_id FROM bikes WHERE bike_id = 1 FOR UPDATE');
    pending = request('PATCH', '/bikes/1/status', { token: adminToken, body: { status: 'maintenance' } });
    const deadline = Date.now() + 5000;
    let waiting = false;
    while (Date.now() < deadline) {
      const { rows } = await pool.query("SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock' AND query LIKE 'UPDATE bikes SET status%'");
      if (rows.length) { waiting = true; break; }
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    assert.ok(waiting, 'Admin write is waiting for the bike row');
    await locker.query("UPDATE bikes SET status = 'in_use', lock_state = 'UNLOCKED', current_station_id = NULL WHERE bike_id = 1");
    await locker.query('COMMIT');
    assert.equal((await pending).status, 409);
    assert.equal((await pool.query('SELECT status FROM bikes WHERE bike_id = 1')).rows[0].status, 'in_use');
  } finally {
    await locker.query('ROLLBACK');
    locker.release();
    if (pending) await pending;
  }
});
