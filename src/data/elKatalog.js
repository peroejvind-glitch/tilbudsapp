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
  { id: "larm", navn: "Let / nybyg", faktor: 0.9 },
  { id: "standard", navn: "Standard", faktor: 1.0 },
  { id: "traengt-aeldre", navn: "Trængt / ældre ejendom", faktor: 1.25 },
  { id: "meget-besvaerligt", navn: "Meget besværligt / lav loftshøjde", faktor: 1.5 },
]

export const SERVICEVOGN_PRIS = 395
export const SLUTKONTROL_TIMER = 0.5

export function findMonteringsMetode(id) {
  return monteringsMetoder.find((metode) => metode.id === id) ?? null
}

export function findBesvaerlighedsGrad(id) {
  return besvaerlighedsGrader.find((grad) => grad.id === id) ?? besvaerlighedsGrader[1]
}

export function monteringsMetoderForKategori(kategori) {
  if (kategori !== "punkt" && kategori !== "kabel") return []
  return monteringsMetoder.filter((metode) => metode.kategori === kategori)
}

export function standardMonteringsMetodeId(kategori) {
  const metoder = monteringsMetoderForKategori(kategori)
  return metoder[0]?.id ?? null
}
