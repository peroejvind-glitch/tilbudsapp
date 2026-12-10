import { findBesvaerlighedsGrad, findMonteringsMetode } from "../data/elKatalog.js"

const MOMS_SATS = 0.25
const SERVICEVOGN_PRIS = 395
const SLUTKONTROL_TIMER = 0.5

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

function positivFaktor(vaerdi, ellers) {
  const tal = tilTal(vaerdi)
  return tal > 0 ? tal : ellers
}

/**
 * Regner et el-tilbud.
 * Timer ganges med monteringsmetodens tidsfaktor og besværlighedsgraden.
 * Ekstra materiale fra monteringen lægges på kostprisen før avance.
 * Føringsvejens tidsfaktor bruges ikke.
 * Servicevogn er et fast beløb ekskl. moms uden avance.
 * Slutkontrol lægger et fast timetal på arbejdslønnen.
 * Moms er 25 % af totalen ekskl. moms.
 *
 * @param {{
 *   linjer?: Array<{
 *     id?: string,
 *     navn?: string,
 *     beskrivelse?: string,
 *     enhed?: string,
 *     antal?: number | string,
 *     materialepris?: number | string,
 *     timer?: number | string,
 *     monteringsMetodeId?: string | null,
 *     fritekst?: boolean,
 *   }>,
 *   timepris?: number | string,
 *   avanceProcent?: number | string,
 *   besvaerlighedsGradId?: string | null,
 *   medServicevogn?: boolean,
 *   medSlutkontrol?: boolean,
 * }} [input]
 */
export function beregnTilbud({
  linjer = [],
  timepris = 0,
  avanceProcent = 0,
  besvaerlighedsGradId,
  medServicevogn = false,
  medSlutkontrol = false,
} = {}) {
  const sikkerTimepris = tilTal(timepris)
  const sikkerAvance = tilTal(avanceProcent)
  const avanceFaktor = 1 + sikkerAvance / 100
  const liste = Array.isArray(linjer) ? linjer : []
  const grad = findBesvaerlighedsGrad(besvaerlighedsGradId) ?? findBesvaerlighedsGrad("standard")
  const gradFaktor = positivFaktor(grad?.tidsFaktor, 1)

  const specifikation = liste.map((linje, index) => {
    const antal = tilTal(linje?.antal)
    const timerPrEnhed = tilTal(linje?.timer)
    const materialepris = tilTal(linje?.materialepris)
    const metode = findMonteringsMetode(linje?.monteringsMetodeId)
    const metodeFaktor = positivFaktor(metode?.tidsFaktor, 1)
    const ekstraPris = metode ? tilTal(metode.ekstraMaterialePris) : 0
    const arbejdstimer = rundoere(antal * timerPrEnhed * metodeFaktor * gradFaktor)
    const materialer = rundoere(antal * (materialepris + ekstraPris) * avanceFaktor)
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
      montering: metode?.navn ?? "",
    }
  })

  const materialer = rundoere(specifikation.reduce((sum, linje) => sum + linje.materialer, 0))
  const arbejdslonLinjer = specifikation.reduce((sum, linje) => sum + linje.arbejdslon, 0)
  const slutkontrolTimer = medSlutkontrol ? SLUTKONTROL_TIMER : 0
  const slutkontrolLon = rundoere(slutkontrolTimer * sikkerTimepris)
  const koersel = medServicevogn ? SERVICEVOGN_PRIS : 0
  const arbejdslon = rundoere(arbejdslonLinjer + slutkontrolLon)
  const totalEksklMoms = rundoere(materialer + arbejdslon + koersel)
  const moms = rundoere(totalEksklMoms * MOMS_SATS)
  const totalInklMoms = rundoere(totalEksklMoms + moms)

  const tillaeg = []
  if (medServicevogn) {
    tillaeg.push({
      id: "servicevogn",
      navn: "Servicevogn/kørsel",
      beskrivelse: "",
      enhed: "stk",
      antal: 1,
      materialer: 0,
      timer: 0,
      arbejdslon: 0,
      iAlt: koersel,
      fritekst: false,
      montering: "",
    })
  }
  if (medSlutkontrol) {
    tillaeg.push({
      id: "slutkontrol",
      navn: "Lovpligtig slutkontrol & test",
      beskrivelse: "",
      enhed: "time",
      antal: slutkontrolTimer,
      materialer: 0,
      timer: slutkontrolTimer,
      arbejdslon: slutkontrolLon,
      iAlt: slutkontrolLon,
      fritekst: false,
      montering: "",
    })
  }

  return {
    specifikation,
    tillaeg,
    materialer,
    arbejdslon,
    koersel,
    totalEksklMoms,
    moms,
    totalInklMoms,
    momsSats: MOMS_SATS,
    timepris: sikkerTimepris,
    avanceProcent: sikkerAvance,
  }
}
