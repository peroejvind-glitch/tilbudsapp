/**
 * Cloudflare Worker entrypoint:
 * /api/login → adgangskontrol, /api/sager* → D1, /api/transskriber|/api/opsummer-log → AI,
 * alt andet → Static Assets (Vite).
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, x-app-password",
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  })
}

function optionsResponse() {
  return new Response(null, { status: 204, headers: CORS_HEADERS })
}

async function ensureSagerTable(db) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS sager (
        id TEXT PRIMARY KEY,
        navn TEXT NOT NULL,
        kunde TEXT,
        adresse TEXT,
        total_ekskl_moms REAL,
        data TEXT NOT NULL,
        opdateret_at TEXT NOT NULL
      )`,
    )
    .run()
}

/**
 * Forventet adgangskode: APP_PASSWORD med fallback til APP_PIN.
 * @param {Env} env
 * @returns {string|null}
 */
function forventetAdgangskode(env) {
  const fraPassword = env?.APP_PASSWORD
  if (fraPassword != null && String(fraPassword).trim() !== "") {
    return String(fraPassword)
  }
  const fraPin = env?.APP_PIN
  if (fraPin != null && String(fraPin).trim() !== "") {
    return String(fraPin)
  }
  return null
}

/**
 * Kræv matchende x-app-password når APP_PASSWORD/APP_PIN er sat.
 * @param {Request} request
 * @param {Env} env
 */
function checkPassword(request, env) {
  const forventet = forventetAdgangskode(env)
  if (forventet == null) {
    return { ok: true }
  }
  const sendt = request.headers.get("x-app-password") ?? ""
  if (sendt === forventet) {
    return { ok: true }
  }
  return { ok: false, response: json({ fejl: "Unauthorized" }, 401) }
}

/** POST /api/login — { password } → { ok: true } eller 401. */
async function login(request, env) {
  if (request.method !== "POST") {
    return json({ fejl: "Metode ikke tilladt" }, 405)
  }
  const body = await readJsonBody(request)
  const password = typeof body?.password === "string" ? body.password : ""
  const forventet = forventetAdgangskode(env)
  if (forventet == null) {
    // Ingen kode konfigureret — åben adgang (lokal/dev)
    return json({ ok: true })
  }
  if (password === forventet) {
    return json({ ok: true })
  }
  return json({ fejl: "Unauthorized" }, 401)
}

function requireDb(env) {
  const db = env?.DB
  if (!db) {
    return {
      ok: false,
      response: json(
        {
          fejl:
            "D1-binding mangler (env.DB). Bind databasen i Cloudflare Workers → Settings → Bindings.",
        },
        503,
      ),
    }
  }
  return { ok: true, db }
}

async function readJsonBody(request) {
  try {
    return await request.json()
  } catch {
    return null
  }
}

/** GET /api/sager — liste over sager (uden fuld data). */
async function listSager(_request, env) {
  const dbCheck = requireDb(env)
  if (!dbCheck.ok) return dbCheck.response

  await ensureSagerTable(dbCheck.db)
  const { results } = await dbCheck.db
    .prepare(
      `SELECT id, navn, kunde, adresse, total_ekskl_moms, opdateret_at, data
       FROM sager
       ORDER BY opdateret_at DESC`,
    )
    .all()

  const sager = (results ?? []).map((row) => {
    let sagsstatus = null
    try {
      const data = typeof row.data === "string" ? JSON.parse(row.data) : row.data
      const status = data?.teknikerLog?.sagsstatus
      if (typeof status === "string" && status) sagsstatus = status
    } catch {
      // ignorer korrupt data
    }
    return {
      id: row.id,
      navn: row.navn,
      kunde: row.kunde,
      adresse: row.adresse,
      total_ekskl_moms: row.total_ekskl_moms,
      opdateret_at: row.opdateret_at,
      sagsstatus,
    }
  })

  return json({ sager })
}

