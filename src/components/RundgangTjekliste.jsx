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
  const manueltProcent = tilbud.manueltTidstillægProcent ?? ""
  const manueltNote =
    typeof tilbud.manueltTidstillægNote === "string" ? tilbud.manueltTidstillægNote : ""
  const autoTilvalg = autoTilvalgFraRundgang(afkrydset)
  const grupper = grupperEfterKategori(rundgangTjekliste)
  const totalPunkter = rundgangTjekliste.length
  const antalAfkrydset = afkrydset.filter((id) =>
    rundgangTjekliste.some((punkt) => punkt.id === id),
  ).length
  const manglerServicevogn = Boolean(autoTilvalg.inkluderServicevogn) && !tilbud.inkluderServicevogn
  const manglerSlutkontrol = Boolean(autoTilvalg.inkluderSlutkontrol) && !tilbud.inkluderSlutkontrol
  const harForslag = manglerServicevogn || manglerSlutkontrol
  const harData =
    antalAfkrydset > 0 ||
    Boolean(noter.trim()) ||
    Boolean(String(manueltProcent).trim()) ||
    Boolean(manueltNote.trim())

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
      manueltTidstillægProcent: 0,
      manueltTidstillægNote: "",
    }))
  }

  return (
    <aside
      aria-label="Rundgangs-tjekliste"
      className="no-print flex min-h-0 w-full flex-col border-b border-slate-200 bg-white text-slate-900 lg:border-r lg:border-b-0"
    >
      <div className="shrink-0 border-b border-slate-200 px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-[0.16em] text-amber-600 uppercase">
              Besigtigelse
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Rundgang
            </h2>
          </div>
          <button
            type="button"
            className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:border-amber-400 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-default disabled:opacity-40"
            disabled={!harData}
            onClick={nulstilRundgang}
          >
            Nulstil
          </button>
        </div>
        <p className="mt-2 text-sm text-slate-500">
          Afkryds på stedet. Fordyrende punkter giver procenttillæg på arbejdstid (med anti-overlap
          og loft). Punkter og noter kommer med i projektdokumentet.
        </p>
        <p className="mt-2 text-xs font-medium text-slate-500 tabular-nums" aria-live="polite">
          {antalAfkrydset} af {totalPunkter} punkter
        </p>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={totalPunkter}
          aria-valuenow={antalAfkrydset}
          aria-label="Fremdrift på rundgang"
        >
          <div
            className="h-full rounded-full bg-amber-500 transition-[width] duration-200"
            style={{
              width: `${totalPunkter === 0 ? 0 : (antalAfkrydset / totalPunkter) * 100}%`,
            }}
          />
        </div>

        {harForslag ? (
          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
            <p className="text-[11px] font-semibold tracking-wide text-amber-800 uppercase">
              Forslag fra rundgang
            </p>
            <p className="mt-1 text-xs text-amber-900/80">
              {[
                manglerServicevogn ? "servicevogn/kørsel" : null,
                manglerSlutkontrol ? "lovpligtig slutkontrol" : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <button
              type="button"
              className="mt-2 w-full rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
              onClick={anvendTilvalg}
            >
              Tilføj til opgaven
            </button>
          </div>
        ) : null}
      </div>

      <div className="panel-scroll min-h-0 flex-1 bg-slate-50/60 px-5 py-4 pb-10">
        <div className="grid gap-4">
          {grupper.map(([kategori, punkter]) => {
            const kategoriAfkrydset = punkter.filter((punkt) => afkrydset.includes(punkt.id)).length
            return (
              <section
                key={kategori}
                aria-labelledby={`rundgang-${kategori}`}
                className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h3
                    id={`rundgang-${kategori}`}
                    className="text-sm font-semibold text-slate-900"
                  >
                    {kategori}
                  </h3>
                  <p className="shrink-0 text-xs font-medium text-slate-400 tabular-nums">
                    {kategoriAfkrydset}/{punkter.length}
                  </p>
                </div>
                <ul className="mt-2 grid gap-1.5">
                  {punkter.map((punkt) => {
                    const checked = afkrydset.includes(punkt.id)
                    const harProcent = typeof punkt.tidsTillaegProcent === "number"
                    const harFast = typeof punkt.fastTillaegPris === "number"
                    return (
                      <li key={punkt.id}>
                        <label
                          className={`flex cursor-pointer items-start gap-3 rounded-lg px-2.5 py-2 text-sm ${
                            checked
                              ? "bg-slate-900 text-white"
                              : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                          }`}
                          htmlFor={`tjek-${punkt.id}`}
                        >
                          <input
                            id={`tjek-${punkt.id}`}
                            type="checkbox"
                            className="mt-1 accent-amber-500"
                            checked={checked}
                            onChange={(event) => skiftPunkt(punkt.id, event.target.checked)}
                          />
                          <span className="min-w-0 leading-snug">
                            <span className="block">{punkt.tekst}</span>
                            {harProcent || harFast ? (
                              <span
                                className={`mt-0.5 block text-xs ${
                                  checked ? "text-amber-300" : "text-amber-700"
                                }`}
                              >
                                {harProcent
                                  ? `+${punkt.tidsTillaegProcent} % tid`
                                  : `+${punkt.fastTillaegPris} kr.`}
                                {punkt.tillaegForklaring ? ` · ${punkt.tillaegForklaring}` : ""}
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

        <section
          className="mt-5 rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
          aria-labelledby="manuelt-tillaeg-titel"
        >
          <h3 id="manuelt-tillaeg-titel" className="text-sm font-semibold text-slate-900">
            Manuelt ekstra tidstillæg
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Lægges oven i automatiske rundgangstillæg (efter loft). Påvirker ikke rene timelinjer.
          </p>
          <label className="mt-3 block text-xs font-medium text-slate-500" htmlFor="manuelt-procent">
            Ekstra tidstillæg (%)
            <span className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900">
              <input
                id="manuelt-procent"
                className="w-full bg-transparent text-sm tabular-nums outline-none"
                inputMode="decimal"
                autoComplete="off"
                value={manueltProcent}
                onChange={(event) =>
                  onChange((nu) => ({
                    ...nu,
                    manueltTidstillægProcent: event.target.value,
                  }))
                }
              />
              <span className="shrink-0 text-xs text-slate-400">%</span>
            </span>
          </label>
          <label className="mt-3 block text-xs font-medium text-slate-500" htmlFor="manuelt-note">
            Note til tillæg
            <input
              id="manuelt-note"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
              lang="da"
              placeholder='F.eks. "5. sal uden elevator"'
              value={manueltNote}
              onChange={(event) =>
                onChange((nu) => ({
                  ...nu,
                  manueltTidstillægNote: event.target.value,
                }))
              }
            />
          </label>
        </section>

        <label
          className="mt-4 block rounded-xl border border-slate-200 bg-white p-3 text-xs font-medium text-slate-500 shadow-sm"
          htmlFor="rundgangs-noter"
        >
          Interne besigtigelsesnoter
          <textarea
            id="rundgangs-noter"
            className="mt-1 min-h-28 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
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
