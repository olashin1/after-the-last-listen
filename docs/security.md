# Security checklist

Common security gaps in fast-built web apps, checked against this codebase. Audited 2026-12-21 on `main` plus the deployment quick fixes. Re-check the open items before launch, and re-run the whole list after big changes.

✅ in place · ⚠️ partly, or needs a check on the hosted project · ❌ missing

## 1. Users changing other users' data (broken access control)

The most common hole in fast-built apps: the UI hides another user's data, but the API still accepts the request.

- ✅ **Row Level Security on every table.** All 4 `public` and 8 `catalog` tables have RLS on.
- ✅ **Clients can't write to tables directly.** Insert, update and delete rights are revoked on user tables. Every write goes through a Postgres function (`log_album`, `update_profile`, …) that takes the user from `auth.uid()`, never from a parameter. So a user can't send someone else's ID and edit their data.
- ✅ **Tests prove it.** Each SQL test file includes cross-user checks: one user can't read or change another user's private data.
- ✅ **Elevated functions are locked down.** Every `security definer` function sets `search_path`, and Postgres's default "everyone can run it" right is revoked from every function. The one exception is `is_valid_username`, which is harmless and meant to be public.
- ✅ **The catalog is read-only for users,** and the tunable search core can't be called by them.
- ✅ **Avatars:** Storage rules limit uploads and deletes to the user's own folder, and `set_avatar()` only accepts a path in that folder that the user uploaded.
- ⚠️ **Hosted project:** run the Supabase **Security Advisor** (dashboard) after the first `db push`. It flags tables without RLS and risky functions.

## 2. Editing the URL (insecure direct object references)

Changing `/u/bob/diary` to another username, or `/album/123` to another ID.

- ✅ **Private profiles stay private however the URL is reached.** Albums, diary, ratings, reviews and the Listen List go through `can_view_user_content()` in the database, not a check in the page. Changing the username in the URL gets you only what that user made public.
- ✅ **The data API is covered too.** Calling Supabase directly with the public key, skipping the website, hits the same RLS rules.
- ✅ **Signed-in-only pages** (`/settings`, `/albums`, `/diary`, `/listen-list`) redirect to sign-in when there's no session. The data behind them is still protected by RLS if that redirect were bypassed.
- ✅ **IDs are checked before use.** Album IDs from the URL must be integers; anything else is a 404.

## 3. Injection (SQL, HTML/script, commands)

- ✅ **SQL injection:** no SQL is built from strings in the app. Queries go through Supabase's parameterized API and RPC, and the Postgres functions use parameters, not dynamic `EXECUTE`.
- ✅ **Cross-site scripting (XSS):** React escapes all text, including reviews, bios and album titles from MusicBrainz. The code has no `dangerouslySetInnerHTML`, `innerHTML` or `eval`.
- ✅ **No shell commands** run with user input. The worker's `tar` calls only see dump files, never user input.
- ✅ **Content Security Policy** as a safety net if an XSS bug ever slips in (see section 6).

## 4. Input validation and limits

- ✅ **Limits enforced in the database,** so they can't be skipped:
  - usernames: 3–20 characters, `a-z 0-9 _`
  - display name: 50 characters; bio: 300
  - review: 5,000 characters; listen note: 500
  - ratings in half steps from 0.5 to 5
  - no future dates
- ✅ **Search queries** are cut to 200 characters before they reach the database.
- ✅ **Server actions treat every argument as untrusted** (typed `unknown`, then checked). That matters because anyone can call them directly, not just through the form.
- ✅ **Avatars:** the bucket only accepts JPEG, PNG or WebP up to 2 MB. No SVG, which can carry scripts. The files are served from Supabase's domain, not the app's.

## 5. Authentication and sessions

- ✅ **Passwords are handled by Supabase Auth,** never stored or logged by the app. Minimum length 8 (local config; see the hosted item below).
- ✅ **Email confirmation is required** before signing in.
- ✅ **Sessions are verified on the server** with `getClaims()`, which validates the token rather than trusting the cookie. Session refresh is in `proxy.ts`, and responses that set auth cookies are marked no-cache, so a CDN can't serve one user's session to another.
- ✅ **No open redirects:** `?next=` after sign-in and in email links only accepts same-site paths (`safeNextPath`), so it can't send users to a lookalike site.
- ✅ **Password reset doesn't reveal accounts.** It says the same thing whether or not the email exists.
- ✅ **Email links** only accept the `email` and `recovery` types, and they expire after one use.
- ⚠️ **Hosted Auth settings must match local** (`docs/progress.md`, Deployment readiness §3):
  - confirmation on, minimum length 8
  - site URL and an exact list of redirect URLs, with no wildcards
  - consider leaked-password protection, which checks passwords against known breaches (check which plan includes it)
- ⚠️ **Auth rate limits** (sign-in attempts, emails sent) come from Supabase. Check the hosted values in Authentication → Rate Limits. Consider CAPTCHA on sign-up if bots show up.
- ✅ **Usernames are public by design** (profile URLs), so `check_username` revealing a taken name is expected. Emails are never shown.

