import { useEffect, useState } from "react"
import {
  besvaerlighedsGrader,
  findMonteringsMetode,
  katalogKategorier,
  katalogPosterForKategori,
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
  { value: "kreds", label: "kreds" },
  { value: "sæt", label: "sæt" },
]

const felt =
  "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"

/** Afkrydsningsbar pakkeliste fra servicebilen — intern brug (skjules i kundetilbud). */
export function PakkelisteOversigt({ resultat, tilbud, onChange }) {
  const pakkeliste = resultat?.pakkeliste
  const kategorier = Array.isArray(pakkeliste?.kategorier) ? pakkeliste.kategorier : []
  const afkrydset = new Set(
    Array.isArray(tilbud?.pakkelisteAfkrydset) ? tilbud.pakkelisteAfkrydset : [],
  )
  const totalPunkter = kategorier.reduce((sum, kat) => sum + kat.punkter.length, 0)
  const antalAfkrydset = [...afkrydset].filter((id) =>
    kategorier.some((kat) => kat.punkter.some((p) => p.id === id)),
  ).length

  if (totalPunkter === 0) return null

  function skiftPunkt(id, checked) {
    if (typeof onChange !== "function") return
    onChange((nu) => {
      const nuværende = Array.isArray(nu.pakkelisteAfkrydset) ? nu.pakkelisteAfkrydset : []
      const naeste = checked
        ? [...new Set([...nuværende, id])]
        : nuværende.filter((punktId) => punktId !== id)
      return { ...nu, pakkelisteAfkrydset: naeste }
    })
  }

  return (
    <section
      aria-labelledby="pakkeliste-titel"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print:break-inside-avoid"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 id="pakkeliste-titel" className="text-sm font-semibold text-slate-900">
            Pakkeliste fra servicebilen (Værktøj &amp; Småstumper)
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Udledes automatisk fra linjer, montering og rundgang. Afkryds ved bilen inden du går
            op.
          </p>
        </div>
        <p className="text-xs font-medium text-slate-500 tabular-nums" aria-live="polite">
          {antalAfkrydset}/{totalPunkter} pakket
        </p>
      </div>
      <div className="mt-3 grid gap-4">
        {kategorier.map((kategori) => (
          <div key={kategori.id}>
            <p className="text-[11px] font-semibold tracking-wide text-amber-700 uppercase">
              {kategori.label}
            </p>
            <ul className="mt-1.5 grid gap-1">
              {kategori.punkter.map((punkt) => {
                const checked = afkrydset.has(punkt.id)
                return (
                  <li key={punkt.id}>
                    <label
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-sm ${
                        checked
                          ? "bg-slate-900 text-white"
                          : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                      htmlFor={`pakke-${punkt.id}`}
                    >
                      <input
                        id={`pakke-${punkt.id}`}
                        type="checkbox"
                        className="mt-1 accent-amber-500"
                        checked={checked}
                        onChange={(event) => skiftPunkt(punkt.id, event.target.checked)}
                      />
                      <span className="min-w-0 leading-snug">
                        <span className={`block ${checked ? "line-through opacity-80" : ""}`}>
                          {punkt.navn}
                        </span>
                        {punkt.aarsag ? (
                          <span
                            className={`mt-0.5 block text-[11px] ${
                              checked ? "text-amber-300" : "text-slate-400"
                            }`}
                          >
                            {punkt.aarsag}
                          </span>
                        ) : null}
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

/** Udspecificering af tids-/besværlighedstillæg — bruges i projektering og arbejdsdokument. */
export function TidstillægOversigt({ resultat }) {
  const detaljer = Array.isArray(resultat.rundgangTillaegDetaljer)
    ? resultat.rundgangTillaegDetaljer
    : []
  const procentDetaljer = detaljer.filter((d) => d.type === "procent")
  const fasteDetaljer = detaljer.filter((d) => d.type === "fast")
  const fortegn = resultat.besvaerlighedsProcent >= 0 ? "+" : ""

  return (
    <section
      aria-labelledby="tidstillaeg-titel"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <h3 id="tidstillaeg-titel" className="text-sm font-semibold text-slate-900">
        Udspecificering af tids- og besværlighedstillæg
      </h3>
      <dl className="mt-3 grid gap-2 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">Basistid</dt>
          <dd className="font-semibold tabular-nums text-slate-900">
            {tal.format(resultat.basisTimer ?? 0)} t
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-500">
            Besværlighed ({resultat.besvaerlighedsGradNavn})
          </dt>
          <dd className="font-semibold tabular-nums text-slate-900">
            {fortegn}
            {tal.format(resultat.besvaerlighedsProcent ?? 0)} % (
            {fortegn}
            {tal.format(resultat.besvaerlighedsEkstraTimer ?? 0)} t)
          </dd>
        </div>
        {procentDetaljer.map((punkt) => {
          if (punkt.status === "erstattet") {
            return (
              <div key={punkt.id} className="flex justify-between gap-4 text-slate-400">
                <dt className="line-through decoration-slate-300">
                  {punkt.tekst}
                  <span className="mt-0.5 block text-xs no-underline">
                    +{tal.format(punkt.procentRaekke)} % — erstattet af{" "}
                    {punkt.erstattetAfTekst ?? "andet tillæg"}
                  </span>
                </dt>
                <dd className="tabular-nums line-through">
                  +{tal.format(punkt.procentRaekke)} %
                </dd>
              </div>
            )
          }
          if (punkt.status === "begraenset_af_loft") {
            return (
              <div key={punkt.id} className="flex justify-between gap-4">
                <dt className="text-slate-500">
                  {punkt.tekst}
                  <span className="mt-0.5 block text-xs text-amber-700">
                    Begrænset af loft ({resultat.maxRundgangProcent} %)
                    {punkt.forklaring ? ` · ${punkt.forklaring}` : ""}
                  </span>
                </dt>
                <dd className="font-semibold tabular-nums text-slate-900">
                  +{tal.format(punkt.procent)} % (+{tal.format(punkt.ekstraTimer)} t)
                </dd>
              </div>
            )
          }
          return (
            <div key={punkt.id} className="flex justify-between gap-4">
              <dt className="text-slate-500">
                {punkt.tekst}
                {punkt.forklaring ? (
                  <span className="mt-0.5 block text-xs text-slate-400">{punkt.forklaring}</span>
                ) : null}
              </dt>
              <dd className="font-semibold tabular-nums text-slate-900">
                +{tal.format(punkt.procent)} % (+{tal.format(punkt.ekstraTimer)} t)
              </dd>
            </div>
          )
        })}
        {resultat.loftRammet ? (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs text-amber-900">
            Loft på +{resultat.maxRundgangProcent} % for automatiske rundgangstillæg er ramt
            (rå sum {tal.format(resultat.rundgangAutomatiskProcentFoerLoft ?? 0)} %).
          </p>
        ) : null}
        {resultat.manueltTidstillægProcent > 0 ? (
          <div className="flex justify-between gap-4">
            <dt className="text-slate-500">
              Manuelt ekstra tidstillæg
              {resultat.manueltTidstillægNote ? (
                <span className="mt-0.5 block text-xs text-slate-400">
                  {resultat.manueltTidstillægNote}
                </span>
              ) : null}
            </dt>
            <dd className="font-semibold tabular-nums text-slate-900">
              +{tal.format(resultat.manueltTidstillægProcent)} % (+
              {tal.format(resultat.manueltEkstraTimer ?? 0)} t)
            </dd>
          </div>
        ) : null}
        {fasteDetaljer.map((punkt) => (
          <div key={punkt.id} className="flex justify-between gap-4">
            <dt className="text-slate-500">
              {punkt.tekst}
              {punkt.forklaring ? (
                <span className="mt-0.5 block text-xs text-slate-400">{punkt.forklaring}</span>
              ) : null}
            </dt>
            <dd className="font-semibold tabular-nums text-slate-900">
              {kroner.format(punkt.fastPris ?? 0)}
            </dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-t border-slate-200 pt-2">
          <dt className="font-semibold text-slate-900">Samlet arbejdstid</dt>
          <dd className="font-semibold tabular-nums text-slate-900">
            {tal.format(resultat.samledeTimer)} t
          </dd>
        </div>
      </dl>
    </section>
  )
}

export function PrisHovedtal({ resultat, variant = "light" }) {
  const mork = variant === "dark"
  return (
    <div>
      <p
        className={`text-xs font-semibold tracking-wide uppercase ${
          mork ? "text-slate-400" : "text-slate-500"
        }`}
      >
        Pris ekskl. moms
      </p>
      <p
        className={`mt-1 text-3xl font-semibold tracking-tight tabular-nums ${
          mork ? "text-white" : "text-slate-950"
        }`}
        aria-live="polite"
      >
        {kroner.format(resultat.totalEksklMoms)}
      </p>
      <p
        className={`mt-1 text-sm tabular-nums ${mork ? "text-emerald-300" : "text-emerald-800"}`}
      >
        Dækningsbidrag ekskl. moms: {kroner.format(resultat.daekningsbidrag ?? 0)}
      </p>
      <p className={`mt-1 text-sm tabular-nums ${mork ? "text-slate-400" : "text-slate-500"}`}>
        Pris inkl. moms: {kroner.format(resultat.totalInklMoms)}
      </p>
    </div>
  )
}

export function OpgaveBygger({ tilbud, onChange }) {
  const [katalogKategoriId, setKatalogKategoriId] = useState("punkt")
  const aktiveKatalogPoster = katalogPosterForKategori(katalogKategoriId)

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
      if (nu.manueltTidstillægProcent == null) {
        naeste.manueltTidstillægProcent = 0
        aendret = true
      }
      if (nu.manueltTidstillægNote == null) {
        naeste.manueltTidstillægNote = ""
        aendret = true
      }
      if (nu.pakkelisteAfkrydset == null) {
        naeste.pakkelisteAfkrydset = []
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
    const metode = findMonteringsMetode(monteringsMetodeId)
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
          inkluderMonteringsMateriale: Boolean(metode?.tilhoerendeMateriale),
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
          inkluderMonteringsMateriale: false,
          fritekst: true,
        },
      ],
    }))
  }

  function skiftMonteringsMetode(linjeId, metodeId) {
    const metode = findMonteringsMetode(metodeId)
    opdaterLinje(linjeId, {
      monteringsMetodeId: metodeId,
      inkluderMonteringsMateriale: Boolean(metode?.tilhoerendeMateriale),
    })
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
            Kostpris ekskl. moms. Avancen regnes med på tilbuddet. Ombygning har dåser/muffer
            indbygget — uden ekstra monteringstillæg.
          </p>
          <div
            className="mt-3 flex flex-wrap gap-1.5"
            role="tablist"
            aria-label="Katalogkategori"
          >
            {katalogKategorier.map((kategori) => {
              const antal = katalogPosterForKategori(kategori.id).length
              const aktiv = katalogKategoriId === kategori.id
              return (
                <button
                  key={kategori.id}
                  type="button"
                  role="tab"
                  aria-selected={aktiv}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                    aktiv
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:border-amber-400"
                  }`}
                  onClick={() => setKatalogKategoriId(kategori.id)}
                >
                  {kategori.label}
                  <span className={`ml-1 tabular-nums ${aktiv ? "text-amber-300" : "text-slate-400"}`}>
                    {antal}
                  </span>
                </button>
              )
            })}
          </div>
          <ul className="mt-3 grid gap-2" role="tabpanel">
            {aktiveKatalogPoster.length === 0 ? (
              <li className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-5 text-center text-sm text-slate-500">
                Ingen poster i denne kategori.
              </li>
            ) : (
              aktiveKatalogPoster.map((post) => (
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
              ))
            )}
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
                const valgtMetodeId = linje.monteringsMetodeId ?? metoder[0]?.id ?? null
                const valgtMetode = findMonteringsMetode(valgtMetodeId)
                const harMonteringsMateriale = Boolean(valgtMetode?.tilhoerendeMateriale)
                const inkluderMonteringsMateriale =
                  linje.inkluderMonteringsMateriale !== false && harMonteringsMateriale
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
                      <div className="mt-2">
                        <label
                          className="block text-xs font-medium text-slate-500"
                          htmlFor={`montering-${linje.id}`}
                        >
                          Montering / føringsvej
                          <select
                            id={`montering-${linje.id}`}
                            className={felt}
                            value={valgtMetodeId ?? ""}
                            onChange={(event) =>
                              skiftMonteringsMetode(linje.id, event.target.value)
                            }
                          >
                            {metoder.map((metode) => (
                              <option key={metode.id} value={metode.id}>
                                {metode.navn}
                              </option>
                            ))}
                          </select>
                        </label>
                        {harMonteringsMateriale ? (
                          <label
                            className="mt-2 flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-700"
                            htmlFor={`inkl-montering-${linje.id}`}
                          >
                            <input
                              id={`inkl-montering-${linje.id}`}
                              type="checkbox"
                              className="mt-0.5 accent-amber-500"
                              checked={inkluderMonteringsMateriale}
                              onChange={(event) =>
                                opdaterLinje(linje.id, {
                                  inkluderMonteringsMateriale: event.target.checked,
                                })
                              }
                            />
                            <span className="min-w-0 leading-snug">
                              Inkl. dåse/rør i indkøb
                              <span className="mt-0.5 block text-[11px] text-slate-500">
                                {valgtMetode.tilhoerendeMateriale.navn} (
                                {kroner.format(valgtMetode.tilhoerendeMateriale.kostpris)}/
                                {valgtMetode.tilhoerendeMateriale.enhed})
                                {!inkluderMonteringsMateriale
                                  ? " — slået fra (genbrug eksisterende)"
                                  : ""}
                              </span>
                            </span>
                          </label>
                        ) : null}
                      </div>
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

        <div className="mt-6 grid gap-4">
          <TidstillægOversigt resultat={resultat} />
          <PakkelisteOversigt resultat={resultat} tilbud={tilbud} onChange={onChange} />
        </div>
      </div>

      <footer className="shrink-0 border-t border-slate-200 bg-slate-900 px-5 py-4 text-white">
        <PrisHovedtal resultat={resultat} variant="dark" />
        <p className="mt-2 text-sm text-slate-300 tabular-nums">
          {tal.format(resultat.samledeTimer)} t · ca. {tal.format(resultat.estimeretArbejdsdage)}{" "}
          dage
        </p>
      </footer>
    </aside>
  )
}
