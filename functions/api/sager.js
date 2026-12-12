import {
  checkPin,
  ensureSagerTable,
  json,
  optionsResponse,
  readJsonBody,
  requireDb,
} from "../_shared/sagerDb.js"

export async function onRequestOptions() {
  return optionsResponse()
}

/** GET /api/sager — liste over sager (uden fuld data). */
export async function onRequestGet(context) {
  const pin = checkPin(context)
  if (!pin.ok) return pin.response
  const dbCheck = requireDb(context)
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
export async function onRequestPost(context) {
  const pin = checkPin(context)
  if (!pin.ok) return pin.response
  const dbCheck = requireDb(context)
  if (!dbCheck.ok) return dbCheck.response

  const body = await readJsonBody(context.request)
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