## 6. Security headers

- ✅ **Set on every response** (2026-12-21) by `apps/web/lib/security-headers.ts`, wired in `next.config.ts` and unit-tested:
  - `Content-Security-Policy`:
    - scripts and styles only from the site itself
    - images from the site, the Supabase project and the Cover Art Archive (`coverartarchive.org`, which redirects to `archive.org` servers)
    - network requests only to the site and Supabase
    - no plugins (`object-src 'none'`); forms and `<base>` only to the site itself
    - `frame-ancestors 'none'`, so no other site can show the app in a frame
    - `upgrade-insecure-requests` when Supabase is on HTTPS
  - `X-Frame-Options: DENY` (older browsers), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy` turning off camera, microphone, location, payment and USB
  - `Strict-Transport-Security` (two years; add `preload` once the domain is final)
  - The `X-Powered-By: Next.js` header is turned off.
- ⚠️ **Inline scripts are allowed** (`'unsafe-inline'`). The app uses Partial Prerendering, and Next's CSP guide says nonces don't work with it. The CSP still stops scripts loaded from other sites; React escaping remains the main defence against XSS. Next's experimental Subresource Integrity (hash-based CSP) could remove `'unsafe-inline'` later.
- ⚠️ **Not yet checked with real covers or a hosted Supabase.** Cover images couldn't load in the test environment, so the archive.org redirect hosts haven't been seen working. After the first deploy, open an album page and the avatar upload with the browser console open and look for "Content Security Policy" errors.
- ✅ **CSRF:** Next.js server actions only accept POSTs and check that `Origin` matches the host. If the app ends up behind a proxy that changes the host, set `serverActions.allowedOrigins`.

## 7. Abuse and rate limiting

- ❌ **No per-user or per-IP rate limit on the app's own actions.** Signed-out visitors can trigger the live MusicBrainz search (`/search`, the Log dialog):
  - Each new query is one MusicBrainz call. The weekly-per-query limit doesn't stop an attacker who keeps changing the query.
  - Flooding it would fill the server's MusicBrainz queue, so tracklists stall for everyone, and `catalog.live_searches` would grow.
  - Fix: limit live searches per IP (and per user), in the same Postgres-based limiter planned for the shared MusicBrainz rate limit. Consider live search for signed-in users only.
- ⚠️ **Writes by signed-in users** (logging, Listen List, avatar changes) have no app-level limit. The risk is low, since accounts need a confirmed email, but the limiter above could cover them too.
- ⚠️ **Avatar storage** can fill with orphaned files (the cleanup job is on the deployment checklist).

## 8. Secrets and configuration

- ✅ **No secrets in git history** (searched every commit for Supabase secret keys, JWTs and private keys). Only `.env.example` files are tracked.
- ✅ **The service-role key never reaches the browser:** no `NEXT_PUBLIC_` prefix, read only in `lib/supabase/admin.ts`, and that module now has `import "server-only"`, so the build fails if browser code imports it.
- ✅ **The service-role client is used only for catalog writes** (tracklists, live-search albums), never for user data. User data always goes through the user's own session and RLS.
- ✅ **Debug tools are off unless `DEBUG_TOOLS=true`.** Keep it unset or `false` on the host.
- ✅ **Error pages hide details:** in production, server errors reach the browser as a reference code only.
- ⚠️ **The seed accounts** (`alice@demo.test`, `bob@demo.test`, `test@gmail.com`, all with `password123`) are local-only: `supabase db push` doesn't run `seed.sql`. Never run the seed against the hosted project.
- ⚠️ **Hosted project hygiene:**
  - store `SUPABASE_SECRET_KEY` and `CATALOG_DATABASE_URL` only in the host's and GitHub's secret settings
  - give the catalog-sync database user only the rights it needs, if Supabase allows
  - enable backups (point-in-time recovery if the plan allows)
  - rotate keys if one is ever exposed

## 9. Dependencies

- ✅ **`pnpm audit --prod`: no known vulnerabilities** (2026-12-21).
- ⚠️ **Keep it that way:** turn on GitHub Dependabot alerts (repository Settings → Code security), and update Next.js and `@supabase/*` when security releases come out.

## 10. Privacy and user data

- ✅ **Private profiles hide content everywhere,** including the profile page sections and the data API.
- ❌ **No way to delete an account.** Users can't remove their data themselves; data-protection law in many places requires it. A `delete_account()` function can rely on the existing `on delete cascade` from `auth.users`. It also needs to remove the user's avatar files.
- ❌ **No privacy policy** (on the deployment checklist).
- ⚠️ **Logs:** server errors are logged with `console.error`. Make sure the host's logs don't keep request bodies, which can include reviews.

## Open items (in order)

1. ~~Security headers, including a CSP (§6)~~ done 2026-12-21; check the CSP after the first deploy
2. Rate limiting for the live search, then other writes (§7)
3. Account deletion (§10) and the privacy policy
4. Hosted Supabase: the Security Advisor, Auth settings and rate limits, leaked-password protection, backups (§1, §5, §8)
5. Dependabot alerts (§9)
