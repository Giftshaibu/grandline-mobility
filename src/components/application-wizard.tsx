import { ListingLayout, Button } from "@grandline/ui";
import { flushSync } from "react-dom";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ApplicationValidation,
  type ApplicationErrors,
} from "./application-fields";
import {
  DraftButtons,
  DraftFeedback,
  DraftOutcome,
  draftNote,
  useDraft,
} from "./live-application-actions";
export function ApplicationWizard({
  title,
  steps,
  validateStep,
  renderStep,
  renderReview,
  onReset,
  fees,
  live,
}: {
  title: string;
  steps: string[];
  validateStep: (step: number) => ApplicationErrors;
  renderStep: (step: number) => ReactNode;
  renderReview: (edit: (step: number) => void) => ReactNode;
  onReset: () => void;
  fees: ReactNode;
  live: boolean;
}) {
  const draft = useDraft();
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<ApplicationErrors>({});
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const root = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const focusRequested = useRef(false);
  const last = steps.length - 1;
  useEffect(() => setReady(true), []);
  useEffect(() => {
    const discard = () =>
      flushSync(() => {
        onReset();
        setStep(0);
        setErrors({});
        setEditing(false);
      });
    window.addEventListener("pagehide", discard);
    return () => window.removeEventListener("pagehide", discard);
  }, [onReset]);
  useEffect(() => {
    if (focusRequested.current) {
      focusRequested.current = false;
      const invalid = root.current?.querySelector<HTMLElement>(
        '[aria-invalid="true"]',
      );
      (invalid ?? heading.current)?.focus();
    }
  }, [step, errors]);
  const move = (next: number) => {
    focusRequested.current = true;
    setErrors({});
    setStep(next);
  };
  const advance = () => {
    focusRequested.current = true;
    if (editing) {
      for (let index = 0; index < last; index++) {
        const invalid = validateStep(index);
        if (Object.keys(invalid).length) {
          setErrors(invalid);
          setStep(index);
          return;
        }
      }
      setEditing(false);
      move(last);
      return;
    }
    const invalid = validateStep(step);
    setErrors(invalid);
    if (!Object.keys(invalid).length) setStep(Math.min(last, step + 1));
  };
  const edit = (next: number) => {
    setEditing(true);
    move(next);
  };
  if (!live)
    return (
      <section className="wrap section application-page">
        <h1 className="directory-title">{title}</h1>
        <p>New listings are temporarily unavailable.</p>
        <a className="button secondary" href="/">
          Browse listings
        </a>
      </section>
    );
  const outcome = <DraftOutcome />;
  return (
    <section className="wrap section application-page">
      {draft.kind === "ready" &&
      draft.application &&
      ["pending", "approved", "rejected"].includes(draft.application.status) ? (
        <>
          <h1 className="directory-title">{title}</h1>
          {outcome}
        </>
      ) : (
      <ListingLayout
        title={title}
        steps={steps}
        current={step}
        onSelect={move}
        savedNote={draftNote(draft)}
      >
      <div className="application-layout">
        <ApplicationValidation.Provider
          value={{
            errors,
            clear: (name) =>
              setErrors((previous) => {
                if (!previous[name]) return previous;
                const next = { ...previous };
                delete next[name];
                return next;
              }),
          }}
        >
          <form
            ref={root}
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (ready && step < last) advance();
            }}
          >
            <h2 className="application-step-title" ref={heading} tabIndex={-1}>
              {steps[step]}
            </h2>
            {Object.keys(errors).length > 0 && (
              <p className="field-error" role="alert">
                Check the highlighted fields before continuing.
              </p>
            )}
            <fieldset disabled={!ready} className="application-step-fields">
              {step === last ? renderReview(edit) : renderStep(step)}
            </fieldset>
            {step === last && fees}
            <div className="grandline-wizard-actions">
              <Button
                data-step-action="back"
                variant="secondary"
                type="button"
                disabled={!ready || step === 0}
                onClick={() => move(step - 1)}
              >
                Back
              </Button>
              {step === last && <DraftButtons review action="primary" />}
              {step < last && (
                <Button type="submit" data-step-action="next" disabled={!ready}>
                  {editing
                    ? "Return to review"
                    : step === last - 1
                      ? "Review"
                      : "Continue"}
                </Button>
              )}
              <DraftButtons review={step === last} action="secondary" />
            </div>
            <DraftFeedback />
            <Button
              variant="text"
              className="grandline-wizard-clear"
              type="button"
              disabled={!ready}
              onClick={() => {
                if (
                  !window.confirm(
                    "Clear this form? Saved drafts are not deleted.",
                  )
                )
                  return;
                onReset();
                setEditing(false);
                move(0);
              }}
            >
              Clear form
            </Button>
            <noscript>
              <p>JavaScript is required to complete this listing.</p>
            </noscript>
          </form>
        </ApplicationValidation.Provider>
      </div>
      </ListingLayout>
      )}
    </section>
  );
}
