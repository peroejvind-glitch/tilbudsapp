// Kostpris er kr. ekskl. moms pr. enhed. Timer er estimeret tidsforbrug pr. enhed.
// Avance lægges ikke på her — den regnes i beregnTilbud.
// kategori vælger monteringsmetoderne på linjen. Føringsveje eksporteres stadig,
// men deres tidsfaktor indgår ikke i beregningen.

/**
 * @typedef {"punkt" | "kabel" | "generel"} OpgaveKategori
 */

/**
 * @typedef {Object} KatalogPost
 * @property {string} id
 * @property {string} navn
 * @property {string} beskrivelse
 * @property {"stk" | "m" | "time"} enhed
 * @property {number} materialepris
 * @property {number} timer
 * @property {OpgaveKategori} kategori
 */

/**
 * @typedef {Object} MonteringsMetode
 * @property {string} id
 * @property {string} navn
 * @property {"punkt" | "kabel"} kategori
 * @property {number} tidsFaktor
 * @property {number} ekstraMaterialePris
 */

/**
 * @typedef {Object} BesvaerlighedsGrad
 * @property {string} id
 * @property {string} navn
 * @property {number} faktor
 */

/** @type {KatalogPost[]} */
export const elKatalog = [
  {
    id: "stikkontakt",
    navn: "Stikkontakt",
    beskrivelse: "Indendørs stikkontakt med dåse og afdækning",
    enhed: "stk",
    materialepris: 89,
    timer: 0.4,
    kategori: "punkt",
  },
  {
    id: "lampeudtag",
    navn: "Lampeudtag",
    beskrivelse: "Lampeudtag i loft eller væg",
    enhed: "stk",
    materialepris: 72,
    timer: 0.35,
    kategori: "punkt",
  },
  {
    id: "gruppetavle",
    navn: "Gruppetavle",
    beskrivelse:
      "Udskiftning af gruppetavle (12 grupper) inkl. transientbeskyttelse, opmærkning og slutkontrol",
    enhed: "stk",
    materialepris: 4200,
    timer: 6.5,
    kategori: "generel",
  },
  {
    id: "fejlfinding",
    navn: "Fejlfinding",
    beskrivelse: "Fejlsøgning. Sæt antal til det forventede timetal",
    enhed: "time",
    materialepris: 0,
    timer: 1,
    kategori: "generel",
  },
  {
    id: "kabeltraek",
    navn: "Kabeltræk",
    beskrivelse: "Installationskabel. Antal i meter. Grundtiden gælder let fremkommelighed",
    enhed: "m",
    materialepris: 22,
    timer: 0.12,
    kategori: "kabel",
  },
  {
    id: "afbryder",
    navn: "Afbryder",
    beskrivelse: "Enkelt afbryder med ramme",
    enhed: "stk",
    materialepris: 78,
    timer: 0.3,
    kategori: "punkt",
  },
  {
    id: "hpfi",
    navn: "HPFI-relæ",
    beskrivelse: "Udskiftning af HPFI- eller RCD-relæ",
    enhed: "stk",
    materialepris: 890,
    timer: 1.25,
    kategori: "generel",
  },
  {
    id: "udendoers",
    navn: "Udendørs stikkontakt",
    beskrivelse: "IP44-stikkontakt på ydervæg",
    enhed: "stk",
    materialepris: 265,
    timer: 0.75,
    kategori: "punkt",
  },
]

