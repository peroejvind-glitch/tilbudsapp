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

  return (
    <aside
      aria-label="Rundgangs-tjekliste"
      className="no-print flex flex-col border-b border-white/10 bg-bench-raised text-cream lg:border-b-0 lg:border-r"
    >
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6">
        <header className="mb-5">
          <p className="text-xs font-semibold tracking-[0.18em] text-copper uppercase">Besigtigelse</p>
          <h2 className="mt-1 font-serif text-3xl text-cream">Rundgang</h2>
          <p className="mt-2 text-sm text-cream/75">
            Kryds af under besigtigelse i lejligheden. Anbefalingen kan overføres til beregneren.
          </p>
        </header>

        <div className="rounded-lg border border-copper/40 bg-bench px-4 py-3">
          <p className="text-xs tracking-wide text-cream/65 uppercase">Anbefalet besværlighed</p>
          <p className="mt-1 font-serif text-2xl text-cream">{anbefalet.navn}</p>
          <p className="mt-1 text-xs text-cream/65">Faktor {anbefalet.faktor.toLocaleString("da-DK")}</p>
          {(autoTilvalg.inkluderServicevogn || autoTilvalg.inkluderSlutkontrol) && (
            <ul className="mt-2 grid gap-1 text-xs text-cream/80">
              {autoTilvalg.inkluderServicevogn ? <li>Foreslår servicevogn/kørsel</li> : null}
              {autoTilvalg.inkluderSlutkontrol ? <li>Foreslår lovpligtig slutkontrol</li> : null}
            </ul>
          )}
          <button
            type="button"
            className="mt-3 w-full rounded-md bg-copper px-3 py-2 text-sm font-semibold text-cream hover:bg-copper/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:cursor-default disabled:opacity-60"
            disabled={erOverfoert && afkrydset.length === 0}
            onClick={overfoerAnbefaling}
          >
            {erOverfoert ? "Anbefaling er overført" : "Overfør anbefaling til beregner"}
          </button>
        </div>

        <div className="mt-6 grid gap-5">
          {grupper.map(([kategori, punkter]) => (
            <section key={kategori} aria-labelledby={`rundgang-${kategori}`}>
              <h3 id={`rundgang-${kategori}`} className="text-sm font-semibold text-cream">
                {kategori}
              </h3>
              <ul className="mt-2 grid gap-2">
                {punkter.map((punkt) => {
                  const checked = afkrydset.includes(punkt.id)
                  return (
                    <li key={punkt.id}>
                      <label
                        className={`flex cursor-pointer items-start gap-3 rounded-md px-3 py-2.5 text-sm ${
                          checked ? "bg-cream/15 text-cream" : "bg-bench/60 text-cream/85 hover:bg-cream/10"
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
                          {punkt.foreslaaetBesvaerlighed ? (
                            <span className="mt-1 block text-xs text-cream/55">
                              Peger på højere besværlighed
                            </span>
                          ) : null}
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>

        <label className="mt-6 block text-xs text-cream/70" htmlFor="rundgangs-noter">
          Interne besigtigelsesnoter
          <textarea
            id="rundgangs-noter"
            className="mt-1 min-h-24 w-full rounded-md bg-cream px-3 py-2 text-sm text-ink outline-none"
            lang="da"
            placeholder='F.eks. "Husk lang stige til opgang"'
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
