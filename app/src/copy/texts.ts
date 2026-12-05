import type { Tone } from '../lib/types'

/**
 * Alle Texte der App in drei Stimmen:
 *   kind      – ganz jung: kurze Sätze, warm, staunend
 *   jugend    – locker, selbstironisch, ohne anbiedernd zu sein
 *   erwachsen – witzig-feierlich mit Augenzwinkern
 * {name}, {n} usw. sind Platzhalter. Neue Texte IMMER in allen drei Stimmen anlegen.
 */
type Voices = Record<Tone, string>

const v = (kind: string, jugend: string, erwachsen: string): Voices => ({ kind, jugend, erwachsen })

export const texts = {
  // ── Navigation ──
  'tab.schenken': v('Schenken', 'Schenken', 'Schenken'),
  'tab.meine': v('Mein Zettel', 'Meine Zettel', 'Meine Zettel'),
  'tab.kreise': v('Familie', 'Crew', 'Kreise'),
  'tab.profil': v('Ich', 'Profil', 'Profil'),

  // ── Teilen aus anderen Apps ──
  'teilen.titel': v('Für wen ist das?', 'Auf welchen Zettel?', 'Wohin mit dem Fundstück?'),
  'teilen.unter': v(
    'Such einen Zettel aus. Dann schreibe ich es auf.',
    'Zettel antippen, fertig.',
    'Ein Tipp auf den Zettel genügt, den Rest übernimmt der Wichtel.',
  ),
  'teilen.meine': v('Das wünsche ich mir', 'Für mich', 'Auf meinen Wunschzettel'),
  'teilen.kinder': v('Für die Kinder', 'Für die Kids', 'Auf den Zettel eines Kindes'),
  'teilen.andere': v('Heimliche Idee für …', 'Geheime Idee für …', 'Als geheime Geschenkidee für …'),
  'teilen.leer.titel': v('Noch kein Zettel da', 'Noch kein Zettel', 'Noch kein Wunschzettel vorhanden'),
  'teilen.leer.text': v(
    'Mach erst einen Wunschzettel. Dein Fund bleibt so lange hier.',
    'Leg erst einen Zettel an. Dein Fund wartet so lange.',
    'Legen Sie zuerst einen Wunschzettel an – das Fundstück wartet geduldig.',
  ),
  'teilen.bild': v('Dein Bild', 'Dein Bild', 'Ihr Bild'),
  'teilen.verwerfen': v('Doch nicht', 'Doch nicht', 'Verwerfen'),

  // ── Schenken (Zettel der anderen) ──
  'schenken.titel': v('Wer wünscht sich was?', 'Wer will was?', 'Wer wünscht sich was?'),
  'schenken.unter': v(
    'Psst! Hier darfst du heimlich gucken.',
    'Streng geheim. Was hier steht, bleibt hier.',
    'Diskretion ist Ehrensache. Hier wird heimlich geplant.',
  ),
  'schenken.leer.titel': v('Noch kein Zettel da', 'Noch nix los hier', 'Noch herrscht Stille'),
  'schenken.leer.text': v(
    'Sobald jemand aus deiner Familie Wünsche aufschreibt, siehst du sie hier.',
    'Sobald deine Leute Wünsche raushauen, tauchen sie hier auf.',
    'Sobald jemand aus Ihrem Kreis Wünsche notiert, erscheinen sie hier. Bis dahin: Tee trinken.',
  ),
  'schenken.keinKreis': v(
    'Du bist noch in keiner Familie. Frag Mama oder Papa!',
    'Du bist noch in keiner Crew. Lass dich einladen oder mach selbst eine auf.',
    'Noch kein Kreis. Gründen Sie einen oder treten Sie mit einem Code bei.',
  ),

  // ── Meine Zettel ──
  'meine.titel': v('Mein Wunschzettel', 'Meine Wunschzettel', 'Meine Wunschzettel'),
  'meine.unter': v(
    'Schreib auf, was du dir wünschst!',
    'Sag an, was du brauchst. Die anderen sehen nicht, wer was holt.',
    'Wünschen ist erlaubt. Wer was besorgt, bleibt bis zum Fest ein Geheimnis.',
  ),
  'meine.leer.titel': v('Noch kein Wunschzettel', 'Noch kein Zettel am Start', 'Noch kein Wunschzettel'),
  'meine.leer.text': v(
    'Tipp unten auf den Knopf. Dann geht es los!',
    'Mach einen auf, sonst gibt es wieder Socken.',
    'Ohne Zettel droht erfahrungsgemäß die dritte Duftkerze. Beugen Sie vor.',
  ),
  'meine.neu': v('Neuer Wunschzettel', 'Neuer Zettel', 'Neuer Wunschzettel'),
  'meine.kinder': v('Zettel der Kinder', 'Zettel der Kids', 'Zettel der Kinder'),

  // ── Zettel-Detail ──
  'zettel.wunschNeu': v('Wunsch dazu!', 'Wunsch adden', 'Wunsch hinzufügen'),
  'zettel.ideeNeu': v('Geheime Idee', 'Geheime Idee droppen', 'Geheime Idee vorschlagen'),
  'zettel.leer.eigen': v(
    'Dein Zettel ist noch leer. Was wünschst du dir?',
    'Leerer Zettel = leere Hände. Trag was ein.',
    'Ein unbeschriebenes Blatt. Der Weihnachtsmann ist ratlos.',
  ),
  'zettel.leer.fremd': v(
    'Hier steht noch nichts. Hast du eine Idee?',
    'Noch nix eingetragen. Hast du eine Idee für {name}?',
    '{name} hält sich bedeckt. Haben Sie eine Idee?',
  ),
  'zettel.geheimHinweis': v(
    '{name} kann das hier nicht sehen. Es bleibt eine Überraschung!',
    '{name} sieht davon nichts. Spoilerfrei.',
    '{name} sieht weder Ideen noch Reservierungen. Die Überraschung ist sicher.',
  ),
  'zettel.eigenHinweis': v(
    'Wer dir was schenkt, bleibt geheim. Sonst ist es ja keine Überraschung!',
    'Wer was besorgt, erfährst du nicht. Soll ja eine Überraschung bleiben.',
    'Wer welchen Wunsch erfüllt, erfahren Sie hier nicht. So bleibt die Bescherung spannend.',
  ),
  'zettel.tage': v('Noch {n} mal schlafen', 'Noch {n} Tage', 'Noch {n} Tage'),
  'zettel.morgen': v('Nur noch 1 mal schlafen!', 'Morgen ist es so weit', 'Morgen ist es so weit'),
  'zettel.heute': v('Heute ist es so weit!', 'Heute!', 'Heute ist der große Tag'),
  'zettel.ideen': v('Geheime Ideen', 'Geheime Ideen', 'Geheime Ideen der anderen'),
  'zettel.wuensche': v('Wünsche', 'Wünsche', 'Wünsche'),

  // ── Wunsch anlegen ──
  'wunsch.neu.titel': v('Was wünschst du dir?', 'Was soll es sein?', 'Was darf es sein?'),
  'wunsch.idee.titel': v('Deine geheime Idee', 'Geheime Idee für {name}', 'Geheime Idee für {name}'),
  'wunsch.feld.titel': v('Mein Wunsch', 'Wunsch', 'Wunsch'),
  'wunsch.feld.titel.ph': v('z. B. ein Roller', 'z. B. Kopfhörer', 'z. B. ein gutes Buch'),
  'wunsch.feld.text': v('Erzähl mehr', 'Details', 'Beschreibung'),
  'wunsch.feld.text.ph': v(
    'Welche Farbe? Wie groß?',
    'Farbe, Größe, Modell. Je genauer, desto weniger Umtausch.',
    'Farbe, Größe, Ausführung. Präzision erspart den Umtausch.',
  ),
  'wunsch.feld.link': v('Link zum Laden', 'Link zum Shop', 'Link zum Shop'),
  'wunsch.feld.laden': v('Oder: Welcher Laden?', 'Oder: Laden vor Ort', 'Oder: Geschäft vor Ort'),
  'wunsch.feld.preis': v('Was kostet es ungefähr?', 'Preis ca.', 'Ungefährer Preis'),
  'wunsch.feld.prio': v('Wie doll wünschst du es dir?', 'Wie dringend?', 'Wie sehr gewünscht?'),
  'wunsch.prio.1': v('Wäre schön', 'Nice to have', 'Wäre nett'),
  'wunsch.prio.2': v('Ganz doll', 'Will ich', 'Sehr gern'),
  'wunsch.prio.3': v('Am allermeisten!', 'Muss sein', 'Herzenswunsch'),
  'wunsch.foto': v('Foto machen', 'Foto dazu', 'Foto hinzufügen'),
  'wunsch.fotoWahl': v('Bild aussuchen', 'Aus Galerie', 'Aus Mediathek'),
  'wunsch.senden': v('Ab zum Nordpol!', 'Abschicken', 'Auf den Zettel damit'),
  'wunsch.idee.senden': v('Geheim eintragen', 'Geheim eintragen', 'Diskret eintragen'),
  'wunsch.gesendet': v('Dein Wunsch fliegt los!', 'Ist raus. Jetzt heißt es hoffen.', 'Zugestellt. Die Wichtel sind informiert.'),
  'wunsch.idee.gesendet': v('Pssst, eingetragen!', 'Eingetragen. Kein Wort zu {name}.', 'Notiert. {name} ahnt nichts.'),
  'wunsch.linkLaden': v('Ich gucke nach…', 'Checke Link…', 'Link wird geprüft…'),

  // ── Reservieren ──
  'res.nehmen': v('Das schenke ich!', 'Übernehm ich', 'Das übernehme ich'),
  'res.teilen': v('Wir legen zusammen', 'Zusammenlegen', 'Zusammenlegen'),
  'res.frei': v('Noch frei', 'Noch frei', 'Noch zu haben'),
  'res.meins': v('Das schenkst du', 'Deins', 'Übernehmen Sie'),
  'res.vergeben': v('{name} schenkt das', '{name} hat es', '{name} kümmert sich'),
  'res.gekauft': v('Schon besorgt', 'Besorgt', 'Bereits besorgt'),
  'res.gekauftMarkieren': v('Ich habe es gekauft', 'Hab es', 'Als besorgt markieren'),
  'res.zurueck': v('Doch nicht', 'Doch nicht', 'Wieder freigeben'),
  'res.erfolg': v('Juhu! Das wird eine tolle Überraschung!', 'Stark. Läuft unter dem Radar.', 'Vortrefflich. Ihr Geheimnis ist bei uns sicher.'),
  'res.anteil': v('Wie viel gibst du dazu?', 'Dein Anteil', 'Ihr Anteil'),
  'res.zusammen': v('{n} legen zusammen', '{n} legen zusammen', '{n} legen zusammen'),

  // ── Kreise ──
  'kreise.titel': v('Meine Familie', 'Meine Crew', 'Meine Kreise'),
  'kreise.unter': v(
    'Mit diesen Leuten teilst du Wunschzettel.',
    'Mit denen teilst du Zettel.',
    'Familie, Freunde, Patentanten: wer mitschenken darf.',
  ),
  'kreise.neu': v('Neue Familie', 'Neue Crew', 'Kreis gründen'),
  'kreise.beitreten': v('Ich habe einen Code', 'Code eingeben', 'Mit Code beitreten'),
  'kreise.leer.titel': v('Noch ganz allein', 'Solo unterwegs', 'Noch kein Kreis'),
  'kreise.leer.text': v(
    'Frag einen Erwachsenen nach dem Familien-Code.',
    'Hol dir einen Code oder gründe selbst.',
    'Gründen Sie einen Kreis und laden Sie die Verwandtschaft ein. Ja, auch Onkel Horst.',
  ),
  'kreis.code': v('Unser Geheim-Code', 'Einladungscode', 'Einladungscode'),
  'kreis.codeHinweis': v(
    'Mit dem Code können andere mitmachen.',
    'Schick den Code an alle, die rein sollen.',
    'Geben Sie den Code an alle weiter, die mitschenken sollen.',
  ),
  'kreis.teilen': v('Code verschicken', 'Code teilen', 'Einladung teilen'),
  'kreis.beitreten.ok': v('Du bist dabei!', 'Du bist drin.', 'Willkommen im Kreis.'),

  // ── Profil ──
  'profil.titel': v('Das bin ich', 'Profil', 'Profil'),
  'profil.wechseln': v('Wer ist dran?', 'Profil wechseln', 'Profil wechseln'),
  'profil.kindNeu': v('Kind dazu', 'Kinderprofil', 'Kinderprofil anlegen'),
  'profil.ton': v('Wie soll ich reden?', 'Tonfall', 'Ansprache'),
  'profil.toene': v('Töne', 'Sounds', 'Töne & Vibration'),
  'profil.abmelden': v('Abmelden', 'Abmelden', 'Abmelden'),
  'profil.loeschen': v('Konto löschen', 'Account löschen', 'Konto löschen'),

  // ── Allgemein ──
  'ok': v('Okay', 'Okay', 'In Ordnung'),
  'abbrechen': v('Zurück', 'Abbrechen', 'Abbrechen'),
  'speichern': v('Fertig', 'Speichern', 'Speichern'),
  'loeschen': v('Weg damit', 'Löschen', 'Löschen'),
  'laden': v('Einen Moment…', 'Lädt…', 'Einen Augenblick…'),
  'fehler.titel': v('Huch!', 'Ups.', 'Das ging daneben'),
  'nochmal': v('Nochmal', 'Nochmal', 'Erneut versuchen'),
} as const satisfies Record<string, Voices>

