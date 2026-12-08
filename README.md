# Smart Bike Rental App - <Prisma>
Software Engineering - GIU Cairo - Milestone 2
## Team
| Name | ID | Role in team |
| <Youssef Ramadan> | <19010558> | Team leader |
| <Hana Ramadan> | <19009583> | Member |
| <Verena Sameh> | <19010031> | Member |
| <Abdullah Ibrahim> | <19001199> | Member |
| <Moaaz Ahmed> | <19011181> | Member |
| <Habiba Ayoub> | <19004910> | Member |
| <Ezzeldin Hassan> | <19002654> | Member |
| <Abdallah Tamer> | <19001329> | Member |
| <Aya Othman> | <19004878> | Member |
| <Ramez Sameh> | <19008040> | Member |


7 Smart Bike Rental App – Milestone 2
Software Engineering GIU Cairo
## ERD
Editable diagram: [erd.drawio](docs/erd.drawio)
![ERD](docs/erd.png)
ERD

Notation: crow's-foot. PK primary key, FK foreign key, UQ unique. 0..1 zero or one, 1 exactly one, 0..N zero or many. The design has 10 tables in 3NF, with no unresolved many-to-many relationship.

Traceability: entities to user stories
Entity	Justified by user stories
users	US-001, US-002, US-003, US-004, US-025, US-027
payment_methods	US-005, US-008, US-013
pricing_plans	US-003, US-006, US-007
stations	US-010, US-011, US-012, US-026, US-030
bikes	US-011, US-013, US-014, US-022, US-027, US-030
rides	US-007, US-009, US-013, US-014, US-015, US-016, US-017, US-019, US-020, US-023, US-025, US-029
payments	US-008, US-009, US-018
bike_reports	US-021, US-022, US-023, US-024
bike_admin_actions	US-022, US-026, US-027, US-030
notifications	US-008, US-020, US-024, US-028

All three roles are covered: Rider (rides, payments, payment_methods, bike_reports, notifications), Admin (bike_admin_actions, bike_reports review, station dashboard) and Company (pricing_plans, stations, bikes, reports).

Database
DBMS: PostgreSQL 13 or newer (local verification uses PostgreSQL 18)
Database name: smart_bike_rental
Scripts are in the schema/ folder. For a fresh demo database run 01 through 05 in order. `00_reset.sql` is an optional destructive development reset; see the reset instructions below before using it.
01_create_tables.sql - all 10 tables, keys, CHECK constraints, ON DELETE rules (re-runnable: drops first)
02_constraints_indexes.sql - indexes, including the partial unique indexes (one active ride per rider and per bike, one default payment method per user)
03_seed_data.sql - sample rows for every table, plus commented-out statements that must be rejected by the constraints
04_m3_alterations.sql - Milestone 3 lock/location, sustainability and phone fields; run once per rebuilt database
05_test_users.sql - rider/admin demo logins with working password hashes
## Backend

This repository is an Express/PostgreSQL API. It has no website interface or homepage: GET / returns 404. Check the running server at http://localhost:3000/api/health.

### Setup

1. Run npm install (Node.js 22 or newer).
2. Copy .env.example to .env and configure DATABASE_URL, JWT_SECRET, PORT=3000 and DEVICE_KEY=bike-device-demo-key for local demo tests. URL-encode special characters in the database password.
3. On a disposable development database, execute schema/01_create_tables.sql through schema/05_test_users.sql in order. Script 01 deletes application tables and their data. Script 04 runs once per rebuild; script 05 creates rider@test.com and admin@test.com, both with password123.
4. Run npm run dev. All API paths start with /api.

The separate schema/00_reset.sql script is optional, deletes application data, and refuses database names other than smart_bike_rental. After a full 01–05 rebuild, expect 9 users, 4 stations, 8 bikes and 6 rides. Bike 4 is already on an active seed ride and is unlocked. The other original seed accounts retain placeholder password hashes; use the two test accounts or register a new rider.

### API endpoints

All routes below are mounted. IDs must be positive PostgreSQL integers. Malformed bodies, invalid field types and invalid references return 400; protected requests require the appropriate credentials.

| Method | Path (after /api) | Access | Purpose / body |
| --- | --- | --- | --- |
| GET | /health | Public | Server health |
| POST | /auth/register | Public | full_name, email, password (8+ characters, at most 72 UTF-8 bytes), optional affiliation; creates a rider |
| POST | /auth/login | Public | email, password; returns token and user |
| GET | /auth/whoami | Bearer | Token identity |
| GET, PATCH | /users/me | Bearer | Profile; PATCH accepts full_name and phone |
| GET | /users/me/stats | Bearer | Completed ride statistics |
| GET | /stations | Bearer | Stations and available bike counts |
| POST | /stations | Admin | name, latitude, longitude, dock_capacity; optional min/max thresholds |
| GET | /bikes | Bearer | Optional status and station_id filters |
| POST | /bikes | Admin | bike_code (four letters/digits), current_station_id |
| PATCH | /bikes/:id/status | Admin | status: available, maintenance, reserved or retired; in-use bikes return 409 |
| GET | /bikes/:id/lock-status | Device key | LOCK or UNLOCK command |
| POST | /bikes/:id/unlock | Rider | qr_payload; creates a rental (201), saves price and updates bike atomically |
| POST | /bikes/:id/location | Device key | lat (-90..90), lng (-180..180) |
| GET | /bikes/:id/location | Bearer | Latest coordinates |
| GET | /rentals/history | Bearer | Current user's ride history |
| POST | /rentals/:id/end | Owning user | end_station_id; locks and returns bike (200); repeated end returns 409 |
| POST | /reports | Bearer | bike_id, report_type, category, description; optional ride_id (must be your ride on that bike), photo_url |
| GET | /reports | Admin | Optional status filter |
| GET | /admin/stats | Admin | Aggregate application statistics |

Bearer requests use Authorization: Bearer <token>. Devices send x-device-key matching DEVICE_KEY. Users cannot self-register as admins. Each rider and bike can have only one active ride.

### Postman verification

Use the current [module exports](postman/parts/README.md), or import [M3 - All](postman/parts/all.postman_collection.json). Run the whole collection in order with one iteration. The Authentication folder must run first. Login saves riderToken/adminToken and unlock saves rentalId. Every request is enabled, including negative cases; exports contain empty tokens and the shared demo device key.

The original collection under postman/collections and postman/users.postman_collection.json are older resources with different variable names and skipped placeholders. They are retained for historical compatibility; use postman/parts for the current M3 submission.

[Passing Postman screenshot](postman/results/all-green.jpg) and [sanitized Newman results](postman/results/all-summary.json) are included. The collection creates demo records, updates profile/location and returns bike 1 to station 2. Rebuild fixtures for a pristine run.

### Automated regression tests

Run npm test with a local DATABASE_URL whose PostgreSQL user can create databases. Tests create a uniquely named bike_api_test_<process ID> database, apply scripts 01–05, start the API on a temporary port, and remove only that test database afterward. They leave your configured demo database untouched.

Coverage includes all body endpoints, malformed IDs and types, authentication/authorization, profile privacy, report ownership, ride rollback and station capacity, concurrent unlocks and concurrent admin status updates.

The nodemon-only minimatch override selects a patched release for two dependency advisories; npm audit checks development and production dependencies.

### Sustainability assumptions

Completed rides currently use a fixed illustrative distance of 6 km, 120 grams of CO2 per km and 30 calories per km. These are project assumptions rather than GPS measurements or production billing calculations.
