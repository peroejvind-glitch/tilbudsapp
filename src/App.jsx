import { useEffect, useMemo, useState } from "react"
import { LoginSkaerm } from "./components/LoginSkaerm.jsx"
import { OpgaveBygger, PrisHovedtal } from "./components/OpgaveBygger.jsx"
import {
  ProjektdokumentPanel,
  ProjektdokumentVisning,
} from "./components/Projektdokument.jsx"
import { RundgangTjekliste } from "./components/RundgangTjekliste.jsx"
import { SagsBjaelke } from "./components/SagsBjaelke.jsx"
import { SagsLogbog } from "./components/SagsLogbog.jsx"
import { TavleDokumentation } from "./components/TavleDokumentation.jsx"
import { TilbudsVisning } from "./components/TilbudsVisning.jsx"
import { beregnTilbud } from "./utils/beregnTilbud.js"
import {
  AUTH_CLEARED_EVENT,
  erAutentificeret,
  gemSagTilSky,
  logUd,
  nySagId,
} from "./utils/sagerApi.js"
import {
  bygSagPayload,
  foreslaaSagsnavn,
  gemAktivSagLokalt,
  laesAktivSag,
  normaliserTeknikerLog,
  skrivTavleTilLocal,
  tomTeknikerLog,
  tomTilbud,
} from "./utils/sagState.js"

const kroner = new Intl.NumberFormat("da-DK", {
  style: "currency",
  currency: "DKK",
})

const tal = new Intl.NumberFormat("da-DK", {
  maximumFractionDigits: 1,
})

const RABAT_HURTIGKNAPPER = [0, 5, 10, 15]

function LynIkon({ className = "h-5 w-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M13.2 2.1 4.8 13.4c-.35.47-.01 1.13.58 1.13h5.02l-1.3 7.37c-.14.8.9 1.25 1.4.6l8.4-11.3c.35-.47.01-1.13-.58-1.13h-5.02l1.3-7.37c.14-.8-.9-1.25-1.4-.6Z" />
    </svg>
  )
}