export type TextKey = keyof typeof texts

/** Witzige Begleitzeilen zu Weihnachten – rotieren täglich. */
export const festiveLines: Record<Tone, readonly string[]> = {
  kind: [
    'Die Wichtel sortieren schon die Post!',
    'Rudolph hat heute frei. Er übt fliegen.',
    'Der Weihnachtsmann sucht seine Brille. Schreib groß!',
    'Im Nordpol-Postamt stapeln sich die Briefe.',
    'Die Rentiere knabbern Möhren und warten auf deinen Zettel.',
  ],
  jugend: [
    'Der Nordpol liest mit. Kein Druck.',
    'Socken sind keine Persönlichkeit. Wünsch dir was Richtiges.',
    'Rentiere haben auch keinen Führerschein. Läuft trotzdem.',
    'Wunschzettel ist Selbstfürsorge. Sagt zumindest der Weihnachtsmann.',
    'Fun Fact: Wichtel haben eine 364-Tage-Woche.',
  ],
  erwachsen: [
    'Die Wichtel melden: Lieferketten stabil, Stimmung besinnlich.',
    'Rentier-TÜV bestanden. Es kann losgehen.',
    'Auch dieses Jahr gilt: Selbstgestricktes ist ein Risiko.',
    'Der Weihnachtsmann bittet um leserliche Handschrift.',
    'Besinnlichkeit ist, wenn die Geschenke schon erledigt sind.',
    'Plätzchen zählen nicht als Mahlzeit. Offiziell.',
  ],
}
