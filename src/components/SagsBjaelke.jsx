import { useEffect, useState } from "react"
import {
  gemAppPin,
  hentSag,
  hentSagerListe,
  laesAppPin,
  sletSagISky,
} from "../utils/sagerApi.js"
import {
  sagsstatusLabel,
  sagsstatusToneKlasser,
} from "../utils/teknikerLog.js"

const kroner = new Intl.NumberFormat("da-DK", {
  style: "currency",
  currency: "DKK",
  maximumFractionDigits: 0,
})

const datoTekst = new Intl.DateTimeFormat("da-DK", {
  dateStyle: "medium",
  timeStyle: "short",
})

function GearIkon({ className = "h-4 w-4" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M19.4 13a7.7 7.7 0 0 0 .05-.99 7.7 7.7 0 0 0-.05-1l2.05-1.55a.5.5 0 0 0 .12-.64l-1.94-3.36a.5.5 0 0 0-.6-.22l-2.42.97a7.3 7.3 0 0 0-1.72-.99l-.36-2.57a.5.5 0 0 0-.5-.42h-3.88a.5.5 0 0 0-.5.42l-.36 2.57c-.61.24-1.18.57-1.72.99l-2.42-.97a.5.5 0 0 0-.6.22L2.38 8.82a.5.5 0 0 0 .12.64L4.55 11a7.7 7.7 0 0 0-.05 1c0 .33.02.66.05.99l-2.05 1.55a.5.5 0 0 0-.12.64l1.94 3.36a.5.5 0 0 0 .6.22l2.42-.97c.54.42 1.11.75 1.72.99l.36 2.57a.5.5 0 0 0 .5.42h3.88a.5.5 0 0 0 .5-.42l.36-2.57c.61-.24 1.18-.57 1.72-.99l2.42.97a.5.5 0 0 0 .6-.22l1.94-3.36a.5.5 0 0 0-.12-.64L19.4 13Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * @param {{
 *   sagsnavn: string,
 *   onSagsnavnChange: (navn: string) => void,
 *   skyGemt: boolean,
 *   statusTekst?: string,
 *   onGem: () => Promise<void> | void,
 *   onHent: (payload: object) => void,
 *   onNySag: () => void,
 *   gemmer?: boolean,
 * }} props
 */
export function SagsBjaelke({
  sagsnavn,
  onSagsnavnChange,
  skyGemt,
  statusTekst = "",
  onGem,
  onHent,
  onNySag,
  gemmer = false,
}) {
  const [hentAaben, setHentAaben] = useState(false)
  const [pinAaben, setPinAaben] = useState(false)
  const [pinVaerdi, setPinVaerdi] = useState(() => laesAppPin())
  const [liste, setListe] = useState([])
  const [henter, setHenter] = useState(false)
  const [fejl, setFejl] = useState("")

  useEffect(() => {
    if (!hentAaben) return
    let aktiv = true
    setHenter(true)
    setFejl("")
    hentSagerListe()
      .then((sager) => {
        if (aktiv) setListe(sager)
      })
      .catch((err) => {
        if (aktiv) setFejl(err?.message || "Kunne ikke hente sager")
      })
      .finally(() => {
        if (aktiv) setHenter(false)
      })
    return () => {
      aktiv = false
    }
  }, [hentAaben])

  async function indlaesSag(id) {
    setFejl("")
    try {
      const sag = await hentSag(id)
      if (!sag?.data) throw new Error("Sagen indeholder ingen data")
      onHent(sag)
      setHentAaben(false)
    } catch (err) {
      setFejl(err?.message || "Kunne ikke indlæse sag")
    }
  }

  async function sletSag(id, navn) {
    if (!window.confirm(`Slet sagen «${navn}» permanent fra skyen?`)) return
    setFejl("")
    try {
      await sletSagISky(id)
      setListe((nu) => nu.filter((s) => s.id !== id))
    } catch (err) {
      setFejl(err?.message || "Kunne ikke slette sag")
    }
  }

  function gemPin() {
    gemAppPin(pinVaerdi.trim())
    setPinAaben(false)
  }

  return (
    <div className="no-print border-b border-slate-800 bg-slate-950 text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-2 sm:flex-row sm:items-center sm:gap-3 sm:px-6">
        <div className="min-w-0 flex-1">
          <label className="sr-only" htmlFor="sagsnavn">
            Sagsnavn
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="sagsnavn"
              className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm font-semibold text-white outline-none placeholder:text-slate-500 focus:border-amber-500 sm:max-w-xs"
              lang="da"
              placeholder="Sagsnavn (kunde / adresse)"
              value={sagsnavn}
              onChange={(event) => onSagsnavnChange(event.target.value)}
            />
            <span
              className={`inline-flex shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                skyGemt
                  ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                  : "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
              }`}
            >
              {skyGemt ? "Gemt i skyen" : "Ikke gemt endnu"}
            </span>
            {statusTekst ? (
              <span className="text-[11px] text-slate-400">{statusTekst}</span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            disabled={gemmer}
            onClick={() => onGem()}
          >
            {gemmer ? "Gemmer…" : "Gem sag"}
          </button>
          <button
            type="button"
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            aria-expanded={hentAaben}
            onClick={() => setHentAaben((v) => !v)}
          >
            Hent sag
          </button>
          <button
            type="button"
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-400 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            onClick={() => {
              if (
                window.confirm(
                  "Start ny blank sag? Ulagede ændringer i den aktive sag gemmes kun lokalt, hvis du ikke har trykket Gem.",
                )
              ) {
                onNySag()
              }
            }}
          >
            Ny sag
          </button>
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:border-amber-400 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            aria-label="Adgangs-PIN"
            title="Adgangs-PIN til skyen"
            onClick={() => {
              setPinVaerdi(laesAppPin())
              setPinAaben((v) => !v)
            }}
          >
            <GearIkon />
          </button>
        </div>
      </div>

      {pinAaben ? (
        <div className="border-t border-slate-800 bg-slate-900/80 px-4 py-3 sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-end gap-2">
            <label className="block min-w-[12rem] flex-1 text-xs text-slate-400" htmlFor="app-pin">
              Adgangs-PIN (valgfri)
              <input
                id="app-pin"
                type="password"
                autoComplete="off"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
                value={pinVaerdi}
                onChange={(event) => setPinVaerdi(event.target.value)}
                placeholder="Samme som APP_PIN i Cloudflare"
              />
            </label>
            <button
              type="button"
              className="rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-950"
              onClick={gemPin}
            >
              Gem PIN
            </button>
            <button
              type="button"
              className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300"
              onClick={() => setPinAaben(false)}
            >
              Luk
            </button>
          </div>
        </div>
      ) : null}

      {hentAaben ? (
        <div className="border-t border-slate-800 bg-slate-900/90 px-4 py-3 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
                Gemte sager i skyen
              </p>
              <button
                type="button"
                className="text-xs font-semibold text-slate-400 hover:text-white"
                onClick={() => setHentAaben(false)}
              >
                Luk
              </button>
            </div>
            {fejl ? (
              <p className="mb-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                {fejl}
              </p>
            ) : null}
            {henter ? (
              <p className="text-sm text-slate-400">Henter sager…</p>
            ) : liste.length === 0 ? (
              <p className="text-sm text-slate-400">Ingen gemte sager endnu.</p>
            ) : (
              <ul className="grid max-h-64 gap-2 overflow-y-auto">
                {liste.map((sag) => (
                  <li
                    key={sag.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-white">{sag.navn}</p>
                        {sag.sagsstatus ? (
                          <span
                            className={`inline-flex shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${sagsstatusToneKlasser(sag.sagsstatus)}`}
                          >
                            {sagsstatusLabel(sag.sagsstatus)}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs text-slate-400 tabular-nums">
                        {sag.opdateret_at
                          ? datoTekst.format(new Date(sag.opdateret_at))
                          : "—"}
                        {" · "}
                        {kroner.format(Number(sag.total_ekskl_moms) || 0)} ekskl. moms
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        className="rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-semibold text-slate-950"
                        onClick={() => indlaesSag(sag.id)}
                      >
                        Åbn
                      </button>
                      <button
                        type="button"
                        className="rounded-lg border border-slate-600 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:border-red-400 hover:text-red-300"
                        onClick={() => sletSag(sag.id, sag.navn)}
                      >
                        Slet
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
