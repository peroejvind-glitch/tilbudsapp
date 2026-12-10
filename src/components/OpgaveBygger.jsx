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

      return aendret ? naeste : nu
    })
  }, [onChange])

  const resultat = beregnTilbud(tilbud)
  const besvaerlighedsGradId = tilbud.besvaerlighedsGradId ?? "standard"
  const inkluderServicevogn = Boolean(tilbud.inkluderServicevogn)
  const inkluderSlutkontrol = Boolean(tilbud.inkluderSlutkontrol)

  function saetFelt(felt, vaerdi) {
    onChange((nu) => ({ ...nu, [felt]: vaerdi }))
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
      className="no-print flex flex-col bg-bench text-cream lg:h-dvh"
    >
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6">
        <header className="mb-6">
          <p className="text-xs font-semibold tracking-[0.18em] text-copper uppercase">Eltilbud</p>
          <h1 className="mt-1 font-serif text-4xl text-cream">Byg opgaven</h1>
          <p className="mt-2 text-sm text-cream/75">
            Vælg fra kataloget, eller skriv en egen linje. Tilbuddet til højre følger med.
          </p>
        </header>

        <section aria-labelledby="satser-titel">
          <h2 id="satser-titel" className="text-sm font-semibold text-cream">
            Satser
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="block text-xs text-cream/70" htmlFor="timepris">
              Timepris
              <span className="mt-1 flex items-center gap-2 rounded-md bg-cream px-3 py-2 text-ink">
                <input
                  id="timepris"
                  className="w-full bg-transparent text-sm outline-none"
                  inputMode="decimal"
                  autoComplete="off"
                  value={tilbud.timepris}
                  onChange={(event) => saetFelt("timepris", event.target.value)}
                />
                <span className="shrink-0 text-xs text-muted">kr/t</span>
              </span>
            </label>
            <label className="block text-xs text-cream/70" htmlFor="avance">
              Materialeavance
              <span className="mt-1 flex items-center gap-2 rounded-md bg-cream px-3 py-2 text-ink">
                <input
                  id="avance"
                  className="w-full bg-transparent text-sm outline-none"
                  inputMode="decimal"
                  autoComplete="off"
                  value={tilbud.avanceProcent}
                  onChange={(event) => saetFelt("avanceProcent", event.target.value)}
                />
                <span className="shrink-0 text-xs text-muted">%</span>
              </span>
            </label>
          </div>
          <label className="mt-3 block text-xs text-cream/70" htmlFor="besvaerlighed">
            Besværlighedsgrad
            <select
              id="besvaerlighed"
              className="mt-1 w-full rounded-md bg-cream px-3 py-2 text-sm text-ink outline-none"
              value={besvaerlighedsGradId}
              onChange={(event) => saetFelt("besvaerlighedsGradId", event.target.value)}
            >
              {besvaerlighedsGrader.map((grad) => (
                <option key={grad.id} value={grad.id}>
                  {grad.navn}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-3 grid gap-2">
            <label className="flex items-start gap-2 text-xs text-cream/80" htmlFor="servicevogn">
              <input
                id="servicevogn"
                type="checkbox"
                className="mt-0.5"
                checked={inkluderServicevogn}
                onChange={(event) => saetFelt("inkluderServicevogn", event.target.checked)}
              />
              <span>Inkluder servicevogn/kørsel (395 kr. ekskl. moms)</span>
            </label>
            <label className="flex items-start gap-2 text-xs text-cream/80" htmlFor="slutkontrol">
              <input
                id="slutkontrol"
                type="checkbox"
                className="mt-0.5"
                checked={inkluderSlutkontrol}
                onChange={(event) => saetFelt("inkluderSlutkontrol", event.target.checked)}
              />
              <span>Inkluder lovpligtig slutkontrol</span>
            </label>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-cream/65">
            Avancen lægges kun på materialernes kostpris. Arbejdsløn er timepris ganget med timer.
          </p>
          <label className="mt-3 block text-xs text-cream/70" htmlFor="besvaerlighed">
            Besværlighed
            <select
              id="besvaerlighed"
              className="mt-1 w-full rounded-md bg-cream px-3 py-2 text-sm text-ink outline-none"
              value={tilbud.besvaerlighedsGradId ?? "standard"}
              onChange={(event) => saetFelt("besvaerlighedsGradId", event.target.value)}
            >
              {besvaerlighedsGrader.map((grad) => (
                <option key={grad.id} value={grad.id}>
                  {grad.navn}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-3 grid gap-2">
            <label className="flex items-start gap-2 text-sm text-cream/85" htmlFor="servicevogn">
              <input
                id="servicevogn"
                type="checkbox"
                className="mt-1 accent-copper"
                checked={Boolean(tilbud.medServicevogn)}
                onChange={(event) => saetFelt("medServicevogn", event.target.checked)}
              />
              Inkluder servicevogn/kørsel
            </label>
            <label className="flex items-start gap-2 text-sm text-cream/85" htmlFor="slutkontrol">
              <input
                id="slutkontrol"
                type="checkbox"
                className="mt-1 accent-copper"
                checked={Boolean(tilbud.medSlutkontrol)}
                onChange={(event) => saetFelt("medSlutkontrol", event.target.checked)}
              />
              Inkluder lovpligtig slutkontrol
            </label>
          </div>
        </section>

        <section className="mt-6" aria-labelledby="kunde-titel">
          <h2 id="kunde-titel" className="text-sm font-semibold text-cream">
            Kunde
          </h2>
          <div className="mt-3 grid gap-3">
            <label className="block text-xs text-cream/70" htmlFor="kundenavn">
              Kundenavn
              <input
                id="kundenavn"
                className="mt-1 w-full rounded-md bg-cream px-3 py-2 text-sm text-ink outline-none"
                autoComplete="name"
                lang="da"
                spellCheck={false}
                placeholder="Valgfrit"
                value={tilbud.kundenavn}
                onChange={(event) => saetFelt("kundenavn", event.target.value)}
              />
            </label>
            <label className="block text-xs text-cream/70" htmlFor="adresse">
              Opgaveadresse
              <input
                id="adresse"
                className="mt-1 w-full rounded-md bg-cream px-3 py-2 text-sm text-ink outline-none"
                autoComplete="street-address"
                lang="da"
                spellCheck={false}
                placeholder="Valgfrit"
                value={tilbud.adresse}
                onChange={(event) => saetFelt("adresse", event.target.value)}
              />
            </label>
          </div>
        </section>

        <section className="mt-6" aria-labelledby="katalog-titel">
          <h2 id="katalog-titel" className="text-sm font-semibold text-cream">
            Katalog
          </h2>
          <p className="mt-1 text-xs text-cream/65">Kostpris ekskl. moms. Avancen regnes med på tilbuddet.</p>
          <ul className="mt-3 grid gap-2">
            {elKatalog.map((post) => (
              <li key={post.id}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-3 rounded-md bg-bench-raised px-3 py-2.5 text-left hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
                  onClick={() => tilfoejFraKatalog(post)}
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{post.navn}</span>
                    <span className="mt-0.5 block text-xs text-cream/65">
                      {post.beskrivelse}. {kroner.format(post.materialepris)} · {tal.format(post.timer)} t pr.{" "}
                      {post.enhed}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold tracking-wide text-copper uppercase">
                    Tilføj
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-6" aria-labelledby="linjer-titel">
          <div className="flex items-center justify-between gap-3">
            <h2 id="linjer-titel" className="text-sm font-semibold text-cream">
              Linjer
            </h2>
            <button
              type="button"
              className="rounded-full border border-white/20 px-3 py-1 text-xs font-semibold hover:border-copper hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
              onClick={tilfoejFritekst}
            >
              Tilføj fritekstlinje
            </button>
          </div>

          {tilbud.linjer.length === 0 ? (
            <p className="mt-3 text-sm text-cream/65">
              Ingen linjer endnu. Vælg en opgave i kataloget, eller tilføj en fritekstlinje.
            </p>
          ) : (
            <ul className="mt-3 grid gap-3">
              {tilbud.linjer.map((linje) => {
                const spec = resultat.specifikation.find((punkt) => punkt.id === linje.id)
                const metoder = monteringsMetoderForKategori(linje.kategori)
                return (
                  <li key={linje.id} className="rounded-lg bg-bench-raised p-3">
                    <div className="flex items-start justify-between gap-3">
                      <label className="block min-w-0 flex-1 text-xs text-cream/70" htmlFor={`navn-${linje.id}`}>
                        {linje.fritekst ? "Fritekst" : "Opgave"}
                        <input
                          id={`navn-${linje.id}`}
                          className="mt-1 w-full rounded-md bg-cream px-3 py-2 text-sm text-ink outline-none"
                          lang="da"
                          placeholder="Navn på opgaven"
                          value={linje.navn}
                          onChange={(event) => opdaterLinje(linje.id, { navn: event.target.value })}
                        />
                      </label>
                      <button
                        type="button"
                        className="mt-5 shrink-0 text-xs font-semibold text-copper hover:text-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper"
                        onClick={() => fjernLinje(linje.id)}
                      >
                        Fjern
                      </button>
                    </div>
                    {metoder.length > 0 ? (
                      <label className="mt-2 block text-xs text-cream/70" htmlFor={`montering-${linje.id}`}>
                        Montering / føringsvej
                        <select
                          id={`montering-${linje.id}`}
                          className="mt-1 w-full rounded-md bg-cream px-3 py-2 text-sm text-ink outline-none"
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
                      <label className="text-xs text-cream/70" htmlFor={`antal-${linje.id}`}>
                        Antal
                        <input
                          id={`antal-${linje.id}`}
                          className="mt-1 w-full rounded-md bg-cream px-2 py-2 text-sm text-ink outline-none"
                          inputMode="decimal"
                          autoComplete="off"
                          value={linje.antal}
                          onChange={(event) => opdaterLinje(linje.id, { antal: event.target.value })}
                        />
                      </label>
                      <label className="text-xs text-cream/70" htmlFor={`enhed-${linje.id}`}>
                        Enhed
                        <select
                          id={`enhed-${linje.id}`}
                          className="mt-1 w-full rounded-md bg-cream px-2 py-2 text-sm text-ink outline-none"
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
                      <label className="text-xs text-cream/70" htmlFor={`kost-${linje.id}`}>
                        Kostpris
                        <input
                          id={`kost-${linje.id}`}
                          className="mt-1 w-full rounded-md bg-cream px-2 py-2 text-sm text-ink outline-none"
                          inputMode="decimal"
                          autoComplete="off"
                          value={linje.materialepris}
                          onChange={(event) => opdaterLinje(linje.id, { materialepris: event.target.value })}
                        />
                      </label>
                      <label className="text-xs text-cream/70" htmlFor={`timer-${linje.id}`}>
                        Timer
                        <input
                          id={`timer-${linje.id}`}
                          className="mt-1 w-full rounded-md bg-cream px-2 py-2 text-sm text-ink outline-none"
                          inputMode="decimal"
                          autoComplete="off"
                          value={linje.timer}
                          onChange={(event) => opdaterLinje(linje.id, { timer: event.target.value })}
                        />
                      </label>
                    </div>
                    {metoder.length > 0 ? (
                      <label className="mt-2 block text-xs text-cream/70" htmlFor={`montering-${linje.id}`}>
                        Montering
                        <select
                          id={`montering-${linje.id}`}
                          className="mt-1 w-full rounded-md bg-cream px-2 py-2 text-sm text-ink outline-none"
                          value={linje.monteringsMetodeId ?? ""}
                          onChange={(event) =>
                            opdaterLinje(linje.id, { monteringsMetodeId: event.target.value || null })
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
                    {spec ? (
                      <p className="mt-2 text-xs text-cream/70">Linje ekskl. moms: {kroner.format(spec.iAlt)}</p>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      <footer className="border-t border-white/10 bg-bench px-5 py-4 lg:sticky lg:bottom-0">
        <p className="text-xs tracking-wide text-cream/65 uppercase">Inkl. moms</p>
        <p className="font-serif text-4xl text-cream" aria-live="polite">
          {kroner.format(resultat.totalInklMoms)}
        </p>
        <p className="text-sm text-cream/70">Ekskl. moms {kroner.format(resultat.totalEksklMoms)}</p>
      </footer>
    </aside>
  )
}
