import { useEffect, useRef, useState } from "react"
import { opsummerLog, transskriberLyd } from "../utils/sagerApi.js"
import {
  KVALITET_TJEKLISTE,
  SAGSSTATUS_VALG,
  nyLogId,
  sagsstatusToneKlasserLys,
  tilfoejHuskelistePunkter,
  tomTeknikerLog,
} from "../utils/teknikerLog.js"

/** Hvert lydklip sendes til Whisper for sig — undgår Cloudflare/Whisper timeout. */
const BID_MS = 25_000
/** Soft loft: mindst 15 min tilladt; stop automatisk efter 30 min hvis glemt. */
const MAX_OPTAGELSE_MS = 30 * 60 * 1000

const tidspunktFmt = new Intl.DateTimeFormat("da-DK", {
  dateStyle: "medium",
  timeStyle: "short",
})

function formatTimer(sekunder) {
  const s = Math.max(0, Math.floor(sekunder))
  const m = Math.floor(s / 60)
  const rest = s % 60
  return `${String(m).padStart(2, "0")}:${String(rest).padStart(2, "0")}`
}

function vaelgMimeType() {
  if (typeof MediaRecorder === "undefined") return ""
  const kandidater = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/aac",
  ]
  for (const type of kandidater) {
    if (MediaRecorder.isTypeSupported?.(type)) return type
  }
  return ""
}

function MikrofonIkon({ className = "h-7 w-7" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3Z" />
      <path d="M19 11a1 1 0 1 0-2 0 5 5 0 0 1-10 0 1 1 0 1 0-2 0 7 7 0 0 0 6 6.93V21H9a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-2v-3.07A7 7 0 0 0 19 11Z" />
    </svg>
  )
}

function StopIkon({ className = "h-6 w-6" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </svg>
  )
}

/**
 * @param {{
 *   teknikerLog: object,
 *   onChange: (updater: object | ((nu: object) => object)) => void,
 * }} props
 */
