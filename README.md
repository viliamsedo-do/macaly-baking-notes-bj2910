# Pekársky denník

Webová appka na pečenie chleba: kalkulačka receptov (zmes múk, hydratácia, droždie, predkvasy),
časová os kysnutia a denník pečení s hodnotením a fotkami. Preložená do slovenčiny, češtiny,
nemčiny a angličtiny.

Postavené na TanStack Start + React 19, dáta a prihlasovanie v [Convexe](https://convex.dev).
Pôvodne vytvorené v Macaly, teraz beží samostatne.

## Prvé spustenie

1. Nainštaluj Node.js 22 alebo novší.
2. `npm install`
3. `npx convex dev` – prihlási ťa do Convexu, založí projekt a vytvorí `.env.local`
   s `VITE_CONVEX_URL`. Nechaj ho bežať, sleduje zmeny v priečinku `convex/`.
4. Nastav prihlasovanie (Convex Auth):
   ```sh
   npx @convex-dev/auth
   ```
   Vygeneruje `JWT_PRIVATE_KEY`, `JWKS` a `SITE_URL` v Convexe.
5. Nastav posielanie kódov cez [Resend](https://resend.com) (zadarmo 3 000 e-mailov mesačne):
   ```sh
   npx convex env set AUTH_RESEND_KEY re_xxx
   npx convex env set AUTH_EMAIL_FROM "Pekársky denník <prihlasenie@tvoja-domena.sk>"
   ```
   Bez overenej domény v Resende môžeš posielať len na vlastný e-mail z adresy `onboarding@resend.dev`.
6. **Obmedz prístup.** Prihlásiť sa kódom môže ktokoľvek s e-mailom, preto nastav, kto smie do appky:
   ```sh
   npx convex env set ALLOWED_EMAILS "ja@example.com,partner@example.com"
   ```
7. `npm run dev` a otvor http://localhost:3000

## Príkazy

| Príkaz | Čo robí |
| --- | --- |
| `npm run dev` | vývojový server na porte 3000 |
| `npm test` | testy (Vitest, backend cez `convex-test`) |
| `npx tsc --noEmit` | typová kontrola |
| `npm run build` | produkčný build do `.output/` |

## Nasadenie

1. Backend: `npx convex deploy` (produkčný Convex). Premenné z krokov 4–6 nastav aj tam (`--prod`).
2. Frontend: Vercel alebo Netlify. Build `npm run build`, premenná `VITE_CONVEX_URL`
   s adresou produkčného Convexu.

## Presun dát z Macaly

Záznamy sú v databáze Convexu, ktorú spravuje Macaly. Ak k nej máš prístup:

```sh
npx convex export --path macaly-export.zip   # v starom projekte
npx convex import macaly-export.zip          # v novom projekte
```

Ak prístup nemáš, treba si export vypýtať od Macaly. Fotky starých záznamov sú uložené u Macaly
(polia `photoFileId` a `photoUrl`); appka ich zobrazí, kým adresa funguje, no natrvalo ich treba
stiahnuť a nahrať do úložiska Convexu (`photoStorageId`).
