# Database keep-alive

Supabase pauses free projects with too little database activity over about a week, which breaks login and everything else. A scheduled job queries the database to prevent that.

## How it works

1. `.github/workflows/keep-alive.yaml` runs every 6 hours.
2. It calls `GET /maintenance/keepalive` on the server with the `x-api-key` header.
3. The server checks the key and reads one row from the `Movie` table.

The job fails if the server returns an error, so GitHub can notify you.

Supabase does not publish an exact threshold. It says a few requests a day is usually enough, but not guaranteed ([source](https://supabase.com/kb/faqs/platform/free-project-pausing)). Only a paid plan rules out pausing.

## Setup

- `KEEP_ALIVE_SECRET` must have the same value in the Vercel server project and in GitHub (Settings > Secrets and variables > Actions).
- The workflow must be on `master`. GitHub only runs schedules from the default branch.

## Checking it

In GitHub, open Actions > Keep Supabase Awake > Run workflow.

| Result  | Meaning                                                              |
| ------- | -------------------------------------------------------------------- |
| Success | The database was reached                                             |
| 401     | The GitHub secret is missing or does not match Vercel                |
| 500     | The server could not reach the database; check if Supabase is paused |

## Known limit

In public repositories, GitHub turns off scheduled workflows after 60 days without repository activity. If that happens, turn it back on in the Actions tab.
