import {
  SERVICEVOGN_PRIS,
  SLUTKONTROL_TIMER,
  findBesvaerlighedsGrad,
  findMonteringsMetode,
} from "../data/elKatalog.js"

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
 * Materialer får avance. Arbejdsløn er timer × timepris uden avance.
 * Timer ganges med monteringsmetode og besværlighedsgrad.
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
 *     kategori?: string,
 *     monteringsMetodeId?: string | null,
 *   }>,
 *   timepris?: number | string,
 *   avanceProcent?: number | string,
 *   besvaerlighedsGradId?: string,
 *   inkluderServicevogn?: boolean,
 *   inkluderSlutkontrol?: boolean,
 * }} [input]
 */
export function beregnTilbud({
  linjer = [],
  timepris = 0,
  avanceProcent = 0,
  besvaerlighedsGradId = "standard",
  inkluderServicevogn = false,
  inkluderSlutkontrol = false,
} = {}) {
  const sikkerTimepris = tilTal(timepris)
  const sikkerAvance = tilTal(avanceProcent)
  const avanceFaktor = 1 + sikkerAvance / 100
  const liste = Array.isArray(linjer) ? linjer : []
  const besvaerlighed = findBesvaerlighedsGrad(besvaerlighedsGradId)
  const besvaerlighedsFaktor = besvaerlighed.faktor

  const specifikation = liste.map((linje, index) => {
    const antal = tilTal(linje?.antal)
    const timerPrEnhed = tilTal(linje?.timer)
    const materialepris = tilTal(linje?.materialepris)
    const metode = findMonteringsMetode(linje?.monteringsMetodeId)
    const tidsFaktor = metode?.tidsFaktor ?? 1
    const ekstraMateriale = metode?.ekstraMaterialePris ?? 0
    const arbejdstimer = rundoere(antal * timerPrEnhed * tidsFaktor * besvaerlighedsFaktor)
    const materialer = rundoere(antal * (materialepris + ekstraMateriale) * avanceFaktor)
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
    besvaerlighedsGradId: besvaerlighed.id,
    besvaerlighedsGradNavn: besvaerlighed.navn,
    inkluderServicevogn: Boolean(inkluderServicevogn),
    inkluderSlutkontrol: Boolean(inkluderSlutkontrol),
  }
}
