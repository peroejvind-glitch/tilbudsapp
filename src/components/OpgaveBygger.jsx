import { useEffect } from "react"
import {
  besvaerlighedsGrader,
  elKatalog,
  monteringsMetoderForKategori,
  standardMonteringsMetodeId,
} from "../data/elKatalog.js"
import { beregnTilbud } from "../utils/beregnTilbud.js"

const STANDARD_TIMEPRIS = 695

const kroner = new Intl.NumberFormat("da-DK", {
  style: "currency",
  currency: "DKK",
})

const tal = new Intl.NumberFormat("da-DK", {
  maximumFractionDigits: 2,
})

const enheder = [
  { value: "stk", label: "stk" },
  { value: "m", label: "m" },
  { value: "time", label: "time" },
]

const felt =
  "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"

export function OpgaveBygger({ tilbud, onChange }) {
  useEffect(() => {
    onChange((nu) => {
      const naeste = { ...nu }
      let aendret = false

      if (Number(nu.timepris) === 550 || nu.timepris === "" || nu.timepris == null) {
        naeste.timepris = STANDARD_TIMEPRIS
        aendret = true
      }
      if (nu.besvaerlighedsGradId == null) {
        naeste.besvaerlighedsGradId = "standard"
        aendret = true
      }
      if (nu.inkluderServicevogn == null) {
        naeste.inkluderServicevogn = false
        aendret = true
      }
      if (nu.inkluderSlutkontrol == null) {
        naeste.inkluderSlutkontrol = false
        aendret = true
      }
      if (nu.rabatProcent == null) {
        naeste.rabatProcent = 0
        aendret = true
      }
      if (nu.visCaPris == null) {
        naeste.visCaPris = false
        aendret = true
      }
      if (nu.rundgangAfkrydset == null) {
        naeste.rundgangAfkrydset = []
        aendret = true
      }
      if (nu.rundgangsNoter == null) {
        naeste.rundgangsNoter = ""
        aendret = true
      }
      if (nu.projektBilleder == null) {
        naeste.projektBilleder = []
        aendret = true
      }

      return aendret ? naeste : nu
    })
  }, [onChange])

  const resultat = beregnTilbud(tilbud)
  const besvaerlighedsGradId = tilbud.besvaerlighedsGradId ?? "standard"
  const inkluderServicevogn = Boolean(tilbud.inkluderServicevogn)
  const inkluderSlutkontrol = Boolean(tilbud.inkluderSlutkontrol)
  const aktivGrad = besvaerlighedsGrader.find((grad) => grad.id === besvaerlighedsGradId)

  function saetFelt(feltNavn, vaerdi) {
    onChange((nu) => ({ ...nu, [feltNavn]: vaerdi }))
  }

  function tilfoejFraKatalog(post) {
    const monteringsMetodeId = standardMonteringsMetodeId(post.kategori)
    onChange((nu) => ({
      ...nu,
      linjer: [
        ...nu.linjer,
        {
          id: crypto.randomUUID(),
          katalogId: post.id,
          navn: post.navn,
          enhed: post.enhed,
          antal: 1,
          materialepris: post.materialepris,
          timer: post.timer,
          kategori: post.kategori,
          monteringsMetodeId,
          fritekst: false,
        },
      ],
    }))
  }

  function tilfoejFritekst() {
    onChange((nu) => ({
      ...nu,
      linjer: [
        ...nu.linjer,
        {
          id: crypto.randomUUID(),
          katalogId: null,
          navn: "",
          enhed: "stk",
          antal: 1,
          materialepris: 0,
          timer: 0,
          kategori: "generel",
          monteringsMetodeId: null,
          fritekst: true,
        },
      ],
    }))
  }

  function opdaterLinje(id, del) {
    onChange((nu) => ({
      ...nu,
      linjer: nu.linjer.map((linje) => (linje.id === id ? { ...linje, ...del } : linje)),
    }))
  }

  function fjernLinje(id) {
    onChange((nu) => ({
      ...nu,
      linjer: nu.linjer.filter((linje) => linje.id !== id),
    }))
  }

  return (
    <aside
      aria-label="Opgavebygger"
      className="no-print flex min-h-0 w-full flex-col bg-slate-50 text-slate-900"
    >
      <div className="panel-scroll min-h-0 flex-1 px-5 py-6 pb-8">
        <header className="mb-6">
          <p className="text-xs font-semibold tracking-[0.16em] text-amber-600 uppercase">
            Eltilbud
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
            Byg opgaven
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Tilføj linjer for at få overblik over tid, materialer og ca.-pris øverst. Rundgangen til
            venstre er kun dit interne besigtigelsesgrundlag.
          </p>
        </header>

        <section
          aria-labelledby="satser-titel"
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <h2 id="satser-titel" className="text-sm font-semibold text-slate-900">
            Satser &amp; forhold
          </h2>
          <label className="mt-3 block text-xs font-medium text-slate-500" htmlFor="timepris">
            Timepris
            <span className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900">
              <input
                id="timepris"
                className="w-full bg-transparent text-sm tabular-nums outline-none"
                inputMode="decimal"
                autoComplete="off"
                value={tilbud.timepris}
                onChange={(event) => saetFelt("timepris", event.target.value)}
              />
              <span className="shrink-0 text-xs text-slate-400">kr/t</span>
            </span>
          </label>
          <label className="mt-3 block text-xs font-medium text-slate-500" htmlFor="besvaerlighed">
            Besværlighed (tidsfaktor)
            <select
              id="besvaerlighed"
              className={felt}
              value={besvaerlighedsGradId}
              onChange={(event) => saetFelt("besvaerlighedsGradId", event.target.value)}
            >
              {besvaerlighedsGrader.map((grad) => (
                <option key={grad.id} value={grad.id}>
                  {grad.navn} (×{grad.faktor.toLocaleString("da-DK")})
                </option>
              ))}
            </select>
          </label>
          {aktivGrad ? (
            <span className="mt-2 inline-flex rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
              {aktivGrad.navn} · ×{aktivGrad.faktor.toLocaleString("da-DK")}
            </span>
          ) : null}
          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Besværlighed ganger arbejdstiden og påvirker dermed ca.-prisen. Rabat til kunden sættes
            separat i salgsfasen.
          </p>
          <div className="mt-3 grid gap-2">
            <label className="flex items-start gap-2 text-xs text-slate-700" htmlFor="servicevogn">
              <input
                id="servicevogn"
                type="checkbox"
                className="mt-0.5 accent-amber-500"
                checked={inkluderServicevogn}
                onChange={(event) => saetFelt("inkluderServicevogn", event.target.checked)}
              />
              <span>Inkluder servicevogn/kørsel (395 kr. ekskl. moms)</span>
            </label>
            <label className="flex items-start gap-2 text-xs text-slate-700" htmlFor="slutkontrol">
              <input
                id="slutkontrol"
                type="checkbox"
                className="mt-0.5 accent-amber-500"
                checked={inkluderSlutkontrol}
                onChange={(event) => saetFelt("inkluderSlutkontrol", event.target.checked)}
              />
              <span>Inkluder lovpligtig slutkontrol</span>
            </label>
          </div>
        </section>

        <section className="mt-5" aria-labelledby="katalog-titel">
          <h2 id="katalog-titel" className="text-sm font-semibold text-slate-900">
            Katalog
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Kostpris ekskl. moms. Avancen regnes med på tilbuddet.
          </p>
          <ul className="mt-3 grid gap-2">
            {elKatalog.map((post) => (
              <li key={post.id}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left shadow-sm hover:border-amber-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
                  onClick={() => tilfoejFraKatalog(post)}
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-900">{post.navn}</span>
                    <span className="mt-0.5 block text-xs text-slate-500 tabular-nums">
                      {post.beskrivelse}. {kroner.format(post.materialepris)} ·{" "}
                      {tal.format(post.timer)} t pr. {post.enhed}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-md bg-amber-500 px-2.5 py-1 text-xs font-semibold text-slate-950">
                    Tilføj
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-6" aria-labelledby="linjer-titel">
          <div className="flex items-center justify-between gap-3">
            <h2 id="linjer-titel" className="text-sm font-semibold text-slate-900">
              Linjer
            </h2>
            <button
              type="button"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-amber-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
              onClick={tilfoejFritekst}
            >
              Tilføj fritekstlinje
            </button>
          </div>

          {tilbud.linjer.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">
              Ingen linjer endnu. Vælg en opgave i kataloget, eller tilføj en fritekstlinje.
            </p>
          ) : (
            <ul className="mt-3 grid gap-3">
              {tilbud.linjer.map((linje) => {
                const spec = resultat.specifikation.find((punkt) => punkt.id === linje.id)
                const metoder = monteringsMetoderForKategori(linje.kategori)
                return (
                  <li
                    key={linje.id}
                    className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <label
                        className="block min-w-0 flex-1 text-xs font-medium text-slate-500"
                        htmlFor={`navn-${linje.id}`}
                      >
                        {linje.fritekst ? "Fritekst" : "Opgave"}
                        <input
                          id={`navn-${linje.id}`}
                          className={felt}
                          lang="da"
                          placeholder="Navn på opgaven"
                          value={linje.navn}
                          onChange={(event) => opdaterLinje(linje.id, { navn: event.target.value })}
                        />
                      </label>
                      <button
                        type="button"
                        className="mt-5 shrink-0 text-xs font-semibold text-amber-700 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
                        onClick={() => fjernLinje(linje.id)}
                      >
                        Fjern
                      </button>
                    </div>
                    {metoder.length > 0 ? (
                      <label
                        className="mt-2 block text-xs font-medium text-slate-500"
                        htmlFor={`montering-${linje.id}`}
                      >
                        Montering / føringsvej
                        <select
                          id={`montering-${linje.id}`}
                          className={felt}
                          value={linje.monteringsMetodeId ?? metoder[0].id}
                          onChange={(event) =>
                            opdaterLinje(linje.id, { monteringsMetodeId: event.target.value })
                          }
                        >
                          {metoder.map((metode) => (
                            <option key={metode.id} value={metode.id}>
                              {metode.navn}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : null}
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <label className="text-xs font-medium text-slate-500" htmlFor={`antal-${linje.id}`}>
                        Antal
                        <input
                          id={`antal-${linje.id}`}
                          className={`${felt} tabular-nums`}
                          inputMode="decimal"
                          autoComplete="off"
                          value={linje.antal}
                          onChange={(event) => opdaterLinje(linje.id, { antal: event.target.value })}
                        />
                      </label>
                      <label className="text-xs font-medium text-slate-500" htmlFor={`enhed-${linje.id}`}>
                        Enhed
                        <select
                          id={`enhed-${linje.id}`}
                          className={felt}
                          value={linje.enhed}
                          onChange={(event) => opdaterLinje(linje.id, { enhed: event.target.value })}
                        >
                          {enheder.map((enhed) => (
                            <option key={enhed.value} value={enhed.value}>
                              {enhed.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs font-medium text-slate-500" htmlFor={`kost-${linje.id}`}>
                        Kostpris
                        <input
                          id={`kost-${linje.id}`}
                          className={`${felt} tabular-nums`}
                          inputMode="decimal"
                          autoComplete="off"
                          value={linje.materialepris}
                          onChange={(event) =>
                            opdaterLinje(linje.id, { materialepris: event.target.value })
                          }
                        />
                      </label>
                      <label className="text-xs font-medium text-slate-500" htmlFor={`timer-${linje.id}`}>
                        Timer
                        <input
                          id={`timer-${linje.id}`}
                          className={`${felt} tabular-nums`}
                          inputMode="decimal"
                          autoComplete="off"
                          value={linje.timer}
                          onChange={(event) => opdaterLinje(linje.id, { timer: event.target.value })}
                        />
                      </label>
                    </div>
                    {spec ? (
                      <p className="mt-2 text-xs font-medium text-slate-500 tabular-nums">
                        Linje ekskl. moms: {kroner.format(spec.iAlt)}
                      </p>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      <footer className="shrink-0 border-t border-slate-200 bg-slate-900 px-5 py-4 text-white">
        <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
          Ca. salgspris inkl. moms
        </p>
        <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums" aria-live="polite">
          {kroner.format(resultat.totalInklMoms)}
        </p>
        <p className="mt-1 text-sm text-slate-300 tabular-nums">
          {tal.format(resultat.samledeTimer)} t · ca. {tal.format(resultat.estimeretArbejdsdage)}{" "}
          dage
        </p>
      </footer>
    </aside>
  )
}
