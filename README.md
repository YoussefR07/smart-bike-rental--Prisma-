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
Scripts are in the schema/ folder; run them in numeric order:
01_create_tables.sql - all 10 tables, keys, CHECK constraints, ON DELETE rules (re-runnable: drops first)
02_constraints_indexes.sql - indexes, including the partial unique indexes (one active ride per rider and per bike, one default payment method per user)
03_seed_data.sql - sample rows for every table, plus commented-out statements that must be rejected by the constraints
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

### Implemented Rental Endpoints

| Method | Endpoint | Description | User Story |
|---|---|---|---|
| GET | `/api/rentals/history` | Retrieves the authenticated rider's ride history. | US-009 |
| POST | `/api/rentals/:id/end` | Ends an active ride, records the ending station and calculates sustainability metrics. | US-017 |
| GET | `/api/stations` | Returns all stations with their location, dock capacity and the number of bikes currently available at each station. | US-010 , US-011 , US-012 |
| POST | `/api/stations` | 	Adds a new station. The admin sends the name, latitude, longitude and dock capacity, and the API returns the created station. | US-026 , US-030 |

Both endpoints require rider authentication.

### Sustainability Calculations

The current implementation uses the following project assumptions:

- Estimated CO2 saved: 120 grams per kilometer.
- Estimated calories burned: 30 calories per kilometer.
- The current ride-ending implementation assumes a distance of 6 km (6000 meters).

These are illustrative project assumptions, not measured values.

### Postman Collection

The exported Postman Collection v2.1 JSON file is:

`postman/collections/Smart_Bike_Rental_API.postman_collection.json`

The native Postman collection resources are stored in:

`postman/collections/Smart Bike Rental API/`
