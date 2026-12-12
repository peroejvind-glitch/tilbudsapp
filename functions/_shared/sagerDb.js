const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, x-app-pin",
}

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  })
}

export function optionsResponse() {
  return new Response(null, { status: 204, headers: CORS_HEADERS })
}

export async function ensureSagerTable(db) {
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
 * Tillad adgang hvis APP_PIN ikke er sat. Ellers kræves matchende x-app-pin.
 * @param {EventContext} context
 */
export function checkPin(context) {
  const forventet = context.env?.APP_PIN
  if (forventet == null || String(forventet).trim() === "") {
    return { ok: true }
  }
  const sendt = context.request.headers.get("x-app-pin") ?? ""
  if (sendt === String(forventet)) {
    return { ok: true }
  }
  return { ok: false, response: json({ fejl: "Ugyldig eller manglende PIN" }, 401) }
}

export function requireDb(context) {
  const db = context.env?.DB
  if (!db) {
    return {
      ok: false,
      response: json(
        {
          fejl:
            "D1-binding mangler (env.DB). Bind databasen i Cloudflare Pages → Settings → Bindings.",
        },
        503,
      ),
    }
  }
  return { ok: true, db }
}

export async function readJsonBody(request) {
  try {
    return await request.json()
  } catch {
    return null
  }
}
