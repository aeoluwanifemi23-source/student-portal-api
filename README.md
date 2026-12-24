# Student Portal API

A REST API where students register, log in and manage their own account. Built with Node.js, Express 5 and MongoDB.

## Features

- Register and log in, with passwords hashed by bcrypt and JWT sessions that last one hour
- Students can only read, change or delete **their own** record
- Name and registration number can be updated. Email is locked.
- Input validation, clear error messages and duplicate checks
- Security headers (Helmet) and a limit on login attempts

## Endpoints

Base URL: `/api/students`

| Method | Endpoint | Login needed | What it does |
|---|---|---|---|
| POST | `/` | No | Register: `name`, `regNumber`, `email`, `password` (8 to 72 characters) |
| POST | `/login` | No | Log in with `email` and `password` |
| GET | `/:id` | Yes | Get your details |
| PUT | `/:id` | Yes | Update `name` and/or `regNumber` |
| DELETE | `/:id` | Yes | Delete your account |

Registering and logging in both return a `token`. Send it with later requests:

```
Authorization: Bearer <token>
```

### Example

```bash
curl -X POST http://localhost:5000/api/students \
  -H "Content-Type: application/json" \
  -d '{"name":"Ada Obi","regNumber":"240405001","email":"ada@example.com","password":"correct-horse"}'
```

### Status codes

| Code | Meaning |
|---|---|
| 400 | Missing or invalid input |
| 401 | Not logged in, or wrong email or password |
| 403 | Someone else's account, or an attempt to change the email |
| 404 | Not found |
| 409 | Email or registration number already in use |
| 429 | Too many login attempts |

## Running it

You need Node.js 20 or newer and a MongoDB database (local or Atlas).

```bash
npm install
cp .env.example .env    # then fill in MONGO_URI and JWT_SECRET
npm run dev
```

The server runs at `http://localhost:5000`.

## Tests

```bash
npm test
```

The tests start a temporary in-memory MongoDB, which downloads the first time. To use a database that is already running, set `TEST_MONGO_URI`. **The tests delete all students** in that server's `student-portal-tests` database.

## Project structure

```
server.js       Connects to MongoDB and starts the server
app.js          Express app
routes/         URL definitions
controllers/    Request handling
middleware/     Login checks and error handling
models/         Mongoose schema
tests/          API tests
```
