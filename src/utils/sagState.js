import { beregnTilbud } from "./beregnTilbud.js"
import { nySagId } from "./sagerApi.js"
import { normaliserTeknikerLog, tomTeknikerLog } from "./teknikerLog.js"

export const AKTIV_SAG_KEY = "eltilbud-aktiv-sag-v1"
export const TAVLE_STORAGE_KEY = "eltilbud-tavle-v1"

export { tomTeknikerLog, normaliserTeknikerLog }

export function tomTilbud() {
  return {
    timepris: 695,
    avanceProcent: 25,
    rabatProcent: 0,
    visCaPris: false,
    kundenavn: "",
    adresse: "",
    linjer: [],
    rundgangAfkrydset: [],
    rundgangsNoter: "",
    manueltTidstillægProcent: 0,
    manueltTidstillægNote: "",
    pakkelisteAfkrydset: [],
    projektBilleder: [],
    besvaerlighedsGradId: "standard",
    inkluderServicevogn: false,
    inkluderSlutkontrol: false,
  }
}

export function foreslaaSagsnavn(tilbud, eksplicit = "") {
  if (typeof eksplicit === "string" && eksplicit.trim()) return eksplicit.trim()
  const kunde = (tilbud?.kundenavn ?? "").trim()
  const adresse = (tilbud?.adresse ?? "").trim()
  if (kunde && adresse) return `${kunde} — ${adresse}`
  if (kunde) return kunde
  if (adresse) return adresse
  return "Ny sag"
}

export function laesTavleFraLocal() {
  try {
    const raa = localStorage.getItem(TAVLE_STORAGE_KEY)
    if (!raa) return null
    return JSON.parse(raa)
  } catch {
    return null
  }
}

export function skrivTavleTilLocal(tavle) {
  try {
    if (tavle == null) localStorage.removeItem(TAVLE_STORAGE_KEY)
    else localStorage.setItem(TAVLE_STORAGE_KEY, JSON.stringify(tavle))
  } catch {
    // ignore
  }
}

export function bygSagPayload({
  id,
  sagsnavn,
  tilbud,
  fase,
  teknikerLog = tomTeknikerLog(),
  tavle = laesTavleFraLocal(),
}) {
  const resultat = beregnTilbud(tilbud)
  const navn = foreslaaSagsnavn(tilbud, sagsnavn)
  const opdateretAt = new Date().toISOString()
  return {
    id: id || nySagId(),
    navn,
    kunde: (tilbud?.kundenavn ?? "").trim(),
    adresse: (tilbud?.adresse ?? "").trim(),
    total_ekskl_moms: resultat.totalEksklMoms ?? 0,
    opdateret_at: opdateretAt,
    data: {
      version: 1,
      tilbud,
      tavle,
      fase: fase || "projektering",
      sagsnavn: navn,
      teknikerLog: normaliserTeknikerLog(teknikerLog),
    },
  }
}

export function laesAktivSag() {
  try {
    const raa = localStorage.getItem(AKTIV_SAG_KEY)
    if (!raa) return null
    const parsed = JSON.parse(raa)
    if (!parsed || typeof parsed !== "object") return null
    return parsed
  } catch {
    return null
  }
}

export function gemAktivSagLokalt(state) {
  try {
    localStorage.setItem(AKTIV_SAG_KEY, JSON.stringify(state))
  } catch {
    // ignore
  }
}
