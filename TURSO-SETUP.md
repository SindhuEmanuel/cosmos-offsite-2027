# Shared database (Turso, cloud SQLite) – 5-minute setup

1. Sign up free at https://turso.tech (GitHub or email). No card needed on the free "Starter" plan.
2. Create a database: name `cosmos-offsite`, pick the region closest to your users (e.g. AWS ap-south-1 Mumbai).
3. Open the database page and copy the **URL**  (looks like `libsql://cosmos-offsite-yourname.turso.io`).
4. Create a token: database page > **Create Token** > Read & Write, no expiry. Copy it.
5. Put both in `.env.production` in the project folder:

       VITE_TURSO_URL=libsql://cosmos-offsite-yourname.turso.io
       VITE_TURSO_TOKEN=eyJ...

6. Rebuild (`npm run build`, `npx cap sync`, then the Android/iOS builds). The first phone to open the app creates the tables and demo data automatically.

How it works: every change is written to Turso within a second, and every phone checks for other people's changes every 4 seconds (leaderboard, chat, spin results, approvals).
Status chip in the app: green "Live · shared" = connected, orange = offline (changes are retried).

Security note: the token is inside the app. Fine for a leadership demo; for a wider rollout put a small API in front of Turso so the token stays on a server.
