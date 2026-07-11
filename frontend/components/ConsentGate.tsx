"use client";

const GRIEVANCE_EMAIL = "privacy@example.com"; // TODO: replace with a real contact.

export default function ConsentGate({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="frost rounded-2xl p-6 shadow-card">
      <h2 className="text-lg font-semibold text-ink">Before you upload</h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        We process your audio — whether you upload a file or record by holding to
        speak — along with the optional text you type, for a single purpose:{" "}
        <span className="font-medium text-ink">scoring your pronunciation</span>.
        The audio is sent to Microsoft Azure&apos;s Speech service for analysis; the
        resulting scores and flagged words (not the audio) are sent to OpenAI to
        generate coaching tips. Your audio is then{" "}
        <span className="font-medium text-ink">deleted immediately</span>. Nothing
        is stored — no database, no account, no recordings kept. Questions or
        concerns:{" "}
        <a
          href={`mailto:${GRIEVANCE_EMAIL}`}
          className="font-medium text-ink underline decoration-ink-soft/40 underline-offset-2"
        >
          {GRIEVANCE_EMAIL}
        </a>
        .
      </p>

      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl bg-white/50 p-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-card-lavender"
        />
        <span className="text-sm text-ink">
          I consent to my audio being processed for pronunciation scoring, and I
          understand it is not stored.
        </span>
      </label>
    </div>
  );
}
