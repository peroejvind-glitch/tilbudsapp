import { findForingsvej } from "../data/elKatalog.js"

const MOMS_SATS = 0.25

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

/**
 * Regner et el-tilbud.
 * Materialer får avance, også ekstra materialer fra en føringsvej.
 * Arbejdsløn er timer × tidsfaktor × timepris uden avance.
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
 *     foringsvejId?: string | null,
 *     fritekst?: boolean,
 *   }>,
 *   timepris?: number | string,
 *   avanceProcent?: number | string,
 * }} [input]
 */
export function beregnTilbud({
  linjer = [],
  timepris = 0,
  avanceProcent = 0,
} = {}) {
  const sikkerTimepris = tilTal(timepris)
  const sikkerAvance = tilTal(avanceProcent)
  const avanceFaktor = 1 + sikkerAvance / 100
  const liste = Array.isArray(linjer) ? linjer : []

  const specifikation = liste.map((linje, index) => {
    const antal = tilTal(linje?.antal)
    const timerPrEnhed = tilTal(linje?.timer)
    const materialepris = tilTal(linje?.materialepris)
    const foringsvej = findForingsvej(linje?.foringsvejId)
    const raaFaktor = foringsvej ? tilTal(foringsvej.tidsfaktor) : 0
    const tidsfaktor = raaFaktor > 0 ? raaFaktor : 1
    const ekstraMaterialer = Array.isArray(foringsvej?.ekstraMaterialer) ? foringsvej.ekstraMaterialer : []
    const ekstraPris = ekstraMaterialer.reduce((sum, materiale) => sum + tilTal(materiale?.materialepris), 0)
    const arbejdstimer = rundoere(antal * timerPrEnhed * tidsfaktor)
    const materialer = rundoere(antal * (materialepris + ekstraPris) * avanceFaktor)
    const arbejdslon = rundoere(arbejdstimer * sikkerTimepris)
    const iAlt = rundoere(materialer + arbejdslon)
    const navn = typeof linje?.navn === "string" ? linje.navn.trim() : ""
    const foringsvejMaterialer = ekstraMaterialer
      .map((materiale) => (typeof materiale?.navn === "string" ? materiale.navn.trim() : ""))
      .filter(Boolean)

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
      foringsvej: foringsvej?.navn ?? "",
      foringsvejMaterialer,
    }
  })

  const materialer = rundoere(specifikation.reduce((sum, linje) => sum + linje.materialer, 0))
  const arbejdslon = rundoere(specifikation.reduce((sum, linje) => sum + linje.arbejdslon, 0))
  const totalEksklMoms = rundoere(materialer + arbejdslon)
  const moms = rundoere(totalEksklMoms * MOMS_SATS)
  const totalInklMoms = rundoere(totalEksklMoms + moms)

  return {
    specifikation,
    materialer,
    arbejdslon,
    totalEksklMoms,
    moms,
    totalInklMoms,
    momsSats: MOMS_SATS,
    timepris: sikkerTimepris,
    avanceProcent: sikkerAvance,
  }
}
