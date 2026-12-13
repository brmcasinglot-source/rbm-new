import { useEffect, useRef, useState } from "react";
import "./RegistrationConsent.css";

const POLICY_DOCUMENTS = {
  terms: {
    title: "Terms and Conditions",
    sections: [
      {
        heading: "Purpose of the system",
        text: "The school provides this system to help students report bullying incidents and support the school's response under Republic Act No. 10627, the Anti-Bullying Act of 2013. It supports, but does not replace, school procedures for handling incidents.",
      },
      {
        heading: "Truthfulness of reports",
        text: "Reports must be accurate and submitted in good faith. Knowingly false reports may lead to disciplinary action under applicable school rules.",
      },
      {
        heading: "Confidentiality",
        text: "Reports are available only to authorized school personnel who need the information to review and respond. For reports marked anonymous, the reporter's identity is masked from administrators in the report interface.",
      },
      {
        heading: "Account use",
        text: "Keep your login details private. You are responsible for activity carried out through your account. Contact the school if you believe someone else has accessed it.",
      },
      {
        heading: "Changes to these terms",
        text: "The school may update these terms and will notify users through the system when they change.",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    sections: [
      {
        heading: "Data collected",
        text: "The system collects your name, LRN, grade, section, email address, age, gender, and student ID photo to create and verify your account. It also stores the details and any evidence you include in a report.",
      },
      {
        heading: "Why the data is used",
        text: "Your information is used to process incident reports and support case handling, consistent with Republic Act No. 10173, the Data Privacy Act of 2012, and applicable school policies.",
      },
      {
        heading: "Who can see your information",
        text: "Only the Prefect of Discipline and other authorized school personnel may access relevant account and report information for their school duties. Anonymous reports are displayed to administrators without the reporter's identity.",
      },
      {
        heading: "Your rights",
        text: "You may ask the school to access or correct your personal data. Contact the school office to make a request.",
      },
      {
        heading: "Retention",
        text: "Records are kept only for as long as required by school policy.",
      },
    ],
  },
};

export default function RegistrationConsent({ onChange }) {
  const [accepted, setAccepted] = useState({ terms: false, privacy: false });
  const [readDocuments, setReadDocuments] = useState({ terms: false, privacy: false });
  const [activeDocument, setActiveDocument] = useState(null);
  const [showScrollError, setShowScrollError] = useState(false);
  const triggerRef = useRef(null);
  const closeButtonRef = useRef(null);
  const dialogRef = useRef(null);
  const documentBodyRef = useRef(null);

  const updateAccepted = (documentId, value) => {
    const nextAccepted = { ...accepted, [documentId]: value };
    setAccepted(nextAccepted);
    onChange(nextAccepted.terms && nextAccepted.privacy);
  };

  const openDocument = (documentId, trigger) => {
    triggerRef.current = trigger;
    setShowScrollError(false);
    setActiveDocument(documentId);
  };

  useEffect(() => {
    if (!activeDocument) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setActiveDocument(null);
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = dialogRef.current?.querySelectorAll(
        'button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    closeButtonRef.current?.focus();
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      triggerRef.current?.focus();
    };
  }, [activeDocument]);

  useEffect(() => {
    if (!activeDocument || readDocuments[activeDocument]) return;
    const body = documentBodyRef.current;
    if (body && body.scrollHeight <= body.clientHeight + 1) {
      setReadDocuments((current) => ({ ...current, [activeDocument]: true }));
    }
  }, [activeDocument, readDocuments]);

  const handleDocumentScroll = (event) => {
    const body = event.currentTarget;
    if (body.scrollTop + body.clientHeight >= body.scrollHeight - 2) {
      setReadDocuments((current) => ({ ...current, [activeDocument]: true }));
      setShowScrollError(false);
    }
  };

  const handleAgree = () => {
    if (!readDocuments[activeDocument]) {
      setShowScrollError(true);
      return;
    }
    updateAccepted(activeDocument, true);
    setActiveDocument(null);
  };

  const handleCheckboxChange = (documentId, checked, trigger) => {
    if (!readDocuments[documentId]) {
      openDocument(documentId, trigger);
      return;
    }
    updateAccepted(documentId, checked);
  };

  const currentDocument = activeDocument ? POLICY_DOCUMENTS[activeDocument] : null;

  return (
    <div className="registration-consent">
      <div className="registration-consent-row">
        <input
          id="registration-terms-consent"
          type="checkbox"
          checked={accepted.terms}
          aria-label="I agree to the Terms and Conditions"
          onChange={(event) => handleCheckboxChange("terms", event.target.checked, event.currentTarget)}
        />
        <label htmlFor="registration-terms-consent">I agree to the</label>
        <button
          type="button"
          className="registration-policy-link"
          onClick={(event) => openDocument("terms", event.currentTarget)}
        >
          Terms and Conditions
        </button>
      </div>
      <div className="registration-consent-row">
        <input
          id="registration-privacy-consent"
          type="checkbox"
          checked={accepted.privacy}
          aria-label="I acknowledge the Privacy Policy"
          onChange={(event) => handleCheckboxChange("privacy", event.target.checked, event.currentTarget)}
        />
        <label htmlFor="registration-privacy-consent">I acknowledge the</label>
        <button
          type="button"
          className="registration-policy-link"
          onClick={(event) => openDocument("privacy", event.currentTarget)}
        >
          Privacy Policy
        </button>
      </div>

      {currentDocument && (
        <div
          className="registration-policy-overlay"
          onClick={(event) => {
            if (event.target === event.currentTarget) setActiveDocument(null);
          }}
        >
          <section
            ref={dialogRef}
            className="registration-policy-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`${currentDocument.title} document`}
          >
            <header className="registration-policy-header">
              <h2>{currentDocument.title}</h2>
              <button
                ref={closeButtonRef}
                type="button"
                className="registration-policy-close"
                aria-label="Close document"
                onClick={() => setActiveDocument(null)}
              >
                <span aria-hidden="true">×</span>
              </button>
            </header>
            <div
              ref={documentBodyRef}
              className="registration-policy-body"
              tabIndex={0}
              onScroll={handleDocumentScroll}
            >
              <p className="registration-policy-draft">
                Draft policy language — review and approve with the school before launch.
              </p>
              {currentDocument.sections.map((section) => (
                <section key={section.heading}>
                  <h3>{section.heading}</h3>
                  <p>{section.text}</p>
                </section>
              ))}
            </div>
            <footer className="registration-policy-footer">
              <div aria-live="polite">
                <p className={showScrollError ? "registration-policy-hint error" : "registration-policy-hint"}>
                  {showScrollError
                    ? "Scroll to the bottom first"
                    : readDocuments[activeDocument]
                    ? "You have read this"
                    : "Scroll to the bottom to continue"}
                </p>
              </div>
              <button
                type="button"
                className={`registration-policy-agree ${readDocuments[activeDocument] ? "ready" : ""}`}
                onClick={handleAgree}
              >
                I agree
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}
