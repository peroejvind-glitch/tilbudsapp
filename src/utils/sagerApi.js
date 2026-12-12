const PIN_KEY = "eltilbud-app-pin"

export function laesAppPin() {
  try {
    return localStorage.getItem(PIN_KEY) ?? ""
  } catch {
    return ""
  }
}

export function gemAppPin(pin) {
  try {
    if (pin) localStorage.setItem(PIN_KEY, pin)
    else localStorage.removeItem(PIN_KEY)
  } catch {
    // ignore
  }
}

function headers(ekstra = {}) {
  const pin = laesAppPin()
  return {
    "Content-Type": "application/json",
    ...(pin ? { "x-app-pin": pin } : {}),
    ...ekstra,
  }
}

async function parseSvar(response) {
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
      (response.status === 404
        ? "Sky-API ikke fundet (HTTP 404). Deploy Cloudflare Worker + D1."
        : `HTTP ${response.status}`)
    throw new Error(fejl)
  }
  return data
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
  const pin = laesAppPin()
  const form = new FormData()
  const type = audioBlob?.type || "audio/webm"
  const endelse = type.includes("mp4") || type.includes("m4a") ? "m4a" : "webm"
  const navn = filnavn.includes(".") ? filnavn : `${filnavn}.${endelse}`
  form.append("audio", audioBlob, navn)

  const qs = kunTekst ? "?kunTekst=true" : ""
  const response = await fetch(`/api/transskriber${qs}`, {
    method: "POST",
    headers: {
      ...(pin ? { "x-app-pin": pin } : {}),
      // Lad browseren sætte multipart boundary — undgå Content-Type: application/json
    },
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
