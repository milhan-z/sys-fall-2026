"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import { googleCalendarUrl, ICS_PATH } from "@/lib/calendar";
import { cleanRsvp, validateRsvp, type RsvpErrors, type RsvpInput } from "@/lib/rsvp";
import { pop } from "@/lib/sound";
import { useExperience } from "./Experience";
import Glyph from "./Glyph";
import Plumbob from "./Plumbob";
import ShareButton from "./ShareButton";
import SimsType from "./SimsType";
import { useInView } from "./useInView";

// The first question is whether they can come; the rest depends on it.
// One screen at a time: a yes is split into short steps, a no is one screen.
type Going = RsvpInput["attending"] | null;
const YES_STEPS: (keyof RsvpInput)[][] = [["name", "studyProgram"], ["buddy", "dietary"], ["memory"]];
const NO_STEPS: (keyof RsvpInput)[][] = [["name", "studyProgram", "note"]];

// What's typed so far stays on the phone, so a reload or a closed tab
// doesn't wipe the form. It's cleared once the RSVP is sent.
const DRAFT_KEY = "sys-fall-2026-rsvp-draft";

const EMPTY: RsvpInput = {
  attending: "Yes",
  name: "",
  studyProgram: "",
  buddy: "",
  dietary: "",
  memory: "",
  note: "",
};

