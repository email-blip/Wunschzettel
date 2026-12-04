# Veröffentlichen

Zwei getrennte Wege: der **Server** läuft auf dem Hetzner-Rechner neben Hofhelden, die **App** geht über
EAS Build in TestFlight (kein Mac nötig). Reihenfolge beim ersten Mal: erst Server, dann App.

## 1. Server (Hetzner, neben Hofhelden)

Ziel: `https://wunschzettel.gut-waitzrodt.de` → Container `wunschzettel-app:3000` hinter dem vorhandenen Caddy.

**Vorher prüfen** – der Rechner ist knapp (Stand 12/2026: ~9 GB Platte frei, ~1,4 GB RAM frei):

```bash
df -h / && free -m && docker system df
```

Unter 5 GB frei erst aufräumen (`docker builder prune -f`, alte Images), sonst bricht der Build ab.

1. **DNS:** A-Record `wunschzettel.gut-waitzrodt.de` → IP des Hetzner-Servers (wie `hofhelden.`).
2. **Code hochladen** (vom PC, im Ordner `server/`):
   ```bash
   tar --exclude=node_modules --exclude=.next --exclude='*.db' --exclude=.env -czf ../wz-server.tgz .
   scp ../wz-server.tgz root@SERVER:/opt/wunschzettel/
   ssh root@SERVER "cd /opt/wunschzettel && tar xzf wz-server.tgz && rm wz-server.tgz"
   ```
3. **Secrets:** `/opt/wunschzettel/.env.production` nach `.env.production.example` anlegen (nur beim ersten Mal).
4. **Starten:**
   ```bash
   docker compose -f docker-compose.coexist.yml --env-file .env.production up -d --build
   ```
5. **Schema + Admin anlegen** (nur beim ersten Mal und nach Feldänderungen). Der Standalone-Container enthält
   kein `tsx`; der Seed läuft deshalb einmalig vom PC oder aus einem Wegwerf-Container mit dem vollen Quelltext
   gegen die Datenbank – genau wie bei Hofhelden:
   ```bash
   cd /opt/wunschzettel && set -a && . ./.env.production && set +a
   docker run --rm --network wunschzettel_intern -v /opt/wunschzettel:/src:ro -w /work \
     --env-file .env.production -e PUSH_DISABLED=true \
     -e DATABASE_URI="postgres://wunschadmin:${DB_PASSWORD}@wunschzettel-db:5432/wunschzettel" \
     node:22-alpine sh -c "cp -r /src/. /work/ && npm ci && npm run seed"
   ```
   Dabei **kein** `NODE_ENV=production` setzen: sonst fehlt `tsx` und Payload gleicht das Schema nicht ab.
   Danach `docker builder prune -f` (holt ~2 GB Platte zurück).
6. **Caddy:** Block in `/opt/driveboddy/Caddyfile` ergänzen, dann `docker restart driveboddy-caddy-1`
   (zuverlässiger als reload):
   ```
   wunschzettel.gut-waitzrodt.de {
       encode gzip
       reverse_proxy wunschzettel-app:3000
   }
   ```
7. **Prüfen:** `https://wunschzettel.gut-waitzrodt.de` zeigt die Startseite, `/admin` die Verwaltung.

Wichtig aus der Hofhelden-Erfahrung: Auswahlfelder sind hier bewusst **Textfelder mit Prüfung** (keine
Postgres-Enums) – neue Werte brauchen deshalb keine Migration.

## 2. App (EAS → TestFlight)

Einmalig (braucht die Apple-Anmeldung mit Zwei-Faktor-Code, daher von Hand):

```bash
cd app
npx eas-cli login          # Konto sommerlabs
npx eas-cli init           # legt das EAS-Projekt an und trägt die projectId in app.json ein
npx eas-cli build --platform ios --profile production
npx eas-cli submit --platform ios --latest
```

Beim ersten `build` fragt EAS nach der Apple-ID und legt Bundle-ID `de.sommerlabs.wunschzettel`, Zertifikat
und Profil selbst an. Beim ersten `submit` wird die App in App Store Connect angelegt. Danach erscheint der
Build nach der Apple-Verarbeitung (10–30 Minuten) in TestFlight.

**Sparsam bauen:** Der kostenlose Expo-Plan erlaubt 15 iOS-Builds im Monat. Reine JavaScript-Änderungen
(Texte, Bildschirme, Farben) gehen ohne neuen Build per Update aufs Gerät:

```bash
npm run check && npx eas-cli update --channel production --message "Was sich geändert hat"
```

Ein neuer Build ist nur nötig bei: neuen nativen Paketen, Änderungen in `app.json` (Icon, Rechte, Version).

## Vor jeder Veröffentlichung

```bash
cd server && npm run check && npm run build
cd ../app && npm run check
```
