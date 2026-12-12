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
    return `${navn} (${linje.monteringsMetodeNavn})`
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
      className="quote-panel min-h-0 min-w-0 bg-desk lg:h-full lg:overflow-y-auto lg:overscroll-contain"
    >
      <div className="no-print sticky top-0 z-10 flex justify-end border-b border-line/80 bg-desk/95 px-4 py-3 backdrop-blur sm:px-8">
        <button
          type="button"
          className="rounded-full bg-copper px-5 py-2.5 text-sm font-semibold text-cream hover:bg-bench focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!harLinjer}
          onClick={() => window.print()}
        >
          Udskriv / gem som PDF
        </button>
      </div>

      <div className="px-4 py-6 sm:px-8 sm:py-8">
        <article className="sheet mx-auto max-w-3xl rounded-md border border-line bg-sheet px-5 py-7 shadow-[0_18px_50px_rgba(28,25,21,0.12)] sm:px-10 sm:py-10">
          <header className="border-t-4 border-copper pt-5">
            <p className="text-xs font-semibold tracking-[0.16em] text-copper uppercase">
              {visCaPris ? "Uforpligtende ca.-pris & tidsoverslag" : "Tilbud på el-arbejde"}
            </p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-serif text-5xl leading-none text-ink">
                {visCaPris ? "Ca.-pris" : "Tilbud"}
              </h2>
              <p className="text-right">
                {visCaPris ? (
                  <>
                    <span className="block text-xs text-muted">Ca. inkl. moms</span>
                    <span className="font-serif text-2xl text-ink sm:text-3xl">
                      {kroner.format(interval.inklMomsMin)} – {kroner.format(interval.inklMomsMax)}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="block text-xs text-muted">I alt inkl. moms</span>
                    <span className="font-serif text-3xl text-ink">
                      {kroner.format(resultat.totalInklMoms)}
                    </span>
                  </>
                )}
              </p>
            </div>
          </header>

          <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted">Dato</dt>
              <dd>{datoTekst.format(stempel)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Tilbudsnr.</dt>
              <dd>{nummer}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Til</dt>
              <dd>{kundenavn || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Adresse</dt>
              <dd>{adresse || "—"}</dd>
            </div>
          </dl>

          {visCaPris ? (
            <div className="mt-4 rounded-md border border-copper/30 bg-desk/50 px-4 py-3 text-sm">
              <p className="font-semibold text-ink">Uforpligtende oversigt</p>
              <p className="mt-1 text-muted">
                Prisinterval ekskl. moms: {kroner.format(interval.eksklMomsMin)} –{" "}
                {kroner.format(interval.eksklMomsMax)}
              </p>
              <p className="mt-1 text-muted">
                Prisinterval inkl. moms: {kroner.format(interval.inklMomsMin)} –{" "}
                {kroner.format(interval.inklMomsMax)}
              </p>
              <p className="mt-1 text-muted">
                Forventet varighed: {arbejdsdageTekst(resultat.estimeretArbejdsdage)} (
                {tal.format(resultat.samledeTimer)} t)
              </p>
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted">
              Forudsætninger: timepris {kroner.format(resultat.timepris)} og materialeavance{" "}
              {tal.format(resultat.avanceProcent)} %. Materialer nedenfor er inkl. avance.
            </p>
          )}

          <ul className="spec-cards mt-6 gap-3">
            {harLinjer ? (
              visteLinjer.map((linje) => (
                <li key={linje.id} className="border-b border-line pb-3">
                  <p className="font-semibold">{linjeTitel(linje)}</p>
                  <p className="text-sm text-muted">
                    {antalTekst(linje.antal, linje.enhed)} · {tal.format(linje.timer)} t
                  </p>
                  <dl className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                    <dt>Materialer</dt>
                    <dd className="text-right tabular-nums">{kroner.format(linje.materialer)}</dd>
                    <dt>Arbejdsløn</dt>
                    <dd className="text-right tabular-nums">{kroner.format(linje.arbejdslon)}</dd>
                    <dt className="font-semibold">I alt</dt>
                    <dd className="text-right font-semibold tabular-nums">{kroner.format(linje.iAlt)}</dd>
                  </dl>
                </li>
              ))
            ) : (
              <li className="py-8 text-center text-sm text-muted">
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
              <tr className="border-b border-ink text-[11px] tracking-wide text-muted uppercase">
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
                  <tr key={linje.id} className="border-b border-line align-top">
                    <th scope="row" className="py-2 pr-2 font-semibold text-ink">
                      {linjeTitel(linje)}
                    </th>
                    <td className="py-2 pr-2">{antalTekst(linje.antal, linje.enhed)}</td>
                    <td className="py-2 pr-2 text-right tabular-nums">{kroner.format(linje.materialer)}</td>
                    <td className="py-2 pr-2 text-right tabular-nums">{tal.format(linje.timer)}</td>
                    <td className="py-2 pr-2 text-right tabular-nums">{kroner.format(linje.arbejdslon)}</td>
                    <td className="py-2 text-right font-semibold tabular-nums">{kroner.format(linje.iAlt)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted">
                    Ingen opgaver endnu. Tilføj linjer i projekteringsfasen for at danne specifikationen.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <dl className="mt-6 ml-auto grid max-w-sm gap-2 text-sm">
            <div className="flex justify-between gap-6">
              <dt>Materialer inkl. avance</dt>
              <dd className="tabular-nums">{kroner.format(resultat.materialer)}</dd>
            </div>
            <div className="flex justify-between gap-6">
              <dt>Arbejdsløn</dt>
              <dd className="tabular-nums">{kroner.format(resultat.arbejdslon)}</dd>
            </div>
            {harRabat ? (
              <div className="flex justify-between gap-6 text-copper">
                <dt>Rabat ({tal.format(resultat.rabatProcent)} %)</dt>
                <dd className="tabular-nums">−{kroner.format(resultat.rabatBeloeb)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between gap-6 border-t border-line pt-2">
              <dt>I alt ekskl. moms</dt>
              <dd className="tabular-nums">{kroner.format(resultat.totalEksklMoms)}</dd>
            </div>
            <div className="flex justify-between gap-6">
              <dt>Moms ({momsProcent} %)</dt>
              <dd className="tabular-nums">{kroner.format(resultat.moms)}</dd>
            </div>
            <div className="flex justify-between gap-6 border-t border-ink pt-2 text-base font-semibold">
              <dt>{visCaPris ? "Ca. i alt inkl. moms" : "I alt inkl. moms"}</dt>
              <dd className="tabular-nums">
                {visCaPris
                  ? `${kroner.format(interval.inklMomsMin)} – ${kroner.format(interval.inklMomsMax)}`
                  : kroner.format(resultat.totalInklMoms)}
              </dd>
            </div>
          </dl>

          <p className="mt-8 text-xs leading-relaxed text-muted">
            Priser i danske kroner. Arbejdslønnen er timer ganget med timeprisen og har ikke materialeavance.
            {visCaPris
              ? " Beløbene er et uforpligtende ca.-overslag med ±10 % margin."
              : " Tilbuddet er vejledende."}
          </p>
        </article>
      </div>
    </section>
  )
}
