import { autoTilvalgFraRundgang, rundgangTjekliste } from "../data/elKatalog.js"

function grupperEfterKategori(punkter) {
  /** @type {Map<string, typeof rundgangTjekliste>} */
  const grupper = new Map()
  for (const punkt of punkter) {
    const liste = grupper.get(punkt.kategori) ?? []
    liste.push(punkt)
    grupper.set(punkt.kategori, liste)
  }
  return [...grupper.entries()]
}

export function RundgangTjekliste({ tilbud, onChange }) {
  const afkrydset = Array.isArray(tilbud.rundgangAfkrydset) ? tilbud.rundgangAfkrydset : []
  const noter = typeof tilbud.rundgangsNoter === "string" ? tilbud.rundgangsNoter : ""
  const autoTilvalg = autoTilvalgFraRundgang(afkrydset)
  const grupper = grupperEfterKategori(rundgangTjekliste)
  const totalPunkter = rundgangTjekliste.length
  const antalAfkrydset = afkrydset.filter((id) =>
    rundgangTjekliste.some((punkt) => punkt.id === id),
  ).length
  const manglerServicevogn = Boolean(autoTilvalg.inkluderServicevogn) && !tilbud.inkluderServicevogn
  const manglerSlutkontrol = Boolean(autoTilvalg.inkluderSlutkontrol) && !tilbud.inkluderSlutkontrol
  const harForslag = manglerServicevogn || manglerSlutkontrol

  function skiftPunkt(id, checked) {
    onChange((nu) => {
      const nuværende = Array.isArray(nu.rundgangAfkrydset) ? nu.rundgangAfkrydset : []
      const naeste = checked
        ? [...new Set([...nuværende, id])]
        : nuværende.filter((punktId) => punktId !== id)
      return { ...nu, rundgangAfkrydset: naeste }
    })
  }

  function anvendTilvalg() {
    onChange((nu) => ({
      ...nu,
      ...(manglerServicevogn ? { inkluderServicevogn: true } : {}),
      ...(manglerSlutkontrol ? { inkluderSlutkontrol: true } : {}),
    }))
  }

  function nulstilRundgang() {
    onChange((nu) => ({
      ...nu,
      rundgangAfkrydset: [],
      rundgangsNoter: "",
    }))
  }

  return (
    <aside
      aria-label="Rundgangs-tjekliste"
      className="no-print flex min-h-0 w-full flex-col border-b border-white/10 bg-bench-raised text-cream lg:border-b-0 lg:border-r"
    >
      <div className="shrink-0 border-b border-white/10 px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-[0.18em] text-copper uppercase">
              Besigtigelse
            </p>
            <h2 className="mt-1 font-serif text-2xl text-cream sm:text-3xl">Rundgang</h2>
          </div>
          <button
            type="button"
            className="shrink-0 rounded-md border border-white/20 px-2.5 py-1.5 text-xs font-semibold text-cream/80 hover:border-copper hover:text-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:cursor-default disabled:opacity-40"
            disabled={antalAfkrydset === 0 && !noter.trim()}
            onClick={nulstilRundgang}
          >
            Nulstil
          </button>
        </div>
        <p className="mt-2 text-sm text-cream/75">
          Afkryds på stedet. Punkter og noter kommer med i projektdokumentet, som du kan printe og
          tage med på opgaven. Tid, materialer og ca.-pris kommer fra linjerne til højre.
        </p>
        <p className="mt-2 text-xs text-cream/65" aria-live="polite">
          {antalAfkrydset} af {totalPunkter} punkter
        </p>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-bench"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={totalPunkter}
          aria-valuenow={antalAfkrydset}
          aria-label="Fremdrift på rundgang"
        >
          <div
            className="h-full rounded-full bg-copper transition-[width] duration-200"
            style={{
              width: `${totalPunkter === 0 ? 0 : (antalAfkrydset / totalPunkter) * 100}%`,
            }}
          />
        </div>

        {harForslag ? (
          <div className="mt-3 rounded-md border border-copper/35 bg-bench px-3 py-2">
            <p className="text-[11px] tracking-wide text-cream/60 uppercase">Forslag fra rundgang</p>
            <p className="mt-1 text-xs text-cream/80">
              {[
                manglerServicevogn ? "servicevogn/kørsel" : null,
                manglerSlutkontrol ? "lovpligtig slutkontrol" : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <button
              type="button"
              className="mt-2 w-full rounded-md bg-copper px-3 py-1.5 text-xs font-semibold text-cream hover:bg-copper/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
              onClick={anvendTilvalg}
            >
              Tilføj til opgaven
            </button>
          </div>
        ) : null}
      </div>

      <div className="panel-scroll min-h-0 flex-1 px-5 py-4 pb-10">
        <div className="grid gap-5">
          {grupper.map(([kategori, punkter]) => {
            const kategoriAfkrydset = punkter.filter((punkt) => afkrydset.includes(punkt.id)).length
            return (
              <section key={kategori} aria-labelledby={`rundgang-${kategori}`}>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 id={`rundgang-${kategori}`} className="text-sm font-semibold text-cream">
                    {kategori}
                  </h3>
                  <p className="shrink-0 text-xs text-cream/55">
                    {kategoriAfkrydset}/{punkter.length}
                  </p>
                </div>
                <ul className="mt-2 grid gap-2">
                  {punkter.map((punkt) => {
                    const checked = afkrydset.includes(punkt.id)
                    return (
                      <li key={punkt.id}>
                        <label
                          className={`flex cursor-pointer items-start gap-3 rounded-md px-3 py-2.5 text-sm ${
                            checked
                              ? "bg-cream/15 text-cream"
                              : "bg-bench/60 text-cream/85 hover:bg-cream/10"
                          }`}
                          htmlFor={`tjek-${punkt.id}`}
                        >
                          <input
                            id={`tjek-${punkt.id}`}
                            type="checkbox"
                            className="mt-1 accent-copper"
                            checked={checked}
                            onChange={(event) => skiftPunkt(punkt.id, event.target.checked)}
                          />
                          <span className="min-w-0 leading-snug">{punkt.tekst}</span>
                        </label>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </div>

        <label className="mt-6 block text-xs text-cream/70" htmlFor="rundgangs-noter">
          Interne besigtigelsesnoter
          <textarea
            id="rundgangs-noter"
            className="mt-1 min-h-28 w-full rounded-md bg-cream px-3 py-2 text-sm text-ink outline-none"
            lang="da"
            placeholder='F.eks. "Husk lang stige til opgang. Tavle i kælder bag låst dør."'
            value={noter}
            onChange={(event) =>
              onChange((nu) => ({
                ...nu,
                rundgangsNoter: event.target.value,
              }))
            }
          />
        </label>
      </div>
    </aside>
  )
}
