# Firebase Security Specification — Universo das Palavras

## Phase 0: Security Invariants

1. **Per-User Data Isolation**:
   - Every player document lives at `/users/{userId}` where `userId == request.auth.uid`.
   - Reads (`get`, `list`) and client-safe progression writes (`create`, `update`) are strictly restricted to the authenticated owner (`request.auth != null && request.auth.uid == userId`).
   - Cross-user queries and unauthenticated reads/writes are denied everywhere via default catch-all deny.

2. **Server-Side IAP & Premium Entitlement Integrity**:
   - Real-money IAP purchase records (`/purchases/{purchaseId}` and `/users/{userId}/purchases/{purchaseId}`) are read-only for the owning player (`allow create, update, delete: if false;`).
   - Client writes CANNOT add any `PREMIUM_THEME_IDS` (`buraco-negro`, `cristal-prisma`, `lua-sangue`, `jardim-alienigena`, `cidade-futurista`) or `PREMIUM_AVATAR_IDS` (`mago_cosmico`, `cavaleira_estelar`, `comandante_estelar`, `cientista_quantica`, `assassino_vazio`, `androide_cristal`, `druida_nebular`, `rei_celestial`, `guerreiro_fenix`, `tita_runas`, `cavaleiro_vazio`) unless already granted on the server document.
   - Client updates CANNOT jump `coins` by more than `2000` in a single write (bounded by max legitimate in-game chapter/mission reward), and new level-0 accounts cannot be seeded above `1500` coins.
   - `photoUrl` only accepts HTTPS URLs (`<= 500` chars); large base64 strings stay local and never pollute Firestore.

3. **Schema & Timestamp Integrity**:
   - Strict `hasAll` / `hasOnly` allowlists, type checks, string/list/map bounds (`size()`), immutable `uid` and `createdAt`, and server-enforced `request.time` on `updatedAt`, `lastSyncedAt`, and `createdAt`.

## Phase 1: Threat Matrix (Dirty Dozen Attack Vectors)

1. Unauthenticated read/list on `/users/{uid}` -> **DENY** (`request.auth == null`).
2. User A reading/modifying/deleting User B's `/users/{uidB}` -> **DENY** (`request.auth.uid != uidB`).
3. Client forging a purchase document in `/purchases/{id}` or `/users/{uid}/purchases/{id}` -> **DENY** (`allow write: if false`).
4. Client granting itself `rei_celestial` or `cidade-futurista` in `unlockedAvatars`/`unlockedThemes` -> **DENY**.
5. Client injecting `coins: 999999` on create or update -> **DENY**.
6. Client setting `coins: -500` or float `coins: 10.5` -> **DENY**.
7. Client changing `uid` on update (`incoming().uid != existing().uid`) -> **DENY**.
8. Client tampering with `createdAt` or writing spoofed past/future `updatedAt` != `request.time` -> **DENY**.
9. Client adding unknown keys (`admin: true`, `vip: true`) -> **DENY** (`hasOnly`).
10. Client storing a 2MB base64 `photoUrl` or `javascript:` URI -> **DENY** (`size <= 500` & `^https://.*`).
11. User A listing global `/purchases` to scrape other players' transactions -> **DENY** (`allow list: if false`).
12. Unvalidated `currentLevel` (`0` or `9999`) -> **DENY** (`1 <= currentLevel <= 456`).
