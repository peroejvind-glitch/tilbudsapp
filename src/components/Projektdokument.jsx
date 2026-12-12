import { useEffect, useRef, useState } from "react"
import { findBesvaerlighedsGrad, rundgangTjekliste } from "../data/elKatalog.js"
import { PakkelisteOversigt, PrisHovedtal, TidstillægOversigt } from "./OpgaveBygger.jsx"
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

const MAX_BILLEDER = 8
/** Rå filstørrelse før skalering — telefonfotos er ofte 3–12 MB. */
const MAX_RAA_BYTES = 20_000_000
const BILLEDE_ENDINGER = /\.(jpe?g|png|gif|webp|bmp|heic|heif)$/i

function nyId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return `img-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function erBilledeFil(fil) {
  if (fil?.type?.startsWith("image/")) return true
  return Boolean(fil?.name && BILLEDE_ENDINGER.test(fil.name))
}

function erHeicFil(fil) {
  const type = (fil?.type ?? "").toLowerCase()
  const navn = (fil?.name ?? "").toLowerCase()
  return type.includes("heic") || type.includes("heif") || /\.heic$|\.heif$/.test(navn)
}

function dokumentnummer(dato = new Date()) {
  const dele = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Copenhagen",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(dato)
  return `ARB-${dele.replaceAll("-", "")}`
}

function antalTekst(antal, enhed) {
  const vist = tal.format(antal)
  if (enhed === "time") return `${vist} ${antal === 1 ? "time" : "timer"}`
  return `${vist} ${enhed}`
}

function grupperAfkrydset(afkrydset) {
  const ids = new Set(Array.isArray(afkrydset) ? afkrydset : [])
  /** @type {Map<string, typeof rundgangTjekliste>} */
  const grupper = new Map()
  for (const punkt of rundgangTjekliste) {
    if (!ids.has(punkt.id)) continue
    const liste = grupper.get(punkt.kategori) ?? []
    liste.push(punkt)
    grupper.set(punkt.kategori, liste)
  }
  return [...grupper.entries()]
}

function laesBilledeSomDataUrl(fil) {
  return new Promise((resolve, reject) => {
    const laeser = new FileReader()
    laeser.onload = () => resolve(String(laeser.result ?? ""))
    laeser.onerror = () => reject(new Error("Kunne ikke læse billedet"))
    laeser.readAsDataURL(fil)
  })
}

/**
 * @returns {Promise<{ dataUrl: string } | { fejl: string }>}
 */
async function skalerBillede(dataUrl, maxSide = 1600) {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      if (!img.naturalWidth || !img.naturalHeight) {
        resolve({ fejl: "Billedet kunne ikke afkodes i browseren." })
        return
      }
      const stoerst = Math.max(img.naturalWidth, img.naturalHeight)
      const faktor = stoerst > maxSide ? maxSide / stoerst : 1
      const bredde = Math.max(1, Math.round(img.naturalWidth * faktor))
      const hoejde = Math.max(1, Math.round(img.naturalHeight * faktor))
      const canvas = document.createElement("canvas")
      canvas.width = bredde
      canvas.height = hoejde
      const ctx = canvas.getContext("2d")
      if (!ctx) {
        resolve({ dataUrl })
        return
      }
      ctx.drawImage(img, 0, 0, bredde, hoejde)
      resolve({ dataUrl: canvas.toDataURL("image/jpeg", 0.82) })
    }
    img.onerror = () =>
      resolve({
        fejl: "Billedformatet understøttes ikke (fx HEIC fra iPhone). Brug JPG eller PNG.",
      })
    img.src = dataUrl
  })
}

export function ProjektdokumentPanel({ tilbud, onChange }) {
  const inputRef = useRef(null)
  const [fejl, setFejl] = useState("")
  const [indlaeser, setIndlaeser] = useState(false)
  const billeder = Array.isArray(tilbud.projektBilleder) ? tilbud.projektBilleder : []

  async function tilfoejBilleder(fileList) {
    const filer = [...(fileList ?? [])].filter(erBilledeFil)
    if (filer.length === 0) {
      setFejl("Vælg et billede (JPG, PNG eller WebP).")
      return
    }

    setFejl("")
    const plads = MAX_BILLEDER - billeder.length
    if (plads <= 0) {
      setFejl(`Højst ${MAX_BILLEDER} billeder.`)
      return
    }

    const valgte = filer.slice(0, plads)
    /** @type {{ id: string, navn: string, dataUrl: string, caption: string }[]} */
    const nye = []
    /** @type {string[]} */
    const fejlBeskeder = []

    setIndlaeser(true)
    try {
      for (const fil of valgte) {
        if (erHeicFil(fil)) {
          fejlBeskeder.push(
            `"${fil.name}" er HEIC. Konvertér til JPG i Fotos, eller vælg "Mest kompatible" i kameraet.`,
          )
          continue
        }
        if (fil.size > MAX_RAA_BYTES) {
          fejlBeskeder.push(`"${fil.name}" er for stort (max ca. 20 MB).`)
          continue
        }
        try {
          const raa = await laesBilledeSomDataUrl(fil)
          const resultat = await skalerBillede(raa)
          if ("fejl" in resultat) {
            fejlBeskeder.push(`"${fil.name}": ${resultat.fejl}`)
            continue
          }
          nye.push({
            id: nyId(),
            navn: fil.name,
            dataUrl: resultat.dataUrl,
            caption: "",
          })
        } catch (error) {
          fejlBeskeder.push(
            `"${fil.name}" kunne ikke indlæses${error instanceof Error ? `: ${error.message}` : "."}`,
          )
        }
      }

      if (nye.length > 0) {
        onChange((nu) => ({
          ...nu,
          projektBilleder: [
            ...(Array.isArray(nu.projektBilleder) ? nu.projektBilleder : []),
            ...nye,
          ],
        }))
      }
      if (fejlBeskeder.length > 0) {
        setFejl(fejlBeskeder.join(" "))
      }
    } finally {
      setIndlaeser(false)
    }
  }

  function fjernBillede(id) {
    onChange((nu) => ({
      ...nu,
      projektBilleder: (Array.isArray(nu.projektBilleder) ? nu.projektBilleder : []).filter(
        (billede) => billede.id !== id,
      ),
    }))
  }

  function opdaterCaption(id, caption) {
    onChange((nu) => ({
      ...nu,
      projektBilleder: (Array.isArray(nu.projektBilleder) ? nu.projektBilleder : []).map((billede) =>
        billede.id === id ? { ...billede, caption } : billede,
      ),
    }))
  }

  return (
    <aside
      aria-label="Projektdokument-styring"
      className="no-print flex min-h-0 w-full flex-col border-r border-slate-200 bg-white text-slate-900"
    >
      <div className="panel-scroll min-h-0 flex-1 px-5 py-6">
        <header className="mb-6">
          <p className="text-xs font-semibold tracking-[0.16em] text-amber-600 uppercase">
            Arbejdsdokument
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
            Projektdokument
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Samler rundgang, omfang, materialer, ca. tid/pris og fotos til et printbart ark, du kan
            tage med på opgaven.
          </p>
        </header>

        <button
          type="button"
          className="w-full rounded-xl bg-amber-500 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          onClick={() => window.print()}
        >
          Udskriv / gem som PDF
        </button>

        <section
          className="mt-5 rounded-xl border border-slate-200 bg-slate-50/80 p-4 shadow-sm"
          aria-labelledby="dok-kunde-titel"
        >
          <h2 id="dok-kunde-titel" className="text-sm font-semibold text-slate-900">
            Kunde på dokumentet
          </h2>
          <div className="mt-3 grid gap-3">
            <label className="block text-xs font-medium text-slate-500" htmlFor="kundenavn-dok">
              Kundenavn
              <input
                id="kundenavn-dok"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                value={tilbud.kundenavn}
                placeholder="Valgfrit"
                onChange={(event) =>
                  onChange((nu) => ({ ...nu, kundenavn: event.target.value }))
                }
              />
            </label>
            <label className="block text-xs font-medium text-slate-500" htmlFor="adresse-dok">
              Opgaveadresse
              <input
                id="adresse-dok"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                value={tilbud.adresse}
                placeholder="Valgfrit"
                onChange={(event) =>
                  onChange((nu) => ({ ...nu, adresse: event.target.value }))
                }
              />
            </label>
          </div>
        </section>

        <section
          className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          aria-labelledby="fotos-titel"
        >
          <h2 id="fotos-titel" className="text-sm font-semibold text-slate-900">
            Fotos til dokumentet
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Tavle, føringsveje, adgangsforhold m.m. JPG/PNG/WebP — max {MAX_BILLEDER} billeder.
            Store telefonfotos skaleres automatisk.
          </p>
          <input
            ref={inputRef}
            id="projekt-billeder"
            type="file"
            accept="image/*,.jpg,.jpeg,.png,.webp,.gif"
            multiple
            className="sr-only"
            onChange={(event) => {
              void tilfoejBilleder(event.target.files)
              event.target.value = ""
            }}
          />
          <button
            type="button"
            className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800 hover:border-amber-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-wait disabled:opacity-60"
            disabled={indlaeser}
            onClick={() => inputRef.current?.click()}
          >
            {indlaeser ? "Indlæser billeder…" : "Tilføj billeder"}
          </button>
          {fejl ? (
            <p
              className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
              role="alert"
            >
              {fejl}
            </p>
          ) : null}

          {billeder.length > 0 ? (
            <ul className="mt-3 grid gap-3">
              {billeder.map((billede) => (
                <li key={billede.id} className="rounded-xl border border-slate-200 bg-slate-50 p-2">
                  <img
                    src={billede.dataUrl}
                    alt={billede.caption || billede.navn}
                    className="h-28 w-full rounded-lg object-cover"
                  />
                  <label
                    className="mt-2 block text-xs font-medium text-slate-500"
                    htmlFor={`cap-${billede.id}`}
                  >
                    Billedtekst
                    <input
                      id={`cap-${billede.id}`}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                      value={billede.caption}
                      placeholder={billede.navn}
                      onChange={(event) => opdaterCaption(billede.id, event.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    className="mt-2 text-xs font-semibold text-amber-700 hover:text-slate-900"
                    onClick={() => fjernBillede(billede.id)}
                  >
                    Fjern
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-500">Ingen fotos endnu.</p>
          )}
        </section>
      </div>
    </aside>
  )
}

export function ProjektdokumentVisning({ tilbud, onChange }) {
  const [stempel] = useState(() => new Date())
  const resultat = beregnTilbud(tilbud)
  const nummer = dokumentnummer(stempel)
  const kundenavn = (tilbud.kundenavn ?? "").trim()
  const adresse = (tilbud.adresse ?? "").trim()
  const noter = (tilbud.rundgangsNoter ?? "").trim()
  const besvaerlighed = findBesvaerlighedsGrad(tilbud.besvaerlighedsGradId ?? "standard")
  const rundgangGrupper = grupperAfkrydset(tilbud.rundgangAfkrydset)
  const materialer = Array.isArray(resultat.indkoebsListe) ? resultat.indkoebsListe : []
  const samletIndkoeb =
    typeof resultat.samletMaterialeKostpris === "number"
      ? resultat.samletMaterialeKostpris
      : resultat.materialeKostpris
  const billeder = Array.isArray(tilbud.projektBilleder) ? tilbud.projektBilleder : []
  const linjer = resultat.specifikation.filter((linje) => !linje.tilvalg)
  const tilvalg = resultat.specifikation.filter((linje) => linje.tilvalg)
  const harTillaeg =
    (resultat.rundgangTillaegDetaljer?.length ?? 0) > 0 ||
    resultat.besvaerlighedsProcent !== 0 ||
    resultat.manueltTidstillægProcent > 0

  useEffect(() => {
    const forrige = document.title
    document.title = kundenavn ? `Projektdokument ${nummer} – ${kundenavn}` : `Projektdokument ${nummer}`
    return () => {
      document.title = forrige
    }
  }, [kundenavn, nummer])

  return (
    <section
      aria-label="Projektdokument"
      className="quote-panel panel-scroll min-h-0 min-w-0 bg-slate-100"
    >
      <div className="no-print sticky top-0 z-10 flex justify-end border-b border-slate-200 bg-slate-100/95 px-4 py-3 backdrop-blur sm:px-8">
        <button
          type="button"
          className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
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
              Internt arbejdsdokument
            </p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
                Projektdokument
              </h2>
              <p className="text-right text-sm text-slate-500">
                <span className="font-medium tabular-nums text-slate-900">{nummer}</span>
                <span className="mt-1 block">{datoTekst.format(stempel)}</span>
              </p>
            </div>
          </header>

          <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-500">Kunde</dt>
              <dd className="text-slate-900">{kundenavn || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Adresse</dt>
              <dd className="text-slate-900">{adresse || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Besværlighed</dt>
              <dd>
                <span className="inline-flex rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  {besvaerlighed.navn} · ×{besvaerlighed.faktor.toLocaleString("da-DK")}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Formål</dt>
              <dd className="text-slate-900">Printes og tages med på opgaven</dd>
            </div>
          </dl>

          <section className="mt-8" aria-labelledby="dok-overblik">
            <h3 id="dok-overblik" className="text-xl font-semibold tracking-tight text-slate-900">
              Overblik
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  Ca. tid
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                  {tal.format(resultat.samledeTimer)} t
                </p>
                <p className="text-sm text-slate-500 tabular-nums">
                  ca. {tal.format(resultat.estimeretArbejdsdage)} arbejdsdage
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  Materialer (indkøb)
                </p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                  {kroner.format(resultat.materialeKostpris)}
                </p>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-3">
                <PrisHovedtal resultat={resultat} />
              </div>
            </div>
            {harTillaeg ? (
              <div className="mt-4 break-inside-avoid">
                <TidstillægOversigt resultat={resultat} />
              </div>
            ) : null}
          </section>

          <section className="mt-8" aria-labelledby="dok-omfang">
            <h3 id="dok-omfang" className="text-xl font-semibold tracking-tight text-slate-900">
              Omfang — hvad skal laves
            </h3>
            {linjer.length > 0 || tilvalg.length > 0 ? (
              <ul className="mt-3 grid gap-3">
                {[...linjer, ...tilvalg].map((linje) => (
                  <li key={linje.id} className="border-b border-slate-200 pb-3">
                    <p className="font-semibold text-slate-900">
                      {linje.navn || "Fritekstlinje"}
                      {linje.monteringsMetodeNavn ? ` (${linje.monteringsMetodeNavn})` : ""}
                    </p>
                    <p className="mt-1 text-sm text-slate-500 tabular-nums">
                      {antalTekst(linje.antal, linje.enhed)} · {tal.format(linje.timer)} t
                      {linje.beskrivelse ? ` · ${linje.beskrivelse}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                Ingen opgavelinjer endnu. Tilføj dem i projekteringsfasen.
              </p>
            )}
          </section>

          <section className="mt-8" aria-labelledby="dok-materialer">
            <h3 id="dok-materialer" className="text-xl font-semibold tracking-tight text-slate-900">
              Materialer til bestilling
            </h3>
            {materialer.length > 0 ? (
              <table className="mt-3 w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-slate-900 text-[11px] tracking-wide text-slate-500 uppercase">
                    <th className="py-2 pr-2 font-semibold">Vare</th>
                    <th className="py-2 pr-2 font-semibold">Antal</th>
                    <th className="py-2 pr-2 text-right font-semibold">Kostpris/enh.</th>
                    <th className="py-2 text-right font-semibold">Kostpris i alt</th>
                  </tr>
                </thead>
                <tbody>
                  {materialer.map((post) => (
                    <tr
                      key={`${post.type}-${post.navn}-${post.enhed}-${post.kostprisPrEnhed}`}
                      className="border-b border-slate-200"
                    >
                      <td className="py-2 pr-2 font-semibold text-slate-900">
                        {post.navn}
                        {post.type === "montering" ? (
                          <span className="mt-0.5 block text-[11px] font-medium text-slate-500">
                            Monteringsmateriale
                          </span>
                        ) : null}
                      </td>
                      <td className="py-2 pr-2 tabular-nums">
                        {antalTekst(post.antal, post.enhed)}
                      </td>
                      <td className="py-2 pr-2 text-right tabular-nums">
                        {kroner.format(post.kostprisPrEnhed)}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {kroner.format(post.samletKostpris)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-900">
                    <td className="py-3 pr-2 font-semibold text-slate-900" colSpan={3}>
                      Total indkøb (ekskl. moms)
                    </td>
                    <td className="py-3 text-right font-semibold tabular-nums text-slate-900">
                      {kroner.format(samletIndkoeb)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            ) : (
              <p className="mt-3 text-sm text-slate-500">Ingen materialer at bestille endnu.</p>
            )}
          </section>

          {resultat.pakkeliste?.punkter?.length > 0 ? (
            <div className="mt-8">
              <PakkelisteOversigt resultat={resultat} tilbud={tilbud} onChange={onChange} />
            </div>
          ) : null}

          <section className="mt-8" aria-labelledby="dok-rundgang">
            <h3 id="dok-rundgang" className="text-xl font-semibold tracking-tight text-slate-900">
              Rundgang — afkrydset på stedet
            </h3>
            {rundgangGrupper.length > 0 ? (
              <div className="mt-3 grid gap-4">
                {rundgangGrupper.map(([kategori, punkter]) => (
                  <div key={kategori}>
                    <p className="text-sm font-semibold text-slate-900">{kategori}</p>
                    <ul className="mt-1 grid gap-1 text-sm text-slate-600">
                      {punkter.map((punkt) => (
                        <li key={punkt.id}>• {punkt.tekst}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">Ingen punkter afkrydset i rundgangen.</p>
            )}
            {noter ? (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Besigtigelsesnoter
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-900">{noter}</p>
              </div>
            ) : null}
          </section>

          {billeder.length > 0 ? (
            <section className="mt-8" aria-labelledby="dok-fotos">
              <h3 id="dok-fotos" className="text-xl font-semibold tracking-tight text-slate-900">
                Fotos
              </h3>
              <ul className="mt-3 grid gap-4 sm:grid-cols-2">
                {billeder.map((billede) => (
                  <li key={billede.id} className="break-inside-avoid">
                    <img
                      src={billede.dataUrl}
                      alt={billede.caption || billede.navn}
                      className="w-full rounded-xl border border-slate-200 object-cover"
                    />
                    <p className="mt-1 text-sm text-slate-500">
                      {billede.caption || billede.navn}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <footer className="mt-8 break-inside-avoid border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500">
            <p>
              Internt dokument. Bruges til planlægning, materialebestilling og ca.-pris/tid til
              kunden. Kundetilbuddet udskrives separat i salgsfasen. Priser er vejledende og baseret
              på aktuelle satser, besværlighed og rundgangstillæg.
            </p>
          </footer>
        </article>
      </div>
    </section>
  )
}
