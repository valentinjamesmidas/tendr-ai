# Local operation and deployment gates
Node22+ (24 tested), pnpm11.25.0. Run pnpm install --frozen-lockfile; pnpm dev; open http://localhost:5173. No .env or external credentials needed. pnpm build emits apps/web/dist; pnpm --filter @tendr/web preview serves the build if configured.
The public Cloudflare deployment hosts the bid demo and NEN analysis pilot. A paid production service still requires authentication, server APIs, tested migrations and row-level security, private storage, a durable queue, Stripe integration, approved provider terms and monitoring.
Database development requires Docker and Supabase CLI: supabase start; supabase db reset; supabase test db. Run only against local development, never production. No Supabase CLI/Docker available during initial build. Database CI must be added with Supabase local setup before release.
Secrets listed in .env.example are server-only placeholders for the paid service.
Rollback: preserve immutable audit evidence and financial ledger, take backups before reviewed migrations, roll back frontend version independently; use tested forward corrective database migrations. Recovery is a design requirement, not exercised here.

## Cloudflare Pages GitHub deployment (demo only)
Connect repository valentinjamesmidas/tendr-ai using Pages → Connect to Git. Production branch main; root directory empty (repository root); framework None; build command pnpm build; output apps/web/dist. Set NODE_VERSION=24.22.1 and PNPM_VERSION=11.25.0 in build environment. No API keys needed. Cloudflare installs dependencies using the committed pnpm lockfile and workspace configuration. The .node-version file also pins the tested Node version.
This deploys the static synthetic demo, not the production backend. An existing Direct Upload Pages project requires a new Git-integrated Pages project. GitHub connection and hosting activation must be completed in the user's Cloudflare account; no hosting deployment is performed by uploading repository source.
Official references checked 2026-11-09: https://developers.cloudflare.com/pages/get-started/git-integration/ and https://developers.cloudflare.com/pages/configuration/build-image/ .

## Cloudflare Workers Git build (current dashboard project)
The production Worker is named tendr-ai. The root `wrangler.jsonc` declares the Worker entry point and static assets at `apps/web/dist` with SPA fallback. The dashboard deploys changes on `main` using `npx wrangler deploy` from the repository root. Wrangler invokes `pnpm build` as its custom build, so the dashboard build command stays empty. Confirm the linked commit succeeded and is serving production in Cloudflare.
References: https://developers.cloudflare.com/workers/wrangler/custom-builds/ and https://developers.cloudflare.com/workers/static-assets/ .

## NEN analysis pilot

The Worker serves the frontend and `/api/nen/analysis`. A GET reports source availability and the newest ISVZ month indexed. A POST streams NDJSON progress, errors and the result while the browser stays connected. Workers AI and the rate-limit binding are configured in Wrangler.

