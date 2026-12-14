/**
 * Official TU Braunschweig dates, copied from the linked TU pages.
 * Checked on 2026-12-14. Update this file once a semester, in its own pull request,
 * and never guess: a date that is not published yet stays `null` ("not announced yet").
 */

export interface Source {
  label: string;
  url: string;
}

export type EventKind =
  | "lectures"
  | "break"
  | "fee"
  | "exam-registration"
  | "exam-withdrawal"
  | "exam-period"
  | "office-closed";

/** Exam registration differs per faculty, so it belongs to an exam office. */
export type ExamOfficeId = "informatik" | "mathematik" | "fk6";

export interface TermEvent {
  id: string;
  kind: EventKind;
  title: string;
  /** First day, YYYY-MM-DD, or null when TU has not announced it yet */
  start: string | null;
  /** Last day for periods; leave out for a single deadline */
  end?: string;
  /** Euro amount for fees; null when not announced yet */
  amount?: number | null;
  note?: string;
  /** Only for these exam offices; leave out when it applies to everyone */
  offices?: ExamOfficeId[];
  source: Source;
}

export interface Term {
  id: string;
  name: string;
  events: TermEvent[];
}

const TERM_DATES: Source = {
  label: "TU Braunschweig: Term dates",
  url: "https://www.tu-braunschweig.de/en/during-your-studies/term-dates",
};
const FEE_SS_2027: Source = {
  label: "Immatrikulationsamt: Semesterbeitrag Sommersemester 2027",
  url: "https://www.tu-braunschweig.de/i-amt/newsaktuelles/details/semesterbeitrag-sommersemester-2027/",
};
const RE_REGISTRATION: Source = {
  label: "TU Braunschweig: Rückmeldung",
  url: "https://www.tu-braunschweig.de/imstudium/studienorganisation-1/rueckmeldung",
};
const OFFICE_INFORMATIK: Source = {
  label: "Prüfungsamt Informatik",
  url: "https://www.tu-braunschweig.de/informatik-msc/pruefungsamt/",
};
const OFFICE_MATHEMATIK: Source = {
  label: "Prüfungsamt Mathematik",
  url: "https://www.tu-braunschweig.de/mathematik-bachelor/pruefungsamt/",
};
const OFFICE_FK6: Source = {
  label: "Akademisches Prüfungsamt (Fakultät 6): Prüfungsanmeldung",
  url: "https://www.tu-braunschweig.de/fk6/studierende/apa/elektronischepruefungsanmeldung",
};

export const EXAM_OFFICES: Record<
  ExamOfficeId,
  { name: string; description: string; source: Source }
> = {
  informatik: {
    name: "Computer Science (Informatik)",
    description: "Prüfungsamt Informatik, Faculty 1",
    source: OFFICE_INFORMATIK,
  },
  mathematik: {
    name: "Mathematics",
    description: "Prüfungsamt Mathematik, Faculty 1",
    source: OFFICE_MATHEMATIK,
  },
  fk6: {
    name: "Education & Humanities (2-subject Bachelor, M.Ed.)",
    description: "Akademisches Prüfungsamt, Faculty 6",
    source: OFFICE_FK6,
  },
};

/** Shown wherever exam dates appear: the office page and TUconnect are binding. */
export const BINDING_NOTE =
  "Your programme may have different dates. The dates shown in TUconnect for each exam are binding.";

export const TERMS: Term[] = [
  {
    id: "ws-2026-27",
    name: "Winter semester 2026/27",
    events: [
      {
        id: "ws26-lectures",
        kind: "lectures",
        title: "Lecture period",
        start: "2026-10-19",
        end: "2027-02-06",
        source: TERM_DATES,
      },
      {
        id: "ws26-christmas",
        kind: "break",
        title: "Christmas break",
        start: "2026-12-23",
        end: "2027-01-06",
        source: TERM_DATES,
      },
      {
        id: "ws26-fk1-closed",
        kind: "office-closed",
        title: "Faculty 1 offices closed",
        start: "2026-12-19",
        end: "2027-01-03",
        note: "Exam offices, dean’s office and programme coordination are closed.",
        offices: ["informatik", "mathematik"],
        source: OFFICE_INFORMATIK,
      },
      {
        id: "ws26-informatik-registration",
        kind: "exam-registration",
        title: "Exam registration",
        start: "2026-12-15",
        end: "2027-01-15",
        note: "No registrations are accepted after this period. You can withdraw from a written exam online until 23:59 on the second-to-last day before it.",
        offices: ["informatik"],
        source: OFFICE_INFORMATIK,
      },
      {
        id: "ws26-informatik-exams",
        kind: "exam-period",
        title: "Exam period",
        start: "2027-01-25",
        end: "2027-03-31",
        offices: ["informatik"],
        source: OFFICE_INFORMATIK,
      },
      {
        id: "ws26-mathematik-registration",
        kind: "exam-registration",
        title: "Registration for coursework (Studienleistungen)",
        start: "2026-12-15",
        end: "2027-01-15",
        note: "You can withdraw from a written exam until the second-to-last day before it, from an oral exam until one week before.",
        offices: ["mathematik"],
        source: OFFICE_MATHEMATIK,
      },
      {
        id: "ws26-mathematik-exams",
        kind: "exam-period",
        title: "Written exam period",
        start: "2027-02-01",
        end: "2027-03-31",
        note: "Oral exams already start on 25 January 2027.",
        offices: ["mathematik"],
        source: OFFICE_MATHEMATIK,
      },
      {
        id: "ws26-fk6-written-registration",
        kind: "exam-registration",
        title: "Registration for written exams",
        start: "2026-12-15",
        end: "2027-01-15",
        note: "You can withdraw until 2 days before the exam.",
        offices: ["fk6"],
        source: OFFICE_FK6,
      },
      {
        id: "ws26-fk6-other-registration",
        kind: "exam-registration",
        title: "Registration for all other exams",
        start: "2026-11-01",
        end: "2027-03-01",
        offices: ["fk6"],
        source: OFFICE_FK6,
      },
      {
        id: "ws26-fk6-other-withdrawal",
        kind: "exam-withdrawal",
        title: "Last day to withdraw from other exams",
        start: "2027-03-24",
        offices: ["fk6"],
        source: OFFICE_FK6,
      },
      {
        id: "ss27-fee",
        kind: "fee",
        title: "Semester fee for summer 2027 (re-registration)",
        start: "2027-02-01",
        amount: 473.36,
        note: "The money must have arrived on TU’s account by this day. TUconnect shows your exact amount and payment reference. Paying late costs a 15 € reminder fee, and not paying ends your enrolment.",
        source: FEE_SS_2027,
      },
    ],
  },
  {
    id: "ss-2027",
    name: "Summer semester 2027",
    events: [
      {
        id: "ss27-lectures",
        kind: "lectures",
        title: "Lecture period",
        start: "2027-04-12",
        end: "2027-07-24",
        source: TERM_DATES,
      },
      {
        id: "ss27-excursions",
        kind: "break",
        title: "Excursion week",
        start: "2027-05-16",
        end: "2027-05-23",
        source: TERM_DATES,
      },
      {
        id: "ss27-registration",
        kind: "exam-registration",
        title: "Exam registration",
        start: null,
        source: TERM_DATES,
      },
      {
        id: "ws27-fee",
        kind: "fee",
        title: "Semester fee for winter 2027/28 (re-registration)",
        start: "2027-08-01",
        amount: null,
        note: "Re-registration for a winter semester is always due on 1 August. The amount is announced later.",
        source: RE_REGISTRATION,
      },
    ],
  },
];
