import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv } from "vite"

/**
 * Lokal Vite-middleware der spejler workerens adgangskontrol,
 * så login-skærmen kan testes uden wrangler.
 */
function localAuthPlugin(password) {
  const forventet =
    password != null && String(password).trim() !== "" ? String(password) : null

  function sendJson(res, status, data) {
    res.statusCode = status
    res.setHeader("Content-Type", "application/json; charset=utf-8")
    res.end(JSON.stringify(data))
  }

  return {
    name: "local-auth",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url || ""
        if (!url.startsWith("/api/")) return next()

        if (req.method === "OPTIONS") {
          res.statusCode = 204
          res.end()
          return
        }

        const path = url.split("?")[0].replace(/\/+$/, "") || "/"

        if (path === "/api/login") {
          if (req.method !== "POST") {
            sendJson(res, 405, { fejl: "Metode ikke tilladt" })
            return
          }
          let raw = ""
          req.on("data", (chunk) => {
            raw += chunk
          })
          req.on("end", () => {
            let body = null
            try {
              body = raw ? JSON.parse(raw) : null
            } catch {
              body = null
            }
            const sendt = typeof body?.password === "string" ? body.password : ""
            if (forventet == null || sendt === forventet) {
              sendJson(res, 200, { ok: true })
            } else {
              sendJson(res, 401, { fejl: "Unauthorized" })
            }
          })
          return
        }

        if (forventet != null) {
          const sendt = req.headers["x-app-password"] ?? ""
          if (sendt !== forventet) {
            sendJson(res, 401, { fejl: "Unauthorized" })
            return
          }
        }

        // Auth OK, men Vite har ikke D1/AI — lad øvrige handlers / SPA tage over
        // (returnerer typisk HTML → klienten viser deploy-fejl, hvilket er forventet lokalt)
        next()
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "")
  const appPassword = env.APP_PASSWORD || env.APP_PIN || process.env.APP_PASSWORD || process.env.APP_PIN || "dev"

  return {
    plugins: [react(), tailwindcss(), localAuthPlugin(appPassword)],
    server: {
      host: "0.0.0.0",
      port: 5173,
      strictPort: true,
    },
  }
})
