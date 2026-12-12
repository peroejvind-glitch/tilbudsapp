import {
  MAX_RUNDGANG_PROCENT,
  SERVICEVOGN_PRIS,
  SLUTKONTROL_TIMER,
  findBesvaerlighedsGrad,
  findMonteringsMetode,
  genererPakkeliste,
  rundgangTjekliste,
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

function erTimelinje(enhed) {
  return typeof enhed === "string" && enhed.trim().toLowerCase() === "time"
}

/**
 * Kostpris for tilhørende monteringsmateriale (dåse/rør), med fallback til ekstraMaterialePris.
 * @param {import("../data/elKatalog.js").MonteringsMetode | null} metode
 * @param {boolean} inkluder
 */
function monteringsMaterialeKostpris(metode, inkluder) {
  if (!inkluder || !metode) return 0
  if (metode.tilhoerendeMateriale && typeof metode.tilhoerendeMateriale.kostpris === "number") {
    return metode.tilhoerendeMateriale.kostpris
  }
  return metode.ekstraMaterialePris ?? 0
}

/**
 * Om linjen skal inkludere monteringsmateriale (default true når metoden har tilhørende vare).
 */
function skalInkludereMonteringsMateriale(linje, metode) {
  if (!metode) return false
  const harTilhoerende =
    Boolean(metode.tilhoerendeMateriale) || (metode.ekstraMaterialePris ?? 0) > 0
  if (!harTilhoerende) return false
  if (linje?.inkluderMonteringsMateriale === false) return false
  if (linje?.inkluderMonteringsMateriale === true) return true
  return Boolean(metode.tilhoerendeMateriale) || (metode.ekstraMaterialePris ?? 0) > 0
}

/**
 * Aggregerer indkøbslinjer pr. vare/enhed/kostpris.
 * @param {Map<string, { navn: string, enhed: string, antal: number, kostprisPrEnhed: number, samletKostpris: number, type: string }>} map
 */
function tilfoejIndkoeb(map, { navn, enhed, antal, kostprisPrEnhed, type }) {
  const sikkertAntal = tilTal(antal)
  const pris = rundoere(tilTal(kostprisPrEnhed))
  if (sikkertAntal <= 0 || pris <= 0) return
  const rentNavn = typeof navn === "string" && navn.trim() ? navn.trim() : "Uden navn"
  const rentEnhed = enhed || "stk"
  const noegle = `${type}|${rentNavn}|${rentEnhed}|${pris}`
  const eksisterende = map.get(noegle)
  if (eksisterende) {
    eksisterende.antal = rundoere(eksisterende.antal + sikkertAntal)
    eksisterende.samletKostpris = rundoere(eksisterende.antal * eksisterende.kostprisPrEnhed)
  } else {
    map.set(noegle, {
      navn: rentNavn,
      enhed: rentEnhed,
      antal: sikkertAntal,
      kostprisPrEnhed: pris,
      samletKostpris: rundoere(sikkertAntal * pris),
      type,
    })
  }
}

/**
 * Anti-overlap pr. tillaegGruppe + loft på automatiske %-tillæg.
 * @param {string[]} afkrydsedeIds
 * @param {number} basisTimerSkalérbare
 */
function beregnRundgangTillaeg(afkrydsedeIds, basisTimerSkalérbare) {
  const ids = new Set(Array.isArray(afkrydsedeIds) ? afkrydsedeIds : [])
  const kandidater = rundgangTjekliste.filter(
    (punkt) => ids.has(punkt.id) && typeof punkt.tidsTillaegProcent === "number",
  )
  const faste = rundgangTjekliste.filter(
    (punkt) => ids.has(punkt.id) && typeof punkt.fastTillaegPris === "number",
  )

  /** @type {Map<string, typeof kandidater>} */
  const grupper = new Map()
  const udenGruppe = []
  for (const punkt of kandidater) {
    if (punkt.tillaegGruppe) {
      const liste = grupper.get(punkt.tillaegGruppe) ?? []
      liste.push(punkt)
      grupper.set(punkt.tillaegGruppe, liste)
    } else {
      udenGruppe.push(punkt)
    }
  }

  /** @type {Map<string, { status: string, erstattetAfId?: string, erstattetAfTekst?: string, effektivProcent: number }>} */
  const meta = new Map()

  for (const [, punkter] of grupper) {
    const sorteret = [...punkter].sort(
      (a, b) => (b.tidsTillaegProcent ?? 0) - (a.tidsTillaegProcent ?? 0),
    )
    const vinder = sorteret[0]
    meta.set(vinder.id, { status: "aktiv", effektivProcent: vinder.tidsTillaegProcent ?? 0 })
    for (const øvrig of sorteret.slice(1)) {
      meta.set(øvrig.id, {
        status: "erstattet",
        effektivProcent: 0,
        erstattetAfId: vinder.id,
        erstattetAfTekst: vinder.tekst,
      })
    }
  }

  for (const punkt of udenGruppe) {
    meta.set(punkt.id, { status: "aktiv", effektivProcent: punkt.tidsTillaegProcent ?? 0 })
  }

  const aktive = kandidater
    .filter((punkt) => meta.get(punkt.id)?.status === "aktiv")
    .sort((a, b) => (b.tidsTillaegProcent ?? 0) - (a.tidsTillaegProcent ?? 0))

  let resterendeLoft = MAX_RUNDGANG_PROCENT
  let automatiskProcentFørLoft = 0
  let automatiskProcent = 0

  for (const punkt of aktive) {
    const raad = punkt.tidsTillaegProcent ?? 0
    automatiskProcentFørLoft += raad
    if (resterendeLoft <= 0) {
      meta.set(punkt.id, { status: "begraenset_af_loft", effektivProcent: 0 })
      continue
    }
    if (raad <= resterendeLoft) {
      meta.set(punkt.id, { status: "aktiv", effektivProcent: raad })
      resterendeLoft -= raad
      automatiskProcent += raad
    } else {
      meta.set(punkt.id, {
        status: "begraenset_af_loft",
        effektivProcent: resterendeLoft,
      })
      automatiskProcent += resterendeLoft
      resterendeLoft = 0
    }
  }

  const loftRammet = automatiskProcentFørLoft > MAX_RUNDGANG_PROCENT

  const detaljer = kandidater.map((punkt) => {
    const info = meta.get(punkt.id) ?? { status: "aktiv", effektivProcent: 0 }
    const procent = info.effektivProcent
    const ekstraTimer = rundoere((basisTimerSkalérbare * procent) / 100)
    return {
      id: punkt.id,
      tekst: punkt.tekst,
      forklaring: punkt.tillaegForklaring ?? "",
      gruppe: punkt.tillaegGruppe ?? null,
      procentRaekke: punkt.tidsTillaegProcent ?? 0,
      procent,
      ekstraTimer,
      status: info.status,
      erstattetAfId: info.erstattetAfId ?? null,
      erstattetAfTekst: info.erstattetAfTekst ?? null,
      type: "procent",
    }
  })

  const fasteDetaljer = faste.map((punkt) => ({
    id: punkt.id,
    tekst: punkt.tekst,
    forklaring: punkt.tillaegForklaring ?? "",
    gruppe: null,
    procentRaekke: 0,
    procent: 0,
    ekstraTimer: 0,
    fastPris: punkt.fastTillaegPris ?? 0,
    status: "aktiv",
    erstattetAfId: null,
    erstattetAfTekst: null,
    type: "fast",
  }))

  return {
    detaljer: [...detaljer, ...fasteDetaljer],
    automatiskProcent,
    automatiskProcentFørLoft,
    loftRammet,
    fastTillaegPris: rundoere(faste.reduce((sum, p) => sum + (p.fastTillaegPris ?? 0), 0)),
  }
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
  rundgangAfkrydset = [],
  manueltTidstillægProcent = 0,
  manueltTidstillægNote = "",
} = {}) {
  const sikkerTimepris = tilTal(timepris)
  const sikkerAvance = tilTal(avanceProcent)
  const sikkerRabat = Math.min(tilTal(rabatProcent), 100)
  const manueltProcent = tilTal(manueltTidstillægProcent)
  const avanceFaktor = 1 + sikkerAvance / 100
  const liste = Array.isArray(linjer) ? linjer : []
  const besvaerlighed = findBesvaerlighedsGrad(besvaerlighedsGradId)
  const besvaerlighedsFaktor = besvaerlighed.faktor

  let materialeKostpris = 0
  let basisTimerSkalerbare = 0
  let basisTimerFaste = 0
  /** @type {Map<string, { navn: string, enhed: string, antal: number, kostprisPrEnhed: number, samletKostpris: number, type: string }>} */
  const indkoebMap = new Map()

  const specifikation = liste.map((linje, index) => {
    const antal = tilTal(linje?.antal)
    const timerPrEnhed = tilTal(linje?.timer)
    const materialepris = tilTal(linje?.materialepris)
    const metode = findMonteringsMetode(linje?.monteringsMetodeId)
    const tidsFaktor = metode?.tidsFaktor ?? 1
    const inkluderMonteringsMateriale = skalInkludereMonteringsMateriale(linje, metode)
    const monteringsKost = monteringsMaterialeKostpris(metode, inkluderMonteringsMateriale)
    const kostprisPrEnhed = rundoere(materialepris + monteringsKost)
    const kostpris = rundoere(antal * kostprisPrEnhed)
    materialeKostpris = rundoere(materialeKostpris + kostpris)

    const erTime = erTimelinje(linje?.enhed)
    const basisTimer = erTime
      ? rundoere(antal * timerPrEnhed)
      : rundoere(antal * timerPrEnhed * tidsFaktor)

    if (erTime) {
      basisTimerFaste = rundoere(basisTimerFaste + basisTimer)
    } else {
      basisTimerSkalerbare = rundoere(basisTimerSkalerbare + basisTimer)
    }

    const navn = typeof linje?.navn === "string" ? linje.navn.trim() : ""

    tilfoejIndkoeb(indkoebMap, {
      navn,
      enhed: typeof linje?.enhed === "string" && linje.enhed ? linje.enhed : "stk",
      antal,
      kostprisPrEnhed: materialepris,
      type: "hoved",
    })

    if (inkluderMonteringsMateriale && metode?.tilhoerendeMateriale) {
      const mat = metode.tilhoerendeMateriale
      tilfoejIndkoeb(indkoebMap, {
        navn: mat.navn,
        enhed: mat.enhed || "stk",
        antal,
        kostprisPrEnhed: mat.kostpris,
        type: "montering",
      })
    } else if (inkluderMonteringsMateriale && monteringsKost > 0 && !metode?.tilhoerendeMateriale) {
      tilfoejIndkoeb(indkoebMap, {
        navn: `Monteringsmateriale (${metode?.navn ?? "ukendt"})`,
        enhed: "stk",
        antal,
        kostprisPrEnhed: monteringsKost,
        type: "montering",
      })
    }

    return {
      id: linje?.id ?? `linje-${index}`,
      navn,
      beskrivelse: typeof linje?.beskrivelse === "string" ? linje.beskrivelse.trim() : "",
      enhed: typeof linje?.enhed === "string" && linje.enhed ? linje.enhed : "stk",
      antal,
      kostprisPrEnhed,
      hovedKostprisPrEnhed: materialepris,
      monteringsKostprisPrEnhed: monteringsKost,
      inkluderMonteringsMateriale,
      materialer: 0,
      timer: basisTimer,
      basisTimer,
      erTimelinje: erTime,
      arbejdslon: 0,
      iAlt: 0,
      fritekst: Boolean(linje?.fritekst),
      katalogId: typeof linje?.katalogId === "string" ? linje.katalogId : null,
      monteringsMetodeId: metode?.id ?? null,
      monteringsMetodeNavn: metode?.navn ?? null,
      tilhoerendeMaterialeNavn: metode?.tilhoerendeMateriale?.navn ?? null,
      kategori: typeof linje?.kategori === "string" ? linje.kategori : null,
    }
  })

  const besvaerlighedsProcent = rundoere((besvaerlighedsFaktor - 1) * 100)
  const besvaerlighedsEkstraTimer = rundoere(
    basisTimerSkalerbare * Math.max(0, besvaerlighedsFaktor - 1),
  )

  const rundgang = beregnRundgangTillaeg(rundgangAfkrydset, basisTimerSkalerbare)
  const rundgangEkstraTimer = rundoere(
    (basisTimerSkalerbare * rundgang.automatiskProcent) / 100,
  )
  const manueltEkstraTimer = rundoere((basisTimerSkalerbare * manueltProcent) / 100)

  const samletSkalerbarFaktor =
    besvaerlighedsFaktor +
    rundgang.automatiskProcent / 100 +
    manueltProcent / 100

  for (const linje of specifikation) {
    const arbejdstimer = linje.erTimelinje
      ? linje.basisTimer
      : rundoere(linje.basisTimer * samletSkalerbarFaktor)
    const materialer = rundoere((linje.antal * linje.kostprisPrEnhed) * avanceFaktor)
    const arbejdslon = rundoere(arbejdstimer * sikkerTimepris)
    linje.timer = arbejdstimer
    linje.materialer = materialer
    linje.arbejdslon = arbejdslon
    linje.iAlt = rundoere(materialer + arbejdslon)
  }

  const basisTimerIAlt = rundoere(basisTimerSkalerbare + basisTimerFaste)
  let samledeTimer = rundoere(
    basisTimerFaste +
      basisTimerSkalerbare * samletSkalerbarFaktor +
      (inkluderSlutkontrol ? SLUTKONTROL_TIMER : 0),
  )
  let estimeretArbejdsdage = afrundTilHalveDage(samledeTimer)

  if (inkluderServicevogn) {
    const dage = Math.max(1, Math.ceil(estimeretArbejdsdage || 0.5))
    const materialer = rundoere(SERVICEVOGN_PRIS * dage)
    materialeKostpris = rundoere(materialeKostpris + materialer)
    tilfoejIndkoeb(indkoebMap, {
      navn: "Servicevogn/kørsel",
      enhed: "dag",
      antal: dage,
      kostprisPrEnhed: SERVICEVOGN_PRIS,
      type: "tilvalg",
    })
    specifikation.push({
      id: "tilvalg-servicevogn",
      navn: "Servicevogn/kørsel",
      beskrivelse: `Fast tillæg for servicevogn og kørsel × ${dage} dag${dage === 1 ? "" : "e"}`,
      enhed: "dag",
      antal: dage,
      kostprisPrEnhed: SERVICEVOGN_PRIS,
      materialer,
      timer: 0,
      basisTimer: 0,
      erTimelinje: false,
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
      kostprisPrEnhed: 0,
      materialer: 0,
      timer,
      basisTimer: timer,
      erTimelinje: true,
      arbejdslon,
      iAlt: arbejdslon,
      fritekst: false,
      monteringsMetodeNavn: null,
      kategori: null,
      tilvalg: true,
    })
  }

  if (rundgang.fastTillaegPris > 0) {
    const materialer = rundoere(rundgang.fastTillaegPris)
    materialeKostpris = rundoere(materialeKostpris + materialer)
    tilfoejIndkoeb(indkoebMap, {
      navn: "Bortskaffelse af affald",
      enhed: "stk",
      antal: 1,
      kostprisPrEnhed: materialer,
      type: "tilvalg",
    })
    specifikation.push({
      id: "tilvalg-affald",
      navn: "Bortskaffelse af affald",
      beskrivelse: "Fast tillæg for bortskaffelse af affald / gammel installation",
      enhed: "stk",
      antal: 1,
      kostprisPrEnhed: materialer,
      materialer,
      timer: 0,
      basisTimer: 0,
      erTimelinje: false,
      arbejdslon: 0,
      iAlt: materialer,
      fritekst: false,
      monteringsMetodeNavn: null,
      kategori: null,
      tilvalg: true,
    })
  }

  samledeTimer = rundoere(specifikation.reduce((sum, linje) => sum + linje.timer, 0))
  estimeretArbejdsdage = afrundTilHalveDage(samledeTimer)

  const typeOrden = { hoved: 0, montering: 1, tilvalg: 2 }
  const indkoebsListe = [...indkoebMap.values()].sort((a, b) => {
    const typeDiff = (typeOrden[a.type] ?? 9) - (typeOrden[b.type] ?? 9)
    if (typeDiff !== 0) return typeDiff
    return a.navn.localeCompare(b.navn, "da")
  })
  const samletMaterialeKostpris = rundoere(
    indkoebsListe.reduce((sum, post) => sum + post.samletKostpris, 0),
  )
  // Hold overblikkets materialeKostpris synkron med den aggregerede indkøbsliste.
  materialeKostpris = samletMaterialeKostpris

  const materialer = rundoere(specifikation.reduce((sum, linje) => sum + linje.materialer, 0))
  const arbejdslon = rundoere(specifikation.reduce((sum, linje) => sum + linje.arbejdslon, 0))
  const subtotalEksklMoms = rundoere(materialer + arbejdslon)
  const rabatBeloeb = rundoere(subtotalEksklMoms * (sikkerRabat / 100))
  const totalEksklMoms = rundoere(subtotalEksklMoms - rabatBeloeb)
  const moms = rundoere(totalEksklMoms * MOMS_SATS)
  const totalInklMoms = rundoere(totalEksklMoms + moms)
  const daekningsbidrag = rundoere(totalEksklMoms - materialeKostpris)
  const caPrisInterval = {
    eksklMomsMin: rundoere(totalEksklMoms * 0.9),
    eksklMomsMax: rundoere(totalEksklMoms * 1.1),
    inklMomsMin: rundoere(totalInklMoms * 0.9),
    inklMomsMax: rundoere(totalInklMoms * 1.1),
  }

  const manueltNote =
    typeof manueltTidstillægNote === "string" ? manueltTidstillægNote.trim() : ""

  const pakkeliste = genererPakkeliste({
    linjer: liste,
    rundgangIds: rundgangAfkrydset,
    inkluderSlutkontrol,
  })

  return {
    specifikation,
    materialer,
    materialeKostpris,
    samletMaterialeKostpris,
    indkoebsListe,
    pakkeliste,
    arbejdslon,
    subtotalEksklMoms,
    rabatProcent: sikkerRabat,
    rabatBeloeb,
    totalEksklMoms,
    moms,
    totalInklMoms,
    daekningsbidrag,
    momsSats: MOMS_SATS,
    timepris: sikkerTimepris,
    avanceProcent: sikkerAvance,
    visCaPris: Boolean(visCaPris),
    samledeTimer,
    basisTimer: basisTimerIAlt,
    basisTimerSkalerbare,
    basisTimerFaste,
    estimeretArbejdsdage,
    caPrisInterval,
    besvaerlighedsGradId: besvaerlighed.id,
    besvaerlighedsGradNavn: besvaerlighed.navn,
    besvaerlighedsFaktor,
    besvaerlighedsProcent,
    besvaerlighedsEkstraTimer,
    rundgangTillaegDetaljer: rundgang.detaljer,
    rundgangAutomatiskProcent: rundgang.automatiskProcent,
    rundgangAutomatiskProcentFoerLoft: rundgang.automatiskProcentFørLoft,
    rundgangEkstraTimer,
    loftRammet: rundgang.loftRammet,
    maxRundgangProcent: MAX_RUNDGANG_PROCENT,
    manueltTidstillægProcent: manueltProcent,
    manueltTidstillægNote: manueltNote,
    manueltEkstraTimer,
    inkluderServicevogn: Boolean(inkluderServicevogn),
    inkluderSlutkontrol: Boolean(inkluderSlutkontrol),
  }
}