The default source indexes official ISVZ public procurement exports by the NEN reference and profile slug. The Worker then requests the authority's current public `XMLdataVZ` export and downloads the files listed for the exact reference. `NEN_PROFILE_SOURCES` provides fallback coverage of named profiles. Exports are published monthly, so a reference outside the index and fallback profiles may be missing. Restricted documents and material not exposed by the XML are outside this source's coverage. [ISVZ exports](https://isvz.nipez.cz/opendata), [NIPEZ machine interfaces](https://podpora.nipez.cz/cs/pravidla-pouziti-sluzeb-nipez/latest/pravidla-pro-pouzivani-api-systemu-nipez)

Run `node scripts/update-nen-index.mjs YYYY-MM` to add an available month. The same command accepts `YYYY-MM=/path/to/export.zip` when the official archive has already been downloaded. The published assets under `apps/web/public/nen-index/` contain only exact reference-to-profile mappings and the source month. Review the resulting index changes before publishing.

An authorized HTTPS resolver configured as `NEN_SOURCE_URL` takes precedence over the ISVZ route. It receives a GET with the normalized `reference` query parameter. If authentication is required, add the server-side secret `NEN_SOURCE_TOKEN`; it is sent as a Bearer token to the resolver only. Configure `NEN_DOCUMENT_ORIGINS` as a comma-separated list of approved HTTPS origins if downloads use hosts other than NEN or Zakázky GOV. The Worker validates every redirect against that list.

The resolver returns JSON with `reference`, `title`, optional `authority`, `complete` and `documents`. Each document includes `name` and `downloadUrl`, with optional `kind` (`documentation`, `clarification`, `amendment` or `other`) and offset-aware ISO `publishedAt`. Use `complete: true` only when the resolver confirms the public document inventory. Return 404 for a missing tender.

The pilot accepts text-layer PDF, DOCX, XLSX, TXT, CSV, XML and ZIP. It records encrypted, oversized, unreadable and unsupported files in the result. Limits include 15 top-level downloads, 8 MiB per downloaded file, 24 MiB of successful downloads and 140,000 extracted characters. Workers AI reviews up to three groups at a time and then checks for contradictions across groups. Scanned pages, segmented ZIP, and RAR require separate support. The app exposes file-level gaps and retains only findings with exact citations from extracted text. Source files and results are transient in the Worker.

## Customer accounts and purchase requests

Apply `db/customer-account.sql` and `db/purchase-requests.sql` in order to the `CUSTOMERS` D1 binding before deploying. Production uses the EU-jurisdiction database `tendr-ai-customers`. Use Wrangler's `--local` flag with an isolated persistence directory for local account testing. Registration starts with one analysis credit. Analysis reservations expire after 12 minutes if they are interrupted, and consumption is atomic in SQLite. Accounts use first-party secure session cookies and scrypt password hashes. Recovery and email verification are pending.

Authorized staff can view queued purchase requests in the D1 console table `customer_purchase_requests`. It holds the request UUID, linked account, selected product, billing cadence, price in minor units where fixed, and a contact email. Offer requests also include the NEN reference. The public form stores an inquiry without taking payment. Automatic payment, subscription renewals and paid credit grants have no provider configured.

Apply `db/customer-account-profile.sql` after the base account and purchase tables. The login protocol supports existing accounts without a profile. The session is required for `GET /api/account/privacy` and `DELETE /api/account/privacy`. Account data export excludes credentials, digests and tokens. Deletion confirms the password and removes linked unpaid purchase requests. Unlinked inquiries are handled directly by the controller.

## Gmail and Outlook

Apply `db/customer-mail.sql` after the account migration. The composer and `.eml` download work without OAuth. Configure a verified Google web OAuth client with Gmail API access, or a Microsoft Entra application with delegated `Mail.Send`, to enable direct send. Register the canonical callback `https://tendr-ai.valentinjamesmidas.workers.dev/api/mail/callback` in each provider and keep `MAIL_PUBLIC_ORIGIN` aligned with the deployed domain. Set `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `OUTLOOK_CLIENT_ID`, `OUTLOOK_CLIENT_SECRET` and a dedicated 32-byte base64 `MAIL_TOKEN_ENCRYPTION_KEY` as Worker secrets through an approved credential channel.

The app requests delegated send permission. Gmail also requests email identity to populate the sender. OAuth state expires after five minutes. Encrypted access tokens expire within an hour and are purged hourly. Request identifiers and digests prevent repeated delivery attempts for 24 hours. Recipient, message body and attachments pass to the chosen provider at send and are not stored in D1. No refresh tokens are retained. Invocation logging is disabled for the OAuth callback URL. After enabling a provider, test it only with an authorized recipient and attachments.

## Public sample and archived analyses

The sample viewer and PDF use the model bid data in `apps/web/src/real-offer-example.ts`. Generate the A4 PDF from `/ukazka-nabidky/tisk` after changing the contents or typography. The public archived reports under `apps/web/public/nen-examples/` contain reviewed findings with quotations and original source locators. Preserve the checked-at date and show scope limits when updating them.

## Public editorial guides

The guide UI and article copy load as a separate JavaScript/CSS chunk. The web build also emits one HTML shell per public guide route with its title and description present in the first HTML response. The article body still renders in the SPA. The Worker’s default Static Assets HTML handling matches the extensionless routes to these HTML files; its SPA fallback still handles other routes. No canonical domain is assumed. When adding another guide, add its unique title and description to `apps/web/src/guides-meta.json` and use those values in the guide content. See [Cloudflare HTML handling](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/).

## Saved offers workspace (migration required)

Run the SQL in `db/customer-offers.sql` **before** deploying this feature's Worker.
On an isolated local Wrangler instance, apply it using
`pnpm dlx wrangler d1 execute tendr-ai-customers --local --file=db/customer-offers.sql`
after the four base customer SQL files. For a fresh isolated database the order is `customer-account.sql`, `purchase-requests.sql`, `customer-account-profile.sql`, `customer-mail.sql`, then `customer-offers.sql`. For an existing environment, verify the first four are already applied before applying only the new additive migration. Do not run that command against a customer
database during QA. The migration is additive and idempotent. Verify the table and
index before switching traffic; the account export now includes saved offers and
depends on this table as well. If the feature Worker is rolled back, keep the table;
do not drop saved customer data as part of a rollback.

The workspace saves an explicit snapshot of the draft, original NEN report and
checklist under the authenticated account, up to 12 cases. Reopening does not refresh
the original NEN report. Concurrent edits are protected by a monotonic revision;
if a save conflicts, download local edits and reopen the saved version. There is
no file storage, automatic save, paid entitlement or durable analysis job in this slice.
Customer export includes saved cases on its first page; deleting an account
cascades to its saved cases. A dedicated browser test covers save/reopen/delete and
a local SQLite integration test executes Worker SQL and ownership/privacy checks.

### Combined release gate

Before updating main, record the Cloudflare deployment's current active Worker version and
the linked commit, and confirm Git builds can deploy from the new main. Preserve secure settings and existing bindings. The release adds the
`OFFER_READ_RATE_LIMIT` binding (namespace `260093`, 60 per 60 seconds per account),
separate from the existing eight-per-minute write budget. Verify the migration exists before
the main push triggers a deployment. Check Cloudflare shows the new commit and version serving,
then smoke-test public routes and account availability without exposing or mutating real customer data.
If the new Worker fails, roll back to the recorded Worker version and revert or fix main to prevent
an unintended re-deploy. Leave the additive saved-offers table intact.
