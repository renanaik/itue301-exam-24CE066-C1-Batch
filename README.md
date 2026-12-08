# SwiftParcel Courier Booking & Tracking System

SwiftParcel lets customers register, book parcels, track delivery status, and cancel booked parcels. Agents can advance parcel status and change hub availability.

## Technology and structure

| Area | Technology |
| --- | --- |
| Frontend | React, Vite, React Router, Context API, Lucide React, JavaScript |
| Backend | Node.js, Express, JWT, bcrypt, node-cache, EventEmitter |
| Database | MongoDB and Mongoose |

```text
.
├── frontend/
│   ├── src/auth/          AuthContext and session provider
│   ├── src/components/   NavBar, ProtectedRoute and ParcelCard
│   ├── src/pages/        Login, BookParcel, MyParcels and AgentPanel
│   ├── src/services/     Shared API client
│   └── scripts/          Eager versus lazy build measurement
├── backend/
│   ├── app.js            REST routes
│   ├── server.js         MongoDB connection and API startup
│   ├── models.js         Customer, Hub and Parcel schemas
│   ├── middleware/      Logging, JWT, role checks, validation and errors
│   ├── events/          Parcel EventEmitter
│   ├── listeners/       Asynchronous notification logging
│   ├── seed.js          Initial hubs and optional demo users
│   └── test/             Model and HTTP integration tests
├── .env.example         Reference backend settings
└── .gitignore
```

## Installation and startup

Use Node.js 22.13 or later and a running MongoDB server. Run these commands from the repository root.

```sh
npm --prefix backend ci
npm --prefix frontend ci
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

| File | Setting | Value or purpose |
| --- | --- | --- |
| `backend/.env` | `MONGODB_URI` | Defaults in the example to `mongodb://127.0.0.1:27017/swiftparcel` |
| `backend/.env` | `JWT_SECRET` | Set a private random value, for example the output of `openssl rand -hex 32` |
| `backend/.env` | `PORT` | API port, normally `3001` |
| `backend/.env` | `FRONTEND_URL` | Allowed browser origin, normally `http://localhost:5173` |
| `backend/.env` | `DEMO_AGENT_PASSWORD` | Set before seeding to create `agent@swiftparcel.test` |
| `backend/.env` | `DEMO_CUSTOMER_PASSWORD` | Optional password for `customer@swiftparcel.test` |
| `frontend/.env` | `VITE_API_URL` | API base, normally `http://localhost:3001/api/v1` |

Seed once after configuring the backend. The seed adds Anand, Ahmedabad, and Vadodara hubs plus any demo accounts you configured. Re-running it preserves the existing hubs and accounts, including existing passwords.

```sh
npm --prefix backend run seed
npm --prefix backend start
```

In another terminal run `npm --prefix frontend run dev` and open the URL printed by Vite. Use **Create an account** on the login screen, then sign in, book two parcels, and cancel one in **My Shipments**. Sign out and use the seeded agent account to advance the other parcel and toggle a hub.

For a production frontend build, run `npm --prefix frontend run build`. Serve `frontend/dist` with a fallback to `index.html` for browser routes. Set `FRONTEND_URL` to the origin used by that server and set `VITE_API_URL` before building.

## REST API

All paths below are relative to `/api/v1`. Send JSON for request bodies and `Authorization: Bearer <token>` for protected routes.

| Method and path | Access | Request and successful response |
| --- | --- | --- |
| `POST /auth/register` | Public | `name`, `email`, `password`, optional `phone`. Returns the customer summary, HTTP 201. |
| `POST /auth/login` | Public | `email`, `password`. Returns `token`, `role`, and `customer`, HTTP 200. |
| `POST /parcels` | Customer | `originHubId`, `destinationCity`, numeric `weightKg` from 0.1 to 30, and `serviceType` (`standard` by default or `express`). Returns the booked parcel, HTTP 201. |
| `GET /parcels` | Customer or agent | Customers receive their own parcels. Agents receive all parcels. Returns a JSON array, HTTP 200. |
| `PATCH /parcels/:id/cancel` | Customer | Use the tracking ID or MongoDB ID. The owner can cancel a booked parcel. Returns the updated parcel, HTTP 200. |
| `PATCH /parcels/:id/status` | Agent | Use the MongoDB ID and send `{ "status": "in-transit" }` or the next allowed status. Returns the updated parcel, HTTP 200. |
| `GET /hubs` | Public | Returns hubs and their availability, HTTP 200, with `X-Cache: HIT` or `X-Cache: MISS`. |
| `PATCH /hubs/:id` | Agent | Use the MongoDB ID. A request without a body toggles hub availability and returns the updated hub, HTTP 200. |

