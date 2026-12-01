"use client";

import { useActionState, useEffect, useId, useRef, useState, startTransition, type FormEvent } from "react";
import { submitDeliveryRequest, type SubmitState } from "@/app/actions";
import { QuoteResult } from "@/components/QuoteResult";
import { BALE_TYPES, isBaleType } from "@/lib/delivery";
import { formatDollars, STORE_PHONE_DISPLAY, STORE_PHONE_TEL } from "@/lib/store";
import {
  formatUsPhone,
  quoteFromPartialInput,
  validateDeliveryRequest,
  type FieldErrors,
  type FieldName,
} from "@/lib/validation";

type Values = { name: string; phone: string; zip: string; baleType: string; bales: string };

const EMPTY: Values = { name: "", phone: "", zip: "", baleType: "", bales: "" };
const INITIAL_STATE: SubmitState = { status: "idle" };
const ALL_TOUCHED = { name: true, phone: true, zip: true, baleType: true, bales: true };

// the inputs are the source of truth, we just read them
function readValues(form: HTMLFormElement): Values {
  const data = new FormData(form);
  const text = (key: string) => {
    const value = data.get(key);
    return typeof value === "string" ? value : "";
  };
  return { name: text("name"), phone: text("phone"), zip: text("zip"), baleType: text("baleType"), bales: text("bales") };
}

const inputClass =
  "block w-full min-h-12 rounded-lg border-2 border-stone-300 bg-white px-4 py-3 text-base text-stone-900 " +
  "placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/30 " +
  "aria-[invalid=true]:border-red-600 disabled:bg-stone-100";

// new key = fresh form after a successful send
export function DeliveryRequestPanel() {
  const [formKey, setFormKey] = useState(0);
  return <DeliveryRequestForm key={formKey} onReset={() => setFormKey((k) => k + 1)} />;
}