/** POST /api/sager — gem / opdater sag (INSERT OR REPLACE). */
async function upsertSag(request, env) {
  const dbCheck = requireDb(env)
  if (!dbCheck.ok) return dbCheck.response

  const body = await readJsonBody(request)
  if (!body || typeof body !== "object") {
    return json({ fejl: "Ugyldigt JSON-body" }, 400)
  }

  const id = typeof body.id === "string" && body.id.trim() ? body.id.trim() : null
  const navn = typeof body.navn === "string" && body.navn.trim() ? body.navn.trim() : null
  if (!id || !navn) {
    return json({ fejl: "id og navn er påkrævet" }, 400)
  }

  const kunde = typeof body.kunde === "string" ? body.kunde : ""
  const adresse = typeof body.adresse === "string" ? body.adresse : ""
  const total =
    typeof body.total_ekskl_moms === "number" && Number.isFinite(body.total_ekskl_moms)
      ? body.total_ekskl_moms
      : 0
  const dataObjekt = body.data != null ? body.data : body
  const data =
    typeof dataObjekt === "string" ? dataObjekt : JSON.stringify(dataObjekt)
  const opdateretAt =
    typeof body.opdateret_at === "string" && body.opdateret_at
      ? body.opdateret_at
      : new Date().toISOString()

  await ensureSagerTable(dbCheck.db)
  await dbCheck.db
    .prepare(
      `INSERT OR REPLACE INTO sager (id, navn, kunde, adresse, total_ekskl_moms, data, opdateret_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(id, navn, kunde, adresse, total, data, opdateretAt)
    .run()

  return json({
    ok: true,
    sag: {
      id,
      navn,
      kunde,
      adresse,
      total_ekskl_moms: total,
      opdateret_at: opdateretAt,
    },
  })
}

/** GET /api/sager/:id — hent fuld sag inkl. data. */
async function getSag(_request, env, id) {
  const dbCheck = requireDb(env)
  if (!dbCheck.ok) return dbCheck.response

  if (!id) return json({ fejl: "Manglende id" }, 400)

  await ensureSagerTable(dbCheck.db)
  const row = await dbCheck.db
    .prepare(
      `SELECT id, navn, kunde, adresse, total_ekskl_moms, data, opdateret_at
       FROM sager WHERE id = ?`,
    )
    .bind(id)
    .first()

  if (!row) return json({ fejl: "Sag ikke fundet" }, 404)

  let data = row.data
  try {
    data = typeof row.data === "string" ? JSON.parse(row.data) : row.data
  } catch {
    // behold rå streng
  }

  return json({
    sag: {
      id: row.id,
      navn: row.navn,
      kunde: row.kunde,
      adresse: row.adresse,
      total_ekskl_moms: row.total_ekskl_moms,
      opdateret_at: row.opdateret_at,
      data,
    },
  })
}

/** DELETE /api/sager/:id */
async function deleteSag(_request, env, id) {
  const dbCheck = requireDb(env)
  if (!dbCheck.ok) return dbCheck.response

  if (!id) return json({ fejl: "Manglende id" }, 400)

  await ensureSagerTable(dbCheck.db)
  const resultat = await dbCheck.db.prepare(`DELETE FROM sager WHERE id = ?`).bind(id).run()
  const slettet = (resultat?.meta?.changes ?? 0) > 0
  if (!slettet) return json({ fejl: "Sag ikke fundet" }, 404)

  return json({ ok: true, id })
}

function requireAi(env) {
  if (!env?.AI) {
    return {
      ok: false,
      response: json(
        {
          fejl:
            "Workers AI-binding mangler (env.AI). Tilføj ai.binding i wrangler.jsonc og deploy igen.",
        },
        503,
      ),
    }
  }
  return { ok: true }
}

function udtraekTekstFraWhisper(resultat) {
  if (!resultat) return ""
  if (typeof resultat === "string") return resultat.trim()
  if (typeof resultat.text === "string") return resultat.text.trim()
  if (typeof resultat.transcript === "string") return resultat.transcript.trim()
  if (Array.isArray(resultat.segments)) {
    return resultat.segments
      .map((s) => (typeof s?.text === "string" ? s.text : ""))
      .join(" ")
      .trim()
  }
  return ""
}

function parseAiJson(tekst) {
  if (!tekst || typeof tekst !== "string") return null
  const trimmet = tekst.trim()
  try {
    return JSON.parse(trimmet)
  } catch {
    // Prøv at finde første JSON-objekt i svaret
    const start = trimmet.indexOf("{")
    const slut = trimmet.lastIndexOf("}")
    if (start >= 0 && slut > start) {
      try {
        return JSON.parse(trimmet.slice(start, slut + 1))
      } catch {
        return null
      }
    }
    return null
  }
}

function normaliserAiSvar(parsed, fallbackTekst) {
  const opsummering =
    typeof parsed?.opsummering === "string" && parsed.opsummering.trim()
      ? parsed.opsummering.trim()
      : fallbackTekst
        ? `Gennemgang noteret: ${fallbackTekst.slice(0, 280)}${fallbackTekst.length > 280 ? "…" : ""}`
        : "Ingen opsummering kunne dannes."

  const tilArray = (vaerdi) => {
    if (!Array.isArray(vaerdi)) return []
    return vaerdi
      .map((x) => (typeof x === "string" ? x.trim() : String(x ?? "").trim()))
      .filter(Boolean)
  }

  return {
    opsummering,
    aftaltePunkter: tilArray(parsed?.aftaltePunkter),
    huskeliste: tilArray(parsed?.huskeliste),
  }
}

const SAGSLOG_SYSTEM_PROMPT = `Du er en dansk el-serviceteknikers assistent. Du får en rå tale-til-tekst-transskription af en (evt. lang) kundegennemgang på stedet.

Returnér KUN gyldigt JSON (ingen markdown, ingen forklaringer) med præcis denne struktur:
{
  "opsummering": "Præcis sagslog af hvad der blev gennemgået og aftalt. Dæk hele gennemgangen — også lange optagelser.",
  "aftaltePunkter": ["Konkrete arbejdsopgaver eller ekstraaftaler nævnt på optagelsen"],
  "huskeliste": ["Materialer, værktøj eller opmærksomhedspunkter nævnt på optagelsen"]
}

El-faglig ordliste (stav og forstå korrekt):
korrespondance, forfradåse, tændledning, gruppetavle, tavle, RCD, HPFI, PE, jordforbindelse, blænddæksel, kapsling, afbryder, udtag, installationskabel, DK-stik, N-leder, fase, kortslutningsstrøm, isolationstest, R_iso, Z_s, I_k.

Regler:
- Skriv på dansk.
- Vær konkret og teknisk korrekt ift. el-arbejde.
- Brug fagudtrykkene ovenfor, når de fremgår (også hvis Whisper har stavet dem forkert).
- Opfind ikke punkter der ikke fremgår af teksten.
- Tomme arrays er tilladt hvis intet relevant er nævnt.
- Afkort ikke midt i aftaler — opsummeringen skal dække hele teksten.`

/**
 * Læs lydbytes fra multipart eller raw audio body.
 * @returns {Promise<{ ok: true, audioBytes: Uint8Array } | { ok: false, response: Response }>}
 */
async function laesAudioBody(request) {
  let audioBytes
  let contentType = (request.headers.get("content-type") || "").toLowerCase()

  try {
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData()
      const fil = form.get("audio") ?? form.get("file") ?? form.get("lyd")
      if (!fil || typeof fil.arrayBuffer !== "function") {
        return {
          ok: false,
          response: json(
            {
              fejl:
                "Manglende lydfil. Send multipart-feltet «audio» (audio/webm eller audio/mp4).",
            },
            400,
          ),
        }
      }
      const type = (fil.type || "").toLowerCase()
      if (type && !type.startsWith("audio/") && type !== "application/octet-stream") {
        return {
          ok: false,
          response: json(
            { fejl: `Ugyldig filtype: ${type}. Forventer audio/webm eller audio/mp4.` },
            400,
          ),
        }
      }
      const buffer = await fil.arrayBuffer()
      audioBytes = new Uint8Array(buffer)
    } else if (contentType.startsWith("audio/") || contentType === "application/octet-stream") {
      const buffer = await request.arrayBuffer()
      audioBytes = new Uint8Array(buffer)
    } else {
      return {
        ok: false,
        response: json(
          {
            fejl:
              "Forventer multipart/form-data med feltet «audio», eller raw audio/webm / audio/mp4 body.",
          },
          400,
        ),
      }
    }
  } catch (err) {
    return {
      ok: false,
      response: json({ fejl: `Kunne ikke læse lydfil: ${err?.message || "ukendt fejl"}` }, 400),
    }
  }

  if (!audioBytes || audioBytes.byteLength < 64) {
    return { ok: false, response: json({ fejl: "Lydfilen er tom eller for kort." }, 400) }
  }

  // ~25 MB pr. bid — frontend sender typisk ~25 s bidder
  if (audioBytes.byteLength > 25 * 1024 * 1024) {
    return { ok: false, response: json({ fejl: "Lydfilen er for stor (max 25 MB pr. bid)." }, 413) }
  }

  return { ok: true, audioBytes }
}

async function koerWhisper(env, audioBytes) {
  let whisperResultat
  try {
    const base64 = uint8ToBase64(audioBytes)
    whisperResultat = await env.AI.run("@cf/openai/whisper-large-v3-turbo", {
      audio: base64,
      language: "da",
      task: "transcribe",
    })
  } catch {
    whisperResultat = await env.AI.run("@cf/openai/whisper", {
      audio: [...audioBytes],
    })
  }
  return udtraekTekstFraWhisper(whisperResultat)
}

/**
 * POST /api/transskriber — ren Whisper tale-til-tekst (dansk).
 * Query: ?kunTekst=true (anbefalet til 25s-bidder; springer altid LLM over).
 * Body: multipart/form-data med felt "audio", eller raw audio/*.
 * Returnerer { raaTekst }. Ved manglende kunTekst (ældre klienter) køres også opsummering.
 */
async function transskriber(request, env, url) {
  const aiCheck = requireAi(env)
  if (!aiCheck.ok) return aiCheck.response

  if (request.method !== "POST") {
    return json({ fejl: "Metode ikke tilladt" }, 405)
  }

  const kunTekst =
    url.searchParams.get("kunTekst") === "true" ||
    url.searchParams.get("kunTekst") === "1"

  const lyd = await laesAudioBody(request)
  if (!lyd.ok) return lyd.response

  let raaTekst = ""
  try {
    raaTekst = await koerWhisper(env, lyd.audioBytes)
  } catch (err) {
    return json(
      { fejl: `Tale-til-tekst fejlede: ${err?.message || "ukendt Workers AI-fejl"}` },
      502,
    )
  }

  if (kunTekst) {
    return json({ raaTekst: raaTekst || "" })
  }

  // Bagudkompatibilitet: uden kunTekst også danne opsummering i ét kald
  if (!raaTekst) {
    return json({
      raaTekst: "",
      opsummering: "Ingen tale kunne genkendes på optagelsen.",
      aftaltePunkter: [],
      huskeliste: [],
    })
  }

  const opsummeret = await koerOpsummering(env, raaTekst)
  return json({
    raaTekst,
    ...opsummeret,
  })
}

/**
 * POST /api/opsummer-log — AI-analyse af samlet transskription (lange gennemgange).
 * Body JSON: { tekst: string }
 */
async function opsummerLog(request, env) {
  const aiCheck = requireAi(env)
  if (!aiCheck.ok) return aiCheck.response

  if (request.method !== "POST") {
    return json({ fejl: "Metode ikke tilladt" }, 405)
  }

  const body = await readJsonBody(request)
  const tekst =
    typeof body?.tekst === "string"
      ? body.tekst
      : typeof body?.raaTekst === "string"
        ? body.raaTekst
        : ""

  if (!tekst.trim()) {
    return json({ fejl: "Manglende tekst. Send JSON { tekst: \"...\" }." }, 400)
  }

  // Undgå ekstremt store payloads (lange 15+ min gennemgange er typisk langt under)
  if (tekst.length > 200_000) {
    return json({ fejl: "Teksten er for lang (max 200.000 tegn)." }, 413)
  }

  const resultat = await koerOpsummering(env, tekst.trim())
  return json({
    raaTekst: tekst.trim(),
    ...resultat,
  })
}

async function koerOpsummering(env, raaTekst) {
  let parsed = null
  try {
    const llm = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
      messages: [
        { role: "system", content: SAGSLOG_SYSTEM_PROMPT },
        {
          role: "user",
          content: `Transskription af kundegennemgang (kan være sammensat af flere lydbidder):\n\n${raaTekst}`,
        },
      ],
      max_tokens: 1500,
      temperature: 0.2,
    })
    const svarTekst =
      typeof llm?.response === "string"
        ? llm.response
        : typeof llm === "string"
          ? llm
          : typeof llm?.result?.response === "string"
            ? llm.result.response
            : ""
    parsed = parseAiJson(svarTekst)
  } catch (err) {
    parsed = null
    console.error("LLM-opsummering fejlede:", err?.message || err)
  }

  return normaliserAiSvar(parsed, raaTekst)
}

function uint8ToBase64(bytes) {
  let binary = ""
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

/**
 * Router for /api/* — matcher Pages Functions-ruterne.
 * @param {Request} request
 * @param {Env} env
 * @param {URL} url
 */
async function handleApi(request, env, url) {
  if (request.method === "OPTIONS") {
    return optionsResponse()
  }

  const path = url.pathname.replace(/\/+$/, "") || "/"

  if (path === "/api/login") {
    if (request.method === "POST") return login(request, env)
    return json({ fejl: "Metode ikke tilladt" }, 405)
  }

  // Alle øvrige /api/* kræver gyldig x-app-password (når APP_PASSWORD/APP_PIN er sat)
  const auth = checkPassword(request, env)
  if (!auth.ok) return auth.response

  if (path === "/api/sager") {
    if (request.method === "GET") return listSager(request, env)
    if (request.method === "POST") return upsertSag(request, env)
    return json({ fejl: "Metode ikke tilladt" }, 405)
  }

  if (path === "/api/transskriber") {
    if (request.method === "POST") return transskriber(request, env, url)
    return json({ fejl: "Metode ikke tilladt" }, 405)
  }

  if (path === "/api/opsummer-log") {
    if (request.method === "POST") return opsummerLog(request, env)
    return json({ fejl: "Metode ikke tilladt" }, 405)
  }

  const match = path.match(/^\/api\/sager\/([^/]+)$/)
  if (match) {
    const id = decodeURIComponent(match[1])
    if (request.method === "GET") return getSag(request, env, id)
    if (request.method === "DELETE") return deleteSag(request, env, id)
    return json({ fejl: "Metode ikke tilladt" }, 405)
  }

  return json({ fejl: "Ikke fundet" }, 404)
}

export default {
  /**
   * @param {Request} request
   * @param {Env} env
   */
  async fetch(request, env) {
    const url = new URL(request.url)

    if (url.pathname.startsWith("/api/")) {
      return handleApi(request, env, url)
    }

    return env.ASSETS.fetch(request)
  },
}
