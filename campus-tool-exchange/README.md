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

---

# 🇩🇪 Deutsche Version

# Campus Tool Exchange (HSHL)

Full-Stack-Webanwendung, mit der Studierende der Hochschule Hamm-Lippstadt (HSHL) Werkzeuge verleihen und ausleihen können. Der Zugang ist auf E-Mail-Adressen der Form `@stud.hshl.de` beschränkt.

## Funktionen

- Registrierung / Anmeldung mit JWT, beschränkt auf `@stud.hshl.de` (Passwörter mit bcrypt gehasht, mindestens 8 Zeichen, mit Ratenbegrenzung)
- Werkzeuge durchsuchen (mit Verzögerung bei der Eingabe) und nach Kategorie filtern
- Werkzeug mit echtem Foto hinzufügen (wird im Browser verkleinert und über `GET /api/tools/:id/image` ausgeliefert)
- „Meine Werkzeuge“: eigene Werkzeuge auflisten, bearbeiten (Name, Beschreibung, Kategorie, Standort, Foto ersetzen/entfernen) und löschen
- Reservierungsablauf mit Rollen: Die ausleihende Person stellt eine Anfrage, die besitzende Person nimmt sie an (Treffpunkt, Datum und Uhrzeit sind Pflicht) oder lehnt sie ab und markiert das Werkzeug danach als zurückgegeben. Weitere offene Anfragen für dasselbe Werkzeug werden automatisch abgelehnt
- „Reservierungen“: meine Anfragen und Anfragen für meine Werkzeuge (mit Zähler für offene Anfragen)
- Chat in jeder Reservierung zwischen ausleihender und besitzender Person (Abfrage alle 4 s, nur lesbar, sobald die Reservierung abgelehnt oder storniert wurde)
- Nutzerbewertungen: Nach einer abgeschlossenen Reservierung können sich beide Personen gegenseitig bewerten (1–5 Sterne + Kommentar, nachträglich änderbar). Öffentliches Profil mit Durchschnitt und Bewertungen; die Bewertung der besitzenden Person wird auf den Werkzeugkarten und Werkzeugseiten angezeigt
- Posteingang „Nachrichten“: alle Unterhaltungen (eine pro Reservierung) mit letzter Nachricht, Uhrzeit und Zähler für ungelesene Nachrichten, Chatfenster neben der Liste, Badge für ungelesene Nachrichten im Menü und „Unterhaltung löschen“ (entfernt sie nur für dich; die andere Person behält ihre, und eine neue Nachricht bringt sie zurück)
- Profilfoto (im Browser auf ein Quadrat zugeschnitten und komprimiert) und Konto löschen (Passwort erforderlich; entfernt Werkzeuge, Reservierungen, Nachrichten, Bewertungen und Foto der Person; gesperrt, solange ein Werkzeug gerade verliehen ist)
- Schadensmeldung: Nach der Übergabe können besitzende und ausleihende Person einen Schaden melden (Art, Datum, Beschreibung, bis zu 3 Fotos). Die andere Person wird im Chat benachrichtigt, beide sehen die Meldung auf der Reservierungsseite und können sie als erledigt markieren. Werkzeuge können optional einen Werkzeugwert und eine Kaution angeben (wird zwischen den Studierenden vereinbart, die App wickelt keine Zahlungen ab)
- Die E-Mail-Adresse der anderen Person wird erst sichtbar, wenn eine Übergabe vereinbart ist
- Bewertung der gesamten App mit 1–5 Sternen (eine änderbare Bewertung pro Nutzer, Durchschnitt und Anzahl)
- Responsives Layout mit mobilem Menü, gut sichtbaren Fokuszuständen und deutscher Benutzeroberfläche

## Tech-Stack

- **Frontend:** React + Tailwind CSS (Vite)
- **Backend:** Node.js + Express
- **Datenbank:** SQLite (better-sqlite3), die Tabellen werden beim Start automatisch erstellt
- **Authentifizierung:** JWT

## Projektstruktur

```
campus-tool-exchange/
├── server/
│   ├── config/db.js            # SQLite-Verbindung + Schema-Initialisierung
│   ├── db/schema.sql           # Tabellen: users, tools, reservations, app_ratings, messages, message_reads, user_reviews, damage_reports, damage_report_photos
│   ├── db/seed.js              # optionale Demo-Daten (npm run seed)
│   ├── db/reset.js             # löscht alle Daten (npm run reset)
│   ├── middleware/             # authMiddleware, rateLimit
│   ├── controllers/            # auth, tools, reservations, ratings, users
│   ├── routes/
│   └── server.js
└── client/
    ├── public/images/categories/   # Kategoriebilder (siehe unten)
    ├── public/_redirects           # Netlify: Routing für Single-Page-App
    └── src/ (api, context, components, pages, lib)
```

