import type { Source } from "./tuBraunschweig";

/**
 * Where students download their documents in TUconnect (#65). Grouped by the
 * TUconnect page they are on, because several documents share one page.
 *
 * TUconnect has no links from outside: its pages only work inside a logged-in
 * session, so a link to a page ends on the start page after the login. Every
 * card therefore opens the start page and gives the clicks from there, with
 * the German names exactly as TUconnect shows them.
 */

export const TUCONNECT_URL = "https://connect.tu-braunschweig.de/";

export interface TuDocument {
  /** The name as TUconnect shows it */
  german: string;
  english: string;
  purpose: string;
}

export interface TuconnectPage {
  id: string;
  /** The page's name in TUconnect */
  name: string;
  english: string;
  /** Clicks from the start page, as TUconnect labels them */
  path: string[];
  documents: TuDocument[];
  note?: string;
  /**
   * "screen": checked against TUconnect itself. "source": from TU's written
   * instructions only, so the labels may differ slightly on screen.
   */
  checked: "screen" | "source";
  sources: Source[];
}

export const TUCONNECT_PAGES: TuconnectPage[] = [
  {
    id: "leistungen",
    name: "Leistungen",
    english: "Grades and exams",
    path: ["Startseite", "Quicklinks: Leistungen", "Bescheinigungen"],
    documents: [
      {
        german: "Notenspiegel (Bestandene Module | Deutsch)",
        english: "Grade certificate, German",
        purpose: "Your passed modules and grades",
      },
      {
        german: "Notenspiegel (Bestandene Module | Englisch)",
        english: "Grade certificate, English",
        purpose: "The same in English, e.g. for applications abroad",
      },
      {
        german: "Angemeldete Prüfungen",
        english: "Registered exams",
        purpose: "Proof of the exams you are registered for",
      },
      {
        german: "Bescheinigung Sprachkurse",
        english: "Language courses",
        purpose: "Your language courses",
      },
    ],
    note: "They are PDFs you print yourself, valid without a signature. Need a signed and stamped copy? Ask your exam office.",
    checked: "screen",
    sources: [
      {
        label: "Exam office, Faculty of Life Sciences: Certificates",
        url: "https://www.tu-braunschweig.de/flw/studierende/pruefungsamt/faqs/bescheinigungen-und-zeugnisse",
      },
    ],
  },
  {
    id: "studienservice",
    name: "Studienservice",
    english: "Student services",
    path: ["Startseite", "Quicklinks: Studienservice"],
    documents: [
      {
        german: "Immatrikulationsbescheinigung",
        english: "Certificate of enrolment",
        purpose:
          "Proof that you study at TU, e.g. for insurance, BAföG or a job",
      },
      {
        german: "Exmatrikulationsbescheinigung",
        english: "Certificate of de-registration",
        purpose:
          "Proof of when your studies ended, under requested reports once you de-register",
      },
    ],
    checked: "source",
    sources: [
      {
        label: "Immatrikulationsamt: After enrolment",
        url: "https://www.tu-braunschweig.de/en/i-amt/after-enrolment",
      },
      {
        label: "TU Braunschweig: Removal from the register of students",
        url: "https://www.tu-braunschweig.de/en/study-teaching/at-the-end-of-your-studies/removal-from-the-register-of-students",
      },
    ],
  },
];