/** @type {MonteringsMetode[]} */
export const monteringsMetoder = [
  {
    id: "eksisterende-daase",
    navn: "Eksisterende dåse",
    kategori: "punkt",
    tidsFaktor: 1.0,
    ekstraMaterialePris: 0,
  },
  {
    id: "paa-underlag",
    navn: "På underlag (synlig)",
    kategori: "punkt",
    tidsFaktor: 1.2,
    ekstraMaterialePris: 35,
  },
  {
    id: "forfradaase",
    navn: "Forfradåse (gips/plade)",
    kategori: "punkt",
    tidsFaktor: 1.4,
    ekstraMaterialePris: 28,
  },
  {
    id: "indmuret-rillet",
    navn: "Indmuret / rillet i væg",
    kategori: "punkt",
    tidsFaktor: 2.2,
    ekstraMaterialePris: 45,
  },
  {
    id: "over-loft",
    navn: "Over loft / let adgang",
    kategori: "kabel",
    tidsFaktor: 1.0,
    ekstraMaterialePris: 4,
  },
  {
    id: "fiskes-hulmur",
    navn: "Fiskes i hulmur eller tomrør",
    kategori: "kabel",
    tidsFaktor: 1.5,
    ekstraMaterialePris: 6,
  },
  {
    id: "synlig-kabelkanal",
    navn: "I synlig kabelkanal",
    kategori: "kabel",
    tidsFaktor: 1.4,
    ekstraMaterialePris: 24,
  },
  {
    id: "rillet-letbeton",
    navn: "Rillet i letbeton/gasbeton",
    kategori: "kabel",
    tidsFaktor: 1.8,
    ekstraMaterialePris: 16,
  },
  {
    id: "rillet-mursten",
    navn: "Rillet i mursten/beton",
    kategori: "kabel",
    tidsFaktor: 2.5,
    ekstraMaterialePris: 22,
  },
]

/** @type {BesvaerlighedsGrad[]} */
export const besvaerlighedsGrader = [
  { id: "let-nybyg", navn: "Let / nybyg", faktor: 0.9 },
  { id: "larm", navn: "Larm", faktor: 5.0 },
  { id: "standard", navn: "Standard", faktor: 1.0 },
  { id: "traengt-aeldre", navn: "Trængt / ældre ejendom", faktor: 1.25 },
  { id: "meget-besvaerligt", navn: "Meget besværligt / lav loftshøjde", faktor: 1.5 },
]

export const SERVICEVOGN_PRIS = 395
export const SLUTKONTROL_TIMER = 0.5

/**
 * @typedef {Object} RundgangTjekpunkt
 * @property {string} id
 * @property {string} tekst
 * @property {string} kategori
 * @property {string} [foreslaaetBesvaerlighed]
 * @property {{ inkluderServicevogn?: boolean, inkluderSlutkontrol?: boolean }} [autoTilvalg]
 */

/** @type {RundgangTjekpunkt[]} */
export const rundgangTjekliste = [
  {
    id: "baerende-beton",
    tekst: "Bærende betonvægge / jernbeton (kræver diamantskæring)",
    kategori: "Bygning & Vægge",
    foreslaaetBesvaerlighed: "meget-besvaerligt",
  },
  {
    id: "gips-lette-vaegge",
    tekst: "Gipsvægge / lette skillevægge",
    kategori: "Bygning & Vægge",
    foreslaaetBesvaerlighed: "let-nybyg",
  },
  {
    id: "mursten-letbeton",
    tekst: "Mursten eller letbeton (rillearbejde nødvendigt)",
    kategori: "Bygning & Vægge",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },
  {
    id: "lav-loftshoejde",
    tekst: "Lav loftshøjde / svært tilgængeligt loft",
    kategori: "Bygning & Vægge",
    foreslaaetBesvaerlighed: "meget-besvaerligt",
  },
  {
    id: "fredet-bevaringsvaerdig",
    tekst: "Fredet eller bevaringsværdig bygning (begrænset indgreb)",
    kategori: "Bygning & Vægge",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },
  {
    id: "gammel-stofledning",
    tekst: "Gammel stofledning / uoverskuelig nul",
    kategori: "Tavle & Føringsveje",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },
  {
    id: "nye-grupper-tavle",
    tekst: "Nye grupper / udvidelse af tavle",
    kategori: "Tavle & Føringsveje",
    autoTilvalg: { inkluderSlutkontrol: true },
  },
  {
    id: "trange-foeringsveje",
    tekst: "Trange føringsveje / fyldte rør",
    kategori: "Tavle & Føringsveje",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },
  {
    id: "rille-i-beton",
    tekst: "Skal rilles i beton eller hårdt underlag",
    kategori: "Tavle & Føringsveje",
    foreslaaetBesvaerlighed: "meget-besvaerligt",
  },
  {
    id: "tomroer-tilgaengelige",
    tekst: "Eksisterende tomrør tilgængelige",
    kategori: "Tavle & Føringsveje",
    foreslaaetBesvaerlighed: "let-nybyg",
  },
  {
    id: "uoverskuelig-tavle",
    tekst: "Uoverskuelig / umærket eksisterende tavle",
    kategori: "Tavle & Føringsveje",
    foreslaaetBesvaerlighed: "traengt-aeldre",
    autoTilvalg: { inkluderSlutkontrol: true },
  },
  {
    id: "taet-by-parkering",
    tekst: "Tæt by / begrænset parkering",
    kategori: "Adgang & Logistik",
    autoTilvalg: { inkluderServicevogn: true },
  },
  {
    id: "ingen-elevator",
    tekst: "Ingen elevator / mange etager med materialer",
    kategori: "Adgang & Logistik",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },
  {
    id: "begraenset-arbejdstid",
    tekst: "Begrænset arbejdstid (beboere hjemme / støjregler)",
    kategori: "Adgang & Logistik",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },
  {
    id: "snaever-opgang",
    tekst: "Adgang via bagtrappe / snæver opgang",
    kategori: "Adgang & Logistik",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },
  {
    id: "kaelder-eller-loft",
    tekst: "Arbejde i kælder, loft eller krybekælder",
    kategori: "Adgang & Logistik",
    foreslaaetBesvaerlighed: "meget-besvaerligt",
  },
]

