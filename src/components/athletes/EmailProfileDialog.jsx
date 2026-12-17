import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, FileText, Mail, X } from "lucide-react";
import axiosinstance from "../../axios";
import { generateAthletePDF } from "../../lib/helpers";
import Button from "../../ui/Button";
import Dialog from "../../ui/Dialog";
import { cn } from "../../ui/cn";
import { SuccessToast } from "../global/Toaster";

const MAX_RECIPIENTS = 10;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SPLIT_RE = /[\s,;]+/;

/** Merge typed/pasted text into the list of addresses. Pure, so it can run before state updates land. */
const merge = (current, text) => {
  const parts = text.split(SPLIT_RE).map((p) => p.trim().toLowerCase()).filter(Boolean);
  const list = [...current];
  const invalid = [];
  let capped = false;
  parts.forEach((p) => {
    if (!EMAIL_RE.test(p)) invalid.push(p);
    else if (!list.includes(p)) {
      if (list.length >= MAX_RECIPIENTS) capped = true;
      else list.push(p);
    }
  });
  let error = "";
  if (capped) error = `You can send to up to ${MAX_RECIPIENTS} people at a time.`;
  else if (invalid.length) error = `"${invalid[0]}" isn't a valid email address.`;
  return { list, leftover: invalid.join(" "), error };
};

/**
 * "Email this profile": builds the same PDF as Download PDF and sends it
 * to one or more addresses through POST /athlete/profile-email.
 */
