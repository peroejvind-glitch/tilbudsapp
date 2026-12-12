/**
 * Cloudflare Worker entrypoint: /api/sager* → D1, alt andet → Static Assets (Vite).
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, x-app-pin",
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
 * Tillad adgang hvis APP_PIN ikke er sat. Ellers kræves matchende x-app-pin.
 * @param {Request} request
 * @param {Env} env
 */
function checkPin(request, env) {
  const forventet = env?.APP_PIN
  if (forventet == null || String(forventet).trim() === "") {
    return { ok: true }
  }
  const sendt = request.headers.get("x-app-pin") ?? ""
  if (sendt === String(forventet)) {
    return { ok: true }
  }
  return { ok: false, response: json({ fejl: "Ugyldig eller manglende PIN" }, 401) }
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
async function listSager(request, env) {
  const pin = checkPin(request, env)
  if (!pin.ok) return pin.response
  const dbCheck = requireDb(env)
  if (!dbCheck.ok) return dbCheck.response

  await ensureSagerTable(dbCheck.db)
  const { results } = await dbCheck.db
    .prepare(
      `SELECT id, navn, kunde, adresse, total_ekskl_moms, opdateret_at
       FROM sager
       ORDER BY opdateret_at DESC`,
    )
    .all()

  return json({ sager: results ?? [] })
}

/** POST /api/sager — gem / opdater sag (INSERT OR REPLACE). */
async function upsertSag(request, env) {
  const pin = checkPin(request, env)
  if (!pin.ok) return pin.response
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
async function getSag(request, env, id) {
  const pin = checkPin(request, env)
  if (!pin.ok) return pin.response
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
async function deleteSag(request, env, id) {
  const pin = checkPin(request, env)
  if (!pin.ok) return pin.response
  const dbCheck = requireDb(env)
  if (!dbCheck.ok) return dbCheck.response

  if (!id) return json({ fejl: "Manglende id" }, 400)

  await ensureSagerTable(dbCheck.db)
  const resultat = await dbCheck.db.prepare(`DELETE FROM sager WHERE id = ?`).bind(id).run()
  const slettet = (resultat?.meta?.changes ?? 0) > 0
  if (!slettet) return json({ fejl: "Sag ikke fundet" }, 404)

  return json({ ok: true, id })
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

  if (path === "/api/sager") {
    if (request.method === "GET") return listSager(request, env)
    if (request.method === "POST") return upsertSag(request, env)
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
