/**
 * Lokal smoke-test af worker-adgangskontrol (uden D1/AI).
 */
import worker from "../src/worker.js"

const assets = {
  fetch: async () => new Response("asset", { status: 200 }),
}

async function call(path, { method = "GET", body, headers = {}, env = {} } = {}) {
  const init = { method, headers: { ...headers } }
  if (body !== undefined) {
    init.body = typeof body === "string" ? body : JSON.stringify(body)
    init.headers["Content-Type"] = init.headers["Content-Type"] || "application/json"
  }
  const response = await worker.fetch(
    new Request(`https://example.test${path}`, init),
    { ASSETS: assets, ...env },
  )
  const tekst = await response.text()
  let data = null
  try {
    data = tekst ? JSON.parse(tekst) : null
  } catch {
    data = tekst
  }
  return { status: response.status, data }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg)
}

const PASS = "hemmelig-kode"

const cases = []

{
  const r = await call("/api/login", {
    method: "POST",
    body: { password: PASS },
    env: { APP_PASSWORD: PASS },
  })
  assert(r.status === 200 && r.data?.ok === true, `login korrekt: ${JSON.stringify(r)}`)
  cases.push("login korrekt → 200 {ok:true}")
}

{
  const r = await call("/api/login", {
    method: "POST",
    body: { password: "forkert" },
    env: { APP_PASSWORD: PASS },
  })
  assert(r.status === 401, `login forkert: ${JSON.stringify(r)}`)
  cases.push("login forkert → 401")
}

{
  const r = await call("/api/login", {
    method: "POST",
    body: { password: PASS },
    env: { APP_PIN: PASS },
  })
  assert(r.status === 200 && r.data?.ok === true, `login via APP_PIN: ${JSON.stringify(r)}`)
  cases.push("login APP_PIN fallback → 200")
}

{
  const r = await call("/api/sager", { env: { APP_PASSWORD: PASS } })
  assert(r.status === 401, `sager uden header: ${JSON.stringify(r)}`)
  cases.push("/api/sager uden password → 401")
}

{
  const r = await call("/api/sager", {
    headers: { "x-app-password": "forkert" },
    env: { APP_PASSWORD: PASS },
  })
  assert(r.status === 401, `sager forkert header: ${JSON.stringify(r)}`)
  cases.push("/api/sager forkert password → 401")
}

{
  const r = await call("/api/sager", {
    headers: { "x-app-password": PASS },
    env: { APP_PASSWORD: PASS },
  })
  // 503 uden DB er OK — vigtigst er at auth slap igennem
  assert(r.status !== 401, `sager korrekt header: ${JSON.stringify(r)}`)
  cases.push(`/api/sager korrekt password → ${r.status} (ikke 401)`)
}

{
  const r = await call("/api/transskriber", {
    method: "POST",
    env: { APP_PASSWORD: PASS },
  })
  assert(r.status === 401, `transskriber uden header: ${JSON.stringify(r)}`)
  cases.push("/api/transskriber uden password → 401")
}

{
  const r = await call("/api/opsummer-log", {
    method: "POST",
    body: { tekst: "test" },
    env: { APP_PASSWORD: PASS },
  })
  assert(r.status === 401, `opsummer uden header: ${JSON.stringify(r)}`)
  cases.push("/api/opsummer-log uden password → 401")
}

{
  const r = await call("/api/transskriber", {
    method: "POST",
    headers: { "x-app-password": PASS },
    env: { APP_PASSWORD: PASS },
  })
  assert(r.status !== 401, `transskriber korrekt: ${JSON.stringify(r)}`)
  cases.push(`/api/transskriber korrekt password → ${r.status} (ikke 401)`)
}

{
  // Uden konfigureret kode: login og API er åbne
  const login = await call("/api/login", { method: "POST", body: { password: "" }, env: {} })
  assert(login.status === 200 && login.data?.ok === true, `åben login: ${JSON.stringify(login)}`)
  const sager = await call("/api/sager", { env: {} })
  assert(sager.status !== 401, `åben sager: ${JSON.stringify(sager)}`)
  cases.push("uden APP_PASSWORD: åben adgang")
}

console.log("OK — auth smoke-test:")
for (const c of cases) console.log(" -", c)
