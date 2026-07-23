# Campus Tool Exchange (HSHL)

Full-stack web application that lets students of Hochschule Hamm-Lippstadt (HSHL)
share and borrow tools with each other.

## Tech stack
- **Frontend:** React.js + Tailwind CSS (Vite)
- **Backend:** Node.js + Express.js
- **Database:** SQLite (via better-sqlite3)
- **Auth:** JWT, login restricted to `@stud.hshl.de` e-mail addresses

## Project structure
```
campus-tool-exchange/
├── server/                 # Express API
│   ├── config/db.js        # SQLite connection
│   ├── db/schema.sql       # Database schema
│   ├── db/seed.js          # Demo data seeder
│   ├── middleware/authMiddleware.js
│   ├── controllers/        # Route logic
│   ├── routes/             # Express routers
│   ├── server.js           # App entry point
│   └── package.json
└── client/                 # React app
    ├── src/
    │   ├── api/axios.js        # Axios instance with JWT header
    │   ├── context/AuthContext.jsx
    │   ├── components/         # Navbar, ToolCard, StatusBadge, ...
    │   ├── pages/               # Login, Home, ToolDetail, Reservation, Profile, MyReservations
    │   ├── App.jsx
    │   └── index.js
    ├── tailwind.config.js
    └── package.json
```

## Getting started

### 1. Backend
```bash
cd server
npm install
cp .env.example .env
npm run seed      # creates tools.db and inserts demo data
npm run dev        # starts API on http://localhost:5000
```

### 2. Frontend
```bash
cd client
npm install
npm run dev        # starts React app on http://localhost:5173
```

The React app talks to the API at `http://localhost:5000/api` (see `client/src/api/axios.js`).

## Demo accounts (after `npm run seed`)
| E-Mail                          | Password   |
|----------------------------------|------------|
| max.mustermann@stud.hshl.de      | test1234   |
| julia.neumann@stud.hshl.de       | test1234   |

## Core features
1. Login limited to `@stud.hshl.de` addresses, JWT-based sessions
2. Home page with search bar + category filter
3. Tool categories: Bohrmaschinen, Schraubendreher, Werkzeugkoffer, Messwerkzeuge, Elektrowerkzeuge
4. Tool cards: image, name, availability, location, owner, "Reservieren" button
5. Tool detail page: image, description, availability, owner, location
6. Reservation request flow (pending → accepted/rejected)
7. User profile: name, study program, campus
8. "Meine Reservierungen": active / completed / cancelled
9. Fully responsive, Tailwind-based UI (white background, #2E7D32 green accent, rounded cards, soft shadows)
