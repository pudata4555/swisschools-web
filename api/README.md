# SwisSchools API

Node.js + Express 5 + Prisma on MariaDB. It runs on `127.0.0.1:4300` under PM2 as `swisschools-api`, and the website proxies `/api/*` to it, so the browser only ever talks to the site's own domain.

## Accounts and roles

Every account is a row in `User` with a role:

| Role | Can do |
|---|---|
| `STUDENT` | Their own shortlist, applications, documents, tasks and service requests |
| `COUNSELLOR` | Everything under `/api/admin` except the catalogue and staff management |
| `ADMIN` | Everything, including universities, programmes and staff accounts |

Students sign themselves up and confirm by email. Staff accounts are created by an admin.

## One-time setup on the server (as `administrator`)

1. **Create the database** in Virtualmin (`swisschools`) and a database user with access to it.
2. **Configure and install:**
   ```
   cd ~/swisschools-web && git pull --no-edit
   cd api && cp .env.example .env && nano .env     # fill in DATABASE_URL and JWT_SECRET
   npm install && npx prisma generate && npx prisma db push
   ```
3. **Create the first admin:**
   ```
   npm run create-admin -- you@swisschools.com "Your Name"
   ```
   The password is typed at the prompt, so it is not stored in the shell history.
4. **Start it:**
   ```
   pm2 start ecosystem.config.cjs && pm2 save
   curl -s http://127.0.0.1:4300/api/health
   ```

After a schema change, run `npx prisma db push` again and then `pm2 restart swisschools-api`.

## Endpoints

### Public

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/universities` | Swiss universities, with programme counts |
| GET | `/api/universities/:slug` | One university and its programmes |
| GET | `/api/programmes` | Search and filter by `q`, `level`, `language`, `universityId`, `maxTuition` |
| GET | `/api/programmes/:slug` | One programme |
| POST | `/api/enquiries` | Counselling, contact and callback requests |

### Accounts — `/api/auth`

`register`, `verify`, `resend-verification`, `login`, `forgot`, `reset`, `me` (GET and PATCH), `change-password`.

### Students — `/api/me` (needs a student token)

| Method | Path | Purpose |
|---|---|---|
| GET | `/summary` | Counts and recent applications for the dashboard |
| GET, POST | `/shortlist` | Saved programmes |
| DELETE | `/shortlist/:programmeId` | Remove one |
| GET, POST | `/applications` | List and start applications |
| GET | `/applications/:id` | One application with its history |
| POST | `/applications/:id/withdraw` | Withdraw |
| GET | `/documents` | Their uploaded files and review status |
| GET | `/tasks` | Tasks set by their counsellor |
| POST | `/tasks/:id/done` | Tick off |
| GET, POST | `/services` | Accommodation, insurance, forex, travel, loan, visa |

### Documents — `/api/documents`

| Method | Path | Purpose |
|---|---|---|
| POST | `/` | Upload (multipart `file`, `kind`, optional `applicationId`) |
| GET | `/:id/file` | Download, for the owner or staff only |
| DELETE | `/:id` | Remove, unless already approved |

PDF, Word, JPG, PNG and HEIC, up to 10 MB. Files are stored outside the web root under `UPLOAD_DIR` with random names, and are only ever served through the endpoint above.

### Staff — `/api/admin` (counsellor or admin)

`summary`, `students`, `students/:id`, `applications` (list, read, `PATCH` to change status or assign a counsellor, `notes` to add a note), `documents` (list and review), `tasks` (create and delete), `services` (list and update), `enquiries` (list and mark handled).

Admin only: `universities` and `programmes` (create and update), `staff` (list and create), `users/:id` (change role or disable).

## Notes

- Passwords need 8+ characters with letters and numbers, and are stored as bcrypt hashes. Five wrong attempts locks the account for 15 minutes.
- Email links are single-use: 24 hours for confirmation, 60 minutes for password reset.
- Mail goes out through the server's local Postfix as `noreply@swisschools.com`, so no mailbox password is needed. DKIM should be enabled for the domain so mail is not treated as spam.
- Every application status change is recorded in `ApplicationEvent`, with who made it.
- University and programme tables start empty. The old MongoDB data still needs importing before the public pages can read from here; the website currently still reads the old API for those.
