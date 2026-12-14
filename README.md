# Agentic admin (auth-dashboard-poc)

A small Next.js dashboard for the agentic POC app, signed in with the **same DMS login** as dms-dashboard
(phone + OTP through api-main's `/api/auth/admin/*`).

| Page | What it does | api-main route |
|---|---|---|
| `/login` | Pick **Local** or **UAT**, phone, OTP | `POST /api/auth/admin/otp/send`, `/otp/verify` |
| `/videos` | Every shoppable video, status, error, product count (auto-refreshes while one is processing) | `GET /api/admin/agentic/videos` |
| `/videos/upload` | Upload an .mp4 / .mov / .m4v (≤ 300 MB) | `POST /api/admin/agentic/videos/upload-url`, then PUT to S3 |
| `/videos/[id]` | Progress (S3 → Lambda → Bedrock → ready), the video, what was seen, and what a given warehouse sells from it | `GET /api/admin/agentic/videos/:id/detail`, `GET /api/app/agentic/videos/feed` |
| `/splash` | Set the app splash (image / Lottie / default, per platform) and see what is live | `POST /api/admin/agentic/splash`, `GET /api/app/agentic/splash/campaigns` |

## Run locally

```bash
npm install
cp .env.example .env.local   # only if the api-main URLs differ from the defaults
npm run dev                  # http://localhost:3000, with the Local / UAT switch
```

## Deploy on Vercel

A deployed build talks to **UAT only**: the Local / UAT switch shows only under `npm run dev`, and "local" is refused
server side too.

1. Import the repo in Vercel (framework: Next.js, no build settings to change).
2. Environment variable: `API_MAIN_UAT=https://uat.nodeapi.fairdeal.market` (also the default if unset).
3. **Video uploads need a CORS rule on the S3 bucket.** Vercel caps a request body at 4.5 MB, so a deployed build
   sends the video from the browser straight to S3 with the presigned URL. Ask DevOps to add this to
   `fdm-video-commerce-beta` (put in the real Vercel domain):

   ```json
   [
     {
       "AllowedOrigins": ["https://<your-app>.vercel.app"],
       "AllowedMethods": ["PUT"],
       "AllowedHeaders": ["content-type"],
       "MaxAgeSeconds": 3000
     }
   ]
   ```

   Without it, upload fails with "The video bucket needs a CORS rule …". Under `npm run dev` the upload goes through
   the Next.js server instead, so localhost needs no CORS rule.

## How it works

- The browser only talks to this app's route handlers (`src/app/api/*`). They call api-main with
  `Authorization: Bearer <DMS token>` and `app_name: admin-web`, exactly like DMS.
- The DMS token lives in an **httpOnly cookie** per environment (`aa_token_local`, `aa_token_uat`); page scripts never see it.
  Only the user's name and phone are kept from the login response.
- `src/proxy.ts` sends anyone without a token for the selected environment to `/login`. An expired session
  (api-main 401 / `SESSION_EXPIRED`) sends the page back to `/login`.
- Uploads: api-main signs a PUT for `raw/<videoId>.<ext>`. Deployed, the browser PUTs to S3 directly
  (`/api/videos/upload-url`, needs the CORS rule above); under `npm run dev` the file goes through `/api/videos/upload`.
- A video stays `uploading` until the **consumer** (`APP_MODE=consumer` on that api-main) picks up the frames message.

## Needs, on the api-main side

The `GET /api/admin/agentic/videos` and `/videos/:id/detail` routes (api-main branch `agentic-poc`,
`src/controllers/agentic/video-admin.ts`), plus the agentic config keys (`AGENTIC_VIDEO_BUCKET`,
`doSpaces.agenticVideoFramesQueue`, Bedrock keys) on that environment.
