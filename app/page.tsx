import { DeliveryRequestPanel } from "@/components/DeliveryRequestForm";
import { ZONES } from "@/lib/delivery";
import { formatDollars, STORE_NAME, STORE_PHONE_DISPLAY, STORE_PHONE_TEL } from "@/lib/store";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-8 sm:py-12">
      <header className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">{STORE_NAME}</p>
        <h1 className="mt-1 text-3xl font-bold text-stone-900">Request hay delivery</h1>
        <p className="mt-2 text-base text-stone-700">
          Tell us where and how much. We&apos;ll show your delivery fee right away and call you to
          schedule.
        </p>
      </header>

      <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200 sm:p-6">
        <DeliveryRequestPanel />
      </div>

      <section className="mt-8 text-sm text-stone-700" aria-labelledby="zones-heading">
        <h2 id="zones-heading" className="text-base font-semibold text-stone-900">
          Delivery zones
        </h2>
        <ul className="mt-2 space-y-1">
          {ZONES.map((zone, i) => (
            <li key={zone.zone}>
              <strong>Zone {zone.zone}</strong> ({i === 0 ? "0" : `over ${ZONES[i - 1].maxMiles}`} to{" "}
              {zone.maxMiles} road miles): {formatDollars(zone.fee)}, minimum{" "}
              {zone.minimumBales["3-string"]} three-string or {zone.minimumBales["2-string"]}{" "}
              two-string bales.
            </li>
          ))}
          <li>
            <strong>Over {ZONES[ZONES.length - 1].maxMiles} road miles:</strong> call for a custom
            quote.
          </li>
        </ul>
        <p className="mt-3">
          Questions? Call{" "}
          <a href={`tel:${STORE_PHONE_TEL}`} className="font-semibold text-emerald-800 underline">
            {STORE_PHONE_DISPLAY}
          </a>
          .
        </p>
      </section>
    </main>
  );
}
