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
DBMS: PostgreSQL <version, e.g. 17> (13 or newer is required for gen_random_uuid())
Database name: smart_bike_rental
Scripts are in the schema/ folder. For a fresh empty database run 01 through 04 in order. `00_reset.sql` is an optional destructive development reset; see the reset instructions below before using it.
01_create_tables.sql - all 10 tables, keys, CHECK constraints, ON DELETE rules (re-runnable: drops first)
02_constraints_indexes.sql - indexes, including the partial unique indexes (one active ride per rider and per bike, one default payment method per user)
03_seed_data.sql - sample rows for every table, plus commented-out statements that must be rejected by the constraints
04_m3_alterations.sql - Milestone 3 lock/location, sustainability and phone fields; run once per rebuilt database

06_favorite_stations.sql - favorite stations table (safe to re-run; needed for the ★ button)

07_pricing_and_costs.sql - per-km pricing and ride cost (safe to re-run; required by the API)

08_features.sql - reservations, subscriptions and ride ratings (safe to re-run; required by the API)
## Features added after Milestone 3

| Feature | Where | API |
|---|---|---|
| Arabic / English, right-to-left | button in the top bar | — |
| Dark mode | button in the top bar | — |
| Reserve a bike for 10 minutes | Bikes | `POST /api/bikes/:id/reserve`, `GET`/`DELETE /api/reservations/me` |
| Daily, weekly, monthly passes with a student discount | Plans | `GET`/`POST /api/subscriptions` |
| Forgot password | Sign in | `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` |
| Ride rating (stars and comment) | ride summary, History; admins: Ratings | `POST /api/rides/:id/rating`, `GET /api/admin/ratings` |
| Points and CO2 ranking | Ranking | `GET /api/leaderboard` |
| Empty / full station alerts and moving bikes | Admin, Alerts | `GET /api/admin/alerts`, `POST /api/admin/relocate` |

Setup on an existing database: run `schema/08_features.sql`, then `npm install`.

- **Password reset mail:** set `SMTP_URL`, `MAIL_FROM` and `APP_URL` in `.env`. Without `SMTP_URL` the link is printed in the server console (nothing is sent; with `NODE_ENV=production` the link is not printed either).
- **Subscriptions:** rides unlocked while a pass is active cost nothing. Payments are simulated, as elsewhere in the app. The student discount relies on the affiliation chosen at registration, which is not verified.
- **Tests:** import `postman/collections/Smart_Bike_Features.postman_collection.json` and run it in order on a freshly built database, with `test_password` set to the password of the accounts in `schema/05_test_users.sql`.

## Backend

### Setup and Run

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file based on `.env.example` and configure the required environment variables.

3. Start the development server:

   ```bash
   npm run dev
   ```

The API runs locally at `http://localhost:3000`.

### API Endpoint Table

All paths below include `/api`. Availability is checked against `src/routes/index.js` on main at commit `1f1e686`. "Pending" paths are the task-plan targets; their owners must confirm the final payloads and access rules before enabling their Postman requests.

| Method | Endpoint | Authentication | Availability / purpose |
|---|---|---|---|
| GET | `/api/health` | None | Available; returns `{"status":"ok"}`. |
| POST | `/api/auth/register` | None | Available; body: `full_name`, `email`, `password` (8+ characters), optional `affiliation` (`student`, `staff`, `other`). Creates a rider. |
| POST | `/api/auth/login` | None | Available; body: `email`, `password`. Returns `token` and `user`. |
| GET | `/api/auth/whoami` | Bearer token | Available; temporary token check, returns `id` and `role`. |
| GET | `/api/bikes/:id/location` | Bearer token | Available; bike ID. Returns `bike_id`, `lat`, `lng`, `location_updated_at`; coordinates may be null. |
| POST | `/api/bikes/:id/location` | `x-device-key` header | Available; bike ID; body: `lat` (-90..90), `lng` (-180..180). Updates GPS location. |
| GET | `/api/rentals/history` | Bearer token | Implemented but **not mounted**; currently returns 404. US-009. |
| POST | `/api/rentals/:id/end` | Bearer token | Implemented but **not mounted**; currently returns 404. `id` is the ride ID; body: `end_station_id`. US-017. |
| GET, PATCH | `/api/users/me` | To be confirmed | Pending task 1; profile. |
| GET | `/api/users/me/stats` | To be confirmed | Pending task 1; rider statistics. |
| GET, POST | `/api/stations` | To be confirmed | Pending task 2; list/create stations. |
| GET, POST | `/api/bikes` | To be confirmed | Pending task 3; filtered listing / creation with QR. |
| PATCH | `/api/bikes/:id/status` | To be confirmed | Pending task 4; update status. |
| GET | `/api/bikes/:id/lock-status` | To be confirmed | Pending task 4; read lock state. |
| POST | `/api/bikes/:id/unlock` | To be confirmed | Pending task 5; transactional unlock; final prefix must be confirmed by its owner. |
| GET, POST | `/api/reports` | To be confirmed | Pending task 8; list/create reports. |
| GET | `/api/admin/stats` | To be confirmed | Pending task 8; administrator statistics. |

