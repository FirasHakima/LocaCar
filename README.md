# LocaCar

LocaCar is a car-rental website and REST API. Customers can browse cars and request reservations; agents can manage fleet and bookings; administrators also have customer, agency, and statistics tools.

The website and API run together on one Node.js server. There is no separate frontend server or frontend build step.

### Vehicle photo credits

- Renault Clio V: [Alexander Migl, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Renault_Clio_V_(2023)_Esprit_Alpine_Auto_Zuerich_2023_1X7A1073.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Peugeot 208: [JustAnotherCarDesigner, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Peugeot_208_001.jpg), [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- BMW X3: [JustAnotherCarDesigner, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:BMW_X3_IV_LWB_001.jpg), [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

## What is included

- Responsive website with a landing page, sign-in, and registration.
- Customer driver-profile setup, vehicle search and filters, booking requests, and booking history.
- Agent tools for reviewing reservations and managing fleet/customer records.
- Admin dashboard, statistics, and management of vehicles, customers, and rental agencies.
- Locally bundled photos for the demo Renault Clio, Peugeot 208, and BMW X3; other vehicle models use the vector illustration fallback. No external image service is needed to run the site.
- Express REST API, Prisma database access, Zod request validation, JWT authentication, and API documentation.
- Seed data and Vitest/Supertest smoke tests.

There is no payment integration. A customer submits a booking request; an agent or administrator confirms it.

## Technology

- Node.js 20+
- Express 5
- Vanilla JavaScript, HTML, and CSS for the frontend
- Prisma 5 and MySQL/MariaDB
- Zod, Argon2, JWT, Vitest, and Supertest

## Quick start on this computer

### Start the app

1. Open the XAMPP Control Panel and start **MySQL**. On this computer, standalone MySQL already uses port `3306`, so XAMPP MariaDB is configured to use port `3307`.
2. Open the project folder in VS Code and open **Terminal → New Terminal**.
3. If this is the first run on a new checkout, install packages once:

   ```powershell
   npm install
   ```

4. Start the website and API:

   ```powershell
   npm run dev
   ```

5. Keep the terminal and XAMPP MySQL running. Open <http://localhost:4000>.

Apache is optional. It is only needed for XAMPP's phpMyAdmin; Express serves the LocaCar website. The API health check is at <http://localhost:4000/api/health>, and interactive API documentation is at <http://localhost:4000/api-docs>.

The databases on this computer have already been created, migrated, and seeded. Do not recreate or delete them for normal runs.

### Demo accounts

| Role | Email | Password | What to demonstrate |
|---|---|---|---|
| Client | `client@locacar.test` | `Client123!` | Search vehicles, request a booking, view or cancel own bookings |
| Agent | `agent@locacar.test` | `Agent123!` | Review, confirm, cancel, or complete reservations; manage fleet and customers |
| Admin | `admin@locacar.test` | `Admin123!` | Agent tools plus dashboard statistics and agency management |

These are demo credentials for local presentation only. Do not reuse them for a public deployment.

## Presentation-day checklist

1. Start **MySQL** in the XAMPP Control Panel. Confirm it is running on port `3307`. Apache is not required for the LocaCar site.
2. Open a terminal in this project folder and run `npm run dev`.
3. Wait for the terminal to report that the API is running on port `4000`.
4. Open <http://localhost:4000> and use one of the demo accounts above.
5. To show a complete reservation flow:
   - Sign in as **Client**, choose a vehicle, set future pickup/return dates, and submit the booking request.
   - Sign out, sign in as **Agent**, open **Reservations**, and confirm the request.
   - Use **Complete** when demonstrating the end of the rental, or sign in as **Admin** to show statistics and management screens.
6. Keep XAMPP and the terminal open throughout the presentation. At the end, press **Ctrl+C** in the terminal to stop the Node.js server.

If port `4000` is already in use, another app server may still be running. Reuse the existing server or stop it with **Ctrl+C** in the terminal where it was started; do not start a second copy on the same port.

## Setup on a new machine

### Requirements

- Node.js 20 or newer and npm
- MySQL 8+ or MariaDB 10.4+
- XAMPP is optional, but is the database installation used by this project on the current computer

### Configure the database

The local `.env` file is ignored by Git and must not be committed. If it does not exist on a new checkout, copy `.env.example` to `.env`, then set the database URLs and a private JWT secret.

On this computer, XAMPP MariaDB uses port `3307` because the separate Windows MySQL service owns port `3306`. The XAMPP configuration is at `C:\xampp\mysql\bin\my.ini`; its `[client]` and `[mysqld]` port settings are `3307`. The project connects only to `127.0.0.1:3307`.

A default XAMPP installation may have a local `root` account with no password. That is suitable only for local development; never expose this database to a public network. If your database has a password, update both URLs in `.env` to use it. For example:

```env
DATABASE_URL="mysql://root:YOUR_PASSWORD@127.0.0.1:3307/locacar"
DATABASE_URL_TEST="mysql://root:YOUR_PASSWORD@127.0.0.1:3307/locacar_test"
```

If your database uses another host or port, use those values instead. Special characters in a password must be URL-encoded.

Create the development and test databases if they do not already exist. In PowerShell with this computer's XAMPP installation:

```powershell
& 'C:\xampp\mysql\bin\mysql.exe' -h 127.0.0.1 -P 3307 -u root -e "CREATE DATABASE IF NOT EXISTS locacar; CREATE DATABASE IF NOT EXISTS locacar_test;"
```

If you set a MySQL password, add `-p` to the command so the client prompts you for it; do not put a real password into a shared script.

### Install, migrate, and seed

Run these commands from the project folder:

```powershell
npm install
npx prisma generate
npx prisma migrate deploy
npm run seed
```

`migrate deploy` applies the checked-in database migrations. `npm run seed` creates the demo accounts, a sample agency, vehicles, and the demo customer's driver profile. It is intended for local/demo data; do not run it against a production database.

## Environment variables

Set these in `.env`. The provided `.env.example` contains local development examples; use your own database settings and JWT secret.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Main MySQL/MariaDB database used by the running app and Prisma CLI |
| `DATABASE_URL_TEST` | Separate database used by tests when `NODE_ENV=test` |
| `JWT_ACCESS_SECRET` | Private signing secret; must be at least 16 characters |
| `JWT_REFRESH_TTL_DAYS` | Refresh-token lifetime in days; default is `7` |
| `PORT` | Website and API port; default is `4000` |
| `NODE_ENV` | `development`, `test`, or `production` |
| `CORS_ORIGIN` | Allowed origin for cross-origin API clients; default is `http://localhost:5173` |
| `RATE_LIMIT_WINDOW_MINUTES` | Authentication rate-limit window; default is `15` |
| `RATE_LIMIT_MAX_REQUESTS` | Failed authentication requests allowed per window; default is `5` |
| `TRUST_PROXY` | Number of trusted proxy hops; default is `1` for the supplied local setup |

The frontend is served from the same origin as the API, so no separate Vite server or CORS setup is needed for normal use.

## Project layout

```text
public/                 Website HTML, CSS, JavaScript, and favicon
src/
  app.js                Express app, middleware, static website, and route mounting
  server.js             Starts the HTTP server
  config/               Environment validation
  controllers/          HTTP request/response handlers
  database/             Prisma client
  middlewares/          Authentication, permissions, validation, and error handling
  repositories/          Database queries
  routes/               API route definitions
  services/             Business rules
  utils/                Shared helpers, errors, JWT, and password utilities
  validators/            Zod request schemas
prisma/
  schema.prisma          Database models and relations
  migrations/            Versioned database schema changes
  seed.js                Demo data
tests/
  app.test.js            API and website smoke tests
.env.example             Safe template for local environment settings
README.md                Setup, usage, API, and presentation guide
```

## How to use the website

### Customer

1. Sign in with the Client demo account, or create an account. New accounts collect driver details because the API requires a customer profile to reserve a car.
2. Browse the fleet. Search by brand/model/location, filter by category, or set a maximum daily price.
3. Select a car, choose pickup and return dates, review the estimate, and submit a booking request.
4. Open **My bookings** to see its status or cancel a pending/confirmed booking.

### Agent

Agents can see all reservations, confirm pending requests, cancel active requests, and complete confirmed rentals. They can also update vehicle inventory and customer details.

### Administrator

Administrators can use the agent tools, see general business statistics, create/update/delete agencies, and delete vehicles or customer records where allowed by the API.

## Reservation rules

- Dates are sent to and stored by the API in UTC.
- The total uses the vehicle's daily rate multiplied by whole rental days; the minimum charge is one day.
- The return date must be after the pickup date, and pickup cannot be in the past.
- A vehicle cannot have overlapping `PENDING` or `CONFIRMED` reservations.
- New reservations start as `PENDING`. Staff can confirm them; confirmed reservations can later be completed or cancelled.
- Vehicle locking in a database transaction prevents overlapping reservations from being accepted simultaneously.

## API reference

Open <http://localhost:4000/api-docs> for the interactive Swagger reference. API routes (except health and authentication entry points) require a bearer access token.

| Route | Purpose | Access |
|---|---|---|
| `GET /api/health` | Check that the server is responding | Public |
| `POST /api/auth/register` | Register a client account | Public |
| `POST /api/auth/login` | Sign in; returns access token and refresh cookie | Public |
| `POST /api/auth/refresh` | Rotate refresh cookie and return a new access token | Refresh cookie |
| `POST /api/auth/logout` | Revoke refresh cookie | Public |
| `POST /api/auth/logout-all` | Revoke all of the current user's refresh tokens | Authenticated |
| `GET /api/auth/me` | Get current user | Authenticated |
| `/api/vehicles` | List/detail and create/update/delete vehicles | Authenticated; create/update agent/admin, delete admin |
| `/api/agencies` | List/detail and manage pickup agencies | Authenticated to read; admin to manage |
| `/api/customers` | List and manage driver profiles | Staff can list; clients can create/manage own profile; admin can delete |
| `/api/reservations` | List/detail/create/cancel reservations | Authenticated; clients are restricted to their own bookings |
| `POST /api/reservations/:id/confirm` | Confirm a pending reservation | Agent/admin |
| `POST /api/reservations/:id/complete` | Complete a confirmed reservation | Agent/admin |
| `GET /api/reservations/recent` | Show latest reservations | Agent/admin |
| `GET /api/statistics/general` | General business counts | Admin |
| `GET /api/statistics/reservations?year=2026` | Yearly reservation totals and revenue | Admin |

Vehicle listing supports `page`, `limit`, `brand`, `category`, `maxPrice`, `available`, `sortBy`, and `order` query parameters. Reservation listing supports pagination and filters such as `status`, `vehicleId`, and `customerId`.

When an agent or administrator creates a reservation through the API, the request must include a `customerId`. Client bookings use the signed-in client's own driver profile.

## Database model overview

- **User** stores login identity, password hash, and role (`CLIENT`, `AGENT`, `ADMIN`).
- **Customer** stores driver/contact details and links one-to-one to a user. A user and a customer profile are separate records.
- **Agency** stores a rental location and can have many vehicles.
- **Vehicle** stores the car, category, price, availability, and agency.
- **Reservation** links a customer and vehicle with dates, total price, and status.
- **RefreshToken** stores a hash of each refresh token, not the clear-text token.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start website and API with Node watch mode |
| `npm start` | Start website and API without watch mode |
| `npm test` | Run Vitest/Supertest checks |
| `npm run seed` | Insert demo data into the database in `DATABASE_URL` |
| `npx prisma generate` | Generate the Prisma client |
| `npx prisma validate` | Validate the Prisma schema |
| `npx prisma migrate deploy` | Apply checked-in migrations |
| `npx prisma migrate dev` | Create/apply migrations during development |

## Tests

Tests use `DATABASE_URL_TEST` when Vitest sets `NODE_ENV=test`; they should not write to the main `locacar` database. The test database must exist and have the migration and demo data applied once. Prisma CLI normally reads `DATABASE_URL`, so temporarily point it at the test database for setup:

```powershell
$env:DATABASE_URL = "mysql://root@127.0.0.1:3307/locacar_test"
npx prisma migrate deploy
npm run seed
Remove-Item Env:DATABASE_URL
npm test
```

If your local database needs a password, use the matching test connection URL above. The regular test command is simply `npm test`.

## Troubleshooting

### The browser says it cannot connect

Make sure XAMPP **MySQL** is running, then start the Node server with `npm run dev`. Apache alone does not run the LocaCar API.

### `P1001` or “Can't connect to MySQL”

Start XAMPP MySQL and check that it is listening on port `3307`. Confirm `DATABASE_URL` and `DATABASE_URL_TEST` in `.env` point to the intended server. A standalone MySQL service on `3306` is separate from XAMPP MariaDB on `3307`.

### `P1000` or “Authentication failed”

The username/password in `.env` does not match the selected database server. The default local XAMPP `root` account often has no password; if you configured one, put it in both database URLs. Do not reset or delete databases to fix a connection string.

### The page loads but there are no vehicles

Check that you signed in, XAMPP MySQL is running, and the development database has been migrated and seeded. For the local database, run `npx prisma migrate deploy` and `npm run seed` from the project folder.

### `EADDRINUSE` or port 4000 is busy

Another server is already using the API port. Find the terminal running it and press **Ctrl+C**, or open the already-running site. Do not start a second server on port `4000`.

### Login is temporarily rate-limited

After repeated failed authentication attempts, wait for the configured window (`15` minutes by default) and check the email/password. Successful authentication requests do not consume the failed-attempt limit.

## Security and demo limitations

- Access tokens are short-lived JWTs; refresh tokens are held in an HTTP-only cookie and stored in the database as hashes.
- Passwords are hashed with Argon2.
- Helmet, CORS configuration, input validation, and authentication rate limiting are enabled.
- The supplied demo accounts, blank-password XAMPP setup, and seeded data are for local presentation only—not production.
- Never share or commit `.env`. Give production databases a dedicated user/password and use a strong private JWT secret.
