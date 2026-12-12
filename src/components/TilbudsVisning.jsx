import { useEffect, useState } from "react"
import { beregnTilbud } from "../utils/beregnTilbud.js"

const kroner = new Intl.NumberFormat("da-DK", {
  style: "currency",
  currency: "DKK",
})

const tal = new Intl.NumberFormat("da-DK", {
  maximumFractionDigits: 2,
})

const datoTekst = new Intl.DateTimeFormat("da-DK", {
  dateStyle: "long",
  timeZone: "Europe/Copenhagen",
})

function tilbudsnummer(dato = new Date()) {
  const dele = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Copenhagen",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(dato)
  return `EL-${dele.replaceAll("-", "")}`
}

function antalTekst(antal, enhed) {
  const vist = tal.format(antal)
  if (enhed === "time") return `${vist} ${antal === 1 ? "time" : "timer"}`
  return `${vist} ${enhed}`
}

function linjeTitel(linje) {
  const navn = linje.navn || "Fritekstlinje"
  if (linje.monteringsMetodeNavn) {
    const daase =
      linje.inkluderMonteringsMateriale && linje.tilhoerendeMaterialeNavn
        ? ` · inkl. ${linje.tilhoerendeMaterialeNavn}`
        : ""
    return `${navn} (${linje.monteringsMetodeNavn}${daase})`
  }
  return navn
}

function arbejdsdageTekst(dage) {
  if (dage === 1) return "1 arbejdsdag"
  return `${tal.format(dage)} arbejdsdage`
}

