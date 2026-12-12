import { useEffect, useMemo, useState } from "react"

import { TAVLE_STORAGE_KEY } from "../utils/sagState.js"

const STORAGE_KEY = TAVLE_STORAGE_KEY
export { TAVLE_STORAGE_KEY }

const OPGAVETYPER = [
  { id: "enkelt_gruppe", label: "Tilføjelse af enkelt gruppe" },
  { id: "boligtavle", label: "Boligtavle / tavleskift" },
  { id: "industritavle", label: "Stor tavle / industritavle" },
]

const KOMPONENTTYPER = [
  { id: "mcb", label: "Automatsikring (MCB)" },
  { id: "rcbo", label: "Kombi-afbryder (RCBO)" },
  { id: "rcd", label: "Fejlstrømsafbryder (RCD / HPFI)" },
  { id: "kiprelae", label: "Kiprelæ (Impulsrelæ)" },
  { id: "kontaktor", label: "Kontaktor" },
  { id: "trappeautomat", label: "Trappeautomat / Timer / Astrour" },
  { id: "lysdæmper", label: "Tavlelysdæmper" },
  { id: "motorvaern", label: "Motorværn" },
  { id: "spd", label: "Transientbeskyttelse (SPD)" },
  { id: "hovedafbryder", label: "Hovedafbryder / Lastadskiller" },
  { id: "bimaaler", label: "Bimåler (kWh)" },
  { id: "ringetrafo", label: "Ringetrafo (12/24V)" },
  { id: "ihc", label: "IHC / Smart-modul / Anden hardware" },
]

const GRUPPE_FORSLAG = [
  "Gr. 1",
  "Gr. 2",
  "Gr. 3",
  "Gr. 4",
  "Kiprelæ 1",
  "Kontaktor gulvvarme",
  "RCD 1",
  "Hovedafbryder",
]

const KABELTYPE_FORSLAG = ["3G1,5", "3G2,5", "5G1,5", "5G2,5", "7G1,5 tryk", "Gl. stof", "NYM"]

const FUNKTION_FORSLAG = [
  "Forsyning ud",
  "Tilgang",
  "Trykledning (A1/A2)",
  "Mellemledning",
  "Neutral",
  "PE",
]

