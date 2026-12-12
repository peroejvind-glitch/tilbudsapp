import {
  SERVICEVOGN_PRIS,
  SLUTKONTROL_TIMER,
  findBesvaerlighedsGrad,
  findMonteringsMetode,
} from "../data/elKatalog.js"

const MOMS_SATS = 0.25
const TIMER_PR_ARBEJDSPAG = 7.5

function tilTal(vaerdi) {
  if (typeof vaerdi === "number" && Number.isFinite(vaerdi)) {
    return vaerdi < 0 ? 0 : vaerdi
  }
  if (typeof vaerdi === "string") {
    const tal = Number(vaerdi.trim().replace(/\s/g, "").replace(",", "."))
    if (!Number.isFinite(tal) || tal < 0) return 0
    return tal
  }
  return 0
}

function rundoere(tal) {
  return Math.round(tal * 100 + Number.EPSILON) / 100
}

function afrundTilHalveDage(timer) {
  return Math.round((timer / TIMER_PR_ARBEJDSPAG) * 2) / 2
}

export function beregnTilbud({
  linjer = [],
  timepris = 0,
  avanceProcent = 0,
  rabatProcent = 0,
  visCaPris = false,
  besvaerlighedsGradId = "standard",
  inkluderServicevogn = false,
  inkluderSlutkontrol = false,
} = {}) {
  const sikkerTimepris = tilTal(timepris)
  const sikkerAvance = tilTal(avanceProcent)
  const sikkerRabat = Math.min(tilTal(rabatProcent), 100)
  const avanceFaktor = 1 + sikkerAvance / 100
  const liste = Array.isArray(linjer) ? linjer : []
  const besvaerlighed = findBesvaerlighedsGrad(besvaerlighedsGradId)
  const besvaerlighedsFaktor = besvaerlighed.faktor

  let materialeKostpris = 0

  const specifikation = liste.map((linje, index) => {
    const antal = tilTal(linje?.antal)
    const timerPrEnhed = tilTal(linje?.timer)
    const materialepris = tilTal(linje?.materialepris)
    const metode = findMonteringsMetode(linje?.monteringsMetodeId)
    const tidsFaktor = metode?.tidsFaktor ?? 1
    const ekstraMateriale = metode?.ekstraMaterialePris ?? 0
    const kostpris = rundoere(antal * (materialepris + ekstraMateriale))
    materialeKostpris = rundoere(materialeKostpris + kostpris)
    const arbejdstimer = rundoere(antal * timerPrEnhed * tidsFaktor * besvaerlighedsFaktor)
    const materialer = rundoere(kostpris * avanceFaktor)
    const arbejdslon = rundoere(arbejdstimer * sikkerTimepris)
    const iAlt = rundoere(materialer + arbejdslon)
    const navn = typeof linje?.navn === "string" ? linje.navn.trim() : ""

    return {
      id: linje?.id ?? `linje-${index}`,
      navn,
      beskrivelse: typeof linje?.beskrivelse === "string" ? linje.beskrivelse.trim() : "",
      enhed: typeof linje?.enhed === "string" && linje.enhed ? linje.enhed : "stk",
      antal,
      materialer,
      timer: arbejdstimer,
      arbejdslon,
      iAlt,
      fritekst: Boolean(linje?.fritekst),
      monteringsMetodeNavn: metode?.navn ?? null,
      kategori: typeof linje?.kategori === "string" ? linje.kategori : null,
    }
  })

  if (inkluderServicevogn) {
    const materialer = rundoere(SERVICEVOGN_PRIS)
    materialeKostpris = rundoere(materialeKostpris + materialer)
    specifikation.push({
      id: "tilvalg-servicevogn",
      navn: "Servicevogn/kørsel",
      beskrivelse: "Fast tillæg for servicevogn og kørsel",
      enhed: "stk",
      antal: 1,
      materialer,
      timer: 0,
      arbejdslon: 0,
      iAlt: materialer,
      fritekst: false,
      monteringsMetodeNavn: null,
      kategori: null,
      tilvalg: true,
    })
  }

  if (inkluderSlutkontrol) {
    const timer = rundoere(SLUTKONTROL_TIMER)
    const arbejdslon = rundoere(timer * sikkerTimepris)
    specifikation.push({
      id: "tilvalg-slutkontrol",
      navn: "Lovpligtig slutkontrol & test",
      beskrivelse: "Lovpligtig slutkontrol og test af installationen",
      enhed: "stk",
      antal: 1,
      materialer: 0,
      timer,
      arbejdslon,
      iAlt: arbejdslon,
      fritekst: false,
      monteringsMetodeNavn: null,
      kategori: null,
      tilvalg: true,
    })
  }

  const materialer = rundoere(specifikation.reduce((sum, linje) => sum + linje.materialer, 0))
  const arbejdslon = rundoere(specifikation.reduce((sum, linje) => sum + linje.arbejdslon, 0))
  const samledeTimer = rundoere(specifikation.reduce((sum, linje) => sum + linje.timer, 0))
  const estimeretArbejdsdage = afrundTilHalveDage(samledeTimer)
  const subtotalEksklMoms = rundoere(materialer + arbejdslon)
  const rabatBeloeb = rundoere(subtotalEksklMoms * (sikkerRabat / 100))
  const totalEksklMoms = rundoere(subtotalEksklMoms - rabatBeloeb)
  const moms = rundoere(totalEksklMoms * MOMS_SATS)
  const totalInklMoms = rundoere(totalEksklMoms + moms)
  const caPrisInterval = {
    eksklMomsMin: rundoere(totalEksklMoms * 0.9),
    eksklMomsMax: rundoere(totalEksklMoms * 1.1),
    inklMomsMin: rundoere(totalInklMoms * 0.9),
    inklMomsMax: rundoere(totalInklMoms * 1.1),
  }

  return {
    specifikation,
    materialer,
    materialeKostpris,
    arbejdslon,
    subtotalEksklMoms,
    rabatProcent: sikkerRabat,
    rabatBeloeb,
    totalEksklMoms,
    moms,
    totalInklMoms,
    momsSats: MOMS_SATS,
    timepris: sikkerTimepris,
    avanceProcent: sikkerAvance,
    visCaPris: Boolean(visCaPris),
    samledeTimer,
    estimeretArbejdsdage,
    caPrisInterval,
    besvaerlighedsGradId: besvaerlighed.id,
    besvaerlighedsGradNavn: besvaerlighed.navn,
    inkluderServicevogn: Boolean(inkluderServicevogn),
    inkluderSlutkontrol: Boolean(inkluderSlutkontrol),
  }
}
