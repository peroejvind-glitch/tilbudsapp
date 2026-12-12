const PASSWORD_KEY = "eltilbud-app-password"
const AUTH_OK_KEY = "eltilbud-auth-ok"
const LEGACY_PIN_KEY = "eltilbud-app-pin"

export const AUTH_CLEARED_EVENT = "eltilbud-auth-cleared"

export function laesAppPassword() {
  try {
    const gemt = localStorage.getItem(PASSWORD_KEY)
    if (gemt != null) return gemt
    // Migrér evt. gammel PIN-nøgle
    const legacy = localStorage.getItem(LEGACY_PIN_KEY)
    if (legacy) {
      localStorage.setItem(PASSWORD_KEY, legacy)
      localStorage.setItem(AUTH_OK_KEY, "1")
      localStorage.removeItem(LEGACY_PIN_KEY)
      return legacy
    }
    return ""
  } catch {
    return ""
  }
}

export function erAutentificeret() {
  try {
    if (localStorage.getItem(AUTH_OK_KEY) === "1") return true
    // Bagudkompatibilitet: gemt PIN/password uden auth-flag
    const kode = localStorage.getItem(PASSWORD_KEY) || localStorage.getItem(LEGACY_PIN_KEY)
    return Boolean(kode)
  } catch {
    return false
  }
}

export function gemAppPassword(password) {
  try {
    if (password != null && password !== "") {
      localStorage.setItem(PASSWORD_KEY, password)
      localStorage.setItem(AUTH_OK_KEY, "1")
    } else {
      localStorage.removeItem(PASSWORD_KEY)
      localStorage.removeItem(AUTH_OK_KEY)
      localStorage.removeItem(LEGACY_PIN_KEY)
    }
  } catch {
    // ignore
  }
}

function markérGodkendt(password) {
  try {
    localStorage.setItem(PASSWORD_KEY, password ?? "")
    localStorage.setItem(AUTH_OK_KEY, "1")
    localStorage.removeItem(LEGACY_PIN_KEY)
  } catch {
    // ignore
  }
}

function rydAuth() {
  try {
    localStorage.removeItem(PASSWORD_KEY)
    localStorage.removeItem(AUTH_OK_KEY)
    localStorage.removeItem(LEGACY_PIN_KEY)
  } catch {
    // ignore
  }
}

/** @deprecated Brug laesAppPassword */
export function laesAppPin() {
  return laesAppPassword()
}

/** @deprecated Brug gemAppPassword */
export function gemAppPin(pin) {
  gemAppPassword(pin)
}

function rydAuthVed401(response) {
  if (response.status !== 401) return
  rydAuth()
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(AUTH_CLEARED_EVENT))
  }
}

function headers(ekstra = {}) {
  const password = laesAppPassword()
  return {
    "Content-Type": "application/json",
    ...(password ? { "x-app-password": password } : {}),
    ...ekstra,
  }
}

function authHeadersUdenJson(ekstra = {}) {
  const password = laesAppPassword()
  return {
    ...(password ? { "x-app-password": password } : {}),
    ...ekstra,
  }
}

async function parseSvar(response) {
  rydAuthVed401(response)

  const contentType = response.headers.get("content-type") || ""
  const tekst = await response.text()
  const serUdSomHtml =
    tekst.trimStart().startsWith("<!") || contentType.includes("text/html")

  if (serUdSomHtml) {
    throw new Error(
      "Sky-API er ikke tilgængelig her. Deploy til Cloudflare Workers med D1-binding (env.DB).",
    )
  }

  let data = null
  try {
    data = tekst ? JSON.parse(tekst) : null
  } catch {
    data = { fejl: tekst || "Ugyldigt svar" }
  }
  if (!response.ok) {
    const fejl =
      data?.fejl ||
      (response.status === 401
        ? "Unauthorized"
        : response.status === 404
          ? "Sky-API ikke fundet (HTTP 404). Deploy Cloudflare Worker + D1."
          : `HTTP ${response.status}`)
    throw new Error(fejl)
  }
  return data
}

/**
 * POST /api/login — godkender adgangskode og gemmer den lokalt ved succes.
 * @param {string} password
 */
export async function logInd(password) {
  const response = await fetch("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  })
  const data = await parseSvar(response)
  markérGodkendt(password)
  return data
}

export function logUd() {
  rydAuth()
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(AUTH_CLEARED_EVENT))
  }
}

export async function hentSagerListe() {
  const response = await fetch("/api/sager", { headers: headers() })
  const data = await parseSvar(response)
  return Array.isArray(data?.sager) ? data.sager : []
}

export async function hentSag(id) {
  const response = await fetch(`/api/sager/${encodeURIComponent(id)}`, {
    headers: headers(),
  })
  const data = await parseSvar(response)
  return data?.sag ?? null
}

export async function gemSagTilSky(payload) {
  const response = await fetch("/api/sager", {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(payload),
  })
  return parseSvar(response)
}

export async function sletSagISky(id) {
  const response = await fetch(`/api/sager/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: headers(),
  })
  return parseSvar(response)
}

/**
 * Send en lydbid til Whisper (dansk tale-til-tekst).
 * @param {Blob} audioBlob
 * @param {{ filnavn?: string, kunTekst?: boolean }} [opts]
 */
export async function transskriberLyd(audioBlob, opts = {}) {
  const filnavn = typeof opts === "string" ? opts : opts.filnavn || "gennemgang.webm"
  const kunTekst = typeof opts === "string" ? false : opts.kunTekst !== false
  const form = new FormData()
  const type = audioBlob?.type || "audio/webm"
  const endelse = type.includes("mp4") || type.includes("m4a") ? "m4a" : "webm"
  const navn = filnavn.includes(".") ? filnavn : `${filnavn}.${endelse}`
  form.append("audio", audioBlob, navn)

  const qs = kunTekst ? "?kunTekst=true" : ""
  const response = await fetch(`/api/transskriber${qs}`, {
    method: "POST",
    headers: authHeadersUdenJson(),
    body: form,
  })
  return parseSvar(response)
}

/**
 * AI-opsummering af samlet transskription (lange gennemgange).
 * @param {string} tekst
 */
export async function opsummerLog(tekst) {
  const response = await fetch("/api/opsummer-log", {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ tekst }),
  })
  return parseSvar(response)
}

export function nySagId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return `sag-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}
