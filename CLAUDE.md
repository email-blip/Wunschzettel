# Wunschzettel

Wunschzettel-App für Familie und Freundeskreis: Wünsche mit Foto und Shop-Link, heimliches Reservieren,
geheime Geschenkideen. Für ganz jung bis alt – die Sprache richtet sich nach dem Profil.

## Aufbau

- `app/` – iPhone-App: Expo SDK 58, React Native, TypeScript, Expo Router (`src/app/`), Reanimated.
- `server/` – Payload CMS 3 + Next.js 16 (Port 3020). Lokal SQLite, Produktion Postgres. Muster: Hofhelden.
- `DEPLOY.md` – Server (Hetzner neben Hofhelden) und App (EAS → TestFlight). `DECISIONS.md` – Warum-Entscheidungen.

## Befehle

| Wo | Befehl | Zweck |
|---|---|---|
| `server/` | `npm run dev` | Server auf :3020 |
| `server/` | `npm run seed` | Admin + Demo-Familie (`*@demo.test`, nur mit `SEED_DEMO=true`) |
| `server/` | `npm run check` | Typen, Lint, Tests (inkl. Geheimhaltung) |
| `app/` | `npm run web` | App im Browser (gegen localhost:3020) |
| `app/` | `npm run check` | Typen, Lint, Tests |
| `app/` | `npm run sounds` / `node scripts/generate-icons.mjs` | Töne / Icons neu erzeugen |

## Regeln, die nicht brechen dürfen

1. **Geheimhaltung liegt im Server, nie in der App.** Wer einen Zettel besitzt, bekommt weder `vorschlag`-Wünsche
   noch Reservierungen dieses Zettels ausgeliefert (`server/src/lib/scope.ts`, Zugriffsregeln der Collections).
   Jede Änderung dort braucht einen Test in `geheimhaltung.int.test.ts`. Die App blendet nur aus, was ohnehin fehlt.
2. **Drei Stimmen.** Jeder Text steht in `app/src/copy/texts.ts` als `kind` / `jugend` / `erwachsen`. Keine
   fest verdrahteten Sätze in Bildschirmen für Dinge, die Kinder lesen. Ein Test prüft Vollständigkeit.
3. **Kinder haben keine E-Mail und kein Passwort.** Anlegen nur über `kind-anlegen`, Wechsel über `kind-sitzung`.
4. **Auswahlfelder im Server sind Textfelder mit `oneOf`-Prüfung**, keine Enums (Postgres-Push migriert Enums nicht).
5. **Design „Nordpol-Postamt“:** Farben, Abstände, Schriften nur aus `app/src/lib/theme.ts`; Bausteine aus
   `app/src/components/ui.tsx`. Schriften Baloo 2 + Atkinson Hyperlegible. Tippflächen ≥ 52 pt.
   Jede Animation braucht einen Fallback für „Bewegung reduzieren“ (`useReducedMotion`).
6. **Töne sind Zugabe:** immer über `cue()` aus `sound.ts`, nie blockierend, Stummschalter wird respektiert.
7. **Sparsam bauen:** max. 15 iOS-Builds/Monat. JS-Änderungen per `eas update`, Build nur bei nativen Änderungen.
8. Dateien nie per PowerShell `Get-Content | Set-Content` umschreiben (zerstört Umlaute).