Tasks 1–5 and 8 are not implemented in the current main branch. Task 9 does not connect teammates' routers or alter the server or middleware. Rental routes need their owner to add the mount before they can be exercised over HTTP. The current rental middleware checks token validity, but does not explicitly restrict the role to rider.

### Sustainability Calculations

The current implementation uses the following project assumptions:

- Estimated CO2 saved: 120 grams per kilometer.
- Estimated calories burned: 30 calories per kilometer.
- The current ride-ending implementation assumes a distance of 6 km (6000 meters).

These are illustrative project assumptions, not measured values.

### Postman Collection

Import [Smart_Bike_Rental_API.postman_collection.json](postman/collections/Smart_Bike_Rental_API.postman_collection.json) into Postman. This v2.1 export is the complete task 9 collection. The native resources in `postman/collections/Smart Bike Rental API/` contain only the two rental requests and use the same variable names.

1. Set `base_url` to `http://localhost:3000/api` (no trailing slash).
2. Set a fresh `demo_email` and a local `demo_password` of at least 8 characters. Run the **Available on main** folder in order: registration creates a real test rider, and login saves the returned `token` for subsequent bearer requests. The export contains no password, token, or device key. Clear local secrets before exporting/sharing it.
3. The seed users have placeholder hashes such as `hash_rider_03`, so they cannot log in with a known password. Use registration for the runnable auth checks; it creates a rider with no seeded ride history.
4. `bike_id=1` is a seeded bike. The location read permits null coordinates. To test a write, set local `device_key` to your `.env` `DEVICE_KEY` and `enable_location_write=true`. It writes demo coordinates to that bike. Otherwise the write request is skipped.
5. Negative checks cover missing login fields, a wrong password, missing bearer authentication, and a missing device key. Successful requests assert the actual response fields, not only HTTP status.
6. **Rentals - implemented, not mounted** is skipped by default. Enable `enable_rentals=true` only after the router is connected. Supply a token for the rider who owns `ride_id` (seed active ride `4` belongs to user `3`) and an active `end_station_id` (default `2`). A newly registered rider does not own ride 4. Ending a ride changes data and can only succeed once; the request also requires `enable_end_ride=true`. Restore fixtures before repeating it.
7. **Pending team endpoints** contains request placeholders for the remaining task-plan URLs. It is always skipped until each owner confirms the contract and removes that folder's skip script. Empty JSON bodies are placeholders, not accepted payload examples.

Skipped requests use Postman's [pre-request `pm.execution.skipRequest()` API](https://learning.postman.com/docs/tests-and-scripts/write-scripts/postman-sandbox-reference/pm-execution). Use a current Postman runner that supports it. A skipped request is not a passing endpoint test.

### Resetting Local Demo Data

`schema/00_reset.sql` **deletes all ten application tables and their data**. It is optional and only for a disposable local development database. It refuses database names other than `smart_bike_rental`, uses one transaction, and avoids `CASCADE` so dependencies outside the application block the reset.

Stop the API, select the development `smart_bike_rental` database in pgAdmin, open and execute each whole file separately, checking for errors before continuing:

1. `schema/00_reset.sql` — remove the application tables (skip this for a fresh empty database).
2. `schema/01_create_tables.sql` — recreate the Milestone 2 tables.
3. `schema/02_constraints_indexes.sql` — create indexes.
4. `schema/03_seed_data.sql` — insert demo data.
5. `schema/04_m3_alterations.sql` — apply Milestone 3 columns and constraints, **once per rebuilt database**.

Do not run 04 twice against the same tables. After a full reset and rebuild it must run again because those tables are new. Check readiness with:

```sql
SELECT column_name FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'bikes'
  AND column_name = 'lock_state';
```

Expected: one row. The rebuilt fixtures have 7 users, 4 stations, 8 bikes, and 6 rides; active ride 4 uses bike 4, which should be `in_use` and `UNLOCKED`. The reset removes Postman-created users, so register a new demo rider and log in again afterward.

## Put it online (public link)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/YoussefR07/smart-bike-rental--Prisma-)

`render.yaml` creates one web service (API and frontend on the same link). The database is a free [Neon](https://neon.com) project, which has no expiry date.

1. In Neon, create a project in the Frankfurt region and copy its connection string.
2. Click the button above and paste the string as `DATABASE_URL`.

Tables and demo data are created on the first start.

- **Admin account:** `admin@smartbike.app`. The password is generated: open the service in Render, then Environment, then `ADMIN_PASSWORD`.
- **Riders:** anyone can register from the site.
- **Free plan limits:** the service sleeps when idle, so the first visit is slow. Neon caps monthly compute and storage; see its current [plan limits](https://neon.com/docs/introduction/plans).
