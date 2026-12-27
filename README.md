<<<<<<< HEAD
# BrewDash(Tomato) 🚀

Food delivery platform with seller, delivery, admin panels. Real-time order tracking with Socket.io, Razorpay payments.

## ✨ Features
- User registration/login, profile, orders, tracking
- Seller dashboard, product management
- Admin panel
- Delivery boy app
- Real-time location updates
- Hiring applications
- Email/SMS notifications
- File uploads for products

## 🛠 Tech Stack
- **Backend**: Node.js, Express.js
- **Database**: MongoDB (Mongoose)
- **Real-time**: Socket.io
- **Payments**: Razorpay
- **Security**: Helmet, Rate-limit, Mongo-sanitize, etc.
- **Frontend**: Vanilla HTML/CSS/JS
- **Notifications**: Nodemailer, Twilio

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB Atlas (free tier) or local MongoDB
- Razorpay test keys
- Twilio/Nodemailer credentials

### Git Workflow
```
git clone <repo-url>
cd brew-dash
git checkout -b feature/your-feature
# make changes
git add .
git commit -m "feat: your message"
git push origin feature/your-feature
# Create PR on GitHub
```

### Setup & Run
1. Clone & Install:
   ```
   git clone <your-repo-url> brew-dash
   cd brew-dash
   npm install
   ```

2. Create `.env` (copy from `.env.example` if available):
   ```
   MONGODB_URI=your_mongo_connection_string
   JWT_SECRET=your_jwt_secret
   PORT=3000
   RAZORPAY_KEY_ID=your_razorpay_test_key
   RAZORPAY_KEY_SECRET=your_razorpay_test_secret
   # Email/SMS creds...
   ```

3. Run server:
   ```
   npm start
   ```

4. Open http://localhost:3000

**Admin: http://localhost:3000/admin**

## 📁 Project Structure
```
brew-dash/
├── server.js          # Entry point
├── package.json
├── public/            # Frontend HTML/CSS/JS
├── routes/           # API routes
├── controllers/      # Business logic
├── models/           # Mongoose schemas
├── middleware/       # Auth, upload, etc.
├── config/           # Email/SMS
└── uploads/          # User uploads
```

## 🤝 Contributing
1. Fork & clone
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'feat: add amazing feature'`
4. Push: `git push origin feature/amazing-feature`
5. Open Pull Request
   # Tomato Live

Order dispatch and live tracking backend. Tomato handles 50,000 orders a day in one city: ready orders must reach the nearest free rider within seconds, no order may go to two riders, no rider may exceed capacity, and customers must see the rider live with an ETA. This project is the backend only.

## Architecture
- **Order API:** Express, with MongoDB for orders, accounts and payment events
- **Dispatch worker:** BullMQ queue, outside the HTTP request
- **Location ingestion:** Redis GEO, pinged every 5 seconds
- **Realtime gateway:** Server-Sent Events (SSE)

## Requirements and status

| ID | Requirement | Status |
|---|---|---|
| M1 | JWT auth for customer, restaurant, rider, admin; input validation; one error format | Implemented |
| M2 | PLACED → ACCEPTED → READY → PICKED_UP → DELIVERED, cancellation rules, idempotent creation | Implemented; idempotency tested locally |
| M3 | Efficient location storage; riders silent for 60 s are offline | Implemented (excluded from dispatch) |
| M4 | Offer to nearest rider in radius; 30 s to accept, then next rider; no double assignment or overload | Implemented; load tested locally |
| M5 | Live rider location, status and updating ETA | Implemented; tested locally |
| M6 | Signed, idempotent payment webhook; accept only after payment | Implemented; tested locally |
| M7 | AI support grounded in order data through tool calls; delay classification | Implemented; real AI response not yet verified |
| G1 | Dispatch race tests | Implemented (2 tests) |
| G2 | Simulator with at least 200 orders and 100 moving riders | Implemented (300 orders, 100 riders) |
| Bonus | Rate limiting | Basic, on auth and support routes |
| Bonus | Two-order route batching, surge-aware assignment | Not implemented |
| Delivery | Public repo, deployment, OpenAPI docs at `/docs` | Deployment pending |

## API
| Method | Path | Who |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Public |
| POST | `/api/orders` (`Idempotency-Key` header) | Customer |
| GET | `/api/orders/:id` | Order participants, admin |
| POST | `/api/orders/:id/status` | Role allowed for that change |
| GET | `/api/orders/:id/track` (SSE) | Order participants, admin |
| POST | `/api/riders/:id/location` | Rider |
| GET | `/api/riders/:id/offers` | Rider |
| POST | `/api/riders/:id/offers/:offerId/accept` | Rider |
| POST | `/api/payments/webhook` | Signed provider request |
| POST | `/api/support/ask` | Customer, admin |
| GET | `/api/support/delays` | Admin |

Order JSON includes `id`, `status`, `total`, `paid` and `items`. Errors look like `{ "error": { "code": "...", "message": "..." } }`.

Create an order with:
```json
{ "restaurant_id": "<id>", "items": [{ "name": "Dosa", "qty": 1, "price": 80 }] }
```

## Test hooks
`POST /api/eval/actors` (only when `ENABLE_EVAL=true`):
```json
{ "riders": 1, "restaurants": 1, "customers": 1, "near": { "lat": 17.96, "lng": 79.59 }, "rider_capacity": 2 }
```
Returns `riders` (`id`, `token`, `capacity`), `restaurants` and `customers` (`id`, `token`).

`GET /api/riders/:id/offers` returns `{ "offers": [{ "offer_id", "order_id" }] }`.

## Payment webhook
Body: `{ "id", "type": "payment.succeeded", "data": { "order_id", "amount" } }`

Header: `X-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256(secret, "<t>.<raw body>")>`

Signatures older than 5 minutes are rejected. A repeated event ID changes nothing.

## Setup
Needs Node.js 18+, MongoDB and Redis.

```bash
npm install
node server.js
```

`.env`:
```
MONGODB_URI=
REDIS_URL=redis://127.0.0.1:6379
JWT_SECRET=
PAYMENT_WEBHOOK_SECRET=whsec_aiopen_r2_test
ENABLE_EVAL=true
PORT=4000
LLM_API_KEY=
LLM_BASE_URL=
LLM_MODEL=
```

Create an admin:
```bash
ADMIN_EMAIL=you@example.com ADMIN_PASS=your_password node create-admin.js
```

## Tests
```bash
node --test tests/*.test.js   # race tests
node test-orders.js           # server must be running for these
node test-payment.js
node test-dispatch.js
node test-track.js
node test-support.js
node simulate.js              # load test
```

Last local load test: 300 assigned, 300 delivered, 0 double assignments, 0 overloads, 0 errors.

## Design questions
**How is double assignment prevented?** Accepting an offer runs as one atomic Redis Lua script. It checks that the order has no rider and that the rider is below capacity, then assigns.

**What if a rider accepts after the timeout?** The offer expired after 30 seconds, so the request returns `410 EXPIRED`.

**How do location writes scale?** Each ping is a Redis `GEOADD` plus a last-seen timestamp, with no MongoDB write.

## Limitations
- ETA is a straight-line estimate at 20 km/h.
- Redis and MongoDB updates on accept are not one transaction.
- Offline riders are filtered out but not removed from the Redis index.
- Order item prices come from the request; a real app would use a stored menu.

## 📄 License
ISC

=======
# All_India_AI_Project__
>>>>>>> 9a043940f3022289e431c7dced2486a65b7a8db8
