# Supabase setup — Universo das Palavras

Supabase project:
- Project ref: `lkiuvwkpiqfqlifuilnp`
- URL: `https://lkiuvwkpiqfqlifuilnp.supabase.co`
- Region: `sa-east-1`

## Client configuration

The Vite client uses the project's public publishable key. It is safe to bundle this key in the app because database access is protected by Row Level Security. Never put a service-role key in a `VITE_*` variable or in Android resources.

## Required backend environment

Configure these in the hosting environment where `server.ts` runs:

- `SUPABASE_SERVICE_ROLE_KEY`: secret key from Supabase Project Settings → API Keys. Keep it server-only.
- `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`: existing Google Play Developer API service-account JSON (or base64-encoded JSON).
- `ANDROID_PACKAGE_NAME=com.universodaspalavras`
- `APP_URL`: public web app origin, if applicable.
- `VITE_API_BASE_URL`: public HTTPS URL of this backend, configured at frontend build time.

The purchase verification endpoint intentionally returns HTTP 503 until the backend service-role key is configured. This prevents purchase validation from succeeding without durable ledger writes.

## Email and Google sign-in

In Supabase Dashboard → Authentication:

1. Enable the Email provider.
2. Choose whether email confirmation is required. If enabled, new players must confirm the message before signing in.
3. Enable Google under Sign In / Providers and enter the Google OAuth Web Client ID and Client Secret.
4. Add the mobile callback to the URL redirect allow list: `com.universodaspalavras://auth/callback`.
5. Add the deployed website origin and local development origin if web sign-in is used.

Google's OAuth redirect URI registered in Google Cloud is:
`https://lkiuvwkpiqfqlifuilnp.supabase.co/auth/v1/callback`

The Android app uses the system browser and PKCE deep-link return; the Android intent filter is included in the manifest.

## Existing Firebase players

The app code no longer uses Firebase. Removing the app connection does not delete the old Firebase project or its users. Firebase password hashes and cloud player documents are not imported automatically. On first Supabase sign-in, the app preserves locally stored legacy progress and merges it into the new Supabase profile. Players will need to create a Supabase account.

Non-consumable Google Play products are checked automatically after sign-in and can be restored from Google Play. Previously consumed coin packs that were never recorded in a durable purchase ledger cannot be reliably reconstructed from Google Play; old Firebase wallet balances require a separate trusted export/import if they must be migrated.

## Build and release

Run `npm install`, `npm run lint`, `npm run build`, then `npx cap sync android` before building the APK. Do not publish until Google OAuth, backend secrets, Play purchase verification, and physical-device tests have been completed.
