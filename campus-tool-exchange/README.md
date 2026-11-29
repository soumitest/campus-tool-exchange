# Campus Tool Exchange (HSHL)

Full-stack web application that lets students of Hochschule Hamm-Lippstadt (HSHL)
lend and borrow tools. Access is limited to `@stud.hshl.de` e-mail addresses.

## Features
- Registration / login with JWT, restricted to `@stud.hshl.de` (passwords hashed with bcrypt, min. 8 characters, rate-limited)
- Browse, search (debounced) and filter tools by category
- Add a tool with a real photo (resized in the browser, served by `GET /api/tools/:id/image`)
- "Meine Werkzeuge": list, **edit** (name, description, category, location, replace/remove photo) and delete your own tools
- Reservation workflow with roles: the requester asks, the owner accepts (Treffpunkt, Datum, Uhrzeit required) or rejects,
  then marks the tool as returned. Other open requests for the same tool are rejected automatically
- "Reservierungen": my requests **and** requests for my tools (with a counter of open ones)
- Chat inside each reservation between requester and owner (polling every 4 s, read-only once the reservation is rejected/cancelled)
- **User reviews**: after a reservation is completed, both people can rate each other (1–5 stars + comment, editable). Public profile with average and reviews; the owner's rating is shown on tool cards and tool pages
- "Nachrichten" inbox: all conversations (one per reservation) with last message, time and unread counter, chat panel next to the list, unread badge in the menu, and "delete conversation" (removes it for you only; the other person keeps theirs and a new message brings it back)
- **Profile photo** (cropped to a square and compressed in the browser) and **delete account** (password required; removes the person's tools, reservations, messages, reviews and photo; blocked while a tool is currently lent out)
- **Schadensmeldung** (damage report): after the hand-over, owner and borrower can report damage (type, date, description, up to 3 photos). The other person is notified in the chat, both see the report on the reservation page and can mark it as resolved. Tools can carry an optional Werkzeugwert and Kaution (agreed between the students, the app handles no payments)
- E-mail of the other party is only revealed once a hand-over is agreed
- 1–5 star rating of the whole app (one editable rating per user, average + count)
- Responsive layout with mobile menu, accessible focus states, German UI

## Tech stack
- **Frontend:** React + Tailwind CSS (Vite)
- **Backend:** Node.js + Express
- **Database:** SQLite (better-sqlite3), tables are created automatically at start-up
- **Auth:** JWT

## Project structure
```
campus-tool-exchange/
├── server/
│   ├── config/db.js            # SQLite connection + schema bootstrap
│   ├── db/schema.sql           # tables: users, tools, reservations, app_ratings, messages, message_reads, user_reviews, damage_reports, damage_report_photos
│   ├── db/seed.js              # optional demo data (npm run seed)
│   ├── db/reset.js             # wipe all data (npm run reset)
│   ├── middleware/             # authMiddleware, rateLimit
│   ├── controllers/            # auth, tools, reservations, ratings, users
│   ├── routes/
│   └── server.js
└── client/
    ├── public/images/categories/   # category pictures (see below)
    ├── public/_redirects           # Netlify: single-page-app routing
    └── src/ (api, context, components, pages, lib)
```

## Run locally
```bash
# 1. Backend
cd server
npm install
cp .env.example .env        # then set JWT_SECRET
npm run dev                 # http://localhost:5000  (starts with an EMPTY database)

# 2. Frontend (second terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```
Register with any `@stud.hshl.de` address, then add tools. Optional demo data: `npm run seed`
(accounts `max.mustermann@stud.hshl.de`, `julia.neumann@stud.hshl.de`, `felix.schmidt@stud.hshl.de`, password `test1234`).

## Deployment
**Backend on Railway**
- Root directory: `campus-tool-exchange/server`
- Build command: `npm install` — Start command: `npm start`
- Variables: `JWT_SECRET` (long random value), `ALLOWED_EMAIL_DOMAIN=stud.hshl.de`, `JWT_EXPIRES_IN=7d`
- **Keep the data between deployments:** add a *Volume* mounted on `/data` and set `DB_PATH=/data/tools.db`.
  Without a volume the SQLite file lives in the container and is erased at every redeploy.

**Frontend on Netlify**
- Base directory: `campus-tool-exchange/client` — Build command: `npm run build` — Publish directory: `campus-tool-exchange/client/dist`
- Variable: `VITE_API_URL=https://<your-railway-domain>/api` (then *Clear cache and deploy site*)

## Category pictures
Tools without their own photo show a picture of their category: `client/public/images/categories/<category>.jpg`
(`drills`, `screwdrivers`, `toolboxes`, `measuring_tools`, `power_tools`; product photos cut out and placed on the app's green background, 4:3).
If a `.jpg` is missing, a built-in `.svg` illustration with the same name is used. To change a picture, replace the `.jpg` with a new one of the same name.
A photo uploaded together with a tool always takes priority.

## API overview
| Method | Route | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | – | account |
| GET | `/api/tools`, `/api/tools/:id`, `/api/tools/:id/image` | – | browse |
| GET | `/api/tools/mine` | yes | my tools |
| POST / PUT / DELETE | `/api/tools`, `/api/tools/:id` | yes | add / edit / delete (owner only) |
| POST | `/api/reservations` | yes | request a tool |
| GET | `/api/reservations/mine`, `/incoming`, `/:id` | yes | lists and detail |
| GET / DELETE | `/api/messages/conversations`, `/api/messages/conversations/:id` | yes | inbox list / delete a conversation for me |
| GET | `/api/messages/unread-count` | yes | menu badge |
| PUT | `/api/reservations/:id/review` | yes | rate the other person (completed reservations only) |
| GET | `/api/users/:id` | yes | public profile + reviews |
| PUT / DELETE | `/api/users/me/avatar` | yes | set / remove profile photo (`GET /api/users/:id/avatar` is public, `<img>` tags cannot send a token) |
| DELETE | `/api/users/me` | yes | delete my account (`{ password }`) |
| POST / GET | `/api/reservations/:id/damage-reports` | yes | file / list damage reports (participants only) |
| PATCH | `/api/damage-reports/:id/resolve` | yes | mark a report as resolved |
| GET / POST | `/api/reservations/:id/messages` | yes | chat (participants only, `?after=<id>` for new messages) |
| PATCH | `/api/reservations/:id/status` | yes | accept / reject / complete / cancel (role-checked) |
| GET / PUT | `/api/ratings`, `/api/ratings/me`, `/api/ratings` | partly | app rating |
| GET / PUT | `/api/users/me` | yes | profile |