export default function EmailProfileDialog({ open, onClose, athleteDetail, formatDate }) {
  const [emails, setEmails] = useState([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState([]); // [{ email, error }] after a partial delivery
  const inputRef = useRef(null);

  const name = athleteDetail?.basicInfo?.name || "this athlete";
  const fileLabel = `${(athleteDetail?.basicInfo?.name || "Athlete").trim()} - Profile.pdf`;

  // Start clean every time the dialog opens.
  useEffect(() => {
    if (open) {
      setEmails([]);
      setDraft("");
      setError("");
      setFailed([]);
      setSending(false);
    }
  }, [open]);

  const commitDraft = () => {
    if (!draft.trim()) return emails;
    const { list, leftover, error: err } = merge(emails, draft);
    setEmails(list);
    setDraft(leftover);
    setError(err);
    return list;
  };

  const onKeyDown = (e) => {
    if (["Enter", ",", ";", " ", "Tab"].includes(e.key) && draft.trim()) {
      e.preventDefault();
      commitDraft();
    } else if (e.key === "Backspace" && !draft && emails.length) {
      setEmails(emails.slice(0, -1));
    }
  };

  const remove = (email) => {
    setEmails(emails.filter((x) => x !== email));
    setFailed(failed.filter((f) => f.email !== email));
    inputRef.current?.focus();
  };

  const send = async () => {
    const { list, leftover, error: err } = merge(emails, draft);
    setEmails(list);
    setDraft(leftover);
    if (leftover || err) {
      setError(err);
      inputRef.current?.focus();
      return;
    }
    if (!list.length) {
      setError("Add at least one email address.");
      inputRef.current?.focus();
      return;
    }

    setSending(true);
    setError("");
    try {
      const { blob, filename } = await generateAthletePDF(athleteDetail, formatDate, { save: false });
      const form = new FormData();
      form.append("athleteId", athleteDetail?._id);
      form.append("recipients", JSON.stringify(list));
      form.append("file", blob, filename);

      const res = await axiosinstance.post("/athlete/profile-email", form);
      const results = res?.data?.data?.recipients || [];
      const bad = results.filter((r) => r.status === "failed");

      if (bad.length === 0) {
        SuccessToast(list.length === 1 ? `Profile sent to ${list[0]}` : `Profile sent to ${list.length} people`);
        onClose();
      } else {
        // Keep only the addresses that failed so they can be fixed or retried.
        setEmails(bad.map((r) => r.email));
        setFailed(bad.map((r) => ({ email: r.email, error: r.error })));
        const ok = results.length - bad.length;
        if (ok) SuccessToast(`Sent to ${ok} ${ok === 1 ? "person" : "people"}`);
      }
    } catch (e) {
      setError(e?.response?.data?.message || "Couldn't send the profile. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  };

  const count = emails.length;
  const failedMap = Object.fromEntries(failed.map((f) => [f.email, f.error]));

  return (
    <Dialog
      open={open}
      onClose={() => !sending && onClose()}
      title="Email this profile"
      description={`Send ${name}'s profile as a PDF. Each person gets their own copy.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button variant="primary" onClick={send} loading={sending}>
            {!sending && <Mail className="h-4 w-4" aria-hidden="true" />}
            {sending ? "Sending…" : count > 1 ? `Send to ${count} people` : "Send profile"}
          </Button>
        </>
      }
    >
      <label htmlFor="profile-email-to" className="mb-1.5 block text-[13px] font-medium text-ink-700">
        To
      </label>
      <div
        onClick={() => inputRef.current?.focus()}
        className={cn(
          "flex min-h-[44px] cursor-text flex-wrap items-center gap-1.5 rounded-lg border bg-white/70 px-2 py-1.5 shadow-card transition-colors focus-within:border-signal focus-within:ring-2 focus-within:ring-signal/20",
          error ? "border-red-500" : "border-white/90",
        )}
      >
        {emails.map((email) => (
          <span
            key={email}
            className={cn(
              "inline-flex max-w-full items-center gap-1 rounded-md py-0.5 pl-2 pr-1 text-[13px] font-medium",
              failedMap[email] ? "bg-red-50 text-red-700 ring-1 ring-red-200" : "bg-signal/10 text-signal-700",
            )}
          >
            <span className="truncate">{email}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                remove(email);
              }}
              disabled={sending}
              aria-label={`Remove ${email}`}
              className="rounded p-0.5 hover:bg-black/5"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id="profile-email-to"
          data-autofocus
          ref={inputRef}
          type="text"
          inputMode="email"
          autoComplete="off"
          value={draft}
          disabled={sending}
          placeholder={count ? "Add another…" : "name@example.com"}
          aria-invalid={error ? true : undefined}
          aria-describedby="profile-email-hint"
          onChange={(e) => {
            setDraft(e.target.value);
            if (error) setError("");
          }}
          onKeyDown={onKeyDown}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text");
            if (SPLIT_RE.test(text.trim())) {
              e.preventDefault();
              const { list, leftover, error: err } = merge(emails, `${draft} ${text}`);
              setEmails(list);
              setDraft(leftover);
              setError(err);
            }
          }}
          onBlur={commitDraft}
          className="min-w-[10rem] flex-1 bg-transparent px-1 py-1 text-sm text-ink placeholder:text-ink-400 focus:outline-none"
        />
      </div>

      {error ? (
        <p id="profile-email-hint" role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : (
        <p id="profile-email-hint" className="mt-1.5 text-xs text-ink-500">
          Press Enter or comma after each address. You can paste a list. Up to {MAX_RECIPIENTS} people.
        </p>
      )}

      {failed.length > 0 && (
        <div role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2.5 text-xs text-red-700">
          <p className="font-semibold">Couldn&apos;t deliver to {failed.length === 1 ? "this address" : "these addresses"}:</p>
          <ul className="mt-1 space-y-0.5">
            {failed.map((f) => (
              <li key={f.email} className="truncate">
                {f.email}
                {f.error ? ` - ${f.error}` : ""}
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-red-600/80">Fix them and press Send again. Everyone else already has it.</p>
        </div>
      )}

      <div className="mt-4 flex items-center gap-3 rounded-lg border border-white/90 bg-white/55 px-3 py-2.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
          <FileText className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink">{fileLabel}</p>
          <p className="text-xs text-ink-500">Attached automatically · same report as Download PDF</p>
        </div>
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
      </div>
    </Dialog>
  );
}
