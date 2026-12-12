import { useState } from "react"
import { logInd } from "../utils/sagerApi.js"

function LynIkon({ className = "h-7 w-7" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M13.2 2.1 4.8 13.4c-.35.47-.01 1.13.58 1.13h5.02l-1.3 7.37c-.14.8.9 1.25 1.4.6l8.4-11.3c.35-.47.01-1.13-.58-1.13h-5.02l1.3-7.37c.14-.8-.9-1.25-1.4-.6Z" />
    </svg>
  )
}

function OejeIkon({ skjult }) {
  if (skjult) {
    return (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M3 3l18 18M10.6 10.6a2.5 2.5 0 0 0 3.5 3.5M9.9 5.2A10.4 10.4 0 0 1 12 5c5 0 8.5 3.4 10 7-0.5 1.2-1.2 2.3-2.1 3.2M6.1 6.1C4.4 7.3 3.1 8.9 2 12c1.5 3.6 5 7 10 7 1.4 0 2.7-.3 3.9-.8"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )
  }
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  )
}

/**
 * Mobilvenlig login-boks. Vises indtil adgangskode er godkendt.
 * @param {{ onSuccess: () => void }} props
 */
export function LoginSkaerm({ onSuccess }) {
  const [password, setPassword] = useState("")
  const [visKode, setVisKode] = useState(false)
  const [fejl, setFejl] = useState("")
  const [sender, setSender] = useState(false)

  async function haandterSubmit(event) {
    event.preventDefault()
    setFejl("")
    setSender(true)
    try {
      await logInd(password)
      onSuccess()
    } catch (err) {
      const besked = err?.message || "Kunne ikke logge ind"
      setFejl(
        besked === "Unauthorized" || /401|ugyldig|forkert/i.test(besked)
          ? "Forkert adgangskode"
          : besked,
      )
    } finally {
      setSender(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-900 px-4 py-10 text-white">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(245,158,11,0.22), transparent 55%), radial-gradient(ellipse 60% 40% at 80% 100%, rgba(51,65,85,0.8), transparent)",
        }}
        aria-hidden="true"
      />

      <form
        onSubmit={haandterSubmit}
        className="relative w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-950/90 p-6 shadow-xl shadow-black/30 sm:p-8"
      >
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-800 ring-1 ring-slate-700">
            <LynIkon className="h-7 w-7 text-amber-400" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-white">Eltilbud</h1>
          <p className="mt-1 text-sm text-slate-400">Tilbudsberegner til el-opgaver</p>
        </div>

        {/* Skjult brugernavn hjælper password-managers / a11y */}
        <input
          type="text"
          name="username"
          autoComplete="username"
          value="eltilbud"
          readOnly
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
        />

        <label className="block text-xs font-medium text-slate-400" htmlFor="app-password">
          Adgangskode
          <span className="mt-1.5 flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-500/20">
            <input
              id="app-password"
              name="password"
              type={visKode ? "text" : "password"}
              autoComplete="current-password"
              autoFocus
              className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm text-white outline-none"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Indtast adgangskode"
            />
            <button
              type="button"
              className="shrink-0 rounded-lg p-2.5 text-slate-400 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
              aria-label={visKode ? "Skjul adgangskode" : "Vis adgangskode"}
              onClick={() => setVisKode((v) => !v)}
            >
              <OejeIkon skjult={!visKode} />
            </button>
          </span>
        </label>

        {fejl ? (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-200"
          >
            {fejl}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={sender}
          className="mt-5 w-full rounded-xl bg-amber-500 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          {sender ? "Logger ind…" : "Log ind"}
        </button>
      </form>
    </div>
  )
}
