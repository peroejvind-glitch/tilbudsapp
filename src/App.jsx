import { useState } from "react"
import { OpgaveBygger } from "./components/OpgaveBygger.jsx"
import { TilbudsVisning } from "./components/TilbudsVisning.jsx"

export default function App() {
  const [tilbud, setTilbud] = useState({
    timepris: 550,
    avanceProcent: 25,
    kundenavn: "",
    adresse: "",
    linjer: [],
  })

  return (
    <div className="app-shell min-h-screen bg-desk text-ink lg:grid lg:h-dvh lg:grid-cols-[minmax(340px,440px)_1fr] lg:overflow-hidden">
      <OpgaveBygger tilbud={tilbud} onChange={setTilbud} />
      <TilbudsVisning tilbud={tilbud} />
    </div>
  )
}
