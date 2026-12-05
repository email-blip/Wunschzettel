export const metadata = { title: 'Datenschutz · Wunschwichtel' }

/**
 * ENTWURF – vor einer Veröffentlichung im App Store rechtlich prüfen lassen und
 * Verantwortlichen (Name, Anschrift, Kontakt) ergänzen. Für den privaten TestFlight-Kreis
 * beschreibt die Seite ehrlich, was gespeichert wird.
 */
export default function PrivacyPage() {
  return (
    <>
      <h1>Datenschutz</h1>
      <p className="lead">Kurz und ehrlich: was die Wunschwichtel-App speichert und was nicht.</p>
      <section className="note prose">
        <h2>Was gespeichert wird</h2>
        <p>
          Anzeigename, E-Mail-Adresse (nur Erwachsene, nur zur Anmeldung), gewählter Avatar, Kreise, Wunschzettel,
          Wünsche samt Fotos und Links sowie Reservierungen. Für Push-Mitteilungen eine Gerätekennung.
        </p>
        <h2>Kinder</h2>
        <p>
          Kinderprofile werden von einem Erwachsenen angelegt und verwaltet. Für Kinder wird keine E-Mail-Adresse
          erhoben; es genügt ein Vorname oder Spitzname.
        </p>
        <h2>Wer was sieht</h2>
        <p>
          Wunschzettel sehen nur Mitglieder der Kreise, für die sie freigegeben wurden. E-Mail-Adressen sind für andere
          Mitglieder nicht sichtbar. Reservierungen und Geschenkideen sind für die beschenkte Person unsichtbar.
        </p>
        <h2>Keine Werbung, kein Tracking</h2>
        <p>Es gibt keine Werbung, keine Analyse-Dienste und keinen Verkauf von Daten.</p>
        <h2>Löschen</h2>
        <p>
          In der App unter Profil → Konto löschen. Dabei werden das Konto, zugehörige Kinderprofile, Wunschzettel,
          Wünsche und Reservierungen entfernt.
        </p>
        <h2>Speicherort</h2>
        <p>Die Daten liegen auf einem Server in Deutschland (Hetzner).</p>
      </section>
      <p className="foot">
        <a href="/">Zur Startseite</a>
      </p>
    </>
  )
}
