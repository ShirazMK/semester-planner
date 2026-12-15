import type { Source } from "./tuBraunschweig";

/**
 * Documents students download from TUconnect themselves. Checked on 2026-12-14
 * against the linked TU pages. TUconnect has no stable deep links (its pages
 * depend on the login session), so every slip opens the TUconnect start page
 * and says where to click, exactly as the source page puts it.
 */

export const TUCONNECT_URL = "https://connect.tu-braunschweig.de/";

export interface TuDocument {
  id: string;
  title: string;
  /** The German name, as TU offices use it */
  german: string;
  purpose: string;
  /** Menu path in TUconnect, or null when the source does not give one */
  path: string[] | null;
  note?: string;
  source: Source;
}

export const DOCUMENTS: TuDocument[] = [
  {
    id: "enrolment",
    title: "Certificate of enrolment",
    german: "Immatrikulationsbescheinigung",
    purpose:
      "Proof that you study at TU Braunschweig, e.g. for insurance, BAföG or a job.",
    path: ["My studies", "Student services"],
    source: {
      label: "Immatrikulationsamt: After enrolment",
      url: "https://www.tu-braunschweig.de/en/i-amt/after-enrolment",
    },
  },
  {
    id: "grades",
    title: "Grade certificate",
    german: "Notenbescheinigung",
    purpose:
      "Your exams and grades, in German or English: study progress, passed exams or passed modules.",
    path: null,
    note: "You print it yourself in TUconnect and it is valid without a signature. Need a signed and stamped copy? Ask your exam office.",
    source: {
      label: "Exam office, Faculty of Life Sciences: Certificates",
      url: "https://www.tu-braunschweig.de/flw/studierende/pruefungsamt/faqs/bescheinigungen-und-zeugnisse",
    },
  },
  {
    id: "deregistration",
    title: "Certificate of de-registration",
    german: "Exmatrikulationsbescheinigung",
    purpose: "Proof of when your studies ended, after you de-register.",
    path: ["My Studies", "Student Self-Service", "Requested Reports"],
    source: {
      label: "TU Braunschweig: Removal from the register of students",
      url: "https://www.tu-braunschweig.de/en/study-teaching/at-the-end-of-your-studies/removal-from-the-register-of-students",
    },
  },
];
