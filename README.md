# EventHive API

A REST API for event management and ticket booking. Organizers create and manage events, and attendees browse events, book tickets, and cancel bookings.

**Live URL:** [https://eventhive-server-omega.vercel.app](https://eventhive-server-omega.vercel.app)
**GitHub Repository:** [https://github.com/Afridium/EventHive](https://github.com/Afridium/EventHive)

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Setup Instructions](#setup-instructions)
- [Environment Variables](#environment-variables)
- [Authentication](#authentication)
- [Response Format](#response-format)
- [API Endpoints](#api-endpoints)
  - [Auth](#auth)
  - [Events](#events)
  - [Bookings](#bookings)
- [Business Rules](#business-rules)

---

## Overview

EventHive has two roles:

- **organizer**: creates, updates and deletes their own events.
- **attendee**: browses events, books tickets and cancels their own bookings.

Organizers can also book tickets for events created by other organizers, but not for their own events.

## Features

- JWT authentication with role-based access control (`attendee`, `organizer`)
- Password hashing with bcrypt
- Event CRUD with ownership checks
- Case-insensitive event search (`ILIKE` on title and description)
- Ticket booking with automatic seat management
- Booking cancellation that returns seats to the event
- Consistent JSON error format with field-level details
- Global error handler and JSON 404 for unknown routes

## Tech Stack

- Node.js, Express
- TypeScript
- PostgreSQL (`pg`)
- JSON Web Token (`jsonwebtoken`)
- bcrypt

## Project Structure

```
src/
├── config/            # env and database setup
├── middleware/        # auth, not-found and global error handlers
├── modules/
│   ├── auth/          # signup, login
│   ├── event/         # event endpoints
│   └── booking/       # booking endpoints
├── types/             # express.d.ts (req.user type)
├── utils/             # handleError helper
├── app.ts
└── server.ts
```

> Adjust this tree to match your actual folders.

---

## Setup Instructions

### Prerequisites

- Node.js 18 or later
- PostgreSQL (local, or a hosted database such as Neon or Supabase)

### 1. Clone the repository

```bash
git clone https://github.com/your-username/your-repo-name.git
cd your-repo-name
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create the environment file

```bash
cp .env.example .env
```

Then fill in your own values (see [Environment Variables](#environment-variables)).

### 4. Run the project

```bash
# development
npm run dev

# production build
npm run build
npm start
```

The tables (`users`, `events`, `bookings`) are created automatically on startup if they do not exist.

The server runs at `http://localhost:5000` (or the `PORT` you set).

---

## Environment Variables

Create a `.env` file in the project root. Use `.env.example` as a template:

```env
# Server
PORT=5000

# Database (PostgreSQL connection string)
CONNECTION_STR=postgresql://username:password@host:5432/database_name

# Authentication
JWT_SECRET=your_super_secret_key
```

> Replace the variable names with the ones used in your `config/env` file if they differ.

---

## Authentication

Protected endpoints require a JWT token in the `Authorization` header. Both formats are accepted:

```
Authorization: Bearer <JWT_TOKEN>
```

or

```
Authorization: <JWT_TOKEN>
```

Get a token from the login endpoint.

| Role | Description |
|---|---|
| `attendee` | Default role on signup |
| `organizer` | Can create, update and delete their own events |

---

## Response Format

**Success**

```json
{
  "success": true,
  "message": "Description of the result",
  "data": {}
}
```

**Error**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

The `errors` array is included when the error is tied to a specific field.

**Status codes used**

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 400 | Validation failure or business rule violation |
| 401 | Missing or invalid token |
| 403 | Authenticated but not allowed |
| 404 | Resource not found |
| 409 | Conflict (duplicate email, already cancelled) |
| 500 | Internal server error |

---

## API Endpoints

**Base URL:** `http://localhost:5000/api/v1` (local) or `https://your-deployment-url.vercel.app/api/v1` (live)

| # | Method | Endpoint | Access |
|---|---|---|---|
| 1 | POST | `/auth/signup` | Public |
| 2 | POST | `/auth/login` | Public |
| 3 | POST | `/events` | Organizer |
| 4 | GET | `/events` | Public |
| 5 | GET | `/events/:id` | Public |
| 6 | PATCH | `/events/:id` | Organizer (owner) |
| 7 | DELETE | `/events/:id` | Organizer (owner) |
| 8 | POST | `/bookings` | Attendee, Organizer |
| 9 | GET | `/bookings` | Any authenticated user |
| 10 | PATCH | `/bookings/:id/cancel` | Booking owner |

---

### Auth

#### 1. User Registration

`POST /api/v1/auth/signup`

**Access:** Public

`role` is optional and defaults to `attendee`. Only `attendee` and `organizer` are accepted.

**Request body**

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**Success response (201)**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure, `409` email already registered

---

#### 2. User Login

`POST /api/v1/auth/login`

**Access:** Public

**Request body**

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**Success response (200)**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<JWT_TOKEN>",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

**Errors:** `400` validation failure, `401` invalid email or password

> Update this response to match your actual login output.

---

### Events

#### 3. Create Event

`POST /api/v1/events`

**Access:** Protected (`organizer` only)
**Headers:** `Authorization: Bearer <JWT_TOKEN>`

`organizer_id` is taken from the token, never from the body. `available_seats` starts equal to `total_seats`.

**Request body**

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**Success response (201)**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` validation failure, `401` missing/invalid token, `403` caller is not an organizer

---

#### 4. Get All Events

`GET /api/v1/events`
`GET /api/v1/events?search=TypeScript`

**Access:** Public

| Query param | Required | Description |
|---|---|---|
| `search` | No | Case-insensitive partial match on `title` or `description` |

Without `search`, all events are returned, newest first.

**Success response (200)**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

An empty result returns `200` with `"data": []`.

---

#### 5. Get Single Event

`GET /api/v1/events/:id`

**Access:** Public

**Success response (200)**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` invalid id, `404` event not found

---

#### 6. Update Event

`PATCH /api/v1/events/:id`

**Access:** Protected (`organizer` who created the event)
**Headers:** `Authorization: Bearer <JWT_TOKEN>`

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. At least one is required. Only the fields sent are changed.

**Request body**

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**Seat adjustment rule:** when `total_seats` is updated, `available_seats = new_total_seats - confirmed tickets sold`. If the result is negative, the request is rejected with `400`. If `total_seats` is not sent, `available_seats` is unchanged. Changing `price` affects only future bookings.

**Success response (200)**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure / empty body / `total_seats` below tickets sold, `401`, `403` not the owner, `404` event not found

---

#### 7. Delete Event

`DELETE /api/v1/events/:id`

**Access:** Protected (`organizer` who created the event)
**Headers:** `Authorization: Bearer <JWT_TOKEN>`

An event with any `confirmed` booking cannot be deleted. Remaining `cancelled` bookings are deleted together with the event.

**Success response (200)**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Errors:** `400` event has confirmed bookings, `401`, `403` not the owner, `404` event not found

---

### Bookings

#### 8. Book Event Tickets

`POST /api/v1/bookings`

**Access:** Protected (`attendee` or `organizer`)
**Headers:** `Authorization: Bearer <JWT_TOKEN>`

**Request body**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**Success response (201)**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

**Errors:** `400` validation failure / insufficient seats / event already passed, `401`, `403` organizer booking own event, `404` event not found

---

#### 9. Get User Bookings

`GET /api/v1/bookings`

**Access:** Protected (any authenticated user)
**Headers:** `Authorization: Bearer <JWT_TOKEN>`

Returns only the bookings of the logged-in user, newest first.

**Success response (200)**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

An empty list returns `200` with `"data": []`.

**Errors:** `401` missing/invalid token

---

#### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel`

**Access:** Protected (the user who owns the booking)
**Headers:** `Authorization: Bearer <JWT_TOKEN>`

**Success response (200)**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

**Errors:** `400` invalid id / event already passed, `401`, `403` booking belongs to another user, `404` booking not found, `409` already cancelled

---

## Business Rules

**Booking**

1. The event must exist (`404`).
2. An organizer cannot book their own event (`403`).
3. The event date must not have passed (`400`).
4. `available_seats` must be at least `tickets_booked` (`400`).
5. `total_price = event.price * tickets_booked`.
6. Seats are subtracted from the event and the booking is saved with status `confirmed`.

**Cancellation**

1. The booking must exist (`404`) and belong to the logged-in user (`403`).
2. An already cancelled booking returns `409`.
3. A booking cannot be cancelled after the event date has passed (`400`).
4. The status becomes `cancelled` and `tickets_booked` is added back to the event's `available_seats`.

**Events**

- `organizer_id` always comes from the JWT, never from the request body.
- `total_seats` must be greater than 0, and `available_seats` is always between 0 and `total_seats`.
- An event with confirmed bookings cannot be deleted.

---

## Author

**Your Name**
GitHub: [@your-username](https://github.com/your-username)