function nyId(prefix = "id") {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function tomKabel(nr) {
  return {
    id: nyId("kab"),
    labelNr: nr,
    maerke: `K${nr}`,
    glGruppe: "",
    kabeltype: "",
    funktion: "",
    forsyner: "",
    maerket: false,
  }
}

function tomKomponent() {
  return {
    id: nyId("komp"),
    type: "mcb",
    nr: "",
    foranliggende: "",
    vaerdi: "",
    kabel: "",
    beskrivelse: "",
  }
}

function tomSektion(navn = "Hovedtavle") {
  return {
    id: nyId("sek"),
    navn,
    komponenter: [],
  }
}

function defaultTilstand(forudfyld = {}) {
  return {
    hoved: {
      tavlenavn: "",
      kundeAdresse: forudfyld.kundeAdresse ?? "",
      forsikring: "",
      opgavetype: "boligtavle",
    },
    kabler: [],
    sektioner: [tomSektion("Hovedtavle")],
    slutkontrol: {
      afkrydset: {},
      maalinger: { riso: "", ik: "", rcdTid: "" },
      noter: "",
      signatur: "",
    },
    naesteKabelNr: 1,
  }
}

function laesGemt() {
  try {
    const raa = localStorage.getItem(STORAGE_KEY)
    if (!raa) return null
    const parsed = JSON.parse(raa)
    if (!parsed || typeof parsed !== "object") return null
    return parsed
  } catch {
    return null
  }
}

function komponentLabel(typeId) {
  return KOMPONENTTYPER.find((t) => t.id === typeId)?.label ?? typeId
}

function bygSlutkontrolPunkter(opgavetype, sektioner) {
  const typer = new Set(
    sektioner.flatMap((sek) => sek.komponenter.map((k) => k.type)),
  )
  const punkter = [
    {
      id: "visuel",
      tekst: "Visuel kontrol: tilslutninger, mærkning og mekanisk montage OK",
    },
    {
      id: "isolation",
      tekst: "Isolationsmodstand målt (Riso) — accepterede værdier noteret",
    },
    {
      id: "kontinuitet",
      tekst: "Kontinuitet af PE / udligning kontrolleret",
    },
    {
      id: "polarisering",
      tekst: "Polarisering / fase-nul kontrolleret på afgående kredse",
    },
    {
      id: "rcd_test",
      tekst: "RCD/HPFI funktions- og tidstest udført",
    },
    {
      id: "maerkning",
      tekst: "Tavle- og kabelmærkning stemmer overens med skema",
    },
    {
      id: "dokumentation",
      tekst: "Dokumentation / tavleskema opdateret og udleveret",
    },
  ]

  if (typer.has("kiprelae") || typer.has("kontaktor") || typer.has("trappeautomat")) {
    punkter.push({
      id: "styrestroem",
      tekst: "Styrestrøm & funktionstest af kiprelæ / kontaktor / timer OK",
    })
  }
  if (typer.has("spd")) {
    punkter.push({
      id: "spd",
      tekst: "SPD tilsluttet korrekt (inkl. PE) og status kontrolleret",
    })
  }
  if (typer.has("motorvaern")) {
    punkter.push({
      id: "motorvaern",
      tekst: "Motorværn indstillet og trip-funktion verificeret",
    })
  }
  if (opgavetype === "industritavle" || typer.has("hovedafbryder")) {
    punkter.push({
      id: "fasefoelge",
      tekst: "Fasefølge (L1-L2-L3) kontrolleret",
    })
    punkter.push({
      id: "selektivitet",
      tekst: "Selektivitet mellem foranliggende og afgående værn vurderet",
    })
  }
  if (opgavetype === "industritavle") {
    punkter.push({
      id: "kortslutning",
      tekst: "Kortslutningsniveau (Ik) vurderet ift. værn og kabler",
    })
  }
  if (opgavetype === "enkelt_gruppe") {
    punkter.push({
      id: "eksisterende",
      tekst: "Eksisterende tavle ikke påvirket negativt af ny gruppe",
    })
  }

  return punkter
}

const felt =
  "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
const labelCls = "block text-xs font-medium text-slate-500"
const kort = "rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
const knapPrimaer =
  "rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
const knapSekundaer =
  "rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:border-amber-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"

export function TavleDokumentation({ kundeAdresseForudfyld = "" }) {
  const [tilstand, setTilstand] = useState(() => {
    const gemt = laesGemt()
    if (gemt) return { ...defaultTilstand(), ...gemt, hoved: { ...defaultTilstand().hoved, ...gemt.hoved } }
    return defaultTilstand({
      kundeAdresse: kundeAdresseForudfyld,
    })
  })
  const [statusTekst, setStatusTekst] = useState(() => (laesGemt() ? "Genindlæst fra denne enhed" : ""))

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tilstand))
    } catch {
      // localStorage kan være fuld eller blokeret — UI fortsætter i hukommelsen
    }
  }, [tilstand])

  const slutpunkter = useMemo(
    () => bygSlutkontrolPunkter(tilstand.hoved.opgavetype, tilstand.sektioner),
    [tilstand.hoved.opgavetype, tilstand.sektioner],
  )

  const kabelGrupper = useMemo(() => {
    /** @type {Map<string, typeof tilstand.kabler>} */
    const map = new Map()
    for (const kab of tilstand.kabler) {
      const noegle = (kab.glGruppe || "").trim() || "Uden gruppe/komponent"
      const liste = map.get(noegle) ?? []
      liste.push(kab)
      map.set(noegle, liste)
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], "da"))
  }, [tilstand.kabler])

  function opdaterHoved(del) {
    setTilstand((nu) => ({ ...nu, hoved: { ...nu.hoved, ...del } }))
  }

  function tilfoejKabel() {
    setTilstand((nu) => {
      const nr = nu.naesteKabelNr
      return {
        ...nu,
        kabler: [...nu.kabler, tomKabel(nr)],
        naesteKabelNr: nr + 1,
      }
    })
  }

  function opdaterKabel(id, del) {
    setTilstand((nu) => ({
      ...nu,
      kabler: nu.kabler.map((kab) => (kab.id === id ? { ...kab, ...del } : kab)),
    }))
  }

  function fjernKabel(id) {
    setTilstand((nu) => ({
      ...nu,
      kabler: nu.kabler.filter((kab) => kab.id !== id),
    }))
  }

  function tilfoejSektion() {
    setTilstand((nu) => ({
      ...nu,
      sektioner: [...nu.sektioner, tomSektion(`Sektion ${nu.sektioner.length + 1}`)],
    }))
  }

  function opdaterSektion(id, del) {
    setTilstand((nu) => ({
      ...nu,
      sektioner: nu.sektioner.map((sek) => (sek.id === id ? { ...sek, ...del } : sek)),
    }))
  }

  function fjernSektion(id) {
    setTilstand((nu) => {
      if (nu.sektioner.length <= 1) return nu
      return { ...nu, sektioner: nu.sektioner.filter((sek) => sek.id !== id) }
    })
  }

  function tilfoejKomponent(sektionId) {
    setTilstand((nu) => ({
      ...nu,
      sektioner: nu.sektioner.map((sek) =>
        sek.id === sektionId
          ? { ...sek, komponenter: [...sek.komponenter, tomKomponent()] }
          : sek,
      ),
    }))
  }

  function opdaterKomponent(sektionId, kompId, del) {
    setTilstand((nu) => ({
      ...nu,
      sektioner: nu.sektioner.map((sek) => {
        if (sek.id !== sektionId) return sek
        return {
          ...sek,
          komponenter: sek.komponenter.map((k) => (k.id === kompId ? { ...k, ...del } : k)),
        }
      }),
    }))
  }

  function fjernKomponent(sektionId, kompId) {
    setTilstand((nu) => ({
      ...nu,
      sektioner: nu.sektioner.map((sek) => {
        if (sek.id !== sektionId) return sek
        return {
          ...sek,
          komponenter: sek.komponenter.filter((k) => k.id !== kompId),
        }
      }),
    }))
  }

  function overfoerTilSkema() {
    if (tilstand.kabler.length === 0) return

    setTilstand((nu) => {
      const grupperMap = new Map()
      for (const kab of nu.kabler) {
        const noegle = (kab.glGruppe || "").trim() || "Uden gruppe/komponent"
        const liste = grupperMap.get(noegle) ?? []
        liste.push(kab)
        grupperMap.set(noegle, liste)
      }

      const sektioner = nu.sektioner.map((sek) => ({
        ...sek,
        komponenter: sek.komponenter.map((k) => ({ ...k })),
      }))
      if (sektioner.length === 0) sektioner.push(tomSektion("Hovedtavle"))
      const maal = sektioner[0]
      const komponenter = [...maal.komponenter]

      for (const [gruppenavn, kabler] of grupperMap.entries()) {
        const kabelTekst = kabler
          .map((k) => {
            const dele = [k.maerke, k.kabeltype, k.funktion, k.forsyner].filter(Boolean)
            return dele.join(" · ")
          })
          .join(" | ")

        const noegle = gruppenavn.trim().toLowerCase()
        const eksisterIndex = komponenter.findIndex((k) => {
          const key = (k.beskrivelse || k.nr || "").trim().toLowerCase()
          return key === noegle || (noegle && key.includes(noegle))
        })

        if (eksisterIndex >= 0) {
          const komp = komponenter[eksisterIndex]
          komponenter[eksisterIndex] = {
            ...komp,
            kabel: [komp.kabel, kabelTekst].filter(Boolean).join(" | "),
            beskrivelse: komp.beskrivelse || gruppenavn,
          }
        } else {
          komponenter.push({
            ...tomKomponent(),
            type: /kip/i.test(gruppenavn)
              ? "kiprelae"
              : /kontaktor/i.test(gruppenavn)
                ? "kontaktor"
                : /rcd|hpfi/i.test(gruppenavn)
                  ? "rcd"
                  : "mcb",
            nr: gruppenavn.match(/gr\.?\s*\d+/i)?.[0]?.replace(/\s+/g, " ") ?? "",
            beskrivelse: gruppenavn,
            kabel: kabelTekst,
          })
        }
      }

      sektioner[0] = { ...maal, komponenter }
      return { ...nu, sektioner }
    })
    setStatusTekst("Kabler overført til tavleskema")
  }

  function skiftSlutpunkt(id, checked) {
    setTilstand((nu) => ({
      ...nu,
      slutkontrol: {
        ...nu.slutkontrol,
        afkrydset: { ...nu.slutkontrol.afkrydset, [id]: checked },
      },
    }))
  }

  function opdaterMaaling(feltNavn, vaerdi) {
    setTilstand((nu) => ({
      ...nu,
      slutkontrol: {
        ...nu.slutkontrol,
        maalinger: { ...nu.slutkontrol.maalinger, [feltNavn]: vaerdi },
      },
    }))
  }

  function nulstilTavle() {
    const ok = window.confirm(
      "Nulstil hele tavledokumentationen? Det sletter kabellog, skema og slutkontrol for denne opgave.",
    )
    if (!ok) return
    setTilstand(
      defaultTilstand({
        kundeAdresse: kundeAdresseForudfyld || tilstand.hoved.kundeAdresse,
      }),
    )
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
    setStatusTekst("Tavle nulstillet")
  }

  const antalMaerket = tilstand.kabler.filter((k) => k.maerket).length
  const opgaveLabel =
    OPGAVETYPER.find((o) => o.id === tilstand.hoved.opgavetype)?.label ?? tilstand.hoved.opgavetype

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-slate-100 text-slate-900">
      <div className="no-print shrink-0 border-b border-slate-800 bg-slate-900 px-4 py-3 text-white sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-[0.16em] text-amber-400 uppercase">
              Tavle & slutkontrol
            </p>
            <h1 className="mt-0.5 text-xl font-semibold tracking-tight sm:text-2xl">
              Demontering, skema og verifikation
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Gemmes automatisk på denne enhed
              {statusTekst ? ` · ${statusTekst}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={knapPrimaer} onClick={() => window.print()}>
              Udskriv tavleskema & slutkontrol
            </button>
            <button
              type="button"
              className="rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-100 hover:border-amber-400"
              onClick={nulstilTavle}
            >
              Nulstil tavle (ny opgave)
            </button>
          </div>
        </div>
      </div>

      <div className="panel-scroll min-h-0 flex-1">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)]">
          <div className="grid min-w-0 gap-4">
            <section className={`${kort} no-print`} aria-labelledby="tavle-hoved">
              <h2 id="tavle-hoved" className="text-sm font-semibold text-slate-900">
                Tavle-hoved & omfang
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className={labelCls} htmlFor="tavlenavn">
                  Tavlenavn / placering
                  <input
                    id="tavlenavn"
                    className={felt}
                    value={tilstand.hoved.tavlenavn}
                    placeholder="F.eks. Hovedtavle kælder"
                    onChange={(e) => opdaterHoved({ tavlenavn: e.target.value })}
                  />
                </label>
                <label className={labelCls} htmlFor="tavle-kunde">
                  Kunde / adresse
                  <input
                    id="tavle-kunde"
                    className={felt}
                    value={tilstand.hoved.kundeAdresse}
                    placeholder="Kunde og adresse"
                    onChange={(e) => opdaterHoved({ kundeAdresse: e.target.value })}
                  />
                </label>
                <label className={labelCls} htmlFor="forsikring">
                  Forsikring (A)
                  <input
                    id="forsikring"
                    className={felt}
                    value={tilstand.hoved.forsikring}
                    placeholder="F.eks. 10 kA / TN-S"
                    onChange={(e) => opdaterHoved({ forsikring: e.target.value })}
                  />
                </label>
                <fieldset className="sm:col-span-2">
                  <legend className={labelCls}>Opgavetype</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {OPGAVETYPER.map((type) => {
                      const aktiv = tilstand.hoved.opgavetype === type.id
                      return (
                        <button
                          key={type.id}
                          type="button"
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold sm:text-sm ${
                            aktiv
                              ? "bg-slate-900 text-white"
                              : "border border-slate-200 bg-white text-slate-700 hover:border-amber-400"
                          }`}
                          aria-pressed={aktiv}
                          onClick={() => opdaterHoved({ opgavetype: type.id })}
                        >
                          {type.label}
                        </button>
                      )
                    })}
                  </div>
                </fieldset>
              </div>
            </section>

            <section className={`${kort} no-print`} aria-labelledby="kabel-log">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 id="kabel-log" className="text-sm font-semibold text-slate-900">
                    1. Kabel-demonteringslog
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Ét kabel pr. række — flere kabler kan pege på samme gl. gruppe/komponent.{" "}
                    <span className="tabular-nums">
                      {antalMaerket}/{tilstand.kabler.length} mærket
                    </span>
                  </p>
                </div>
                <button type="button" className={knapPrimaer} onClick={tilfoejKabel}>
                  + Tilføj kabel
                </button>
              </div>

              {tilstand.kabler.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                  Ingen kabler endnu. Tilføj kabel for mærkestrips og demonteringslog.
                </p>
              ) : (
                <ul className="mt-4 grid gap-3">
                  {tilstand.kabler.map((kab) => (
                    <li
                      key={kab.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold tracking-wide text-amber-700 uppercase">
                          Kabel {kab.labelNr}
                        </p>
                        <button
                          type="button"
                          className="text-xs font-semibold text-amber-700 hover:text-slate-900"
                          onClick={() => fjernKabel(kab.id)}
                        >
                          Fjern
                        </button>
                      </div>
                      <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        <label className={labelCls}>
                          Kabel-mærke
                          <input
                            className={felt}
                            list="forslag-maerke"
                            value={kab.maerke}
                            onChange={(e) => opdaterKabel(kab.id, { maerke: e.target.value })}
                          />
                        </label>
                        <label className={labelCls}>
                          Tilsluttet gl. gruppe / komponent
                          <input
                            className={felt}
                            list="forslag-gruppe"
                            placeholder="Gr. 1, Kiprelæ 1…"
                            value={kab.glGruppe}
                            onChange={(e) => opdaterKabel(kab.id, { glGruppe: e.target.value })}
                          />
                        </label>
                        <label className={labelCls}>
                          Kabeltype & lederfarver
                          <input
                            className={felt}
                            list="forslag-kabeltype"
                            placeholder="3G1,5 / 5G2,5…"
                            value={kab.kabeltype}
                            onChange={(e) => opdaterKabel(kab.id, { kabeltype: e.target.value })}
                          />
                        </label>
                        <label className={labelCls}>
                          Funktion / retning
                          <input
                            className={felt}
                            list="forslag-funktion"
                            value={kab.funktion}
                            onChange={(e) => opdaterKabel(kab.id, { funktion: e.target.value })}
                          />
                        </label>
                        <label className={labelCls}>
                          Forsyner / rum
                          <input
                            className={felt}
                            placeholder="Stikkontakter stue…"
                            value={kab.forsyner}
                            onChange={(e) => opdaterKabel(kab.id, { forsyner: e.target.value })}
                          />
                        </label>
                        <label className="mt-5 flex items-center gap-2 text-sm text-slate-800">
                          <input
                            type="checkbox"
                            className="accent-amber-500"
                            checked={kab.maerket}
                            onChange={(e) => opdaterKabel(kab.id, { maerket: e.target.checked })}
                          />
                          Mærket & afmonteret
                        </label>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <datalist id="forslag-maerke">
                {Array.from({ length: Math.max(tilstand.naesteKabelNr, 8) }, (_, i) => (
                  <option key={i} value={`K${i + 1}`} />
                ))}
              </datalist>
              <datalist id="forslag-gruppe">
                {GRUPPE_FORSLAG.map((v) => (
                  <option key={v} value={v} />
                ))}
              </datalist>
              <datalist id="forslag-kabeltype">
                {KABELTYPE_FORSLAG.map((v) => (
                  <option key={v} value={v} />
                ))}
              </datalist>
              <datalist id="forslag-funktion">
                {FUNKTION_FORSLAG.map((v) => (
                  <option key={v} value={v} />
                ))}
              </datalist>

              {kabelGrupper.length > 0 ? (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p className="text-xs font-semibold tracking-wide text-amber-800 uppercase">
                    Opsummering pr. gl. gruppe / komponent
                  </p>
                  <ul className="mt-2 grid gap-2">
                    {kabelGrupper.map(([gruppe, kabler]) => (
                      <li key={gruppe} className="text-sm text-slate-800">
                        <span className="font-semibold">{gruppe}</span>
                        <span className="text-slate-500">
                          {" "}
                          · {kabler.length} kabel{kabler.length === 1 ? "" : "er"}:{" "}
                          {kabler.map((k) => k.maerke || `Kabel ${k.labelNr}`).join(", ")}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className={`mt-3 w-full sm:w-auto ${knapPrimaer}`}
                    onClick={overfoerTilSkema}
                    disabled={tilstand.kabler.length === 0}
                  >
                    Overfør til nyt tavleskema (samler kabler pr. gruppe)
                  </button>
                </div>
              ) : null}
            </section>

            <section className={`${kort} no-print`} aria-labelledby="tavle-skema">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 id="tavle-skema" className="text-sm font-semibold text-slate-900">
                    2. Nyt tavleskema & tavle-hardware
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Fra én gruppe til fuld industritavle — sektioner og komponenttyper efter behov.
                  </p>
                </div>
                <button type="button" className={knapSekundaer} onClick={tilfoejSektion}>
                  + Tilføj felt/sektion
                </button>
              </div>

              <div className="mt-4 grid gap-4">
                {tilstand.sektioner.map((sek) => (
                  <div key={sek.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="flex flex-wrap items-end gap-2">
                      <label className={`${labelCls} min-w-[12rem] flex-1`}>
                        Sektion / felt
                        <input
                          className={felt}
                          value={sek.navn}
                          onChange={(e) => opdaterSektion(sek.id, { navn: e.target.value })}
                        />
                      </label>
                      <button
                        type="button"
                        className={knapPrimaer}
                        onClick={() => tilfoejKomponent(sek.id)}
                      >
                        + Tilføj tavlekomponent / gruppe
                      </button>
                      {tilstand.sektioner.length > 1 ? (
                        <button
                          type="button"
                          className="text-xs font-semibold text-amber-700"
                          onClick={() => fjernSektion(sek.id)}
                        >
                          Fjern sektion
                        </button>
                      ) : null}
                    </div>

                    {sek.komponenter.length === 0 ? (
                      <p className="mt-3 text-sm text-slate-500">Ingen komponenter i denne sektion.</p>
                    ) : (
                      <ul className="mt-3 grid gap-3">
                        {sek.komponenter.map((komp) => (
                          <li
                            key={komp.id}
                            className="rounded-lg border border-slate-200 bg-white p-3"
                          >
                            <div className="flex justify-end">
                              <button
                                type="button"
                                className="text-xs font-semibold text-amber-700"
                                onClick={() => fjernKomponent(sek.id, komp.id)}
                              >
                                Fjern
                              </button>
                            </div>
                            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                              <label className={labelCls}>
                                Komponenttype
                                <select
                                  className={felt}
                                  value={komp.type}
                                  onChange={(e) =>
                                    opdaterKomponent(sek.id, komp.id, { type: e.target.value })
                                  }
                                >
                                  {KOMPONENTTYPER.map((t) => (
                                    <option key={t.id} value={t.id}>
                                      {t.label}
                                    </option>
                                  ))}
                                </select>
                              </label>
                              <label className={labelCls}>
                                Nr. / betegnelse
                                <input
                                  className={felt}
                                  placeholder="F1, Q1, K1…"
                                  value={komp.nr}
                                  onChange={(e) =>
                                    opdaterKomponent(sek.id, komp.id, { nr: e.target.value })
                                  }
                                />
                              </label>
                              <label className={labelCls}>
                                Foranliggende RCD / gruppe
                                <input
                                  className={felt}
                                  placeholder="RCD 1, Gr. 2…"
                                  value={komp.foranliggende}
                                  onChange={(e) =>
                                    opdaterKomponent(sek.id, komp.id, {
                                      foranliggende: e.target.value,
                                    })
                                  }
                                />
                              </label>
                              <label className={labelCls}>
                                Værdi / data
                                <input
                                  className={felt}
                                  placeholder="B10, C16, Type 2 SPD…"
                                  value={komp.vaerdi}
                                  onChange={(e) =>
                                    opdaterKomponent(sek.id, komp.id, { vaerdi: e.target.value })
                                  }
                                />
                              </label>
                              <label className={`${labelCls} sm:col-span-2`}>
                                Kabel / tilslutning
                                <input
                                  className={felt}
                                  value={komp.kabel}
                                  onChange={(e) =>
                                    opdaterKomponent(sek.id, komp.id, { kabel: e.target.value })
                                  }
                                />
                              </label>
                              <label className={`${labelCls} sm:col-span-2 lg:col-span-3`}>
                                Beskrivelse / forsyner
                                <input
                                  className={felt}
                                  value={komp.beskrivelse}
                                  onChange={(e) =>
                                    opdaterKomponent(sek.id, komp.id, {
                                      beskrivelse: e.target.value,
                                    })
                                  }
                                />
                              </label>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section className={`${kort} no-print`} aria-labelledby="slutkontrol">
              <h2 id="slutkontrol" className="text-sm font-semibold text-slate-900">
                3. Slutkontrol & verifikation (DS/HD 60364)
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Tjeklisten tilpasser sig opgavetype ({opgaveLabel}) og valgte komponenter.
              </p>

              <ul className="mt-4 grid gap-2">
                {slutpunkter.map((punkt) => (
                  <li key={punkt.id}>
                    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800">
                      <input
                        type="checkbox"
                        className="mt-0.5 accent-amber-500"
                        checked={Boolean(tilstand.slutkontrol.afkrydset[punkt.id])}
                        onChange={(e) => skiftSlutpunkt(punkt.id, e.target.checked)}
                      />
                      <span>{punkt.tekst}</span>
                    </label>
                  </li>
                ))}
              </ul>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <label className={labelCls}>
                  R<sub>iso</sub> (MΩ)
                  <input
                    className={`${felt} tabular-nums`}
                    inputMode="decimal"
                    value={tilstand.slutkontrol.maalinger.riso}
                    onChange={(e) => opdaterMaaling("riso", e.target.value)}
                  />
                </label>
                <label className={labelCls}>
                  I<sub>k</sub> (A)
                  <input
                    className={`${felt} tabular-nums`}
                    inputMode="decimal"
                    value={tilstand.slutkontrol.maalinger.ik}
                    onChange={(e) => opdaterMaaling("ik", e.target.value)}
                  />
                </label>
                <label className={labelCls}>
                  RCD udløsningstid (ms)
                  <input
                    className={`${felt} tabular-nums`}
                    inputMode="decimal"
                    value={tilstand.slutkontrol.maalinger.rcdTid}
                    onChange={(e) => opdaterMaaling("rcdTid", e.target.value)}
                  />
                </label>
              </div>

              <label className={`${labelCls} mt-3`}>
                Noter / afvigelser
                <textarea
                  className={`${felt} min-h-24`}
                  value={tilstand.slutkontrol.noter}
                  onChange={(e) =>
                    setTilstand((nu) => ({
                      ...nu,
                      slutkontrol: { ...nu.slutkontrol, noter: e.target.value },
                    }))
                  }
                />
              </label>
              <label className={`${labelCls} mt-3`}>
                Udført af
                <input
                  className={felt}
                  value={tilstand.slutkontrol.signatur}
                  onChange={(e) =>
                    setTilstand((nu) => ({
                      ...nu,
                      slutkontrol: { ...nu.slutkontrol, signatur: e.target.value },
                    }))
                  }
                />
              </label>
            </section>
          </div>

          <aside className="no-print lg:sticky lg:top-4 lg:self-start">
            <div className="rounded-xl border border-slate-700 bg-slate-900 p-4 text-white shadow-sm">
              <p className="text-xs font-semibold tracking-wide text-amber-400 uppercase">
                Hurtigstatus
              </p>
              <dl className="mt-3 grid gap-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-400">Kabler</dt>
                  <dd className="font-semibold text-white tabular-nums">{tilstand.kabler.length}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-400">Mærket</dt>
                  <dd className="font-semibold text-white tabular-nums">
                    {antalMaerket}/{tilstand.kabler.length}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-400">Komponenter</dt>
                  <dd className="font-semibold text-white tabular-nums">
                    {tilstand.sektioner.reduce((n, s) => n + s.komponenter.length, 0)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-400">Slutkontrol</dt>
                  <dd className="font-semibold text-white tabular-nums">
                    {slutpunkter.filter((p) => tilstand.slutkontrol.afkrydset[p.id]).length}/
                    {slutpunkter.length}
                  </dd>
                </div>
              </dl>
              <button type="button" className={`mt-4 w-full ${knapPrimaer}`} onClick={() => window.print()}>
                Udskriv tavleskema & slutkontrol
              </button>
            </div>
          </aside>
        </div>

        {/* Printbart ark — kun synligt ved udskrift */}
        <div className="hidden print:block">
          <article className="sheet mx-auto max-w-3xl bg-white px-0 py-0">
            <div className="flex h-1.5 overflow-hidden rounded-full">
              <span className="w-3/4 bg-slate-900" />
              <span className="w-1/4 bg-amber-500" />
            </div>
            <header className="mt-5">
              <p className="text-xs font-semibold tracking-[0.16em] text-amber-600 uppercase">
                Tavleskema & slutkontrol
              </p>
              <h2 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
                {tilstand.hoved.tavlenavn || "Tavledokumentation"}
              </h2>
              <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-slate-500">Kunde / adresse</dt>
                  <dd>{tilstand.hoved.kundeAdresse || "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Opgavetype</dt>
                  <dd>{opgaveLabel}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Forsikring (A)</dt>
                  <dd>{tilstand.hoved.forsikring || "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Udført af</dt>
                  <dd>{tilstand.slutkontrol.signatur || "—"}</dd>
                </div>
              </dl>
            </header>

            <section className="mt-8 break-inside-avoid" aria-labelledby="print-kabler">
              <h3 id="print-kabler" className="text-lg font-semibold text-slate-900">
                Demonterede kabler
              </h3>
              {tilstand.kabler.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">Ingen kabler registreret.</p>
              ) : (
                <table className="mt-3 w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b-2 border-slate-900 text-[11px] uppercase text-slate-500">
                      <th className="py-1 pr-2">Mærke</th>
                      <th className="py-1 pr-2">Gl. gruppe</th>
                      <th className="py-1 pr-2">Type</th>
                      <th className="py-1 pr-2">Funktion</th>
                      <th className="py-1">Forsyner</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tilstand.kabler.map((kab) => (
                      <tr key={kab.id} className="border-b border-slate-200 align-top">
                        <td className="py-1.5 pr-2 font-semibold">{kab.maerke}</td>
                        <td className="py-1.5 pr-2">{kab.glGruppe || "—"}</td>
                        <td className="py-1.5 pr-2">{kab.kabeltype || "—"}</td>
                        <td className="py-1.5 pr-2">{kab.funktion || "—"}</td>
                        <td className="py-1.5">{kab.forsyner || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            <section className="mt-8" aria-labelledby="print-skema">
              <h3 id="print-skema" className="text-lg font-semibold text-slate-900">
                Nyt tavleskema
              </h3>
              {tilstand.sektioner.map((sek) => (
                <div key={sek.id} className="mt-4 break-inside-avoid">
                  <p className="text-sm font-semibold text-slate-900">{sek.navn}</p>
                  {sek.komponenter.length === 0 ? (
                    <p className="mt-1 text-sm text-slate-500">Ingen komponenter.</p>
                  ) : (
                    <table className="mt-2 w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-900 text-[11px] uppercase text-slate-500">
                          <th className="py-1 pr-2">Nr.</th>
                          <th className="py-1 pr-2">Type</th>
                          <th className="py-1 pr-2">Værdi</th>
                          <th className="py-1 pr-2">Kabel</th>
                          <th className="py-1">Forsyner</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sek.komponenter.map((komp) => (
                          <tr key={komp.id} className="border-b border-slate-200 align-top">
                            <td className="py-1.5 pr-2 font-semibold">
                              {komp.nr || "—"}
                              {komp.foranliggende ? (
                                <span className="mt-0.5 block text-xs font-normal text-slate-500">
                                  via {komp.foranliggende}
                                </span>
                              ) : null}
                            </td>
                            <td className="py-1.5 pr-2">{komponentLabel(komp.type)}</td>
                            <td className="py-1.5 pr-2">{komp.vaerdi || "—"}</td>
                            <td className="py-1.5 pr-2">{komp.kabel || "—"}</td>
                            <td className="py-1.5">{komp.beskrivelse || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              ))}
            </section>

            <section className="mt-8 break-inside-avoid" aria-labelledby="print-slut">
              <h3 id="print-slut" className="text-lg font-semibold text-slate-900">
                Slutkontrol
              </h3>
              <ul className="mt-2 grid gap-1 text-sm">
                {slutpunkter.map((punkt) => (
                  <li key={punkt.id} className="flex gap-2">
                    <span className="tabular-nums font-semibold">
                      {tilstand.slutkontrol.afkrydset[punkt.id] ? "☑" : "☐"}
                    </span>
                    <span>{punkt.tekst}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-slate-500">
                    R<sub>iso</sub>
                  </dt>
                  <dd className="tabular-nums">
                    {tilstand.slutkontrol.maalinger.riso
                      ? `${tilstand.slutkontrol.maalinger.riso} MΩ`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">
                    I<sub>k</sub>
                  </dt>
                  <dd className="tabular-nums">
                    {tilstand.slutkontrol.maalinger.ik
                      ? `${tilstand.slutkontrol.maalinger.ik} A`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">RCD tid</dt>
                  <dd className="tabular-nums">
                    {tilstand.slutkontrol.maalinger.rcdTid
                      ? `${tilstand.slutkontrol.maalinger.rcdTid} ms`
                      : "—"}
                  </dd>
                </div>
              </dl>
              {tilstand.slutkontrol.noter ? (
                <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">
                  {tilstand.slutkontrol.noter}
                </p>
              ) : null}
            </section>
          </article>
        </div>
      </div>
    </div>
  )
}
