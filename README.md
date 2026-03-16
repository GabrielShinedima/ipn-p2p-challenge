# Instant Payments Namibia (IPN) – P2P Payment Integration
# Developer Integration Challenge Submission
# Candidate: Gabriel Shinedima
# Role: Senior Specialist – Developer

# 1. Overview
This project implements a compact Person‑to‑Person (P2P) Payment Portal based on the Instant Payments Namibia (IPN) Developer Integration Challenge.
The application allows a user to:

Capture payment details
Validate required input
Submit the request according to the Mock API Specification
Display the outcome (SUCCESS or FAILED)
Show transaction ID, client reference, and message
(Optional enhancements) manage participants, view history, and export PDFs

This solution includes both a full UI application and a local mock API that simulates server‑side validation rules exactly as described in the challenge brief.


# 2. Setup Instructions
Prerequisites

Node.js 18+
npm 9+
Expo CLI (bundled in project workflow)
Postman or Thunder Client (for testing the mock API)

A) Install Project Dependencies
npm install
``
B) Start the Local Mock API
This simulates the /api/p2p-payment endpoint .
npm run mock:server


API starts at:

POST http://localhost:3001/api/p2p-payment
GET  http://localhost:3001/api/transactions
Health: http://localhost:3001/health

A db.json file will be created automatically to store transaction attempts.

C) Start the Application
npx expo start -c

You can open:

Web (recommended for desktop screenshots)
Expo Go on mobile (if using LAN mode)


Note: If testing on a mobile device, replace localhost with your computer’s LAN IP in the API client (e.g., http://192.168.0.x:3001).


# 3. Assumptions Made
To fill in gaps not explicitly defined in the brief, the following reasonable assumptions were made:
✔ A local mock API is permitted
The brief says candidates may simulate the P2P endpoint.
Therefore, the server/mock.js implementation is fully aligned with the required field validation and error codes.
✔ Sender account is obtained from participant registration
Because the brief does not specify how sender details are stored, the app generates a unique internal sender_account for each participant during the registration process.
✔ Insufficient funds (ERR005) logic is simulated
Since the brief does not define real balance checking, this solution uses the common rule:

amount > 50000 => ERR005 (Insufficient Funds)


✔ Duplicate clientReference is allowed in client-side history
Only the mock API enforces unique clientReference per transaction attempt.
✔ No authentication required
The brief states authentication is out of scope, so login is simulated via local storage (IndexedDB/SQLite) for functionality.
✔ Currency is always NAD
The mock API validates any other currency as ERR003.


# 4. How the Integration Was Implemented

A) Client Generates a Unique Client Reference
Inside P2PScreen.js, every P2P transaction uses:

REF-YYYYMMDD-HHMMSS-RAND
REF-20260313-153012-X9F3

B) Input Validation (Client-Side)
Before allowing submission:

Sender account → 10 digits
Receiver account → 10 digits
Amount → number > 0
Reference → 1–50 characters
Currency → NAD only
Bank and Account Type selected

If validation fails → submission is blocked.


C) Sending the Payment Request
Request structure strictly follows the Mock API Specification:

{
  "clientReference": "...",
  "senderAccountNumber": "...",
  "receiverAccountNumber": "...",
  "amount": 0,
  "currency": "NAD",
  "reference": "..."
}


The frontend can call:

Local in-app mimic (p2pPayment.js), or
Real HTTP mock server (httpP2PClient.js)

The default implementation uses the local spec-compliant mock, but you may switch to the HTTP mock in one line.



D) Processing API Response
The app displays:

status (SUCCESS or FAILED)
transactionId (when successful)
clientReference
message

A PDF receipt is also offered with:

Formal layout
A4 rendering
Branding (Namibia Payments Gateway)
Verified stamp


E) Persistence
The app persists transaction history locally:

Web: IndexedDB
Mobile: SQLite
Mock API: server writes real JSON logs to server/db.json

Users can:

View past transactions
Filter ALL / SUCCESS / FAILED
Export history PDF

(All optional enhancements — not required by the brief.)


# 5. Screens Included
✔ Required by IPN:

P2P Payment Form
Transaction Result Screen

✔ Additional Value-Added Screens:

Landing with radio selection
Login (Client/Admin)
Register (Provision Participant)
Admin Dashboard (Add/Edit/Delete/Promote/Demote)
Transaction History modal
PDF exports (single transaction + history + confirmation doc)



# 6. Testing with Postman
Success example:

POST /api/p2p-payment

{
  "clientReference": "REF-20260313-001",
  "senderAccountNumber": "1234567890",
  "receiverAccountNumber": "0987654321",
  "amount": 150.00,
  "currency": "NAD",
  "reference": "Lunch payment"
}


Error examples

Missing fields → ERR001
Invalid account format → ERR002
USD currency → ERR003
Zero/negative amount → ERR004
Amount > 50000 → ERR005
Random internal error → ERR006

List all attempts:

GET /api/transactions


# 7. Repository Contents

Complete source code
Mock API server
Full UI implementation
Local persistence
PDF generation
Admin management (optional enhancement)

# 8. License
This submission is provided solely for the IPN Developer Integration Challenge and is not intended for production use.


# 9. Contact
For assessment purposes:
Gabriel Shinedima – Senior Specialist Developer
0816879713
gabrielshinedima@gmail.com