## Lokal starten

```bash
# 1. Backend
cd server
npm install
cp .env.example .env        # danach JWT_SECRET setzen
npm run dev                 # http://localhost:5000  (startet mit einer LEEREN Datenbank)

# 2. Frontend (zweites Terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

Registriere dich mit einer beliebigen `@stud.hshl.de`-Adresse und füge danach Werkzeuge hinzu. Optionale Demo-Daten: `npm run seed` (Konten `max.mustermann@stud.hshl.de`, `julia.neumann@stud.hshl.de`, `felix.schmidt@stud.hshl.de`, Passwort `test1234`).

## Deployment

### Backend auf Railway

- Root Directory: `campus-tool-exchange/server`
- Build Command: `npm install` — Start Command: `npm start`
- Variablen: `JWT_SECRET` (langer Zufallswert), `ALLOWED_EMAIL_DOMAIN=stud.hshl.de`, `JWT_EXPIRES_IN=7d`
- Daten zwischen Deployments behalten: ein Volume auf `/data` einbinden und `DB_PATH=/data/tools.db` setzen. Ohne Volume liegt die SQLite-Datei im Container und wird bei jedem Redeploy gelöscht.

### Frontend auf Netlify

- Base Directory: `campus-tool-exchange/client` — Build Command: `npm run build` — Publish Directory: `campus-tool-exchange/client/dist`
- Variable: `VITE_API_URL=https://<deine-railway-domain>/api` (danach „Clear cache and deploy site“)

## Kategoriebilder

Werkzeuge ohne eigenes Foto zeigen ein Bild ihrer Kategorie: `client/public/images/categories/<kategorie>.jpg` (`drills`, `screwdrivers`, `toolboxes`, `measuring_tools`, `power_tools`; freigestellte Produktfotos auf dem grünen Hintergrund der App, 4:3). Fehlt eine `.jpg`-Datei, wird eine eingebaute `.svg`-Illustration mit demselben Namen verwendet. Um ein Bild zu ändern, ersetze die `.jpg` durch eine neue Datei mit demselben Namen. Ein zusammen mit dem Werkzeug hochgeladenes Foto hat immer Vorrang.

## API-Übersicht

| Methode | Route | Auth | Zweck |
|---|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | – | Konto |
| GET | `/api/tools`, `/api/tools/:id`, `/api/tools/:id/image` | – | Durchsuchen |
| GET | `/api/tools/mine` | ja | meine Werkzeuge |
| POST / PUT / DELETE | `/api/tools`, `/api/tools/:id` | ja | hinzufügen / bearbeiten / löschen (nur Besitzer) |
| POST | `/api/reservations` | ja | Werkzeug anfragen |
| GET | `/api/reservations/mine`, `/incoming`, `/:id` | ja | Listen und Detail |
| GET / DELETE | `/api/messages/conversations`, `/api/messages/conversations/:id` | ja | Posteingang / Unterhaltung für mich löschen |
| GET | `/api/messages/unread-count` | ja | Badge im Menü |
| PUT | `/api/reservations/:id/review` | ja | die andere Person bewerten (nur abgeschlossene Reservierungen) |
| GET | `/api/users/:id` | ja | öffentliches Profil + Bewertungen |
| PUT / DELETE | `/api/users/me/avatar` | ja | Profilfoto setzen / entfernen (`GET /api/users/:id/avatar` ist öffentlich, da `<img>`-Tags kein Token senden können) |
| DELETE | `/api/users/me` | ja | mein Konto löschen (`{ password }`) |
| POST / GET | `/api/reservations/:id/damage-reports` | ja | Schadensmeldungen erstellen / auflisten (nur Beteiligte) |
| PATCH | `/api/damage-reports/:id/resolve` | ja | Meldung als erledigt markieren |
| GET / POST | `/api/reservations/:id/messages` | ja | Chat (nur Beteiligte, `?after=<id>` für neue Nachrichten) |
| PATCH | `/api/reservations/:id/status` | ja | annehmen / ablehnen / abschließen / stornieren (rollengeprüft) |
| GET / PUT | `/api/ratings`, `/api/ratings/me`, `/api/ratings` | teilweise | App-Bewertung |
| GET / PUT | `/api/users/me` | ja | Profil |

