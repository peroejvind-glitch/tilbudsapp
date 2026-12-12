// Kostpris er kr. ekskl. moms pr. enhed. Timer er estimeret tidsforbrug pr. enhed.
// Avance lægges ikke på her — den regnes i beregnTilbud.
// kategori vælger monteringsmetoderne på linjen. Føringsveje eksporteres stadig,
// men deres tidsfaktor indgår ikke i beregningen.

/**
 * @typedef {"punkt" | "kabel" | "generel" | "ombygning"} OpgaveKategori
 */

/**
 * @typedef {Object} KatalogPost
 * @property {string} id
 * @property {string} navn
 * @property {string} beskrivelse
 * @property {"stk" | "m" | "time" | "kreds" | "sæt"} enhed
 * @property {number} materialepris
 * @property {number} timer
 * @property {OpgaveKategori} kategori
 */

/** Visningsrækkefølge og labels til katalogets kategorivælger. */
export const katalogKategorier = [
  { id: "punkt", label: "Punkter" },
  { id: "kabel", label: "Kabel / føringsvej" },
  { id: "generel", label: "Generelt" },
  { id: "ombygning", label: "Ombygning & Demontering" },
]

/**
 * @typedef {Object} TilhoerendeMateriale
 * @property {string} navn
 * @property {"stk" | "m"} enhed
 * @property {number} kostpris
 */

/**
 * @typedef {Object} MonteringsMetode
 * @property {string} id
 * @property {string} navn
 * @property {"punkt" | "kabel"} kategori
 * @property {number} tidsFaktor
 * @property {number} ekstraMaterialePris Bagudkompatibilitet — spejler typisk tilhoerendeMateriale.kostpris
 * @property {TilhoerendeMateriale | null} [tilhoerendeMateriale]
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
  // Ombygning & Demontering — materiale (dåser/muffer/blænding) er indbygget i kostprisen
  {
    id: "omstilling-korrespondance-genbrug",
    navn: "Omstilling af korrespondance → 2× 1-polet (genbrug)",
    beskrivelse:
      "Udmåling af mellemledninger og omkobling i dåser, så hvert tryk styrer sit eget udtag",
    enhed: "kreds",
    materialepris: 35,
    timer: 0.85,
    kategori: "ombygning",
  },
  {
    id: "omstilling-korrespondance-nye-afbrydere",
    navn: "Omstilling af korrespondance → 2× nye Fuga 1-polet",
    beskrivelse: "Udmåling, omkobling og udskiftning til 2 nye 1-polet afbrydere",
    enhed: "kreds",
    materialepris: 165,
    timer: 0.95,
    kategori: "ombygning",
  },
  {
    id: "demontering-blaending",
    navn: "Demontering & blænding af kontakt/udtag",
    beskrivelse:
      "Afmontering, sikring/sløjfning af gennemgående ledere og montering af blænddæksel",
    enhed: "stk",
    materialepris: 38,
    timer: 0.3,
    kategori: "ombygning",
  },
  {
    id: "flytning-kontakt",
    navn: "Flytning af stikkontakt/afbryder til ny væg",
    beskrivelse: "Flytning til ny placering inkl. hulboring, dåse og fremføring",
    enhed: "stk",
    materialepris: 55,
    timer: 0.65,
    kategori: "ombygning",
  },
  {
    id: "opdeling-lampeudtag",
    navn: "Opdeling af lampeudtag til 2 udtag",
    beskrivelse:
      "Opdeling og fremføring af tændledning/nul/PE til hver side af ny skillevæg",
    enhed: "sæt",
    materialepris: 180,
    timer: 1.15,
    kategori: "ombygning",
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
    tilhoerendeMateriale: null,
  },
  {
    id: "paa-underlag",
    navn: "På underlag (synlig)",
    kategori: "punkt",
    tidsFaktor: 1.2,
    ekstraMaterialePris: 24,
    tilhoerendeMateriale: { navn: "LK Fuga Underlag", enhed: "stk", kostpris: 24 },
  },
  {
    id: "forfradaase",
    navn: "Forfradåse (gips/plade)",
    kategori: "punkt",
    tidsFaktor: 1.4,
    ekstraMaterialePris: 18,
    tilhoerendeMateriale: { navn: "LK Fuga Forfradåse", enhed: "stk", kostpris: 18 },
  },
  {
    id: "indmuret-rillet",
    navn: "Indmuret / rillet i væg",
    kategori: "punkt",
    tidsFaktor: 2.2,
    ekstraMaterialePris: 14,
    tilhoerendeMateriale: { navn: "LK Fuga Indmuringsdåse", enhed: "stk", kostpris: 14 },
  },
  {
    id: "over-loft",
    navn: "Over loft / let adgang",
    kategori: "kabel",
    tidsFaktor: 1.0,
    ekstraMaterialePris: 4,
    tilhoerendeMateriale: { navn: "Kabelclips / fæste", enhed: "m", kostpris: 4 },
  },
  {
    id: "fiskes-hulmur",
    navn: "Fiskes i hulmur eller tomrør",
    kategori: "kabel",
    tidsFaktor: 1.5,
    ekstraMaterialePris: 6,
    tilhoerendeMateriale: { navn: "Tomrør / fleksrør 16-20 mm", enhed: "m", kostpris: 6 },
  },
  {
    id: "synlig-kabelkanal",
    navn: "I synlig kabelkanal",
    kategori: "kabel",
    tidsFaktor: 1.4,
    ekstraMaterialePris: 24,
    tilhoerendeMateriale: { navn: "Kabelkanal", enhed: "m", kostpris: 24 },
  },
  {
    id: "rillet-letbeton",
    navn: "Rillet i letbeton/gasbeton",
    kategori: "kabel",
    tidsFaktor: 1.8,
    ekstraMaterialePris: 6,
    tilhoerendeMateriale: { navn: "Tomrør / fleksrør 16-20 mm", enhed: "m", kostpris: 6 },
  },
  {
    id: "rillet-mursten",
    navn: "Rillet i mursten/beton",
    kategori: "kabel",
    tidsFaktor: 2.5,
    ekstraMaterialePris: 6,
    tilhoerendeMateriale: { navn: "Tomrør / fleksrør 16-20 mm", enhed: "m", kostpris: 6 },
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
 * @property {number} [tidsTillaegProcent]
 * @property {string} [tillaegGruppe]
 * @property {string} [tillaegForklaring]
 * @property {number} [fastTillaegPris]
 * @property {{ inkluderServicevogn?: boolean, inkluderSlutkontrol?: boolean }} [autoTilvalg]
 */

