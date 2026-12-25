# Universo das Palavras — Playgama Web Build

The native Android build remains separate from the HTML5 distribution build.

## Build

```bash
npm install
npm run lint
npm run test:campaign
npm run build:playgama
npm run test:playgama
```

Upload the contents of `dist-playgama/` as a ZIP. The archive root must contain `index.html`.

## Bridge integration

- The official Playgama Bridge v2 SDK is loaded from its stable CDN in the Playgama build only.
- `public/playgama-bridge-config.json` is copied next to the built `index.html`.
- The game sends `game_ready`, `gameplay_started`, and `gameplay_stopped` platform messages.
- Interstitial ads are requested only at natural level transitions.
- Rewarded videos grant game rewards only after the Bridge reports the rewarded state and the ad closes.
- A bottom sticky banner is requested through Bridge when supported.
- Profile, settings, missions, claimed chapters, and video reward progress are synchronized through Bridge Storage. The Playgama build has no browser-side persistence fallback; native Android and standard web retain their own storage.
- Platform pause and audio events suspend gameplay and audio during interruptions and advertisements.

## Platform separation

The Playgama build aliases native AdMob and Meta App Events to no-op implementations and excludes the standard-web Adcash banner. The Android build continues using its existing native AdMob, Meta, Supabase, and billing code.

## Submission

1. Create a developer account at https://developer.playgama.com/.
2. Upload a ZIP containing the contents of `dist-playgama/`.
3. Run the Playgama QA tool and complete the submission fields.
4. Select only the distribution destinations you want to request.
