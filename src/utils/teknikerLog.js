/** Sagsstatusvalg til Servicetekniker- & Sagslog-modulet. */
export const SAGSSTATUS_VALG = [
  { id: "planlagt", label: "Planlagt", tone: "slate" },
  { id: "i_gang", label: "I gang", tone: "amber" },
  { id: "mangler_stumper", label: "Mangler stumper", tone: "rose" },
  { id: "klar_til_faktura", label: "Klar til faktura", tone: "emerald" },
]

/** Faste før-jeg-kører kontrolpunkter (kvalitet & lovkrav). */
export const KVALITET_TJEKLISTE = [
  {
    id: "rcd_testet",
    label: "RCD testet med testknap og udløserstrøm",
  },
  {
    id: "pe_verificeret",
    label: "PE/jordforbindelse verificeret",
  },
  {
    id: "grupper_maerket",
    label: "Nye grupper/komponenter mærket i tavle",
  },
  {
    id: "kapsling_monteret",
    label: "Kapsling/blænddæksler monteret og tæt",
  },
  {
    id: "kunde_instrueret",
    label: "Kunden instrueret og opryddet",
  },
]

export function tomTeknikerLog() {
  return {
    sagsstatus: "planlagt",
    logIndlaeg: [],
    huskeliste: [],
    tjekliste: Object.fromEntries(KVALITET_TJEKLISTE.map((p) => [p.id, false])),
    maalinger: {
      riso: "",
      zsIk: "",
      rcdTid: "",
      testerId: "",
    },
  }
}

export function normaliserTeknikerLog(raa) {
  const basis = tomTeknikerLog()
  if (!raa || typeof raa !== "object") return basis

  const statusOk = SAGSSTATUS_VALG.some((v) => v.id === raa.sagsstatus)
  const tjekliste = { ...basis.tjekliste }
  if (raa.tjekliste && typeof raa.tjekliste === "object") {
    for (const punkt of KVALITET_TJEKLISTE) {
      tjekliste[punkt.id] = Boolean(raa.tjekliste[punkt.id])
    }
  }

  const maalinger = {
    ...basis.maalinger,
    ...(raa.maalinger && typeof raa.maalinger === "object" ? raa.maalinger : {}),
  }

  return {
    sagsstatus: statusOk ? raa.sagsstatus : basis.sagsstatus,
    logIndlaeg: Array.isArray(raa.logIndlaeg) ? raa.logIndlaeg : [],
    huskeliste: tilfoejHuskelistePunkter(
      [],
      Array.isArray(raa.huskeliste) ? raa.huskeliste : [],
    ),
    tjekliste,
    maalinger: {
      riso: String(maalinger.riso ?? ""),
      zsIk: String(maalinger.zsIk ?? ""),
      rcdTid: String(maalinger.rcdTid ?? ""),
      testerId: String(maalinger.testerId ?? ""),
    },
  }
}

export function sagsstatusLabel(id) {
  return SAGSSTATUS_VALG.find((v) => v.id === id)?.label ?? "Planlagt"
}

/** Badge-klasser til mørk baggrund (sagsarkiv). */
export function sagsstatusToneKlasser(id) {
  const tone = SAGSSTATUS_VALG.find((v) => v.id === id)?.tone ?? "slate"
  switch (tone) {
    case "amber":
      return "bg-amber-500/20 text-amber-200 ring-1 ring-amber-500/40"
    case "rose":
      return "bg-rose-500/20 text-rose-200 ring-1 ring-rose-500/40"
    case "emerald":
      return "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40"
    default:
      return "bg-slate-500/20 text-slate-200 ring-1 ring-slate-500/40"
  }
}

/** Badge-klasser til lys baggrund (sagslog-panel). */
export function sagsstatusToneKlasserLys(id) {
  const tone = SAGSSTATUS_VALG.find((v) => v.id === id)?.tone ?? "slate"
  switch (tone) {
    case "amber":
      return "bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-200"
    case "rose":
      return "bg-rose-50 text-rose-900 ring-1 ring-inset ring-rose-200"
    case "emerald":
      return "bg-emerald-50 text-emerald-900 ring-1 ring-inset ring-emerald-200"
    default:
      return "bg-slate-100 text-slate-800 ring-1 ring-inset ring-slate-200"
  }
}

export function nyLogId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/** Tilføj unikke tekstpunkter til huskeliste (bevarer rækkefølge). */
export function tilfoejHuskelistePunkter(eksisterende, nye) {
  const liste = Array.isArray(eksisterende) ? [...eksisterende] : []
  const set = new Set(liste.map((x) => x.toLowerCase()))
  for (const punkt of Array.isArray(nye) ? nye : []) {
    if (typeof punkt !== "string") continue
    const trimmet = punkt.trim()
    if (!trimmet) continue
    const noegle = trimmet.toLowerCase()
    if (set.has(noegle)) continue
    set.add(noegle)
    liste.push(trimmet)
  }
  return liste
}