function SalgsPanel({ tilbud, onChange }) {
  function saetFelt(felt, vaerdi) {
    onChange((nu) => ({ ...nu, [felt]: vaerdi }))
  }

  const rabatProcent = tilbud.rabatProcent ?? 0

  return (
    <aside
      aria-label="Salgsfase"
      className="no-print flex min-h-0 w-full flex-col border-r border-slate-200 bg-white text-slate-900"
    >
      <div className="panel-scroll min-h-0 flex-1 px-5 py-6">
        <header className="mb-6">
          <p className="text-xs font-semibold tracking-[0.16em] text-amber-600 uppercase">
            Salgsfase
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
            Tilbud & rabat
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Her sætter du avance og rabat til kunden. Tid og ca.-pris er allerede bygget i
            projekteringen.
          </p>
        </header>

        <section
          aria-labelledby="kunde-salg-titel"
          className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 shadow-sm"
        >
          <h2 id="kunde-salg-titel" className="text-sm font-semibold text-slate-900">
            Kunde
          </h2>
          <div className="mt-3 grid gap-3">
            <label className="block text-xs font-medium text-slate-500" htmlFor="kundenavn-salg">
              Kundenavn
              <input
                id="kundenavn-salg"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                autoComplete="name"
                lang="da"
                spellCheck={false}
                placeholder="Valgfrit"
                value={tilbud.kundenavn}
                onChange={(event) => saetFelt("kundenavn", event.target.value)}
              />
            </label>
            <label className="block text-xs font-medium text-slate-500" htmlFor="adresse-salg">
              Opgaveadresse
              <input
                id="adresse-salg"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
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

        <section
          className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          aria-labelledby="salg-kontrol-titel"
        >
          <h2 id="salg-kontrol-titel" className="text-sm font-semibold text-slate-900">
            Kontrolpanel
          </h2>

          <label className="mt-3 block text-xs font-medium text-slate-500" htmlFor="avance-salg">
            Materialeavance
            <span className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900">
              <input
                id="avance-salg"
                className="w-full bg-transparent text-sm tabular-nums outline-none"
                inputMode="decimal"
                autoComplete="off"
                value={tilbud.avanceProcent}
                onChange={(event) => saetFelt("avanceProcent", event.target.value)}
              />
              <span className="shrink-0 text-xs text-slate-400">%</span>
            </span>
          </label>

          <div className="mt-4">
            <p className="text-xs font-medium text-slate-500">Rabat</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {RABAT_HURTIGKNAPPER.map((procent) => {
                const aktiv = Number(rabatProcent) === procent
                return (
                  <button
                    key={procent}
                    type="button"
                    className={`rounded-lg px-3 py-1.5 text-sm font-semibold tabular-nums focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                      aktiv
                        ? "bg-slate-900 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-amber-400"
                    }`}
                    onClick={() => saetFelt("rabatProcent", procent)}
                  >
                    {procent} %
                  </button>
                )
              })}
            </div>
            <label className="mt-3 block text-xs font-medium text-slate-500" htmlFor="rabat-fri">
              Eller frit felt
              <span className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900">
                <input
                  id="rabat-fri"
                  className="w-full bg-transparent text-sm tabular-nums outline-none"
                  inputMode="decimal"
                  autoComplete="off"
                  value={rabatProcent}
                  onChange={(event) => saetFelt("rabatProcent", event.target.value)}
                />
                <span className="shrink-0 text-xs text-slate-400">%</span>
              </span>
            </label>
            {Number(rabatProcent) > 0 ? (
              <span className="mt-3 inline-flex rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                Rabat aktiv · {tal.format(Number(rabatProcent))} %
              </span>
            ) : null}
          </div>

          <label
            className="mt-5 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-800"
            htmlFor="vis-ca-pris"
          >
            <input
              id="vis-ca-pris"
              type="checkbox"
              className="mt-1 accent-amber-500"
              checked={Boolean(tilbud.visCaPris)}
              onChange={(event) => saetFelt("visCaPris", event.target.checked)}
            />
            <span>
              Vis som uforpligtende ca.-pris &amp; tidsoverslag
              <span className="mt-1 block text-xs text-slate-500">
                Kunden ser et prisinterval (±10 %) og forventet varighed i arbejdsdage.
              </span>
            </span>
          </label>
        </section>
      </div>
    </aside>
  )
}

function Overblikskort({ tilbud }) {
  const resultat = beregnTilbud(tilbud)
  const harLinjer = Array.isArray(tilbud.linjer) && tilbud.linjer.length > 0
  return (
    <section
      aria-label="Internt overblik"
      className="no-print shrink-0 border-b border-slate-200 bg-white px-4 py-3 sm:px-6"
    >
      <div className="mx-auto max-w-6xl">
        <p className="mb-2 text-xs text-slate-500">
          Overblik over opgaven — tid, materialer og ca.-pris. Samles i projektdokumentet til print.
          {!harLinjer ? " Tilføj opgaver til højre for at få tal her." : null}
        </p>
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,1.2fr)]">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 shadow-sm">
            <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Ca. tid
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {tal.format(resultat.samledeTimer)} t
              <span className="ml-2 text-sm font-medium text-slate-500">
                · ca. {tal.format(resultat.estimeretArbejdsdage)} dage
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              Basistid {tal.format(resultat.basisTimer ?? 0)} t
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 shadow-sm">
            <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Materialer (indkøb)
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {kroner.format(resultat.materialeKostpris)}
            </p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 shadow-sm">
            <PrisHovedtal resultat={resultat} />
          </div>
        </div>
      </div>
    </section>
  )
}

function initialState() {
  const gemt = laesAktivSag()
  if (gemt?.tilbud && typeof gemt.tilbud === "object") {
    return {
      fase: gemt.fase || "projektering",
      tilbud: { ...tomTilbud(), ...gemt.tilbud },
      teknikerLog: normaliserTeknikerLog(gemt.teknikerLog),
      sagId: gemt.sagId || null,
      sagsnavn: gemt.sagsnavn || foreslaaSagsnavn(gemt.tilbud),
      skySnapshot: gemt.skySnapshot || null,
      statusTekst: gemt.sagId ? "Genindlæst lokalt" : "",
    }
  }
  return {
    fase: "projektering",
    tilbud: tomTilbud(),
    teknikerLog: tomTeknikerLog(),
    sagId: null,
    sagsnavn: "",
    skySnapshot: null,
    statusTekst: "",
  }
}