/** Maksimalt samlet automatisk rundgangstillæg i procent (før manuelt tillæg). */
export const MAX_RUNDGANG_PROCENT = 25

/** @type {RundgangTjekpunkt[]} */
export const rundgangTjekliste = [
  // Projekt & Kunde — grundlag for nyt projekt
  {
    id: "kunde-tilstede",
    tekst: "Kunde / kontaktperson til stede under besigtigelse",
    kategori: "Projekt & Kunde",
  },
  {
    id: "opgave-afklaret",
    tekst: "Opgavens omfang er mundtligt afklaret med kunden",
    kategori: "Projekt & Kunde",
  },
  {
    id: "tegninger-tilgaengelige",
    tekst: "Tegninger, plantegning eller fotos af installationen er tilgængelige",
    kategori: "Projekt & Kunde",
    foreslaaetBesvaerlighed: "let-nybyg",
  },
  {
    id: "ingen-tegninger",
    tekst: "Ingen tegninger — opmåling og kortlægning skal ske på stedet",
    kategori: "Projekt & Kunde",
    foreslaaetBesvaerlighed: "traengt-aeldre",
    tidsTillaegProcent: 5,
    tillaegGruppe: "projektering",
    tillaegForklaring: "Opmåling og registrering på stedet",
  },
  {
    id: "beboer-hjemme-under-arbejde",
    tekst: "Beboere forventes hjemme under arbejdet",
    kategori: "Projekt & Kunde",
    foreslaaetBesvaerlighed: "traengt-aeldre",
    tidsTillaegProcent: 10,
    tillaegGruppe: "beboer_rammer",
    tillaegForklaring: "Afdækning, møbelflyt og daglig oprydning",
  },
  {
    id: "tom-bolig",
    tekst: "Boligen er tom / under renovering (fri adgang)",
    kategori: "Projekt & Kunde",
    foreslaaetBesvaerlighed: "let-nybyg",
  },

  // Bygning & Konstruktion
  {
    id: "baerende-beton",
    tekst: "Bærende betonvægge / jernbeton (kræver diamantskæring)",
    kategori: "Bygning & Konstruktion",
    foreslaaetBesvaerlighed: "meget-besvaerligt",
  },
  {
    id: "gips-lette-vaegge",
    tekst: "Gipsvægge / lette skillevægge",
    kategori: "Bygning & Konstruktion",
    foreslaaetBesvaerlighed: "let-nybyg",
  },
  {
    id: "mursten-letbeton",
    tekst: "Mursten eller letbeton (rillearbejde nødvendigt)",
    kategori: "Bygning & Konstruktion",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },
  {
    id: "trae-bindingsvaerk",
    tekst: "Trævægge / bindingsværk",
    kategori: "Bygning & Konstruktion",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },
  {
    id: "lav-loftshoejde",
    tekst: "Lav loftshøjde / svært tilgængeligt loft",
    kategori: "Bygning & Konstruktion",
    foreslaaetBesvaerlighed: "meget-besvaerligt",
  },
  {
    id: "fredet-bevaringsvaerdig",
    tekst: "Fredet eller bevaringsværdig bygning (begrænset indgreb)",
    kategori: "Bygning & Konstruktion",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },
  {
    id: "fugt-eller-skimmel",
    tekst: "Fugt, skimmel eller synlige skader i vægge/loft",
    kategori: "Bygning & Konstruktion",
    foreslaaetBesvaerlighed: "meget-besvaerligt",
  },
  {
    id: "asbest-risiko",
    tekst: "Mistanke om asbest i loftplader, lim eller gamle installationer",
    kategori: "Bygning & Konstruktion",
    foreslaaetBesvaerlighed: "meget-besvaerligt",
  },

  // Tavle & Installationstilstand
  {
    id: "tavle-lokaliseret",
    tekst: "Gruppetavle / elmåler er lokaliseret og tilgængelig",
    kategori: "Tavle & Installationstilstand",
  },
  {
    id: "uoverskuelig-tavle",
    tekst: "Uoverskuelig / umærket eksisterende tavle",
    kategori: "Tavle & Installationstilstand",
    foreslaaetBesvaerlighed: "traengt-aeldre",
    autoTilvalg: { inkluderSlutkontrol: true },
  },
  {
    id: "nye-grupper-tavle",
    tekst: "Nye grupper / udvidelse eller udskiftning af tavle",
    kategori: "Tavle & Installationstilstand",
    autoTilvalg: { inkluderSlutkontrol: true },
  },
  {
    id: "manglende-hpfi",
    tekst: "Manglende eller ældre HPFI/RCD — skal opgraderes",
    kategori: "Tavle & Installationstilstand",
    foreslaaetBesvaerlighed: "traengt-aeldre",
    autoTilvalg: { inkluderSlutkontrol: true },
  },
  {
    id: "gammel-stofledning",
    tekst: "Gammel stofledning / uoverskuelig nul",
    kategori: "Tavle & Installationstilstand",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },
  {
    id: "aluminium-ledning",
    tekst: "Aluminiumsledning eller blandede metaller i installationen",
    kategori: "Tavle & Installationstilstand",
    foreslaaetBesvaerlighed: "meget-besvaerligt",
  },
  {
    id: "jordforbindelse-usikker",
    tekst: "Jordforbindelse mangler eller er usikker",
    kategori: "Tavle & Installationstilstand",
    foreslaaetBesvaerlighed: "traengt-aeldre",
    autoTilvalg: { inkluderSlutkontrol: true },
  },
  {
    id: "tavle-i-skab-traengt",
    tekst: "Tavle sidder i trangt skab / svært at arbejde ved",
    kategori: "Tavle & Installationstilstand",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },

  // Føringsveje & Kabeltræk
  {
    id: "tomroer-tilgaengelige",
    tekst: "Eksisterende tomrør tilgængelige og farbare",
    kategori: "Føringsveje & Kabeltræk",
    foreslaaetBesvaerlighed: "let-nybyg",
  },
  {
    id: "trange-foeringsveje",
    tekst: "Trange føringsveje / fyldte rør",
    kategori: "Føringsveje & Kabeltræk",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },
  {
    id: "rille-i-beton",
    tekst: "Skal rilles i beton eller hårdt underlag",
    kategori: "Føringsveje & Kabeltræk",
    foreslaaetBesvaerlighed: "meget-besvaerligt",
  },
  {
    id: "over-loft-adgang",
    tekst: "Kabeltræk over loft med rimelig adgang",
    kategori: "Føringsveje & Kabeltræk",
    foreslaaetBesvaerlighed: "let-nybyg",
  },
  {
    id: "hulmur-fiskning",
    tekst: "Fiskning i hulmur / uden synlig føringsvej",
    kategori: "Føringsveje & Kabeltræk",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },
  {
    id: "synlig-kabelkanal-ok",
    tekst: "Synlig kabelkanal er acceptabel for kunden",
    kategori: "Føringsveje & Kabeltræk",
  },
  {
    id: "gennemfoeringer-etager",
    tekst: "Gennemføringer mellem etager / brandsektioner",
    kategori: "Føringsveje & Kabeltræk",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },

  // Rum & Omfang
  {
    id: "koekken-omfang",
    tekst: "Køkken indgår (grupper, stik, belysning, hvidevarer)",
    kategori: "Rum & Omfang",
  },
  {
    id: "bad-vaadrum",
    tekst: "Bad / vådrum indgår (zonekrav, IP, ekstra beskyttelse)",
    kategori: "Rum & Omfang",
    foreslaaetBesvaerlighed: "traengt-aeldre",
    autoTilvalg: { inkluderSlutkontrol: true },
  },
  {
    id: "stue-soeverelser",
    tekst: "Stue / soveværelser indgår (stik, afbrydere, lampeudtag)",
    kategori: "Rum & Omfang",
  },
  {
    id: "udendoers-arbejder",
    tekst: "Udendørs arbejder (have, facade, carport, port)",
    kategori: "Rum & Omfang",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },
  {
    id: "elbil-ladestander",
    tekst: "Elbil / ladestander overvejes eller skal forberedes",
    kategori: "Rum & Omfang",
    autoTilvalg: { inkluderSlutkontrol: true },
  },
  {
    id: "komfur-ovn-effekt",
    tekst: "Komfur/ovn eller anden høj effekt kræver ny gruppe",
    kategori: "Rum & Omfang",
    autoTilvalg: { inkluderSlutkontrol: true },
  },
  {
    id: "belysning-omfang",
    tekst: "Omfattende belysningsomlægning (mange punkter)",
    kategori: "Rum & Omfang",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },
  {
    id: "ombygning-rumopdeling",
    tekst: "Ombygning / rumopdeling (omkobling af eksisterende kredse & blænding)",
    kategori: "Rum & Omfang",
    tidsTillaegProcent: 5,
    tillaegGruppe: "projektering",
    tillaegForklaring: "Udmåling af eksisterende ledninger og gamle farvekoder i dåser",
  },

  // Adgang & Logistik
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
    tidsTillaegProcent: 12,
    tillaegGruppe: "beboer_rammer",
    tillaegForklaring: "Opstart/nedpakning og støjrammer (erstatter alm. beboer-tillæg)",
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
  {
    id: "stige-eller-lift",
    tekst: "Kræver lang stige, lift eller særligt værktøj",
    kategori: "Adgang & Logistik",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },
  {
    id: "affald-bortskaffelse",
    tekst: "Affald / gammel installation skal bortskaffes særskilt",
    kategori: "Adgang & Logistik",
    fastTillaegPris: 550,
    tillaegForklaring: "Fast tillæg for bortskaffelse af affald",
  },

  // Sikkerhed & Afslutning
  {
    id: "afsikring-noedvendig",
    tekst: "Arbejdet kræver afspærring / midlertidig strømafbrydelse",
    kategori: "Sikkerhed & Afslutning",
    foreslaaetBesvaerlighed: "traengt-aeldre",
  },
  {
    id: "naboer-paavirkes",
    tekst: "Naboer / fællesarealer påvirkes (opgang, loft, tavlerum)",
    kategori: "Sikkerhed & Afslutning",
    foreslaaetBesvaerlighed: "traengt-aeldre",
    tidsTillaegProcent: 5,
    tillaegGruppe: "fælles_logistik",
    tillaegForklaring: "Hensyn og afdækning i opgang/fællesarealer",
  },
  {
    id: "slutkontrol-krav",
    tekst: "Lovpligtig slutkontrol og dokumentation er påkrævet",
    kategori: "Sikkerhed & Afslutning",
    autoTilvalg: { inkluderSlutkontrol: true },
  },
  {
    id: "fotos-dokumentation",
    tekst: "Fotos af tavle, føringsveje og kritiske steder er taget",
    kategori: "Sikkerhed & Afslutning",
  },
  {
    id: "maal-opmaalt",
    tekst: "Relevante længder og antal punkter er opmålt på stedet",
    kategori: "Sikkerhed & Afslutning",
  },
  {
    id: "risici-noteret",
    tekst: "Særlige risici og forbehold er noteret til tilbuddet",
    kategori: "Sikkerhed & Afslutning",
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

export function katalogPosterForKategori(kategoriId) {
  return elKatalog.filter((post) => post.kategori === kategoriId)
}

export function standardMonteringsMetodeId(kategori) {
  const metoder = monteringsMetoderForKategori(kategori)
  return metoder[0]?.id ?? null
}

/** @typedef {"specialvaerktoej" | "maaleudstyr" | "smaastumper"} PakkelisteKategoriId */

/**
 * @typedef {Object} PakkelistePunkt
 * @property {string} id
 * @property {string} navn
 * @property {PakkelisteKategoriId} kategori
 * @property {string} [aarsag]
 */

export const pakkelisteKategoriOrden = [
  { id: "specialvaerktoej", label: "Specialværktøj & Maskiner" },
  { id: "maaleudstyr", label: "Måleudstyr" },
  { id: "smaastumper", label: "Småstumper i kassen" },
]

/**
 * Regelbaseret pakkeliste til servicebilen ud fra linjer, montering og rundgang.
 * @param {{
 *   linjer?: Array<{ katalogId?: string|null, navn?: string, kategori?: string|null, monteringsMetodeId?: string|null }>,
 *   rundgangIds?: string[],
 *   inkluderSlutkontrol?: boolean,
 * }} [opts]
 * @returns {{ kategorier: Array<{ id: string, label: string, punkter: PakkelistePunkt[] }>, punkter: PakkelistePunkt[] }}
 */
export function genererPakkeliste({
  linjer = [],
  rundgangIds = [],
  inkluderSlutkontrol = false,
} = {}) {
  const liste = Array.isArray(linjer) ? linjer : []
  const rundgang = new Set(Array.isArray(rundgangIds) ? rundgangIds : [])
  /** @type {Map<string, PakkelistePunkt>} */
  const valgte = new Map()

  function tilfoej(id, navn, kategori, aarsag) {
    if (valgte.has(id)) return
    valgte.set(id, { id, navn, kategori, aarsag })
  }

  const metodeIds = new Set(
    liste.map((linje) => linje?.monteringsMetodeId).filter((id) => typeof id === "string" && id),
  )
  const katalogIds = new Set(
    liste.map((linje) => linje?.katalogId).filter((id) => typeof id === "string" && id),
  )
  const kategorier = new Set(
    liste.map((linje) => linje?.kategori).filter((id) => typeof id === "string" && id),
  )
  const navneTekst = liste
    .map((linje) => (typeof linje?.navn === "string" ? linje.navn.toLowerCase() : ""))
    .join(" ")

  const harForfradaase = metodeIds.has("forfradaase")
  const harRilletMur =
    metodeIds.has("rillet-mursten") ||
    metodeIds.has("indmuret-rillet") ||
    metodeIds.has("rillet-letbeton")
  const harKabeltraek =
    katalogIds.has("kabeltraek") ||
    kategorier.has("kabel") ||
    metodeIds.has("over-loft") ||
    metodeIds.has("fiskes-hulmur") ||
    metodeIds.has("synlig-kabelkanal") ||
    metodeIds.has("rillet-letbeton") ||
    metodeIds.has("rillet-mursten") ||
    rundgang.has("over-loft-adgang") ||
    rundgang.has("kaelder-eller-loft")
  const harLoftAdgang =
    metodeIds.has("over-loft") ||
    rundgang.has("over-loft-adgang") ||
    rundgang.has("kaelder-eller-loft")
  const harOmstilling =
    katalogIds.has("omstilling-korrespondance-genbrug") ||
    katalogIds.has("omstilling-korrespondance-nye-afbrydere") ||
    navneTekst.includes("korrespondance")
  const harFejlfinding = katalogIds.has("fejlfinding") || navneTekst.includes("fejlfinding")
  const harStofledning = rundgang.has("gammel-stofledning")
  const harTavle =
    katalogIds.has("gruppetavle") ||
    katalogIds.has("hpfi") ||
    rundgang.has("nye-grupper-tavle") ||
    rundgang.has("uoverskuelig-tavle") ||
    rundgang.has("tavle-i-skab-traengt") ||
    rundgang.has("komfur-ovn-effekt") ||
    rundgang.has("slutkontrol-krav") ||
    inkluderSlutkontrol ||
    navneTekst.includes("tavle") ||
    navneTekst.includes("gruppe")
  const harBeboereEllerFaelles =
    rundgang.has("beboer-hjemme-under-arbejde") ||
    rundgang.has("begraenset-arbejdstid") ||
    rundgang.has("naboer-paavirkes") ||
    rundgang.has("snaever-opgang")

  if (harForfradaase) {
    tilfoej("skruemaskine", "Skruemaskine", "specialvaerktoej", "Forfradåse")
    tilfoej("kopbor-68", "Kopbor Ø68 mm", "specialvaerktoej", "Forfradåse")
    tilfoej("gipssav", "Gipssav", "specialvaerktoej", "Forfradåse")
    tilfoej("vaterpas", "Vaterpas", "specialvaerktoej", "Forfradåse")
  }

  if (harRilletMur) {
    tilfoej("rillefraeser", "Rillefræser", "specialvaerktoej", "Rillet mursten/beton")
    tilfoej(
      "industristoevsuger",
      "Industristøvsuger (M-klasse)",
      "specialvaerktoej",
      "Rillet mursten/beton",
    )
    tilfoej(
      "borehammer-mejssel",
      "Borehammer med mejsel",
      "specialvaerktoej",
      "Rillet mursten/beton",
    )
    tilfoej("hoerevaern", "Høreværn", "specialvaerktoej", "Rillet mursten/beton")
    tilfoej("sikkerhedsbriller", "Sikkerhedsbriller", "specialvaerktoej", "Rillet mursten/beton")
  }

  if (harKabeltraek || harLoftAdgang) {
    tilfoej(
      "soege-traekfjeder",
      "Søgefjeder / trækfjeder",
      "specialvaerktoej",
      "Kabeltræk / loft",
    )
    tilfoej("pandelampe", "Pandelampe", "specialvaerktoej", "Kabeltræk / loft")
    tilfoej("trappestige", "Trappestige", "specialvaerktoej", "Kabeltræk / loft")
    tilfoej("kabelstrips-clips", "Kabelstrips / clips", "smaastumper", "Kabeltræk / loft")
  }

  if (harOmstilling || harFejlfinding || harStofledning) {
    tilfoej(
      "multimeter",
      "Multimeter / gennemgangstester",
      "maaleudstyr",
      "Omstilling / fejlfinding / stofledning",
    )
    tilfoej(
      "maerkestrips",
      "Mærkestrips",
      "smaastumper",
      "Omstilling / fejlfinding / stofledning",
    )
    tilfoej(
      "wago-sortiment",
      "Ekstra sortiment Wago-muffer (2-, 3- og 5-leder)",
      "smaastumper",
      "Omstilling / fejlfinding / stofledning",
    )
  }

  if (harTavle) {
    tilfoej("vde-skruetraekkere", "VDE-isoleret skruetrækkersæt", "specialvaerktoej", "Tavlearbejde")
    tilfoej("momentskruetraekker", "Momentskruetrækker", "specialvaerktoej", "Tavlearbejde")
    tilfoej("tyller-presstang", "Tyller + presstang", "specialvaerktoej", "Tavlearbejde")
    tilfoej(
      "installationstester",
      "Installationstester (RCD / Ik / Riso)",
      "maaleudstyr",
      "Tavlearbejde / slutkontrol",
    )
    tilfoej("tavlemaerkning", "Tavlemærkning", "smaastumper", "Tavlearbejde")
  }

  if (harBeboereEllerFaelles) {
    tilfoej(
      "afdaekningsfilt",
      "Afdækningsfilt / plast",
      "smaastumper",
      "Beboere hjemme / fællesarealer",
    )
    tilfoej("stoevsuger-fin", "Støvsuger", "specialvaerktoej", "Beboere hjemme / fællesarealer")
    tilfoej("overtraekssko", "Overtrækssko", "smaastumper", "Beboere hjemme / fællesarealer")
  }

  // Fast basissæt — altid med
  tilfoej("wago-basis", "Wago-samlemuffer", "smaastumper", "Basissæt")
  tilfoej("rawlplugs-skruer", "Rawlplugs / skruer", "smaastumper", "Basissæt")
  tilfoej("isolerbaand", "Isolerbånd", "smaastumper", "Basissæt")
  tilfoej("affaldsposer", "Affaldsposer", "smaastumper", "Basissæt")

  const punkter = [...valgte.values()]
  const kategorierUd = pakkelisteKategoriOrden
    .map((kat) => ({
      id: kat.id,
      label: kat.label,
      punkter: punkter.filter((p) => p.kategori === kat.id),
    }))
    .filter((kat) => kat.punkter.length > 0)

  return { kategorier: kategorierUd, punkter }
}