export function findMonteringsMetode(id) {
  return monteringsMetoder.find((metode) => metode.id === id) ?? null
}

export function findBesvaerlighedsGrad(id) {
  return (
    besvaerlighedsGrader.find((grad) => grad.id === id) ??
    besvaerlighedsGrader.find((grad) => grad.id === "standard") ??
    besvaerlighedsGrader[0]
  )
}

/**
 * Anbefaler den højeste besværlighedsgrad blandt afkrydsede tjekpunkter.
 * @param {string[]} afkrydsedeIds
 */
export function anbefalBesvaerlighedFraRundgang(afkrydsedeIds) {
  const ids = Array.isArray(afkrydsedeIds) ? afkrydsedeIds : []
  let anbefalet = findBesvaerlighedsGrad("standard")

  for (const id of ids) {
    const punkt = rundgangTjekliste.find((post) => post.id === id)
    if (!punkt?.foreslaaetBesvaerlighed) continue
    const grad = findBesvaerlighedsGrad(punkt.foreslaaetBesvaerlighed)
    if (grad.faktor > anbefalet.faktor) {
      anbefalet = grad
    }
  }

  return anbefalet
}

/**
 * Samler auto-tilvalg fra afkrydsede tjekpunkter.
 * @param {string[]} afkrydsedeIds
 */
export function autoTilvalgFraRundgang(afkrydsedeIds) {
  const ids = Array.isArray(afkrydsedeIds) ? afkrydsedeIds : []
  /** @type {{ inkluderServicevogn?: boolean, inkluderSlutkontrol?: boolean }} */
  const tilvalg = {}

  for (const id of ids) {
    const punkt = rundgangTjekliste.find((post) => post.id === id)
    if (!punkt?.autoTilvalg) continue
    if (punkt.autoTilvalg.inkluderServicevogn) tilvalg.inkluderServicevogn = true
    if (punkt.autoTilvalg.inkluderSlutkontrol) tilvalg.inkluderSlutkontrol = true
  }

  return tilvalg
}

export function monteringsMetoderForKategori(kategori) {
  if (kategori !== "punkt" && kategori !== "kabel") return []
  return monteringsMetoder.filter((metode) => metode.kategori === kategori)
}

export function standardMonteringsMetodeId(kategori) {
  const metoder = monteringsMetoderForKategori(kategori)
  return metoder[0]?.id ?? null
}
