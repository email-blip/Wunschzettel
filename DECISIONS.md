# Entscheidungen

**Echte App statt PWA.** Hofhelden ist eine PWA; hier war ausdrücklich eine iPhone-App gewünscht. Deshalb
Expo/React Native mit dem Build-Weg von MyBody (EAS Build in der Cloud → TestFlight, kein Mac nötig).

**Server wie Hofhelden.** Payload 3 + Next + Postgres auf dem vorhandenen Hetzner-Rechner statt eines
Fremddienstes: bekannte Technik, keine laufenden Zusatzkosten, Daten der Kinder bleiben auf eigenem Server
in Deutschland. Preis dafür: Der Rechner ist knapp (Platte/RAM) – der Container hat ein 512-MB-Limit.

**Geheimhaltung serverseitig.** Der Kern der App („wer schenkt was“ bleibt geheim) wird über Zugriffsregeln
erzwungen und durch 21 Integrationstests abgesichert. Eine App-seitige Ausblendung allein wäre umgehbar.

**Kinderprofile ohne eigene Zugangsdaten.** Eltern legen Profile an und wechseln per Tipp. Vermeidet
E-Mail-Adressen von Kindern (Datenschutz, Apple-Richtlinien) und Passwort-Frust.

**Sprache folgt dem Profil, nicht dem Geburtsdatum.** Eltern wählen die Ansprache (`kind`/`jugend`/`erwachsen`).
Ein Alter müsste man pflegen, und ein Zwölfjähriger will nicht kindlich angesprochen werden.

**Kreise mit Einladungscode.** 8 Zeichen ohne verwechselbare Buchstaben, erneuerbar. Kein Adressbuch-Zugriff,
keine Suche nach Personen – wer den Code nicht hat, sieht nichts.

**Emojis statt Illustrationen (vorerst).** Avatare, Anlass-Marken und Partikel sind Emojis/Zeichen: sofort
vollständig, barrierearm, null Lizenzfragen. Eigene Illustrationen und Lottie-Animationen sind der nächste
Ausbauschritt, sobald der Ablauf im Familientest bestätigt ist.

**Töne synthetisch erzeugt** (`scripts/generate-sounds.mjs`): keine Lizenzen, winzige Dateien, jederzeit
anpassbar – gleiches Vorgehen wie bei Hofhelden.

**Link-Vorschau über den eigenen Server** mit Schutz gegen Zugriffe auf interne Adressen. Die App ruft nie
selbst fremde Shops ab.

## Offen

- App-Name: „Wunschzettel“ ist ein Arbeitstitel; im App Store vermutlich vergeben → vor der öffentlichen
  Freigabe entscheiden (für TestFlight unkritisch).
- Datenschutzerklärung (`server/src/app/(frontend)/datenschutz`) ist ein Entwurf – vor öffentlicher Freigabe prüfen lassen.
- Fotos sind im Web-Vorschau-Modus nicht sichtbar (Browser senden keinen Anmelde-Kopf an Bilder); auf dem iPhone schon.
- „Passwort vergessen“ ist gebaut, verschickt aber erst Mails, wenn `SMTP_*` auf dem Server gesetzt ist.
- GitHub-Secrets `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` und der App-Eintrag in App Store Connect fehlen noch (siehe `docs/TESTFLIGHT-EINRICHTEN.md`).

## Konto und Sicherheit (Stand 12/2026)

**Angemeldet bleiben + Face-ID-Sperre statt „Passwort per Face ID“.** Die Anmeldung liegt im iPhone-Schlüsselbund
(SecureStore) und gilt ein Jahr. Die Sperre (`app/src/lib/lock.tsx`) schützt das Öffnen der App: beim Start und nach
60 Sekunden im Hintergrund. Ein- und Ausschalten verlangt selbst Face ID. Das Passwort wird nie in der App gespeichert.

**Passwort speichern/ausfüllen macht iOS.** Über die verknüpfte Adresse (`associatedDomains` +
`/.well-known/apple-app-site-association`) bietet das iPhone an, das Passwort im Schlüsselbund zu sichern und per
Face ID einzusetzen. Braucht `APPLE_TEAM_ID` in der Server-Umgebung.

**Kindersicherung.** Aus einem Kinderprofil zurück zu einem Erwachsenen geht nur mit Face ID / Geräte-Code.

**Passwort vergessen** läuft über Payloads Token-Mail; der Link führt auf `/passwort/<token>` der eigenen Seite.
Versand braucht SMTP-Zugangsdaten (`SMTP_*`); ohne sie landet die Mail nur im Server-Log.

## Build über GitHub (Stand 12/2026)

**GitHub Actions statt EAS Build.** Wie bei PULSE ONE: `.github/workflows/testflight.yml` erzeugt das native Projekt
(Expo Prebuild), signiert mit dem App-Store-Connect-Schlüssel und lädt zu TestFlight hoch. Kein Apple-Login am PC,
kein EAS-Kontingent. Das Repo ist öffentlich (Entscheidung des Inhabers, 04.12.2026): Builds kostenlos, Code sichtbar –
Zugangsdaten deshalb ausschließlich in Secrets bzw. in `.env.production` auf dem Server.
Team-ID `86W9BY22V9` steht in `app.json` und als `APPLE_TEAM_ID` auf dem Server.
