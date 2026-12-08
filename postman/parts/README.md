# Milestone 3 module collections

Import the v2.1 JSON for your module. Each collection is named M3 - <module> and starts with rider and admin login requests. Run the entire collection in order, one iteration. The All collection runs all seven modules with shared login requests.

## Local setup

1. Configure DATABASE_URL, JWT_SECRET, PORT=3000 and DEVICE_KEY=bike-device-demo-key in your ignored .env.
2. On a disposable local smart_bike_rental database, execute schema/01_create_tables.sql through schema/05_test_users.sql in numeric order. Script 01 deletes existing application tables. Script 05 supplies working bcrypt hashes for rider@test.com and admin@test.com (both password123).
3. Run npm install, then npm run dev.
4. Run the collection. It saves login tokens and rentalId locally. Exports intentionally start with empty tokens and rentalId; Postman uses the exported variable values as initial/current defaults.

All requested variables are included: baseUrl, riderToken, adminToken, bikeId, qrPayload, deviceKey and rentalId. Rider/admin requests use their respective bearer token; device requests use No Auth and x-device-key. Negative requests explicitly omit or change the relevant credential/payload.

## Coverage

| Module | Collection requests | Assertions |
| --- | ---: | ---: |
| Users | 6 | 8 |
| Stations | 6 | 8 |
| Bikes | 9 | 11 |
| Unlock | 7 | 10 |
| Rentals | 6 | 10 |
| Location-lock | 7 | 11 |
| Reports-admin | 7 | 9 |
| All | 36 | 43 |

Every request has a status assertion. Additional checks verify login tokens, rental ownership, completed history, lock commands and persisted coordinates. No requests are skipped. Bike creation performs one additional setup GET to find an unused four-character code. Unlock and Rentals include ride setup/cleanup so each module can run independently.

These tests create stations, bikes, reports and completed rides, update a profile/location, and return the demo bike to station 2. Rebuild the demo database before a pristine repeat. Never run against production.

## Command-line verification

Run the same exported scripts using Postman's Newman runner:

```powershell
npm exec --yes --package=newman -- newman run postman/parts/all.postman_collection.json
```

For a Postman screenshot, import all.postman_collection.json, select M3 - All, choose Run, leave all requests enabled and use one iteration. Capture the Results view after it shows all 43 assertions passed. A Newman pass does not by itself provide a Postman app screenshot.

The local setup for this submission uses an isolated PostgreSQL 18 cluster on localhost:5433, explicitly requested because the existing localhost:5432 credentials were rejected. This machine's connection password stays in .env and is never exported.

## Postman app verification

The M3 - All collection also passed in Postman Desktop on December 8, 2026: 43 passed, 0 failed, 0 skipped, 0 errors. See ../results/all-green.jpg. Authentication is the first folder so Postman preserves login-first execution when importing.