export default function App() {
  const start = useMemo(() => initialState(), [])
  const [autentificeret, setAutentificeret] = useState(() => erAutentificeret())
  const [fase, setFase] = useState(start.fase)
  const [tilbud, setTilbud] = useState(start.tilbud)
  const [teknikerLog, setTeknikerLog] = useState(start.teknikerLog)
  const [sagId, setSagId] = useState(start.sagId)
  const [sagsnavn, setSagsnavn] = useState(start.sagsnavn)
  const [skySnapshot, setSkySnapshot] = useState(start.skySnapshot)
  const [statusTekst, setStatusTekst] = useState(start.statusTekst)
  const [gemmer, setGemmer] = useState(false)
  const [tavleRemountKey, setTavleRemountKey] = useState(0)

  const aktivFingerprint = useMemo(() => {
    return JSON.stringify({
      tilbud,
      fase,
      sagsnavn: foreslaaSagsnavn(tilbud, sagsnavn),
      teknikerLog,
    })
  }, [tilbud, fase, sagsnavn, teknikerLog])

  const skyGemt = Boolean(skySnapshot && skySnapshot === aktivFingerprint)

  useEffect(() => {
    function onAuthCleared() {
      setAutentificeret(false)
    }
    window.addEventListener(AUTH_CLEARED_EVENT, onAuthCleared)
    return () => window.removeEventListener(AUTH_CLEARED_EVENT, onAuthCleared)
  }, [])

  // Løbende lokal backup — aktivt arbejde mistes ikke ved reload
  useEffect(() => {
    if (!autentificeret) return
    gemAktivSagLokalt({
      version: 1,
      tilbud,
      fase,
      teknikerLog,
      sagId,
      sagsnavn: foreslaaSagsnavn(tilbud, sagsnavn),
      skySnapshot,
    })
  }, [autentificeret, tilbud, fase, teknikerLog, sagId, sagsnavn, skySnapshot])

  async function haandterGemSag() {
    setGemmer(true)
    setStatusTekst("Gemmer…")
    try {
      const id = sagId || nySagId()
      const payload = bygSagPayload({
        id,
        sagsnavn,
        tilbud,
        fase,
        teknikerLog,
      })
      await gemSagTilSky(payload)
      setSagId(id)
      setSagsnavn(payload.navn)
      const fingerprint = JSON.stringify({
        tilbud,
        fase,
        sagsnavn: payload.navn,
        teknikerLog,
      })
      setSkySnapshot(fingerprint)
      setStatusTekst(`Gemt i skyen ${new Date().toLocaleTimeString("da-DK")}`)
    } catch (err) {
      setStatusTekst(err?.message || "Kunne ikke gemme i skyen")
    } finally {
      setGemmer(false)
    }
  }

  function haandterHentSag(sag) {
    const data = sag.data && typeof sag.data === "object" ? sag.data : {}
    const naesteTilbud = { ...tomTilbud(), ...(data.tilbud || {}) }
    const naesteFase = data.fase || "projektering"
    const naesteLog = normaliserTeknikerLog(data.teknikerLog)
    const naesteNavn = sag.navn || data.sagsnavn || foreslaaSagsnavn(naesteTilbud)
    skrivTavleTilLocal(data.tavle ?? null)
    setTilbud(naesteTilbud)
    setTeknikerLog(naesteLog)
    setFase(naesteFase)
    setSagId(sag.id)
    setSagsnavn(naesteNavn)
    setTavleRemountKey((n) => n + 1)
    const fingerprint = JSON.stringify({
      tilbud: naesteTilbud,
      fase: naesteFase,
      sagsnavn: naesteNavn,
      teknikerLog: naesteLog,
    })
    setSkySnapshot(fingerprint)
    setStatusTekst("Indlæst fra skyen")
  }

  function haandterNySag() {
    skrivTavleTilLocal(null)
    setTilbud(tomTilbud())
    setTeknikerLog(tomTeknikerLog())
    setFase("projektering")
    setSagId(null)
    setSagsnavn("")
    setSkySnapshot(null)
    setTavleRemountKey((n) => n + 1)
    setStatusTekst("Ny blank sag")
  }

  const faseKnapper = [
    {
      id: "projektering",
      titel: "1. Projektering",
      under: "Rundgang & overblik",
    },
    {
      id: "dokument",
      titel: "2. Projektdokument",
      under: "Print til opgaven",
    },
    {
      id: "tavle",
      titel: "3. Tavle & Slutkontrol",
      under: "Kabellog & skema",
    },
    {
      id: "sagslog",
      titel: "4. Sagslog & Tekniker",
      under: "Status, lyd & tjek",
    },
    {
      id: "salg",
      titel: "5. Salgsfase",
      under: "Tilbud & rabat",
    },
  ]

  if (!autentificeret) {
    return <LoginSkaerm onSuccess={() => setAutentificeret(true)} />
  }

  return (
    <div className="app-shell app-shell-locked flex min-h-screen flex-col bg-slate-100 text-slate-900">
      <header className="no-print shrink-0 border-b border-slate-800 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 ring-1 ring-slate-700">
                <LynIkon className="h-5 w-5 text-amber-400" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold tracking-tight text-white">Eltilbud</p>
                <p className="text-[11px] text-slate-400">Tilbudsberegner til el-opgaver</p>
              </div>
            </div>
            <button
              type="button"
              className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:border-amber-400 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              onClick={() => {
                logUd()
                setAutentificeret(false)
              }}
            >
              Log ud
            </button>
          </div>

          <nav aria-label="Arbejdsfase" className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
            {faseKnapper.map((knap) => (
              <button
                key={knap.id}
                type="button"
                className={`rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold sm:px-3.5 sm:py-2 sm:text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                  fase === knap.id
                    ? "bg-white text-slate-900"
                    : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                }`}
                aria-pressed={fase === knap.id}
                onClick={() => setFase(knap.id)}
              >
                {knap.titel}
                <span className="mt-0.5 hidden text-xs font-normal opacity-75 sm:block">
                  {knap.under}
                </span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      <SagsBjaelke
        sagsnavn={sagsnavn}
        onSagsnavnChange={setSagsnavn}
        skyGemt={skyGemt}
        statusTekst={statusTekst}
        gemmer={gemmer}
        onGem={haandterGemSag}
        onHent={haandterHentSag}
        onNySag={haandterNySag}
      />

      {fase === "projektering" ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <Overblikskort tilbud={tilbud} />
          <div className="fase-paneler grid min-h-0 flex-1 lg:grid-cols-[minmax(320px,400px)_minmax(340px,1fr)] lg:items-start">
            <RundgangTjekliste tilbud={tilbud} onChange={setTilbud} />
            <OpgaveBygger tilbud={tilbud} onChange={setTilbud} />
          </div>
        </div>
      ) : null}

      {fase === "dokument" ? (
        <div className="fase-paneler grid min-h-0 flex-1 lg:grid-cols-[minmax(340px,440px)_1fr] lg:items-start">
          <ProjektdokumentPanel tilbud={tilbud} onChange={setTilbud} />
          <ProjektdokumentVisning tilbud={tilbud} onChange={setTilbud} />
        </div>
      ) : null}

      {fase === "tavle" ? (
        <div className="fase-paneler flex min-h-0 flex-1 flex-col">
          <TavleDokumentation
            key={tavleRemountKey}
            kundeAdresseForudfyld={[tilbud.kundenavn, tilbud.adresse]
              .map((v) => (typeof v === "string" ? v.trim() : ""))
              .filter(Boolean)
              .join(" — ")}
          />
        </div>
      ) : null}

      {fase === "sagslog" ? (
        <div className="fase-paneler flex min-h-0 flex-1 flex-col">
          <SagsLogbog teknikerLog={teknikerLog} onChange={setTeknikerLog} />
        </div>
      ) : null}

      {fase === "salg" ? (
        <div className="fase-paneler grid min-h-0 flex-1 lg:grid-cols-[minmax(340px,440px)_1fr] lg:items-start">
          <SalgsPanel tilbud={tilbud} onChange={setTilbud} />
          <TilbudsVisning tilbud={tilbud} />
        </div>
      ) : null}
    </div>
  )
}
