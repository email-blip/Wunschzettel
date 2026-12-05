# Wunschzettel aufs iPhone bringen (TestFlight über GitHub)

Gleiches Verfahren wie bei PULSE ONE: GitHub baut die App auf einem Mac-Runner, signiert sie mit dem
App-Store-Connect-Schlüssel und lädt sie zu TestFlight hoch. Kein Mac, keine Apple-Anmeldung am PC.

Einmalige Einrichtung am PC, etwa 10 Minuten.

## Schritt 1 – App in App Store Connect anlegen
1. https://developer.apple.com/account/resources/identifiers/list öffnen → blaues **+** → **App IDs** → **App**
2. Description: `Wunschzettel` · Bundle ID: **Explicit** `de.sommerlabs.wunschzettel`
3. Capabilities anhaken: **Associated Domains** und **Push Notifications** → **Continue** → **Register**
4. https://appstoreconnect.apple.com/apps öffnen → blaues **+** → **Neue App**
5. Plattform **iOS** · Name `Wunschzettel` (falls vergeben: `Wunschzettel Sommer`) · Sprache **Deutsch** ·
   Bundle-ID `de.sommerlabs.wunschzettel` · SKU `wunschzettel` · **Voller Zugriff** → **Erstellen**

Die App wird dadurch nicht veröffentlicht.

## Schritt 2 – Drei Geheimnisse in GitHub eintragen
Es sind dieselben Werte wie bei PULSE ONE (GitHub zeigt gespeicherte Geheimnisse nie wieder an, deshalb
lassen sie sich nicht herüberkopieren).

1. https://github.com/email-blip/Wunschzettel/settings/secrets/actions öffnen
2. **New repository secret**, dreimal:
   - `ASC_KEY_ID` → Schlüssel-ID
   - `ASC_ISSUER_ID` → Aussteller-ID
   - `ASC_KEY_P8` → kompletter Inhalt der Datei `AuthKey_XXXXXXXXXX.p8`

Schlüssel-ID und Aussteller-ID stehen unter https://appstoreconnect.apple.com/access/integrations/api.
Ist die `.p8`-Datei nicht mehr auffindbar: dort einen neuen Schlüssel erzeugen (Name `GitHub Wunschzettel`,
Zugriff **Admin**) und herunterladen.

Die Werte bitte nicht in den Chat schreiben.

## Schritt 3 – Build starten
https://github.com/email-blip/Wunschzettel/actions/workflows/testflight.yml → **Run workflow**.
Dauer etwa 25–35 Minuten. Danach erscheint der Build in App Store Connect unter **TestFlight**.

## Schritt 4 – Auf dem iPhone
App Store Connect → Wunschzettel → **TestFlight** → Interne Tests → Gruppe anlegen, dich hinzufügen.
Einladung in der TestFlight-App annehmen → **Installieren**.

## Kosten
Das Repository ist öffentlich (wie PULSE ONE), deshalb sind die Builds auf GitHub kostenlos.
Zugangsdaten gehören nie ins Repository, nur in die Secrets.

## Viertes Geheimnis: Signier-Schlüssel `DIST_KEY_PEM`
Seit die App eine App-Gruppe nutzt, kann Xcode mit dem API-Schlüssel nicht mehr automatisch signieren
(Apple weist die Abfrage der App-Gruppen mit 401 ab). Der Workflow holt Zertifikat und Profile deshalb
selbst über die App-Store-Connect-API (`.github/scripts/asc-signing.mjs`). Dafür braucht er einen eigenen
privaten Schlüssel als Secret `DIST_KEY_PEM` (RSA 2048, PEM). Das passende Distributions-Zertifikat legt
der erste Build einmalig im Apple-Konto an; spätere Builds verwenden es wieder.

Schlüssel erzeugen (nur falls das Secret fehlt): `openssl genrsa -traditional 2048`, die Ausgabe komplett
als Secret eintragen und nirgends sonst speichern.

## Teilen-Funktion („Wunsch merken“) – einmalig im Entwickler-Portal
Die Erweiterung fürs Teilen-Menü braucht eine App-Gruppe und eine zweite App-ID. Apple lässt beides nur von Hand anlegen.

1. https://developer.apple.com/account/resources/identifiers/list/applicationGroup → **+** → **App Groups** →
   Description `Wunschwichtel`, Identifier `group.de.sommerlabs.wunschzettel` → **Register**
2. https://developer.apple.com/account/resources/identifiers/list → `de.sommerlabs.wunschzettel` öffnen →
   **App Groups** anhaken → **Configure** → die Gruppe auswählen → **Save**
3. Ebenda **+** → **App IDs** → **App** → Description `Wunschwichtel Teilen`, Bundle ID **Explicit**
   `de.sommerlabs.wunschzettel.share-extension` → **App Groups** anhaken → **Register**, danach öffnen →
   **Configure** → dieselbe Gruppe auswählen → **Save**
