import type { BaleType, QuoteResult as Quote } from "@/lib/delivery";
import { CUSTOM_QUOTE_MESSAGE, formatDollars, STORE_PHONE_DISPLAY, STORE_PHONE_TEL } from "@/lib/store";

function StoreCallLink() {
  return (
    <a href={`tel:${STORE_PHONE_TEL}`} className="font-semibold underline underline-offset-2">
      {STORE_PHONE_DISPLAY}
    </a>
  );
}

const TONE = {
  success: "border-emerald-300 bg-emerald-50 text-emerald-950",
  warning: "border-amber-300 bg-amber-50 text-amber-950",
  info: "border-sky-300 bg-sky-50 text-sky-950",
  neutral: "border-stone-300 bg-stone-50 text-stone-700",
} as const;

function Panel({ tone, children }: { tone: keyof typeof TONE; children: React.ReactNode }) {
  return <div className={`rounded-xl border-2 p-4 text-base ${TONE[tone]}`}>{children}</div>;
}

export function QuoteResult({
  quote,
  baleType,
  zip,
}: {
  quote: Quote | null;
  baleType?: BaleType;
  zip?: string;
}) {
  if (!quote) {
    return (
      <Panel tone="neutral">
        Enter your ZIP code, bale type and number of bales to see your delivery fee.
      </Panel>
    );
  }

  switch (quote.status) {
    case "ok":
      return (
        <Panel tone="success">
          <p className="text-sm font-medium uppercase tracking-wide">Zone {quote.zone} delivery</p>
          <p className="mt-1 text-3xl font-bold">{formatDollars(quote.fee)}</p>
          <p className="mt-1">Delivery fee. Your order qualifies for delivery.</p>
        </Panel>
      );

    case "below_minimum":
      return (
        <Panel tone="warning">
          <p className="font-semibold">
            Add {quote.missing} more {baleType ?? ""} {quote.missing === 1 ? "bale" : "bales"} to
            qualify for delivery.
          </p>
          <p className="mt-1">
            Zone {quote.zone} delivery ({formatDollars(quote.fee)}) needs at least {quote.minimum}{" "}
            {baleType ?? ""} bales.
          </p>
          <p className="mt-2">
            Smaller orders are welcome for <strong>store pickup</strong>, with no minimum.
          </p>
        </Panel>
      );

    case "custom_quote":
      return (
        <Panel tone="info">
          <p className="font-semibold">
            <a href={`tel:${STORE_PHONE_TEL}`} className="underline underline-offset-2">
              {CUSTOM_QUOTE_MESSAGE}
            </a>
          </p>
          <p className="mt-1">
            You&apos;re over 40 road miles from the store. You can also send this request and
            we&apos;ll call you.
          </p>
        </Panel>
      );

    case "unknown_zip":
      return (
        <Panel tone="info">
          <p className="font-semibold">
            We don&apos;t have ZIP code {zip} in our delivery list. Please call for a quote:{" "}
            <StoreCallLink />
          </p>
          <p className="mt-1">You can also send this request and we&apos;ll call you.</p>
        </Panel>
      );
  }
}
