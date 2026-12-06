# Pekársky denník

TanStack Start + React 19 frontend, Convex backend (`convex/`), Convex Auth s prihlásením kódom cez Resend.
Texty v UI sú v `public/locales/{sk,cs,de,en}/{lite,pro}.json` – pri novom texte doplň všetky štyri jazyky.

## Štruktúra
- `src/routes/index.tsx` – Lite verzia (kalkulačka; recepty a denník len po prihlásení)
- `src/routes/pro.tsx` – PRO verzia (číselníky, recepty, denník s fotkami), celá za prihlásením
- `src/lib/fermentation.ts` – výpočty kysnutia
- `convex/baking.ts` – recepty a denník, `convex/catalog.ts` – číselníky múk/droždia/predkvasov
- `convex/photos.ts` – nahrávanie fotiek do úložiska Convexu
- `convex/authHelpers.ts` – `requireUser(ctx)`

## Pravidlá
- Každá verejná query/mutation okrem `currentLoggedInUser` musí volať `requireUser(ctx)` na začiatku.
  Testy v `__tests__/convex/backend.test.ts` to overujú – nový endpoint do nich pridaj.
- Pri zamietnutí nahraného súboru ho zmaž a vráť `null`, nevyhadzuj chybu (chyba by vrátila späť aj zmazanie).
- Polia `photoFileId`/`photoUrl` v `bakeLogs` sú dáta z Macaly, nemaž ich zo schémy.
- `convex/_generated/` generuje `npx convex dev`; bez neho uprav `api.d.ts` ručne pri pridaní/odobraní modulu.

## Overenie
`npx tsc --noEmit && npm test && npm run build`
