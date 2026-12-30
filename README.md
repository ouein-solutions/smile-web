# smile-web

Ouein's chairside smile preview marketing site and founding-pilot application.

## Local preview

With Node.js, npm, and Docker Desktop running, use these commands from the workspace:

```powershell
npm ci
npm exec -- prisma generate
powershell -ExecutionPolicy Bypass -File scripts/test-db/disposable-db.ps1 serve -StateFile .tmp/marketing-preview/manual-db.json -Port 3214
```

Open `http://127.0.0.1:3214` and use the language menu to switch to Arabic, Spanish, or German. The preview server uses a temporary database and sends no email. Stop the server with Ctrl+C; if interrupted, run the same PowerShell script with `stop -StateFile .tmp/marketing-preview/manual-db.json` to clean up its database.

To use your own approved local development database instead, configure the existing database variables locally, apply the migrations only to that database, then run `npm run dev -- --hostname 127.0.0.1`. Set the server-only `MARKETING_UNSUBSCRIBE_SECRET` to a high-entropy secret of at least 32 bytes to enable signed unsubscribe links.

## Approved photos

The six approved dental photo pairs ship with the site as WebP files in [public/images/marketing](public/images/marketing). They load in the Hero and Examples with Next Image in development, Vercel Preview, staging, and production. No local setup or environment flag is needed.

To regenerate these exact approved files, run `node scripts/prepare-marketing-preview.mjs 'R:\ev\marketing-v2-reference'`. The script exports only the six named pairs, strips metadata, and does not crop, stretch, or enlarge the originals. Keep the source files, reference HTML, and unapproved assets outside `public`.

## Verification

Run `npm run lint`, `npm run typecheck`, `npm test -- tests/unit tests/integration`, and `npm run build`. For the browser suite, install Chromium with `npm exec -- playwright install chromium` and run `npm run test:e2e -- --workers=1`. The browser suite uses disposable loopback Postgres and writes artifacts under the ignored preview directory. The old prototype parity command is historical and does not validate this design.

See the [refresh handoff](docs/design/marketing-refresh-handoff.md) for publication blockers, research sources, and the change inventory.
