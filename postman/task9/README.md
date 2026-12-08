# Task 9 master collection — Step 3

Import Smart_Bike_Rental_API.postman_collection.json into Postman. The collection is named Smart Bike Rental API and contains exactly seven collection variables: baseUrl=http://localhost:3000/api, riderToken (empty), adminToken (empty), bikeId=1, qrPayload=QR-GIU-B001, deviceKey=bike-device-demo-key and rentalId (empty). Collection authorization is Bearer Token using {{riderToken}}.

## 1 - Auth

1. POST /auth/register — register a rider with a unique demo email (201).
2. POST /auth/login — log in as rider@test.com and save riderToken (200).
3. POST /auth/login — log in as admin@test.com and save adminToken (200).
4. GET /auth/whoami — inherit the collection token and verify rider identity (200).
5. GET /auth/whoami — explicitly use No Auth to verify missing-token rejection (401).

Both seeded accounts use the local demo password password123. Public auth requests use No Auth. The master export keeps tokens empty; run the two logins to populate them locally. This stage contains only the requested setup and Auth folder; module coverage remains in ../parts until subsequent master-collection steps.

Validation: all five requests passed all nine assertions in Postman Desktop and Newman. See auth-green.jpg. The Postman test run disabled Keep variable values so the saved collection retains the requested empty token defaults. Each request can also be sent individually; its login script then saves the token for later requests.
