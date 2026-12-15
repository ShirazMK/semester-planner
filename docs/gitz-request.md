# Request for official Stud.IP and TUconnect access (#49)

A draft for Chiraz to review, complete and send. Nothing here has been sent.

## Before sending

- **Who gets it:**
  - Stud.IP questions go to the Stud.IP team: `studip@tu-braunschweig.de`
  - TUconnect (HISinOne) is run by the Gauß-IT-Zentrum: IT Service Desk, `it-service-desk@tu-braunschweig.de`
  - One email to both, with the Service Desk in copy, keeps it in a single ticket.
- **Send it from your TU address.** The Service Desk asks students to write from their TU email, so they can tell it comes from a student.
- **Fill in the placeholders** in `[brackets]`.
- **Attach or link** the live planner and the repository, so they can see what exists already.

Sources:

- [Stud.IP at TU Braunschweig](https://www.tu-braunschweig.de/en/studip/)
- [GITZ Self-Service](https://www.tu-braunschweig.de/it/self-service)
- [Stud.IP JSON:API](https://docs.gitlab.studip.de/entwicklung/jsonapi/start/)
- [Stud.IP OAuth2](https://docs.gitlab.studip.de/entwicklung/functions/oauth2/)

What the docs say, and why it shapes the request:

- Stud.IP has a JSON:API that accepts OAuth2. Clients are registered by an administrator, who then hands out a client ID.
- The Stud.IP docs name a single OAuth2 scope, `api`, which covers everything. So the request asks whether read-only access is possible, and says what the planner would not touch.
- For TUconnect (HISinOne) there is no public documentation of an interface for students, so the request only asks whether one exists.

---

## Deutsch

**Betreff:** Anfrage: OAuth2-Zugang zu Stud.IP (und ggf. TUconnect) für ein studentisches Open-Source-Projekt

Sehr geehrte Damen und Herren,

ich studiere [Studiengang] an der TU Braunschweig und entwickle in meiner Freizeit den **Semester Planner**, eine kostenlose Open-Source-Webanwendung, mit der Studierende ihr Studium planen: Module, ECTS, Prüfungstermine sowie Fristen wie Prüfungsanmeldung und Semesterbeitrag.

- Anwendung: https://shirazmk.github.io/semester-planner
- Quellcode: https://github.com/ShirazMK/semester-planner

**Mein Anliegen**

Ich möchte Studierenden ermöglichen, ihr Stud.IP-Konto zu verbinden, **ohne jemals ihr Passwort an die Anwendung zu geben**. Deshalb frage ich, ob es möglich ist, die Anwendung als OAuth2-Client für die Stud.IP-JSON:API registrieren zu lassen.

Bisher nutzt die Anwendung nur den persönlichen Kalender-Link, den Stud.IP unter „Planer → Kalender teilen“ anbietet. Daraus erkennt sie ausfallende Termine und Raumänderungen und zeigt sie als Hinweis an. Mit einem offiziellen Zugang wäre das zuverlässiger, und die Studierenden müssten keinen geheimen Link weitergeben.

**Welche Daten gelesen würden**

Nur lesend und nur die eigenen Daten der angemeldeten Person:

- der eigene Stundenplan bzw. die Termine der eigenen Veranstaltungen
- die Titel der eigenen Veranstaltungen, um sie den Modulen zuzuordnen
- Ankündigungen der eigenen Veranstaltungen, z. B. zu Ausfällen

Die Anwendung würde **nichts schreiben**, nichts verändern und keine Daten anderer Personen lesen. Falls ein Zugang mit eingeschränkten Rechten (nur lesend) möglich ist, würde ich ihn bevorzugen.

**Datenschutz und Sicherheit**

- Anmeldung nur über OAuth2 auf der Seite der TU; das Passwort sieht die Anwendung nie.
- Gespeichert wird so wenig wie möglich: nur das, was für Hinweise nötig ist. Jede Person sieht durch Row-Level Security in der Datenbank ausschließlich ihre eigenen Daten.
- Die Verbindung kann jederzeit in der Anwendung getrennt werden; dabei werden die gespeicherten Daten gelöscht.
- Der gesamte Quellcode ist öffentlich und kann geprüft werden.
- Die Anwendung ist nicht kommerziell und enthält keine Werbung oder Tracker.

**TUconnect**

Für Prüfungsanmeldungen und Bescheinigungen verweist die Anwendung bisher nur auf TUconnect und beschreibt die Klickwege. Gibt es für HISinOne/TUconnect eine Schnittstelle, die Studierende über OAuth2 freigeben können, etwa für die eigenen Prüfungsanmeldungen? Falls nicht, ist das völlig in Ordnung; dann bleibt es bei den Verweisen.

**Meine Fragen**

1. Ist es möglich, die Anwendung als OAuth2-Client für die Stud.IP-JSON:API zu registrieren, und welche Voraussetzungen gibt es dafür?
2. Gibt es einen nur lesenden Zugang oder eine Einschränkung auf bestimmte Bereiche?
3. Gibt es für TUconnect eine vergleichbare Möglichkeit?
4. Gibt es Vorgaben (z. B. Datenschutz, Nutzungsbedingungen), die ich vorher beachten oder unterschreiben sollte?

Ich stelle das Projekt gern kurz vor oder passe es an Ihre Vorgaben an. Vielen Dank für Ihre Zeit!

Mit freundlichen Grüßen
[Vorname Nachname]
[Matrikelnummer]
[Studiengang, Semester]

---

## English

**Subject:** Request: OAuth2 access to Stud.IP (and possibly TUconnect) for a student open-source project

Dear Sir or Madam,

I study [degree programme] at TU Braunschweig and, in my free time, I build the **Semester Planner**: a free, open-source web app that helps students plan their studies. It tracks modules, ECTS and exam dates, plus deadlines such as exam registration and the semester fee.

- App: https://shirazmk.github.io/semester-planner
- Source code: https://github.com/ShirazMK/semester-planner

**What I am asking for**

I would like students to be able to connect their Stud.IP account **without ever giving their password to the app**. So I am asking whether the app could be registered as an OAuth2 client for the Stud.IP JSON:API.

So far, the app only uses the personal calendar link that Stud.IP offers under "Planner → Share calendar". From it, the app spots cancelled sessions and room changes and shows them as a notice. Official access would be more reliable, and students would not have to hand over a secret link.

**What data would be read**

Read-only, and only the signed-in person's own data:

- their own timetable, or the dates of their own courses
- the titles of their own courses, to match them to modules
- announcements in their own courses, for example about cancellations

The app would **not write** or change anything, and it would not read anyone else's data. If access limited to reading is possible, I would prefer it.

**Privacy and security**

- Sign-in only through OAuth2 on TU's own page; the app never sees the password.
- As little as possible is stored: only what the notices need. Row-level security in the database means each person can only see their own data.
- The connection can be removed in the app at any time, which also deletes the stored data.
- All the source code is public and open to review.
- The app is non-commercial, with no ads or trackers.

**TUconnect**

For exam registration and certificates, the app currently only links to TUconnect and describes where to click. Is there an interface for HISinOne/TUconnect that students could grant through OAuth2, for example for their own exam registrations? If not, that is perfectly fine; the app will keep its links.

**My questions**

1. Can the app be registered as an OAuth2 client for the Stud.IP JSON:API, and what is needed for that?
2. Is there read-only access, or a way to limit it to certain areas?
3. Is there something similar for TUconnect?
4. Are there requirements (for example data protection or terms of use) I should follow or sign first?

I would be happy to present the project briefly or adapt it to your requirements. Thank you for your time!

Kind regards,
[First name Last name]
[Matriculation number]
[Degree programme, semester]