export function TilbudsVisning({ tilbud }) {
  const [stempel] = useState(() => new Date())
  const resultat = beregnTilbud(tilbud)
  const nummer = tilbudsnummer(stempel)
  const kundenavn = tilbud.kundenavn.trim()
  const adresse = tilbud.adresse.trim()
  const momsProcent = Math.round(resultat.momsSats * 100)
  const visteLinjer = resultat.specifikation
  const harLinjer = visteLinjer.length > 0
  const visCaPris = Boolean(resultat.visCaPris)
  const harRabat = resultat.rabatBeloeb > 0
  const interval = resultat.caPrisInterval

  useEffect(() => {
    const forrige = document.title
    document.title = kundenavn ? `Tilbud ${nummer} – ${kundenavn}` : `Tilbud ${nummer}`
    return () => {
      document.title = forrige
    }
  }, [kundenavn, nummer])

  return (
    <section
      aria-label="Kundetilbud"
      className="quote-panel panel-scroll min-h-0 min-w-0 bg-slate-100"
    >
      <div className="no-print sticky top-0 z-10 flex justify-end border-b border-slate-200 bg-slate-100/95 px-4 py-3 backdrop-blur sm:px-8">
        <button
          type="button"
          className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!harLinjer}
          onClick={() => window.print()}
        >
          Udskriv / gem som PDF
        </button>
      </div>

      <div className="px-4 py-6 sm:px-8 sm:py-8">
        <article className="sheet mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white px-5 py-7 shadow-sm sm:px-10 sm:py-10">
          <div className="flex h-1.5 overflow-hidden rounded-full">
            <span className="w-3/4 bg-slate-900" />
            <span className="w-1/4 bg-amber-500" />
          </div>

          <header className="mt-5 border-t border-slate-100 pt-5">
            <p className="text-xs font-semibold tracking-[0.16em] text-amber-600 uppercase">
              {visCaPris ? "Uforpligtende ca.-pris & tidsoverslag" : "Tilbud på el-arbejde"}
            </p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
                {visCaPris ? "Ca.-pris" : "Tilbud"}
              </h2>
              <p className="text-right">
                {visCaPris ? (
                  <>
                    <span className="block text-xs text-slate-500">Ca. inkl. moms</span>
                    <span className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
                      {kroner.format(interval.inklMomsMin)} – {kroner.format(interval.inklMomsMax)}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="block text-xs text-slate-500">I alt ekskl. moms</span>
                    <span className="text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
                      {kroner.format(resultat.totalEksklMoms)}
                    </span>
                    <span className="mt-1 block text-sm text-slate-500 tabular-nums">
                      inkl. moms: {kroner.format(resultat.totalInklMoms)}
                    </span>
                  </>
                )}
              </p>
            </div>
          </header>

          <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-500">Dato</dt>
              <dd className="text-slate-900">{datoTekst.format(stempel)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Tilbudsnr.</dt>
              <dd className="font-medium tabular-nums text-slate-900">{nummer}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Til</dt>
              <dd className="text-slate-900">{kundenavn || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Adresse</dt>
              <dd className="text-slate-900">{adresse || "—"}</dd>
            </div>
          </dl>

          {visCaPris ? (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
              <p className="font-semibold text-amber-900">Uforpligtende oversigt</p>
              <p className="mt-1 text-slate-700 tabular-nums">
                Prisinterval ekskl. moms: {kroner.format(interval.eksklMomsMin)} –{" "}
                {kroner.format(interval.eksklMomsMax)}
              </p>
              <p className="mt-1 text-slate-700 tabular-nums">
                Prisinterval inkl. moms: {kroner.format(interval.inklMomsMin)} –{" "}
                {kroner.format(interval.inklMomsMax)}
              </p>
              <p className="mt-1 text-slate-700 tabular-nums">
                Forventet varighed: {arbejdsdageTekst(resultat.estimeretArbejdsdage)} (
                {tal.format(resultat.samledeTimer)} t)
              </p>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500 tabular-nums">
              Forudsætninger: timepris {kroner.format(resultat.timepris)} og materialeavance{" "}
              {tal.format(resultat.avanceProcent)} %. Materialer nedenfor er inkl. avance.
              {resultat.rundgangAutomatiskProcent > 0 || resultat.manueltTidstillægProcent > 0
                ? ` Arbejdstiden inkluderer besigtigelsestillæg (i alt +${tal.format(
                    (resultat.rundgangAutomatiskProcent ?? 0) +
                      (resultat.manueltTidstillægProcent ?? 0),
                  )} % på skalerbare timer; rene timelinjer er uden tillæg).`
                : ""}
            </p>
          )}

          <ul className="spec-cards mt-6 gap-3">
            {harLinjer ? (
              visteLinjer.map((linje) => (
                <li key={linje.id} className="border-b border-slate-200 pb-3">
                  <p className="font-semibold text-slate-900">{linjeTitel(linje)}</p>
                  <p className="text-sm text-slate-500 tabular-nums">
                    {antalTekst(linje.antal, linje.enhed)} · {tal.format(linje.timer)} t
                  </p>
                  <dl className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                    <dt className="text-slate-500">Materialer</dt>
                    <dd className="text-right tabular-nums text-slate-900">
                      {kroner.format(linje.materialer)}
                    </dd>
                    <dt className="text-slate-500">Arbejdsløn</dt>
                    <dd className="text-right tabular-nums text-slate-900">
                      {kroner.format(linje.arbejdslon)}
                    </dd>
                    <dt className="font-semibold text-slate-900">I alt</dt>
                    <dd className="text-right font-semibold tabular-nums text-slate-900">
                      {kroner.format(linje.iAlt)}
                    </dd>
                  </dl>
                </li>
              ))
            ) : (
              <li className="py-8 text-center text-sm text-slate-500">
                Ingen opgaver endnu. Tilføj linjer i projekteringsfasen for at danne specifikationen.
              </li>
            )}
          </ul>

          <table className="spec-table mt-6 w-full table-fixed border-collapse text-left text-sm">
            <caption className="sr-only">Specifikation af el-tilbud</caption>
            <colgroup>
              <col className="w-[26%]" />
              <col className="w-[14%]" />
              <col className="w-[18%]" />
              <col className="w-[10%]" />
              <col className="w-[16%]" />
              <col className="w-[16%]" />
            </colgroup>
            <thead>
              <tr className="border-b-2 border-slate-900 text-[11px] tracking-wide text-slate-500 uppercase">
                <th scope="col" className="py-2 pr-2 font-semibold">
                  Beskrivelse
                </th>
                <th scope="col" className="py-2 pr-2 font-semibold">
                  Antal
                </th>
                <th scope="col" className="py-2 pr-2 text-right font-semibold">
                  Materialer
                </th>
                <th scope="col" className="py-2 pr-2 text-right font-semibold">
                  Timer
                </th>
                <th scope="col" className="py-2 pr-2 text-right font-semibold">
                  Arbejdsløn
                </th>
                <th scope="col" className="py-2 text-right font-semibold">
                  I alt
                </th>
              </tr>
            </thead>
            <tbody>
              {harLinjer ? (
                visteLinjer.map((linje) => (
                  <tr key={linje.id} className="border-b border-slate-200 align-top">
                    <th scope="row" className="py-2 pr-2 font-semibold text-slate-900">
                      {linjeTitel(linje)}
                    </th>
                    <td className="py-2 pr-2 tabular-nums">{antalTekst(linje.antal, linje.enhed)}</td>
                    <td className="py-2 pr-2 text-right tabular-nums">
                      {kroner.format(linje.materialer)}
                    </td>
                    <td className="py-2 pr-2 text-right tabular-nums">{tal.format(linje.timer)}</td>
                    <td className="py-2 pr-2 text-right tabular-nums">
                      {kroner.format(linje.arbejdslon)}
                    </td>
                    <td className="py-2 text-right font-semibold tabular-nums">
                      {kroner.format(linje.iAlt)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Ingen opgaver endnu. Tilføj linjer i projekteringsfasen for at danne
                    specifikationen.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="mt-6 ml-auto max-w-sm rounded-xl border border-slate-200 bg-slate-50 p-4">
            <dl className="grid gap-2 text-sm">
              <div className="flex justify-between gap-6">
                <dt className="text-slate-500">Materialer inkl. avance</dt>
                <dd className="tabular-nums text-slate-900">{kroner.format(resultat.materialer)}</dd>
              </div>
              <div className="flex justify-between gap-6">
                <dt className="text-slate-500">Arbejdsløn</dt>
                <dd className="tabular-nums text-slate-900">{kroner.format(resultat.arbejdslon)}</dd>
              </div>
              {harRabat ? (
                <div className="flex justify-between gap-6 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-emerald-800">
                  <dt className="font-semibold">Rabat ({tal.format(resultat.rabatProcent)} %)</dt>
                  <dd className="font-semibold tabular-nums">−{kroner.format(resultat.rabatBeloeb)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-6 border-t border-slate-200 pt-2">
                <dt className="text-slate-500">I alt ekskl. moms</dt>
                <dd className="tabular-nums text-slate-900">
                  {kroner.format(resultat.totalEksklMoms)}
                </dd>
              </div>
              <div className="flex justify-between gap-6">
                <dt className="text-slate-500">Moms ({momsProcent} %)</dt>
                <dd className="tabular-nums text-slate-900">{kroner.format(resultat.moms)}</dd>
              </div>
              <div className="flex justify-between gap-6 border-t-2 border-slate-900 pt-2 text-base font-semibold text-slate-900">
                <dt>{visCaPris ? "Ca. i alt inkl. moms" : "I alt inkl. moms"}</dt>
                <dd className="tabular-nums">
                  {visCaPris
                    ? `${kroner.format(interval.inklMomsMin)} – ${kroner.format(interval.inklMomsMax)}`
                    : kroner.format(resultat.totalInklMoms)}
                </dd>
              </div>
            </dl>
          </div>

          <p className="mt-8 text-xs leading-relaxed text-slate-500">
            Priser i danske kroner. Arbejdslønnen er timer ganget med timeprisen og har ikke
            materialeavance.
            {visCaPris
              ? " Beløbene er et uforpligtende ca.-overslag med ±10 % margin."
              : " Tilbuddet er vejledende."}
          </p>
        </article>
      </div>
    </section>
  )
}