The existing `GET /parcels/my` URL continues to work for customer clients.

Errors are JSON with a message and HTTP 400 for validation or invalid transitions, 401 for invalid credentials or a missing or invalid JWT, 403 for a role or ownership failure, 404 for missing resources or routes, and 409 for duplicate accounts.

Registration always creates a customer. Passwords are hashed with bcrypt. Login issues a one-hour HS256 JWT. The browser keeps the session in session storage and clears it on logout or an authentication failure from a protected endpoint. React routes enforce roles for navigation, and the API independently verifies and authorizes every protected request.

Bookings require an operational origin hub. MongoDB stores the customer and hub references, destination, service, weight, tracking ID, charge and status. The server rounds `(50 + 20 × weightKg) × multiplier` to the nearest rupee. The express multiplier is 1.5 and the standard multiplier is 1. Tracking IDs have a unique index, and customer history has a compound index on customer ID and creation date. Agents advance a parcel from **booked → in-transit → out-for-delivery → delivered**. Cancellation moves a booked parcel directly to the terminal **cancelled** state. Status updates check the prior status atomically.

## Caching and events

The first `GET /hubs` reads MongoDB and returns `X-Cache: MISS`. The API stores that list in node-cache for 60 seconds. Later requests within that window return `X-Cache: HIT` and skip the database query. Updating a hub invalidates the list immediately. The request logger prints method, path, response code, and server-side duration.

The API emits an EventEmitter notification after a successful booking, cancellation, or status update. The listener logs a queued message and a completion message two seconds later. This is a local notification demonstration using server logs. Multiple API instances could use a shared Redis cache with shared invalidation and a durable queue with worker processes for notification delivery.

### Hub response timing

Measured against local MongoDB over loopback HTTP using the integration suite. Each sample includes the complete request and JSON parsing. The suite alternates a fresh database read with a cached request.

| Cache result | Requests | Median (ms) | Min (ms) | Max (ms) |
| --- | ---: | ---: | ---: | ---: |
| MISS | 10 | 3.343 | 2.609 | 8.193 |
| HIT | 10 | 2.225 | 1.191 | 3.139 |

## Build comparison

From the repository root, run `npm --prefix frontend run measure`. The script builds the same source twice with Vite, replacing the lazy import with a static import for the eager build. The table counts entry JavaScript plus any statically imported JavaScript. Gzip values use level 9 per file.

| Production build | JavaScript bytes | Gzip bytes |
| --- | ---: | ---: |
| Eager initial | 296,556 | 92,260 |
| Lazy initial | 295,516 | 92,397 |
| Separate lazy AgentPanel chunk | 3,161 | 1,367 |

The lazy entry is 1,040 raw bytes smaller and 137 gzip bytes larger in this build. Customers still avoid requesting and evaluating the separate agent chunk. To see the request timing, open Chrome DevTools Network, load the login page, then sign in as an agent and look for `AgentPanel-*.js`.

## Testing

```sh
npm --prefix frontend run lint
npm --prefix frontend run build
npm --prefix backend test
TEST_MONGODB_URI=mongodb://127.0.0.1:27017 npm --prefix backend test
```

The first backend test command runs schema validation. Setting `TEST_MONGODB_URI` also starts a real API server on a free local port and creates an isolated MongoDB database that is dropped on completion. It exercises all eight endpoints, registration and login failures, role restrictions, customer ownership, parcel validation, server-calculated charges, status progression, cache invalidation, and completion of asynchronous notification logs. It prints client-observed cache response times in milliseconds, including loopback HTTP and JSON parsing.

The production frontend was also exercised in headless Chrome against the seeded API and MongoDB. The browser run verified registration, login, route protection, booking and the displayed charge, filtering, cancellation, agent status progression, hub updates, and on-demand loading of the AgentPanel chunk.

## Practical report screenshot checklist

- [ ] Component files and protected routes in `frontend/src/App.jsx`, including Suspense.
- [ ] Browser registration, booking with a tracking ID, filtering, cancellation and agent status controls.
- [ ] Logger, auth guard, role authorization, booking validation and JSON error middleware.
- [ ] Customer, Hub and Parcel schemas and indexes in `backend/models.js`.
- [ ] Two hub requests showing `MISS` then `HIT`, followed by a hub update and a new `MISS`.
- [ ] Cache response timing table from the MongoDB integration suite.
- [ ] Notification queue and completion log entries for the same tracking ID.
- [ ] Eager/lazy build comparison and browser Network showing when the agent chunk loads.
