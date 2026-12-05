# SwisSchools API

Student accounts for swisschools.com: sign up, email confirmation, login, forgot password, reset password, change password, and profile. Node.js + Express 5 + Prisma, using MariaDB.

## One-time setup on the server (as `administrator`)

1. **Create the database in Virtualmin.** Open the swisschools.com server, then **Databases**, and add a MariaDB database named `swisschools`. Create a database user with a strong password, and give it access to only that database. Keep the password.
2. **Clone or update the code:**
   ```
   cd ~/swisschools-web && git pull --no-edit
   cd api && cp .env.example .env && nano .env
   ```
   Fill in `DATABASE_URL` with the user and password from step 1, and set `JWT_SECRET` to a long random string. Save and close.
3. **Install and create the tables:**
   ```
   cd ~/swisschools-web/api && npm install && npx prisma generate && npx prisma db push
   ```
4. **Start under PM2:**
   ```
   pm2 start ecosystem.config.cjs && pm2 save
   ```
5. **Check it runs:** `curl -s http://127.0.0.1:4000/api/health` should print `{"ok":true}`.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account and send the confirmation email |
| POST | `/api/auth/verify` | Confirm the email with the token from the link |
| POST | `/api/auth/resend-verification` | Send a new confirmation link |
| POST | `/api/auth/login` | Log in, returns a token (email must be confirmed) |
| POST | `/api/auth/forgot` | Send a password reset link |
| POST | `/api/auth/reset` | Set a new password with the reset token |
| GET | `/api/auth/me` | Current student (needs `Authorization: Bearer <token>`) |
| PATCH | `/api/auth/me` | Update name, phone or country |
| POST | `/api/auth/change-password` | Change password when logged in |

## Notes

- Emails are sent through the server's local mail service as `noreply@swisschools.com`. No mailbox password is needed. DKIM should be enabled for the domain so mail is not marked as spam.
- Passwords need at least 8 characters with letters and numbers, and are stored as bcrypt hashes.
- Tokens in email links are single-use. They expire after 24 hours for confirmation and 60 minutes for password reset.
- After five wrong passwords, the account is locked for 15 minutes.
- The university and course data are not yet in MariaDB. They still need to be moved over from the old MongoDB before the programme pages can read from this API.
