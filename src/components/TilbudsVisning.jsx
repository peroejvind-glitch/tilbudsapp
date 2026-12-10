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

function foringsvejTekst(linje) {
  if (!linje.foringsvej) return ""
  const navne = Array.isArray(linje.foringsvejMaterialer)
    ? linje.foringsvejMaterialer.map((navn) => navn.toLowerCase()).filter(Boolean)
    : []
  if (navne.length === 0) return `Føringsvej: ${linje.foringsvej}`
  const liste = navne.length === 1 ? navne[0] : `${navne.slice(0, -1).join(", ")} og ${navne.at(-1)}`
  return `Føringsvej: ${linje.foringsvej} med ${liste}`
}

export function TilbudsVisning({ tilbud }) {
  const [stempel] = useState(() => new Date())
  const resultat = beregnTilbud(tilbud)
  const nummer = tilbudsnummer(stempel)
  const kundenavn = tilbud.kundenavn.trim()
  const adresse = tilbud.adresse.trim()
  const momsProcent = Math.round(resultat.momsSats * 100)
  const harLinjer = resultat.specifikation.length > 0

  useEffect(() => {
    const forrige = document.title
    document.title = kundenavn ? `Tilbud ${nummer} – ${kundenavn}` : `Tilbud ${nummer}`
    return () => {
      document.title = forrige
    }
  }, [kundenavn, nummer])

  return (
    <section aria-label="Kundetilbud" className="quote-panel min-w-0 bg-desk lg:h-dvh lg:overflow-y-auto">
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
              Tilbud på el-arbejde
            </p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-serif text-5xl leading-none text-ink">Tilbud</h2>
              <p className="text-right">
                <span className="block text-xs text-muted">I alt inkl. moms</span>
                <span className="font-serif text-3xl text-ink">{kroner.format(resultat.totalInklMoms)}</span>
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

          <p className="mt-4 text-sm text-muted">
            Forudsætninger: timepris {kroner.format(resultat.timepris)} og materialeavance{" "}
            {tal.format(resultat.avanceProcent)} %. Materialer nedenfor er inkl. avance.
          </p>

          <ul className="spec-cards mt-6 gap-3">
            {harLinjer ? (
              resultat.specifikation.map((linje) => (
                <li key={linje.id} className="border-b border-line pb-3">
                  <p className="font-semibold">{linje.navn || "Fritekstlinje"}</p>
                  <p className="text-sm text-muted">
                    {antalTekst(linje.antal, linje.enhed)} · {tal.format(linje.timer)} t
                  </p>
                  {foringsvejTekst(linje) ? <p className="text-sm text-muted">{foringsvejTekst(linje)}</p> : null}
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
                Ingen opgaver endnu. Tilføj linjer til venstre for at danne specifikationen.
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
                resultat.specifikation.map((linje) => (
                  <tr key={linje.id} className="border-b border-line align-top">
                    <th scope="row" className="py-2 pr-2 font-semibold text-ink">
                      {linje.navn || "Fritekstlinje"}
                      {foringsvejTekst(linje) ? (
                        <span className="mt-0.5 block text-xs font-normal text-muted">{foringsvejTekst(linje)}</span>
                      ) : null}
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
                    Ingen opgaver endnu. Tilføj linjer til venstre for at danne specifikationen.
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
            <div className="flex justify-between gap-6 border-t border-line pt-2">
              <dt>I alt ekskl. moms</dt>
              <dd className="tabular-nums">{kroner.format(resultat.totalEksklMoms)}</dd>
            </div>
            <div className="flex justify-between gap-6">
              <dt>Moms ({momsProcent} %)</dt>
              <dd className="tabular-nums">{kroner.format(resultat.moms)}</dd>
            </div>
            <div className="flex justify-between gap-6 border-t border-ink pt-2 text-base font-semibold">
              <dt>I alt inkl. moms</dt>
              <dd className="tabular-nums">{kroner.format(resultat.totalInklMoms)}</dd>
            </div>
          </dl>

          <p className="mt-8 text-xs leading-relaxed text-muted">
            Priser i danske kroner. Arbejdslønnen er timer ganget med timeprisen og har ikke materialeavance.
            Tilbuddet er vejledende.
          </p>
        </article>
      </div>
    </section>
  )
}
