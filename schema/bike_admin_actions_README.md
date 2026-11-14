# Bike admin actions

This contribution implements the existing `bike_admin_actions` entity in
`docs/erd.drawio`. It stores an audit record of an administrator's action on a bike.

## Files

- `bike_admin_actions.sql`: the table, constraints and indexes.
- `bike_admin_actions_seed.sql`: three illustrative actions with a dedicated
  sample administrator, two stations and one bike.

## Run in pgAdmin

1. Open a development PostgreSQL database and its Query Tool.
2. Ensure the team's `users`, `stations` and `bikes` tables already exist.
3. Open and execute `bike_admin_actions.sql` once.
4. Open and execute `bike_admin_actions_seed.sql` once. The final query should
   display three sample action records.

The current shared `01_create_tables.sql` has unrelated dependency errors, so it
cannot yet create the full database as documented. This contribution requires
only `users`, `stations` and `bikes`; coordinate their creation with their owners.
The seed script is for a fresh development database. Repeating it will reject
duplicate sample records; if an error leaves a transaction open, run `ROLLBACK;`
before continuing. Do not delete existing team data to rerun it.

## Fields and relationships

| Field | Type | Meaning |
| --- | --- | --- |
| `bike_admin_action_id` | `SERIAL` | Generated primary key |
| `bike_id` | `INT NOT NULL` | References `bikes(bike_id)` |
| `admin_id` | `INT NOT NULL` | References `users(user_id)` |
| `action` | `VARCHAR(10) NOT NULL` | Nonblank action name |
| `from_station_id` | `INT` | Optional reference to `stations(station_id)` |
| `to_station_id` | `INT` | Optional reference to `stations(station_id)` |
| `performed_at` | `TIMESTAMP NOT NULL` | Defaults to `NOW()` |

Each record has one bike and one user. A bike or user can have many action
records. Each station reference is optional; a station can appear in many records.
All foreign keys use `ON DELETE RESTRICT` to preserve historical references.

## Decisions still requiring the team's backlog

The completed backlog is unavailable, so no fixed action list or action-specific
station rules have been invented. `disable`, `transfer` and `enable` are sample
values only. Confirm the actual action names and user story IDs with the team
before adding an allowed-values check or an entity-to-story traceability entry.
Names longer than 10 characters would require a coordinated SQL and ERD change.

The admin foreign key validates that the user exists; it does not enforce the
user's role. An authorization rule or database trigger can be added once the
team agrees how to enforce admin permissions. Inserting an audit record does
not itself change a bike's station or status.

## Team integration

Merge the table definition into `01_create_tables.sql` after `bikes`, the indexes
into `02_constraints_indexes.sql`, and the sample inserts into
`03_seed_data.sql`. Execute each definition only once: use either these standalone
files or their merged equivalents. Do not run both copies. Keep the current ERD's
seven fields and four relationships aligned with this definition.

## Validation

The contribution was checked in an isolated PostgreSQL environment through
PGlite using the repository's actual `users`, `stations` and `bikes` definitions.
Checks cover valid inserts, optional stations, generated values, invalid foreign
keys, missing/blank/overlength actions, and deletion protection. This verifies
this contribution, not the unrelated incomplete shared scripts.

The contribution was also run successfully through pgAdmin against the local
PostgreSQL 18 `smart_bike_rental` database. Because it initially had no public
tables, the repository's `users`, `stations` and `bikes` definitions were created
first. The action table and its three sample records were then created and
committed successfully. Do not rerun the creation or seed scripts in this database.
