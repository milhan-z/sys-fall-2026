export interface RsvpInput {
  name: string;
  studyProgram: string;
  buddy: string;
  dietary: string;
  memory: string;
}

export type RsvpErrors = Partial<Record<keyof RsvpInput, string>>;

const LIMITS: Record<keyof RsvpInput, number> = {
  name: 100,
  studyProgram: 100,
  buddy: 100,
  dietary: 300,
  memory: 500,
};

export function cleanRsvp(raw: Record<string, unknown>): RsvpInput {
  const s = (k: keyof RsvpInput) =>
    String(raw[k] ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, LIMITS[k]);
  return { name: s("name"), studyProgram: s("studyProgram"), buddy: s("buddy"), dietary: s("dietary"), memory: s("memory") };
}

export function validateRsvp(v: RsvpInput): RsvpErrors {
  const e: RsvpErrors = {};
  if (v.name.length < 2) e.name = "Enter your full name.";
  if (!v.studyProgram) e.studyProgram = "Enter your study program.";
  if (!v.buddy) e.buddy = "Enter your buddy's name.";
  if (!v.dietary) e.dietary = "Write \"-\" if you eat everything.";
  if (v.memory && !/^https?:\/\/\S+$/i.test(v.memory)) e.memory = "Paste the full link, starting with https://";
  return e;
}