export default function Rsvp() {
  const { rsvpName, rsvpGoing, setRsvpName, guest } = useExperience();
  const [ref, inView] = useInView<HTMLElement>(0.12);
  const [values, setValues] = useState<RsvpInput>(EMPTY);
  const [errors, setErrors] = useState<RsvpErrors>({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);
  const [justSent, setJustSent] = useState(false);
  const [step, setStep] = useState(0);
  const [going, setGoing] = useState<Going>(null);
  const STEPS = going === "No" ? NO_STEPS : YES_STEPS;
  const last = going !== null && step === STEPS.length - 1;
  const form = useRef<HTMLFormElement>(null);
  const restored = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw) as { v?: Partial<RsvpInput>; step?: number; going?: Going };
        if (d.v) setValues({ ...EMPTY, ...d.v });
        const g = d.going === "Yes" || d.going === "No" ? d.going : null;
        setGoing(g);
        const max = (g === "No" ? NO_STEPS : YES_STEPS).length - 1;
        if (g && typeof d.step === "number") setStep(Math.min(Math.max(0, d.step), max));
      }
    } catch {
      /* storage blocked or old data */
    }
    restored.current = true;
  }, []);

  // A personal link fills in the name, unless the guest already typed one.
  useEffect(() => {
    if (guest) setValues((v) => (v.name.trim() ? v : { ...v, name: guest }));
  }, [guest]);

  useEffect(() => {
    if (!restored.current) return;
    try {
      const { attending: _a, ...typed } = values;
      void _a;
      // Nothing typed yet: keep no draft, so a guest who comes back is asked
      // "can you come?" again instead of landing on an empty form.
      const empty = Object.values(typed).every((x) => !x.trim());
      if (empty && step === 0) localStorage.removeItem(DRAFT_KEY);
      else localStorage.setItem(DRAFT_KEY, JSON.stringify({ v: values, step, going }));
    } catch {
      /* storage blocked */
    }
  }, [values, step, going]);

  const choose = (g: "Yes" | "No") => {
    pop();
    setGoing(g);
    setStep(0);
    setErrors({});
    setFormError("");
    requestAnimationFrame(() => document.getElementById("rsvp-name")?.focus());
  };

  // Phones: once the keyboard is up, move the page one time so the question
  // and the Next button both sit above it. One move per field, no animation,
  // and nothing listens to the page moving, so it settles and stays still.
  const fit = useCallback(() => {
    const vv = window.visualViewport;
    const el = document.activeElement as HTMLElement | null;
    const box = form.current;
    if (!vv || !el || !box || !box.contains(el) || el.tagName !== "INPUT") return;
    const field = el.closest(".field") ?? el;
    const actions = box.querySelector(".dialog-actions");
    const top = vv.offsetTop + 12;
    const bottom = vv.offsetTop + vv.height - 12;
    const fr = field.getBoundingClientRect();
    const ar = actions?.getBoundingClientRect();
    let delta = ar ? ar.bottom - bottom : 0; // bring the buttons up
    delta = Math.min(delta, fr.top - top); // but never past the question
    if (fr.bottom - delta > bottom) delta = fr.bottom - bottom;
    if (fr.top - delta < top) delta = fr.top - top;
    if (Math.abs(delta) > 24) window.scrollBy({ top: delta, behavior: "instant" as ScrollBehavior });
  }, []);

  useEffect(() => {
    const vv = window.visualViewport;
    const root = document.documentElement;
    const box = form.current;
    if (!box) return;
    let settle = 0;
    let cap = 0;
    let armed = false;
    const done = () => {
      window.clearTimeout(settle);
      window.clearTimeout(cap);
      vv?.removeEventListener("resize", wait);
      if (armed) fit();
      armed = false;
    };
    // the keyboard grows over a few frames: act once it has stopped
    const wait = () => {
      window.clearTimeout(settle);
      settle = window.setTimeout(done, 250);
    };
    const onIn = (e: FocusEvent) => {
      if ((e.target as HTMLElement).tagName !== "INPUT") return;
      root.dataset.typing = "";
      armed = true;
      vv?.addEventListener("resize", wait);
      wait();
      window.clearTimeout(cap);
      cap = window.setTimeout(done, 900);
    };
    const onOut = () => {
      window.setTimeout(() => {
        if (!box.contains(document.activeElement)) delete root.dataset.typing;
      }, 80);
    };
    box.addEventListener("focusin", onIn);
    box.addEventListener("focusout", onOut);
    return () => {
      box.removeEventListener("focusin", onIn);
      box.removeEventListener("focusout", onOut);
      vv?.removeEventListener("resize", wait);
      window.clearTimeout(settle);
      window.clearTimeout(cap);
      delete root.dataset.typing;
    };
  }, [fit, rsvpName]);

  // Enter on the first question of a step goes to the second, like Next on a keyboard.
  const onKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    const t = e.target as HTMLElement;
    if (e.key !== "Enter" || t.tagName !== "INPUT") return;
    const inputs = Array.from(t.closest(".form-step")?.querySelectorAll<HTMLInputElement>("input.input") ?? []);
    const i = inputs.indexOf(t as HTMLInputElement);
    if (i >= 0 && i < inputs.length - 1) {
      e.preventDefault();
      inputs[i + 1].focus();
    }
  };

  const next = () => {
    pop();
    const errs = validateRsvp(cleanRsvp({ ...values, attending: going } as unknown as Record<string, unknown>));
    const mine = Object.fromEntries(STEPS[step].filter((k) => errs[k]).map((k) => [k, errs[k]])) as RsvpErrors;
    setErrors(mine);
    const first = Object.keys(mine)[0];
    if (first) {
      document.getElementById(`rsvp-${first}`)?.focus();
      return;
    }
    const to = step + 1;
    setStep(to);
    // straight into the next question, keyboard and all
    requestAnimationFrame(() => document.getElementById(`rsvp-${STEPS[to][0]}`)?.focus());
  };
  const f = site.rsvp.fields;

  const update = (k: keyof RsvpInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Enter in an early step moves on instead of sending half a form
    if (!going) return;
    if (!last) return next();
    if (sending) return;
    pop();
    const clean = cleanRsvp({ ...values, attending: going } as unknown as Record<string, unknown>);
    const errs = validateRsvp(clean);
    setErrors(errs);
    setFormError("");
    const first = Object.keys(errs)[0] as keyof RsvpInput | undefined;
    if (first) {
      setStep(STEPS.findIndex((g) => g.includes(first)));
      requestAnimationFrame(() => document.getElementById(`rsvp-${first}`)?.focus());
      return;
    }
    setSending(true);
    try {
      const website = (e.currentTarget.elements.namedItem("website") as HTMLInputElement | null)?.value ?? "";
      const no = going === "No";
      const payload = {
        ...clean,
        buddy: (no ? "" : clean.buddy) || "-",
        dietary: (no ? "" : clean.dietary) || "-",
        memory: no ? "" : clean.memory,
        note: clean.note || "-",
        website,
      };
      const res = await fetch("/api/rsvp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        pop("confirm");
        setRsvpName(clean.name, going === "Yes");
        setJustSent(true);
        setValues(EMPTY);
        setStep(0);
        setGoing(null);
        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch {
          /* storage blocked */
        }
        requestAnimationFrame(() => document.getElementById("rsvp")?.scrollIntoView({ block: "start" }));
      } else if (data.errors) {
        // The server checks again; show its first complaint on the step that holds that question.
        const errs = data.errors as RsvpErrors;
        setErrors(errs);
        const bad = Object.keys(errs)[0] as keyof RsvpInput | undefined;
        const at = bad ? STEPS.findIndex((g) => g.includes(bad)) : -1;
        if (bad && at >= 0) {
          setStep(at);
          requestAnimationFrame(() => document.getElementById(`rsvp-${bad}`)?.focus());
        }
      } else {
        setFormError(data.error ?? "That didn't go through. Check your connection and press Send again.");
      }
    } catch {
      setFormError("That didn't go through. Check your connection and press Send again.");
    } finally {
      setSending(false);
    }
  }

  const firstName = rsvpName?.split(" ")[0];

  return (
    <section ref={ref} id="rsvp" className="scene rsvp" data-in={inView} aria-labelledby="rsvp-title">
      <div className="scene-inner">
        {rsvpName && !rsvpGoing ? (
          <div className="dialog slide from-below" aria-live="polite">
            <div className="dialog-head">
              <span className="portrait" aria-hidden="true">
                <Plumbob size={20} speed={90} bob={false} />
              </span>
              <div>
                <h2 id="rsvp-title" className="dialog-title">
                  Thanks for telling us, {firstName}
                </h2>
                <p className="dialog-text">
                  {justSent ? "Your reply is in." : "You already replied on this phone."} We&apos;ll miss you there, and the memory wall
                  stays open for you.
                </p>
              </div>
            </div>
            <div className="after-actions">
              <button
                className="chip is-solid press"
                onClick={() => {
                  pop();
                  setJustSent(false);
                  setValues({ ...EMPTY, name: rsvpName ?? "" });
                  setStep(0);
                  setRsvpName(null);
                  setGoing("Yes");
                  requestAnimationFrame(() => document.getElementById("rsvp-name")?.focus());
                }}
              >
                I can come after all
              </button>
            </div>
          </div>
        ) : rsvpName ? (
          <div className="dialog slide from-below" aria-live="polite">
            <div className="dialog-head">
              <span className="portrait" aria-hidden="true">
                <Plumbob size={20} speed={90} bob={false} />
              </span>
              <div>
                <h2 id="rsvp-title" className="dialog-title">
                  Vadish, {firstName}!
                </h2>
                <p className="dialog-text">
                  {justSent ? "Your RSVP is in." : "You already sent your RSVP on this phone."} See you on{" "}
                  {site.event.dateLabel.replace(" 2026", "")}.
                </p>
              </div>
            </div>
            <div className="moodlet">
              <div className="moodlet-tile" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                  <path d="M7.5 14.5c1.2 1.6 2.7 2.4 4.5 2.4s3.3-.8 4.5-2.4" />
                  <path d="M8.5 9.5h.01M15.5 9.5h.01" strokeWidth="3.4" />
                </svg>
                <em>+2</em>
              </div>
              <div>
                <h3>Invited to See You Soon</h3>
                <p>Happy until the party. Bring your buddy.</p>
              </div>
            </div>
            <div className="after-actions">
              <a className="chip is-solid press" href={googleCalendarUrl()} target="_blank" rel="noopener noreferrer" onClick={() => pop()}>
                Google Calendar
              </a>
              <a className="chip press" href={ICS_PATH} download="see-you-soon-fall-2026.ics" onClick={() => pop()}>
                Apple or Outlook
              </a>
              <ShareButton />
              <button
                className="chip press"
                onClick={() => {
                  pop();
                  setJustSent(false);
                  // keep their name, so changing the answer doesn't mean typing it again
                  setValues({ ...EMPTY, name: rsvpName ?? "" });
                  setStep(0);
                  setGoing(null);
                  setRsvpName(null);
                }}
              >
                Change my answer
              </button>
            </div>
          </div>
        ) : (
          <form className="dialog slide from-below" ref={form} onSubmit={submit} onKeyDown={onKeyDown} noValidate>
            <div className="dialog-head">
              <span className="portrait" aria-hidden="true">
                <Plumbob size={20} speed={90} bob={false} />
              </span>
              <div>
                <h2 id="rsvp-title" className="dialog-title">
                  <SimsType k="rsvp" />
                </h2>
                <p className="dialog-text">
                  {going === "No"
                    ? "No worries. Leave your name so we know, and a note for the batch if you like."
                    : going === "Yes"
                      ? "Tell us who's coming so we can save you a seat and a plate."
                      : `Can you make it on ${site.event.dateLabel.replace(" 2026", "")}?`}
                </p>
              </div>
            </div>

            {going === null && (
              <div className="attend-pick" role="group" aria-label="Can you come?">
                <button type="button" className="attend press" onClick={() => choose("Yes")}>
                  <b>Yes, I&apos;ll be there</b>
                  <small>Three short steps</small>
                </button>
                <button type="button" className="attend is-no press" onClick={() => choose("No")}>
                  <b>I can&apos;t make it</b>
                  <small>Just your name</small>
                </button>
              </div>
            )}

            {going === "Yes" && (
              <ol className="steps" aria-label="Steps">
                {STEPS.map((_, i) => (
                  <li key={i} data-state={i < step ? "done" : i === step ? "now" : "next"} aria-current={i === step ? "step" : undefined}>
                    <span className="sr-only">
                      Step {i + 1} of {STEPS.length}
                    </span>
                  </li>
                ))}
              </ol>
            )}

            <div className="form" data-step={step} hidden={going === null}>
              <div className="form-step" hidden={step !== 0}>
                <Field id="name" label={f.name} error={errors.name}>
                  <input
                    id="rsvp-name"
                    enterKeyHint="next"
                    autoCapitalize="words"
                    className="input"
                    autoComplete="name"
                    value={values.name}
                    onChange={update("name")}
                    aria-invalid={!!errors.name}
                    aria-describedby={errors.name ? "rsvp-name-err" : undefined}
                  />
                </Field>
                <Field id="studyProgram" label={f.studyProgram} error={errors.studyProgram}>
                  <input
                    id="rsvp-studyProgram"
                    enterKeyHint="next"
                    className="input"
                    placeholder="Informatics"
                    value={values.studyProgram}
                    onChange={update("studyProgram")}
                    aria-invalid={!!errors.studyProgram}
                    aria-describedby={errors.studyProgram ? "rsvp-studyProgram-err" : undefined}
                  />
                </Field>
                {going === "No" && (
                  <Field id="note" label="A note for the batch (optional)" error={errors.note}>
                    <input
                      id="rsvp-note"
                      enterKeyHint="send"
                      className="input"
                      placeholder="Good luck on your next chapter"
                      value={values.note}
                      onChange={update("note")}
                      aria-invalid={!!errors.note}
                      aria-describedby={errors.note ? "rsvp-note-err" : undefined}
                    />
                  </Field>
                )}
              </div>
              <div className="form-step" hidden={step !== 1}>
                <Field id="buddy" label={f.buddy} hint={f.buddyHint} error={errors.buddy}>
                  <input
                    id="rsvp-buddy"
                    enterKeyHint="next"
                    autoCapitalize="words"
                    className="input"
                    value={values.buddy}
                    onChange={update("buddy")}
                    aria-invalid={!!errors.buddy}
                    aria-describedby={`rsvp-buddy-hint${errors.buddy ? " rsvp-buddy-err" : ""}`}
                  />
                </Field>
                <Field id="dietary" label={`${f.dietary} (optional)`} hint={f.dietaryHint} error={errors.dietary}>
                  <input
                    id="rsvp-dietary"
                    enterKeyHint="next"
                    className="input"
                    placeholder="Vegetarian, no seafood"
                    value={values.dietary}
                    onChange={update("dietary")}
                    aria-invalid={!!errors.dietary}
                    aria-describedby={`rsvp-dietary-hint${errors.dietary ? " rsvp-dietary-err" : ""}`}
                  />
                </Field>
              </div>
              <div className="form-step" hidden={step !== 2}>
                <Field id="memory" label={`${f.memory} (optional)`} hint={f.memoryHint} error={errors.memory}>
                  <input
                    id="rsvp-memory"
                    enterKeyHint="send"
                    className="input"
                    type="url"
                    inputMode="url"
                    placeholder="https://drive.google.com/..."
                    value={values.memory}
                    onChange={update("memory")}
                    aria-invalid={!!errors.memory}
                    aria-describedby={`rsvp-memory-hint${errors.memory ? " rsvp-memory-err" : ""}`}
                  />
                </Field>
              </div>

              <div className="trap" aria-hidden="true">
                <label htmlFor="rsvp-website">Website</label>
                <input id="rsvp-website" name="website" tabIndex={-1} autoComplete="off" />
              </div>

              {formError && (
                <p className="form-error" role="alert">
                  {formError}
                </p>
              )}
            </div>
            <div className="dialog-actions" data-pick={going === null || undefined}>
              {going !== null ? (
                <button
                  type="button"
                  className="chip press"
                  onClick={() => {
                    pop();
                    setErrors({});
                    setFormError("");
                    if (step > 0) setStep((n) => n - 1);
                    else setGoing(null);
                  }}
                >
                  <SimsType k="back" />
                </button>
              ) : (
                <p className="deadline">{site.rsvp.deadlineLabel}</p>
              )}
              {/* Separate keys, so React swaps the element instead of flipping its type to submit mid-click,
                  which would send the form from the step before the last. */}
              {going === null ? null : !last ? (
                <button key="next" className="send" type="button" onClick={next}>
                  <SimsType k="next" />
                  <span className="round is-go press" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M9.3 5.3 7.9 6.7 13.2 12l-5.3 5.3 1.4 1.4L16 12z" />
                    </svg>
                  </span>
                </button>
              ) : (
                <button key="send" className="send" type="submit" disabled={sending}>
                  <SimsType k={sending ? "sending" : "send"} />
                  <span className={`round is-go press`} aria-hidden="true">
                    {sending ? <span className="spinner" /> : <Glyph name="check" />}
                  </span>
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={`rsvp-${id}`}>{label}</label>
      {hint && (
        <p className="hint" id={`rsvp-${id}-hint`}>
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p className="field-error" id={`rsvp-${id}-err`}>
          {error}
        </p>
      )}
    </div>
  );
}