export function SagsLogbog({ teknikerLog, onChange }) {
  const log = {
    ...tomTeknikerLog(),
    ...(teknikerLog && typeof teknikerLog === "object" ? teknikerLog : {}),
  }

  const [manuelTekst, setManuelTekst] = useState("")
  const [optager, setOptager] = useState(false)
  const [sekunder, setSekunder] = useState(0)
  const [sender, setSender] = useState(false)
  const [fejl, setFejl] = useState("")
  const [statusMsg, setStatusMsg] = useState("")
  const [liveStatus, setLiveStatus] = useState("")
  const [nytHuskePunkt, setNytHuskePunkt] = useState("")

  const mediaRecorderRef = useRef(null)
  const chunksRef = useRef([])
  const streamRef = useRef(null)
  const mimeTypeRef = useRef("")
  const timerRef = useRef(null)
  const bidTimerRef = useRef(null)
  const startTidRef = useRef(0)
  const sessionRef = useRef({
    aktiv: false,
    afslutter: false,
    bidNr: 0,
    tekster: /** @type {Map<number, string>} */ (new Map()),
    pending: /** @type {Promise<void>[]} */ ([]),
    transskriberetAntal: 0,
  })
  const afslutLockRef = useRef(false)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (bidTimerRef.current) clearInterval(bidTimerRef.current)
      sessionRef.current.aktiv = false
      sessionRef.current.afslutter = true
      try {
        if (mediaRecorderRef.current?.state === "recording") {
          mediaRecorderRef.current.stop()
        }
      } catch {
        // ignore
      }
      stopTracks()
    }
  }, [])

  function stopTracks() {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop()
      streamRef.current = null
    }
  }

  function opdaterLiveStatus() {
    const s = sessionRef.current
    const bid = s.bidNr
    const klar = s.transskriberetAntal
    if (s.aktiv) {
      setLiveStatus(
        klar > 0
          ? `Optager… (bid ${klar} transskriberet${bid > klar ? `, bid ${klar + 1} behandles` : ""})`
          : bid > 0
            ? `Optager… (sender bid ${bid})`
            : "Optager…",
      )
    } else if (s.afslutter) {
      setLiveStatus(
        klar > 0
          ? `Afslutter… venter på bid ${klar}/${Math.max(bid, klar)}`
          : "Afslutter optagelse…",
      )
    }
  }

  function opdater(patch) {
    onChange((nu) => ({
      ...tomTeknikerLog(),
      ...(nu && typeof nu === "object" ? nu : {}),
      ...patch,
    }))
  }

  function saetStatus(id) {
    opdater({ sagsstatus: id })
  }

  function skiftTjek(id, checked) {
    opdater({
      tjekliste: {
        ...(log.tjekliste || {}),
        [id]: checked,
      },
    })
  }

  function saetMaaling(felt, vaerdi) {
    opdater({
      maalinger: {
        ...(log.maalinger || tomTeknikerLog().maalinger),
        [felt]: vaerdi,
      },
    })
  }

  function tilfoejLogIndlaeg(indlaeg) {
    onChange((nu) => {
      const basis = { ...tomTeknikerLog(), ...(nu && typeof nu === "object" ? nu : {}) }
      return {
        ...basis,
        logIndlaeg: [indlaeg, ...(Array.isArray(basis.logIndlaeg) ? basis.logIndlaeg : [])],
      }
    })
  }

  function tilfoejManuelNote() {
    const tekst = manuelTekst.trim()
    if (!tekst) return
    tilfoejLogIndlaeg({
      id: nyLogId(),
      tidspunkt: new Date().toISOString(),
      type: "manuel",
      tekst,
    })
    setManuelTekst("")
    setStatusMsg("Manuel note tilføjet")
  }

  function fjernLogIndlaeg(id) {
    onChange((nu) => {
      const basis = { ...tomTeknikerLog(), ...(nu && typeof nu === "object" ? nu : {}) }
      return {
        ...basis,
        logIndlaeg: (basis.logIndlaeg || []).filter((x) => x.id !== id),
      }
    })
  }

  function tilfoejHuskeManuelt() {
    const tekst = nytHuskePunkt.trim()
    if (!tekst) return
    onChange((nu) => {
      const basis = { ...tomTeknikerLog(), ...(nu && typeof nu === "object" ? nu : {}) }
      return {
        ...basis,
        huskeliste: tilfoejHuskelistePunkter(basis.huskeliste, [tekst]),
      }
    })
    setNytHuskePunkt("")
  }

  function fjernHuskePunkt(index) {
    onChange((nu) => {
      const basis = { ...tomTeknikerLog(), ...(nu && typeof nu === "object" ? nu : {}) }
      return {
        ...basis,
        huskeliste: (basis.huskeliste || []).filter((_, i) => i !== index),
      }
    })
  }

  function startMediaRecorder() {
    const stream = streamRef.current
    if (!stream) return
    const mimeType = mimeTypeRef.current
    const recorder = mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream)
    chunksRef.current = []
    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) chunksRef.current.push(event.data)
    }
    recorder.onstop = () => {
      void haandterBidStoppet(recorder.mimeType || mimeType || "audio/webm")
    }
    mediaRecorderRef.current = recorder
    // Hele bidet som én fil (komplet webm/mp4) — ikke timeslice midt i streamen
    recorder.start()
  }

  /**
   * Når en bid stoppes: send til Whisper, og genstart optager hvis sessionen stadig er aktiv.
   */
  async function haandterBidStoppet(mimeType) {
    const chunks = chunksRef.current
    chunksRef.current = []
    const session = sessionRef.current
    const skalGenstarte = session.aktiv && !session.afslutter

    if (skalGenstarte) {
      try {
        startMediaRecorder()
      } catch (err) {
        session.aktiv = false
        setOptager(false)
        setFejl(`Kunne ikke fortsætte optagelse: ${err?.message || "ukendt fejl"}`)
      }
    } else {
      mediaRecorderRef.current = null
    }

    if (!chunks.length) {
      if (session.afslutter) void afslutSessionEfterBidder()
      return
    }

    const bidNr = ++session.bidNr
    const blob = new Blob(chunks, { type: mimeType || "audio/webm" })
    opdaterLiveStatus()

    const arbejde = (async () => {
      try {
        const svar = await transskriberLyd(blob, {
          filnavn: `bid-${bidNr}`,
          kunTekst: true,
        })
        const tekst = typeof svar?.raaTekst === "string" ? svar.raaTekst.trim() : ""
        if (tekst) session.tekster.set(bidNr, tekst)
        session.transskriberetAntal += 1
        opdaterLiveStatus()
      } catch (err) {
        setFejl(
          `Bid ${bidNr} kunne ikke transskriberes: ${err?.message || "ukendt fejl"}. Fortsætter…`,
        )
        session.transskriberetAntal += 1
        opdaterLiveStatus()
      }
    })()

    session.pending.push(arbejde)
    await arbejde

    if (session.afslutter && !session.aktiv) {
      void afslutSessionEfterBidder()
    }
  }

  function samletTekstFraBidder() {
    const session = sessionRef.current
    const numre = [...session.tekster.keys()].sort((a, b) => a - b)
    return numre
      .map((n) => session.tekster.get(n))
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim()
  }

  async function afslutSessionEfterBidder() {
    const session = sessionRef.current
    if (!session.afslutter) return
    if (afslutLockRef.current) return
    if (mediaRecorderRef.current?.state === "recording") return

    afslutLockRef.current = true
    setSender(true)
    setOptager(false)
    setLiveStatus("Afslutter… venter på alle bidder")

    try {
      await Promise.allSettled([...session.pending])

      stopTracks()
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
      if (bidTimerRef.current) {
        clearInterval(bidTimerRef.current)
        bidTimerRef.current = null
      }

      const varighedSekunder = Math.max(
        0,
        Math.floor((Date.now() - (startTidRef.current || Date.now())) / 1000),
      )
      const raaTekst = samletTekstFraBidder()
      const antalBidder = session.bidNr
      session.afslutter = false
      setLiveStatus("")

      if (!raaTekst) {
        setFejl("Ingen tale kunne genkendes på optagelsen.")
        setStatusMsg("")
        return
      }

      setStatusMsg("Danner samlet opsummering…")
      setFejl("")
      try {
        const svar = await opsummerLog(raaTekst)
        const opsummering =
          typeof svar?.opsummering === "string" && svar.opsummering.trim()
            ? svar.opsummering.trim()
            : "Optagelse gemt uden opsummering."
        const aftaltePunkter = Array.isArray(svar?.aftaltePunkter) ? svar.aftaltePunkter : []
        const huskeFraAi = Array.isArray(svar?.huskeliste) ? svar.huskeliste : []

        const indlaeg = {
          id: nyLogId(),
          tidspunkt: new Date().toISOString(),
          type: "lyd",
          tekst: opsummering,
          opsummering,
          aftaltePunkter,
          huskeliste: huskeFraAi,
          raaTekst,
          varighedSekunder,
          antalBidder,
        }

        onChange((nu) => {
          const basis = { ...tomTeknikerLog(), ...(nu && typeof nu === "object" ? nu : {}) }
          return {
            ...basis,
            logIndlaeg: [indlaeg, ...(Array.isArray(basis.logIndlaeg) ? basis.logIndlaeg : [])],
            huskeliste: tilfoejHuskelistePunkter(basis.huskeliste, [
              ...huskeFraAi,
              ...aftaltePunkter,
            ]),
          }
        })
        setStatusMsg(
          `Lydgennemgang tilføjet (${formatTimer(varighedSekunder)}, ${antalBidder} bid)`,
        )
      } catch (err) {
        setFejl(err?.message || "Opsummering fejlede")
        setStatusMsg("")
        if (raaTekst) {
          onChange((nu) => {
            const basis = { ...tomTeknikerLog(), ...(nu && typeof nu === "object" ? nu : {}) }
            const indlaeg = {
              id: nyLogId(),
              tidspunkt: new Date().toISOString(),
              type: "lyd",
              tekst: raaTekst.slice(0, 500) + (raaTekst.length > 500 ? "…" : ""),
              opsummering: raaTekst.slice(0, 500),
              aftaltePunkter: [],
              huskeliste: [],
              raaTekst,
              varighedSekunder,
              antalBidder,
            }
            return {
              ...basis,
              logIndlaeg: [indlaeg, ...(Array.isArray(basis.logIndlaeg) ? basis.logIndlaeg : [])],
            }
          })
        }
      }
    } finally {
      setSender(false)
      setLiveStatus("")
      session.pending = []
      session.tekster = new Map()
      session.bidNr = 0
      session.transskriberetAntal = 0
      afslutLockRef.current = false
    }
  }

  async function startOptagelse() {
    setFejl("")
    setStatusMsg("")
    setLiveStatus("")
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setFejl("Din browser understøtter ikke lydoptagelse.")
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      mimeTypeRef.current = vaelgMimeType()
      afslutLockRef.current = false
      sessionRef.current = {
        aktiv: true,
        afslutter: false,
        bidNr: 0,
        tekster: new Map(),
        pending: [],
        transskriberetAntal: 0,
      }
      startMediaRecorder()
      startTidRef.current = Date.now()
      setSekunder(0)
      setOptager(true)
      setLiveStatus("Optager…")
      if (timerRef.current) clearInterval(timerRef.current)
      timerRef.current = setInterval(() => {
        const elapsed = Date.now() - startTidRef.current
        setSekunder(Math.floor(elapsed / 1000))
        if (elapsed >= MAX_OPTAGELSE_MS && sessionRef.current.aktiv) {
          setStatusMsg("Maks. 30 min nået — stopper og opsummerer…")
          stopOptagelse()
        }
      }, 250)
      if (bidTimerRef.current) clearInterval(bidTimerRef.current)
      bidTimerRef.current = setInterval(() => {
        if (!sessionRef.current.aktiv || sessionRef.current.afslutter) return
        const recorder = mediaRecorderRef.current
        if (recorder && recorder.state === "recording") {
          // Stop → onstop sender bid + genstarter ny recorder
          recorder.stop()
        }
      }, BID_MS)
    } catch (err) {
      stopTracks()
      sessionRef.current.aktiv = false
      setOptager(false)
      setFejl(
        err?.name === "NotAllowedError"
          ? "Mikrofonadgang nægtet. Tillad mikrofon i browseren."
          : `Kunne ikke starte optagelse: ${err?.message || "ukendt fejl"}`,
      )
    }
  }

  function stopOptagelse() {
    const session = sessionRef.current
    if (!session.aktiv && !mediaRecorderRef.current) {
      setOptager(false)
      stopTracks()
      return
    }
    session.aktiv = false
    session.afslutter = true
    setOptager(false)
    setSender(true)
    setLiveStatus("Afslutter… sender sidste bid")
    if (bidTimerRef.current) {
      clearInterval(bidTimerRef.current)
      bidTimerRef.current = null
    }
    const recorder = mediaRecorderRef.current
    if (recorder && recorder.state === "recording") {
      recorder.stop()
    } else {
      void afslutSessionEfterBidder()
    }
  }

  const antalTjek = KVALITET_TJEKLISTE.filter((p) => Boolean(log.tjekliste?.[p.id])).length
  const statusAktiv = SAGSSTATUS_VALG.find((v) => v.id === log.sagsstatus) || SAGSSTATUS_VALG[0]

  return (
    <div className="panel-scroll min-h-0 flex-1 bg-slate-50">
      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="flex flex-col gap-4">
          <section
            aria-labelledby="sagslog-status-titel"
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
          >
            <p className="text-xs font-semibold tracking-[0.16em] text-amber-600 uppercase">
              Sagslog &amp; Tekniker
            </p>
            <h2
              id="sagslog-status-titel"
              className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl"
            >
              Sagsstatus
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Hold styr på hvor sagen er — status gemmes med sagen og vises i arkivet.
            </p>
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Vælg sagsstatus">
              {SAGSSTATUS_VALG.map((valg) => {
                const aktiv = log.sagsstatus === valg.id
                return (
                  <button
                    key={valg.id}
                    type="button"
                    aria-pressed={aktiv}
                    className={`rounded-lg px-3 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                      aktiv
                        ? "bg-slate-900 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-amber-400"
                    }`}
                    onClick={() => saetStatus(valg.id)}
                  >
                    {valg.label}
                  </button>
                )
              })}
            </div>
            <p className="mt-3">
              <span
                className={`inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ${sagsstatusToneKlasserLys(statusAktiv.id)}`}
              >
                Aktiv: {statusAktiv.label}
              </span>
            </p>
          </section>

          <section
            aria-labelledby="indtal-titel"
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
          >
            <h2 id="indtal-titel" className="text-lg font-semibold text-slate-900">
              Indtal gennemgang
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Optag lange kundegennemgange (op til 30 min). Lyden deles i 25-sekunders bidder,
              transskriberes løbende og opsummeres samlet når du stopper.
            </p>

            <div className="mt-5 flex flex-col items-center gap-3">
              <button
                type="button"
                className={`relative flex h-24 w-24 items-center justify-center rounded-full text-white shadow-md transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-500 disabled:opacity-60 sm:h-28 sm:w-28 ${
                  optager
                    ? "bg-rose-600 hover:bg-rose-500"
                    : "bg-amber-500 hover:bg-amber-400"
                }`}
                disabled={sender && !optager}
                aria-pressed={optager}
                aria-label={optager ? "Stop optagelse" : "Start lydoptagelse"}
                onClick={() => (optager ? stopOptagelse() : startOptagelse())}
              >
                {optager ? (
                  <>
                    <span className="absolute inset-0 animate-ping rounded-full bg-rose-400/40" />
                    <StopIkon className="relative h-8 w-8" />
                  </>
                ) : (
                  <MikrofonIkon className="h-9 w-9" />
                )}
              </button>
              <div className="text-center" aria-live="polite">
                {optager ? (
                  <>
                    <p className="text-sm font-semibold text-rose-700 tabular-nums">
                      Optager · {formatTimer(sekunder)}
                    </p>
                    {liveStatus ? (
                      <p className="mt-1 text-xs font-medium text-slate-600">{liveStatus}</p>
                    ) : null}
                  </>
                ) : sender ? (
                  <p className="text-sm font-semibold text-amber-700">
                    {liveStatus || statusMsg || "Behandler optagelse…"}
                  </p>
                ) : (
                  <p className="text-sm text-slate-500">Tryk for at starte optagelse</p>
                )}
              </div>
            </div>

            {fejl ? (
              <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
                {fejl}
              </p>
            ) : null}
            {statusMsg && !fejl ? (
              <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                {statusMsg}
              </p>
            ) : null}

            <div className="mt-6 border-t border-slate-100 pt-5">
              <label className="block text-sm font-semibold text-slate-900" htmlFor="manuel-note">
                Hvad aftalte vi på stedet?
              </label>
              <p className="mt-1 text-xs text-slate-500">Manuel, tidsstemplet note til sagsloggen.</p>
              <textarea
                id="manuel-note"
                lang="da"
                rows={3}
                className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                placeholder="Fx: Kunden vil have ekstra udtag i stuen — aftalt til næste besøg."
                value={manuelTekst}
                onChange={(event) => setManuelTekst(event.target.value)}
              />
              <button
                type="button"
                className="mt-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
                disabled={!manuelTekst.trim()}
                onClick={tilfoejManuelNote}
              >
                Tilføj note
              </button>
            </div>
          </section>

          <section
            aria-labelledby="logbog-titel"
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h2 id="logbog-titel" className="text-lg font-semibold text-slate-900">
                Sagslog
              </h2>
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                {(log.logIndlaeg || []).length} indlæg
              </span>
            </div>
            {(log.logIndlaeg || []).length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Ingen indlæg endnu. Optag en gennemgang eller skriv en manuel note.
              </p>
            ) : (
              <ul className="mt-3 grid gap-3">
                {(log.logIndlaeg || []).map((indlaeg) => (
                  <li
                    key={indlaeg.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-500 tabular-nums">
                          {indlaeg.tidspunkt
                            ? tidspunktFmt.format(new Date(indlaeg.tidspunkt))
                            : "—"}
                          {" · "}
                          {indlaeg.type === "lyd" ? "Lydoptagelse" : "Manuel note"}
                          {indlaeg.type === "lyd" && indlaeg.varighedSekunder != null
                            ? ` · ${formatTimer(indlaeg.varighedSekunder)}`
                            : ""}
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-slate-900">
                          {indlaeg.tekst || indlaeg.opsummering || "—"}
                        </p>
                        {Array.isArray(indlaeg.aftaltePunkter) &&
                        indlaeg.aftaltePunkter.length > 0 ? (
                          <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-slate-600">
                            {indlaeg.aftaltePunkter.map((punkt) => (
                              <li key={punkt}>{punkt}</li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        className="shrink-0 text-xs font-semibold text-slate-400 hover:text-rose-600"
                        onClick={() => fjernLogIndlaeg(indlaeg.id)}
                      >
                        Fjern
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-4">
          <section
            aria-labelledby="tjekliste-titel"
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
          >
            <h2 id="tjekliste-titel" className="text-lg font-semibold text-slate-900">
              Før-jeg-kører-tjekliste
            </h2>
            <p className="mt-1 text-sm text-slate-500">Kvalitet &amp; lovkrav inden du forlader stedet.</p>
            <p className="mt-2 text-xs font-medium text-slate-500 tabular-nums" aria-live="polite">
              {antalTjek} af {KVALITET_TJEKLISTE.length} punkter
            </p>
            <div
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={KVALITET_TJEKLISTE.length}
              aria-valuenow={antalTjek}
              aria-label="Fremdrift på tjekliste"
            >
              <div
                className="h-full rounded-full bg-amber-500 transition-[width]"
                style={{
                  width: `${(antalTjek / Math.max(1, KVALITET_TJEKLISTE.length)) * 100}%`,
                }}
              />
            </div>
            <ul className="mt-4 grid gap-2">
              {KVALITET_TJEKLISTE.map((punkt) => (
                <li key={punkt.id}>
                  <label
                    className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-sm text-slate-800 hover:border-amber-300"
                    htmlFor={`tjek-${punkt.id}`}
                  >
                    <input
                      id={`tjek-${punkt.id}`}
                      type="checkbox"
                      className="mt-0.5 accent-amber-500"
                      checked={Boolean(log.tjekliste?.[punkt.id])}
                      onChange={(event) => skiftTjek(punkt.id, event.target.checked)}
                    />
                    <span>{punkt.label}</span>
                  </label>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="maalinger-titel"
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
          >
            <h2 id="maalinger-titel" className="text-lg font-semibold text-slate-900">
              Hurtige målefelter
            </h2>
            <p className="mt-1 text-sm text-slate-500">Verifikation — kompakt skema til slutkontrol.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-medium text-slate-500" htmlFor="maal-riso">
                R<sub>iso</sub> (MΩ)
                <input
                  id="maal-riso"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Fx 50"
                  value={log.maalinger?.riso ?? ""}
                  onChange={(event) => saetMaaling("riso", event.target.value)}
                />
              </label>
              <label className="block text-xs font-medium text-slate-500" htmlFor="maal-zs">
                Z<sub>s</sub> / I<sub>k</sub> (A)
                <input
                  id="maal-zs"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Fx 1,2 / 230"
                  value={log.maalinger?.zsIk ?? ""}
                  onChange={(event) => saetMaaling("zsIk", event.target.value)}
                />
              </label>
              <label className="block text-xs font-medium text-slate-500" htmlFor="maal-rcd">
                RCD udløsertid (ms)
                <input
                  id="maal-rcd"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Fx 28"
                  value={log.maalinger?.rcdTid ?? ""}
                  onChange={(event) => saetMaaling("rcdTid", event.target.value)}
                />
              </label>
              <label className="block text-xs font-medium text-slate-500" htmlFor="maal-tester">
                Tester-ID
                <input
                  id="maal-tester"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                  autoComplete="off"
                  lang="da"
                  spellCheck={false}
                  placeholder="Instrument / serienr."
                  value={log.maalinger?.testerId ?? ""}
                  onChange={(event) => saetMaaling("testerId", event.target.value)}
                />
              </label>
            </div>
          </section>

          <section
            aria-labelledby="huskeliste-titel"
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
          >
            <h2 id="huskeliste-titel" className="text-lg font-semibold text-slate-900">
              Huskeliste
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Materialer, værktøj og opmærksomhedspunkter — også fra lydoptagelser.
            </p>
            <div className="mt-3 flex gap-2">
              <input
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                lang="da"
                placeholder="Tilføj punkt…"
                value={nytHuskePunkt}
                onChange={(event) => setNytHuskePunkt(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault()
                    tilfoejHuskeManuelt()
                  }
                }}
              />
              <button
                type="button"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-amber-400 disabled:opacity-40"
                disabled={!nytHuskePunkt.trim()}
                onClick={tilfoejHuskeManuelt}
              >
                Tilføj
              </button>
            </div>
            {(log.huskeliste || []).length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">Ingen punkter endnu.</p>
            ) : (
              <ul className="mt-3 grid gap-1.5">
                {(log.huskeliste || []).map((punkt, index) => (
                  <li
                    key={`${punkt}-${index}`}
                    className="flex items-start justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm text-slate-800"
                  >
                    <span>{punkt}</span>
                    <button
                      type="button"
                      className="shrink-0 text-xs font-semibold text-slate-400 hover:text-rose-600"
                      onClick={() => fjernHuskePunkt(index)}
                      aria-label={`Fjern ${punkt}`}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
