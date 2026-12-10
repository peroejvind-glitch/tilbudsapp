// Kostpris er kr. ekskl. moms pr. enhed. Timer er estimeret tidsforbrug pr. enhed.
// Avance lægges ikke på her — den regnes i beregnTilbud.
// En linje kan pege på en føringsvej med foringsvejId. Tidsfaktoren ganges på
// timerne, og ekstra materialer lægges oven i kostprisen pr. linjens enhed.

/**
 * @typedef {Object} KatalogPost
 * @property {string} id
 * @property {string} navn
 * @property {string} beskrivelse
 * @property {"stk" | "m" | "time"} enhed
 * @property {number} materialepris
 * @property {number} timer
 * @property {string} [foringsvejId]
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
  },
  {
    id: "lampeudtag",
    navn: "Lampeudtag",
    beskrivelse: "Lampeudtag i loft eller væg",
    enhed: "stk",
    materialepris: 72,
    timer: 0.35,
  },
  {
    id: "gruppetavle",
    navn: "Gruppetavle",
    beskrivelse: "Udskiftning af tavle med 12 grupper",
    enhed: "stk",
    materialepris: 3180,
    timer: 5,
  },
  {
    id: "fejlfinding",
    navn: "Fejlfinding",
    beskrivelse: "Fejlsøgning. Sæt antal til det forventede timetal",
    enhed: "time",
    materialepris: 0,
    timer: 1,
  },
  {
    id: "kabeltraek",
    navn: "Kabeltræk",
    beskrivelse: "Installationskabel. Antal i meter. Grundtiden gælder let fremkommelighed",
    enhed: "m",
    materialepris: 22,
    timer: 0.12,
    foringsvejId: "over-loft",
  },
  {
    id: "afbryder",
    navn: "Afbryder",
    beskrivelse: "Enkelt afbryder med ramme",
    enhed: "stk",
    materialepris: 78,
    timer: 0.3,
  },
  {
    id: "hpfi",
    navn: "HPFI-relæ",
    beskrivelse: "Udskiftning af HPFI- eller RCD-relæ",
    enhed: "stk",
    materialepris: 890,
    timer: 1.25,
  },
  {
    id: "udendoers",
    navn: "Udendørs stikkontakt",
    beskrivelse: "IP44-stikkontakt på ydervæg",
    enhed: "stk",
    materialepris: 265,
    timer: 0.75,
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