function DeliveryRequestForm({ onReset }: { onReset: () => void }) {
  const [state, formAction, pending] = useActionState(submitDeliveryRequest, INITIAL_STATE);
  const [values, setValues] = useState<Values>(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);

  // pick up anything typed before the JS finished loading (slow phones)
  useEffect(() => {
    if (formRef.current) setValues(readValues(formRef.current));
  }, []);

  if (state.status === "success") {
    return <SuccessMessage state={state} onReset={onReset} />;
  }

  const validation = validateDeliveryRequest(values);
  const clientErrors: FieldErrors = validation.ok ? {} : validation.errors;
  const serverErrors: FieldErrors = state.status === "invalid" ? state.errors : {};
  const errorFor = (field: FieldName) => (touched[field] ? clientErrors[field] : serverErrors[field]);

  const quote = quoteFromPartialInput(values);
  const belowMinimum = quote?.status === "below_minimum";

  const touch = (field: FieldName) => () => setTouched((t) => ({ ...t, [field]: true }));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // without JS the form still posts to the action
    event.preventDefault();
    const current = readValues(event.currentTarget);
    setValues(current);
    setTouched(ALL_TOUCHED);
    if (!validateDeliveryRequest(current).ok) return;
    if (quoteFromPartialInput(current)?.status === "below_minimum") return;
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  const submitLabel = pending
    ? "Sending…"
    : quote?.status === "custom_quote" || quote?.status === "unknown_zip"
      ? "Request a call back"
      : "Request delivery";

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={handleSubmit}
      onChange={(e) => setValues(readValues(e.currentTarget))}
      noValidate
      className="space-y-6"
    >
      <fieldset disabled={pending} className="space-y-5">
        <legend className="sr-only">Your details and order</legend>

        <TextField
          id={`${id}-name`}
          label="Name"
          name="name"
          autoComplete="name"
          onBlur={touch("name")}
          error={errorFor("name")}
        />

        <TextField
          id={`${id}-phone`}
          label="Phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="(352) 555-0123"
          onBlur={touch("phone")}
          error={errorFor("phone")}
        />

        <TextField
          id={`${id}-zip`}
          label="Delivery ZIP code"
          name="zip"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={5}
          pattern="[0-9]{5}"
          placeholder="5 digits"
          onBlur={touch("zip")}
          error={errorFor("zip")}
        />

        <fieldset aria-describedby={errorFor("baleType") ? `${id}-baleType-error` : undefined}>
          <legend className="mb-2 block text-base font-semibold text-stone-900">Bale type</legend>
          <div className="grid grid-cols-2 gap-3">
            {BALE_TYPES.map((type) => (
              <label
                key={type}
                className="flex min-h-14 cursor-pointer items-center justify-center gap-3 rounded-lg border-2 border-stone-300 bg-white px-4 text-base font-medium text-stone-900 has-[:checked]:border-emerald-700 has-[:checked]:bg-emerald-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-emerald-700/40"
              >
                <input
                  type="radio"
                  name="baleType"
                  value={type}
                  onChange={touch("baleType")}
                  className="size-5 accent-emerald-700"
                />
                {type}
              </label>
            ))}
          </div>
          <FieldError id={`${id}-baleType-error`} message={errorFor("baleType")} />
        </fieldset>

        <TextField
          id={`${id}-bales`}
          label="Number of bales"
          name="bales"
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder="e.g. 20"
          onBlur={touch("bales")}
          error={errorFor("bales")}
        />
      </fieldset>

      <section aria-live="polite" aria-label="Delivery quote">
        <QuoteResult
          quote={quote}
          baleType={isBaleType(values.baleType) ? values.baleType : undefined}
          zip={values.zip}
        />
      </section>

      {state.status === "error" && (
        <div role="alert" className="rounded-xl border-2 border-red-300 bg-red-50 p-4 text-base text-red-900">
          <p className="font-semibold">{state.message}</p>
          <p className="mt-1">
            Please try again, or call the store at{" "}
            <a href={`tel:${STORE_PHONE_TEL}`} className="font-semibold underline">
              {STORE_PHONE_DISPLAY}
            </a>
            .
          </p>
        </div>
      )}

      {state.status === "below_minimum" && !belowMinimum && (
        <div role="alert" className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4 text-base text-amber-950">
          This order is {state.quote.missing} bales short of the Zone {state.quote.zone} delivery
          minimum. Smaller orders are welcome for store pickup, with no minimum.
        </div>
      )}

      <button
        type="submit"
        disabled={pending || belowMinimum}
        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-6 text-lg font-semibold text-white shadow-sm hover:bg-emerald-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-700/40 disabled:cursor-not-allowed disabled:bg-stone-400"
      >
        {pending && (
          <span
            aria-hidden="true"
            className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white"
          />
        )}
        {submitLabel}
      </button>
      {belowMinimum && (
        <p className="-mt-3 text-center text-sm text-stone-600">
          Add more bales above to request delivery.
        </p>
      )}
    </form>
  );
}

function TextField({
  id,
  label,
  error,
  ...input
}: {
  id: string;
  label: string;
  error?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "id">) {
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-base font-semibold text-stone-900">
        {label}
      </label>
      <input
        id={id}
        type="text"
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={inputClass}
        {...input}
      />
      <FieldError id={errorId} message={error} />
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 text-sm font-medium text-red-700">
      {message}
    </p>
  );
}

function SuccessMessage({
  state,
  onReset,
}: {
  state: Extract<SubmitState, { status: "success" }>;
  onReset: () => void;
}) {
  const { quote } = state;
  return (
    <div role="status" className="space-y-4 rounded-xl border-2 border-emerald-300 bg-emerald-50 p-5 text-base text-emerald-950">
      <h2 className="text-xl font-bold">Thanks, {state.name}. Your request is in.</h2>
      {quote.status === "ok" ? (
        <p>
          Zone {quote.zone} delivery, fee <strong>{formatDollars(quote.fee)}</strong>. We&apos;ll call
          you at <strong>{formatUsPhone(state.phone)}</strong> to schedule your delivery.
        </p>
      ) : (
        <p>
          We&apos;ll call you at <strong>{formatUsPhone(state.phone)}</strong> to confirm your
          delivery zone and price.
        </p>
      )}
      <button
        type="button"
        onClick={onReset}
        className="min-h-12 w-full rounded-xl border-2 border-emerald-800 bg-white px-6 font-semibold text-emerald-900 hover:bg-emerald-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-700/40"
      >
        Send another request
      </button>
    </div>
  );
}
