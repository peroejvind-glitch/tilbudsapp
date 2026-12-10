// Kostpris er kr. ekskl. moms pr. enhed. Timer er estimeret tidsforbrug pr. enhed.
// Avance lægges ikke på her — den regnes i beregnTilbud.
// kategori vælger monteringsmetoderne på linjen. Føringsveje eksporteres stadig,
// men deres tidsfaktor indgår ikke i beregningen.

/**
 * @typedef {Object} KatalogPost
 * @property {string} id
 * @property {string} navn
 * @property {string} beskrivelse
 * @property {"stk" | "m" | "time"} enhed
 * @property {number} materialepris
 * @property {number} timer
 * @property {"punkt" | "kabel" | "generel"} kategori
 */

/**
 * @typedef {Object} EkstraMateriale
 * @property {string} id
 * @property {string} navn
 * @property {string} beskrivelse
 * @property {"stk" | "m" | "time"} enhed
 * @property {number} materialepris
 */

/**
 * @typedef {Object} Foringsvej
 * @property {string} id
 * @property {string} navn
 * @property {string} beskrivelse
 * @property {number} tidsfaktor
 * @property {EkstraMateriale[]} ekstraMaterialer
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
    beskrivelse: "Udskiftning af tavle med 12 grupper",
    enhed: "stk",
    materialepris: 3180,
    timer: 5,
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

/** @type {Foringsvej[]} */
export const foringsveje = [
  {
    id: "over-loft",
    navn: "Over loft",
    beskrivelse: "Føring over loft eller i skunk med let adgang",
    tidsfaktor: 1.0,
    ekstraMaterialer: [],
  },
  {
    id: "i-roer-paa-vaeg",
    navn: "I rør på væg",
    beskrivelse: "Synlig føring i installationsrør på væg",
    tidsfaktor: 1.3,
    ekstraMaterialer: [
      {
        id: "ror",
        navn: "Rør",
        beskrivelse: "Installationsrør med bøjler",
        enhed: "m",
        materialepris: 12,
      },
    ],
  },
  {
    id: "i-hulmur",
    navn: "I hulmur",
    beskrivelse: "Føring i hulmur eller forsatsvæg",
    tidsfaktor: 1.4,
    ekstraMaterialer: [
      {
        id: "ror",
        navn: "Rør",
        beskrivelse: "Installationsrør",
        enhed: "m",
        materialepris: 12,
      },
    ],
  },
  {
    id: "rillet-i-murvaerk",
    navn: "Rillet i murværk",
    beskrivelse: "Rille i mur med rør, lukket med mørtel",
    tidsfaktor: 1.8,
    ekstraMaterialer: [
      {
        id: "ror",
        navn: "Rør",
        beskrivelse: "Installationsrør i rillen",
        enhed: "m",
        materialepris: 12,
      },
      {
        id: "moertel",
        navn: "Mørtel",
        beskrivelse: "Mørtel til lukning af rille",
        enhed: "m",
        materialepris: 8,
      },
    ],
  },
  {
    id: "i-jord",
    navn: "I jord",
    beskrivelse: "Nedgravet føring i kabelrør",
    tidsfaktor: 2.2,
    ekstraMaterialer: [
      {
        id: "kabelroer",
        navn: "Kabelrør",
        beskrivelse: "Kabelrør til føring i jord",
        enhed: "m",
        materialepris: 28,
      },
    ],
  },
]

export function findForingsvej(id) {
  if (typeof id !== "string" || id.length === 0) return undefined
  return foringsveje.find((vej) => vej.id === id)
}

/**
 * @typedef {Object} MonteringsMetode
 * @property {string} id
 * @property {string} navn
 * @property {"punkt" | "kabel"} kategori
 * @property {number} tidsFaktor
 * @property {number} ekstraMaterialePris
 */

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
    id: "indmuret",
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
    id: "kabelkanal",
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

/**
 * @typedef {Object} BesvaerlighedsGrad
 * @property {string} id
 * @property {string} navn
 * @property {number} tidsFaktor
 */

/** @type {BesvaerlighedsGrad[]} */
export const besvaerlighedsGrader = [
  { id: "let", navn: "Let / nybyg", tidsFaktor: 0.9 },
  { id: "standard", navn: "Standard", tidsFaktor: 1.0 },
  { id: "traengt", navn: "Trængt / ældre ejendom", tidsFaktor: 1.25 },
  { id: "meget-besvaerligt", navn: "Meget besværligt / lav loftshøjde", tidsFaktor: 1.5 },
]

export function findMonteringsMetode(id) {
  if (typeof id !== "string" || id.length === 0) return undefined
  return monteringsMetoder.find((metode) => metode.id === id)
}

export function findBesvaerlighedsGrad(id) {
  if (typeof id !== "string" || id.length === 0) return undefined
  return besvaerlighedsGrader.find((grad) => grad.id === id)
}
