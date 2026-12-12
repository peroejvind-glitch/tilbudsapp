import {
  anbefalBesvaerlighedFraRundgang,
  autoTilvalgFraRundgang,
  rundgangTjekliste,
} from "../data/elKatalog.js"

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
  const anbefalet = anbefalBesvaerlighedFraRundgang(afkrydset)
  const autoTilvalg = autoTilvalgFraRundgang(afkrydset)
  const grupper = grupperEfterKategori(rundgangTjekliste)
  const totalPunkter = rundgangTjekliste.length
  const antalAfkrydset = afkrydset.filter((id) =>
    rundgangTjekliste.some((punkt) => punkt.id === id),
  ).length
  const erOverfoert =
    tilbud.besvaerlighedsGradId === anbefalet.id &&
    (!autoTilvalg.inkluderServicevogn || Boolean(tilbud.inkluderServicevogn)) &&
    (!autoTilvalg.inkluderSlutkontrol || Boolean(tilbud.inkluderSlutkontrol))

  function skiftPunkt(id, checked) {
    onChange((nu) => {
      const nuværende = Array.isArray(nu.rundgangAfkrydset) ? nu.rundgangAfkrydset : []
      const naeste = checked
        ? [...new Set([...nuværende, id])]
        : nuværende.filter((punktId) => punktId !== id)
      return { ...nu, rundgangAfkrydset: naeste }
    })
  }

  function overfoerAnbefaling() {
    onChange((nu) => ({
      ...nu,
      besvaerlighedsGradId: anbefalet.id,
      ...(autoTilvalg.inkluderServicevogn ? { inkluderServicevogn: true } : {}),
      ...(autoTilvalg.inkluderSlutkontrol ? { inkluderSlutkontrol: true } : {}),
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
      className="no-print flex h-auto min-h-0 flex-col border-b border-white/10 bg-bench-raised text-cream lg:h-full lg:border-b-0 lg:border-r"
    >
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6 pb-10">
        <header className="mb-5">
          <p className="text-xs font-semibold tracking-[0.18em] text-copper uppercase">
            Besigtigelse
          </p>
          <h2 className="mt-1 font-serif text-3xl text-cream">Rundgang</h2>
          <p className="mt-2 text-sm text-cream/75">
            Grundig afkrydsning til nyt projekt. Brug listen som basis for omfang, risici og
            tilbud.
          </p>
          <p className="mt-3 text-xs text-cream/65" aria-live="polite">
            {antalAfkrydset} af {totalPunkter} punkter afkrydset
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
        </header>

        <div className="sticky top-0 z-10 -mx-1 mb-5 rounded-lg border border-copper/40 bg-bench/95 px-4 py-3 backdrop-blur">
          <p className="text-xs tracking-wide text-cream/65 uppercase">Anbefalet besværlighed</p>
          <p className="mt-1 font-serif text-2xl text-cream">{anbefalet.navn}</p>
          <p className="mt-1 text-xs text-cream/65">
            Faktor {anbefalet.faktor.toLocaleString("da-DK")}
          </p>
          {(autoTilvalg.inkluderServicevogn || autoTilvalg.inkluderSlutkontrol) && (
            <ul className="mt-2 grid gap-1 text-xs text-cream/80">
              {autoTilvalg.inkluderServicevogn ? <li>Foreslår servicevogn/kørsel</li> : null}
              {autoTilvalg.inkluderSlutkontrol ? <li>Foreslår lovpligtig slutkontrol</li> : null}
            </ul>
          )}
          <div className="mt-3 grid gap-2">
            <button
              type="button"
              className="w-full rounded-md bg-copper px-3 py-2 text-sm font-semibold text-cream hover:bg-copper/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:cursor-default disabled:opacity-60"
              disabled={erOverfoert && afkrydset.length === 0}
              onClick={overfoerAnbefaling}
            >
              {erOverfoert ? "Anbefaling er overført" : "Overfør anbefaling til beregner"}
            </button>
            <button
              type="button"
              className="w-full rounded-md border border-white/20 px-3 py-2 text-xs font-semibold text-cream/80 hover:border-copper hover:text-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:cursor-default disabled:opacity-40"
              disabled={antalAfkrydset === 0 && !noter.trim()}
              onClick={nulstilRundgang}
            >
              Nulstil rundgang (nyt projekt)
            </button>
          </div>
        </div>

        <div className="grid gap-6">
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
                          <span className="min-w-0">
                            <span className="block leading-snug">{punkt.tekst}</span>
                            {punkt.foreslaaetBesvaerlighed || punkt.autoTilvalg ? (
                              <span className="mt-1 block text-xs text-cream/55">
                                {punkt.foreslaaetBesvaerlighed
                                  ? "Påvirker besværlighed"
                                  : "Foreslår tilvalg"}
                              </span>
                            ) : null}
                          </span>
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
