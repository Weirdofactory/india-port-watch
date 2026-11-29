# India Port Watch

India-focused maritime dashboard hosted on GitHub Pages, with Supabase Auth/database and an AISStream live vessel feed relay.

## Live AIS setup (required once)

The website does **not** generate or invent vessel positions. Live vessel data is supplied by AISStream, a free beta WebSocket service. Coverage depends on AIS receiving stations and is not guaranteed, especially near every Indian port.

1. Create a free account at https://aisstream.io/ (sign in with GitHub) and generate an API key at https://aisstream.io/account.
2. Open Supabase Function Secrets: https://supabase.com/dashboard/project/auwqymvcrzsdiujmgwvq/functions/secrets
3. Add a secret:
   - Name: `AISSTREAM_API_KEY`
   - Value: your AISStream API key
4. Save. Do not put this key in `config.js`, GitHub, or browser code.
5. Sign in to India Port Watch and refresh. The dashboard connects through the Supabase `ais-stream` Edge Function.

The relay source is in `supabase/functions/ais-stream/index.ts`. It authenticates the Supabase user, keeps the AISStream key server-side, and subscribes to the India bounding box. The browser never receives the AISStream API key.

## Data integrity

- Vessel map and movement table show only AIS reports received from AISStream.
- A vessel appears only after an actual position report is received.
- Missing vessels do not mean a port is empty: AIS coverage, transponder status, message delay, and upstream availability can cause gaps.
- AIS destination and ETA are vessel-broadcast fields and may be missing or stale.
- AIS is not a navigation, collision-avoidance, or safety system.
- The service is beta and has no uptime guarantee. The relay reconnects after interrupted sessions.

## Hosting

GitHub Pages deploys the repository root using `.github/workflows/pages.yml`.

## Supabase

Project: `india-port-watch` (Mumbai region). Browser code uses only the Supabase publishable key. Never commit a Supabase secret/service-role key or database password.
