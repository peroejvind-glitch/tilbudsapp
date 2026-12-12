import {
  checkPin,
  ensureSagerTable,
  json,
  optionsResponse,
  requireDb,
} from "../../_shared/sagerDb.js"

export async function onRequestOptions() {
  return optionsResponse()
}

function sagId(context) {
  const id = context.params?.id
  return typeof id === "string" ? decodeURIComponent(id) : ""
}

/** GET /api/sager/:id — hent fuld sag inkl. data. */
export async function onRequestGet(context) {
  const pin = checkPin(context)
  if (!pin.ok) return pin.response
  const dbCheck = requireDb(context)
  if (!dbCheck.ok) return dbCheck.response

  const id = sagId(context)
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
export async function onRequestDelete(context) {
  const pin = checkPin(context)
  if (!pin.ok) return pin.response
  const dbCheck = requireDb(context)
  if (!dbCheck.ok) return dbCheck.response

  const id = sagId(context)
  if (!id) return json({ fejl: "Manglende id" }, 400)

  await ensureSagerTable(dbCheck.db)
  const resultat = await dbCheck.db.prepare(`DELETE FROM sager WHERE id = ?`).bind(id).run()
  const slettet = (resultat?.meta?.changes ?? 0) > 0
  if (!slettet) return json({ fejl: "Sag ikke fundet" }, 404)

  return json({ ok: true, id })
}
