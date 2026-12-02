/* ============================================================================
   ICB.DATA.claims — claim forms and the administrative pathway to them.

   CONTENT RULE: the claim types below mirror the claim forms ICB publishes
   on its own website, and the service values are ICB's own published
   claims values. Nothing here states what documents, evidence, reports or
   settlement steps a claim requires. Those instructions belong to ICB and
   are given by an ICB claims representative.

   The forms are ICB's own PDFs, served from this site rather than
   linked away to the site being replaced. formFile is the file each
   pathway hands over, in both languages.

   DO NOT ADD A SPANISH FORM HERE. Nine Spanish PDFs were built on
   23 Nov 2026, at ICB's own request of 4 Nov, and ICB withdrew the
   request on 2 Dec: "Claim forms are English only. Please remove the
   nine Spanish PDFs from the site." They were removed the same day.
   The generator and the nine translations are in git at 1964f9d if
   ICB ever changes its mind; nothing needs rewriting, only restoring.
   The Spanish page still says "Descargar" on the button, which was a
   separate request of theirs and stands. Five arrived on 21 Oct 2026; four more on 7 Nov
   2026 (personal accident, public liability, windscreen, inland
   cargo), which is why there are nine pathways here and not five.

   A pathway's id used to be the address of its online form, at
   /claims/form/<id>. That form was removed at ICB's request on 4 Nov
   2026 and the route with it, so an id is now only an anchor on this
   page. Do not restore the online form: the reasons it went are
   recorded in claimCard() in js/render.js.

   SETTLED 7 Nov 2026, against ICB's own live claims page:
   - The hurricane form's title page reads "PROPERTY CATASTROPHE CLAIM
     FORM", and ICB's published listing calls it the Hurricane Claim
     Form. The listing name is what the button says, because that is
     the name a claimant was told to look for, and it is confirmed as
     ICB's published wording.
   - The five form titles above read exactly as ICB's claims page
     lists them, and the five PDFs are byte-for-byte the files that
     page serves.

   INTERNAL TODO (not client-facing):
   - ICB's live claims page publishes five forms. The four added on
     7 Nov (windscreen, inland cargo, public liability, personal
     accident) are not on it. They came from Mr Sal directly, so they
     are real, but ICB may want to know its own site is behind.
   ========================================================================== */
window.ICB = window.ICB || {};
ICB.DATA = ICB.DATA || {};

ICB.DATA.claims = {
  /* Verbatim service values published by ICB: */
  values: { en: "Clear and consistent communication. Empathy for claimants. Excellent follow through and follow up. Fair and accurate settlements. Prompt and final resolutions.", es: "Comunicación clara y constante. Empatía con los reclamantes. Excelente seguimiento. Liquidaciones justas y exactas. Resoluciones rápidas y definitivas." },
  valuesList: [
    { en: "Clear and consistent communication", es: "Comunicación clara y constante" },
    { en: "Empathy for claimants", es: "Empatía con los reclamantes" },
    { en: "Excellent follow through and follow up", es: "Excelente seguimiento" },
    { en: "Fair and accurate settlements", es: "Liquidaciones justas y exactas" },
    { en: "Prompt and final resolutions", es: "Resoluciones rápidas y definitivas" }
  ],

  pathways: [
    {
      id: "motor",
      anchor: "motor",
      name: { en: "Motor claim", es: "Reclamo de vehículo" },
      formLabel: "Insured Motor Accident Form",
      formFile: "assets/forms/icb-insured-motor-accident-report-form.pdf",
      lead: { en: "For an ICB policyholder reporting an accident involving an insured vehicle.", es: "Para un asegurado de ICB que reporta un accidente con un vehículo asegurado." },
      glyph: "car"
    },
    {
      id: "motor-third-party",
      anchor: "third-party",
      name: { en: "Motor claim as a third party", es: "Reclamo de vehículo como tercero" },
      formLabel: "Claimant Motor Accident Form",
      formFile: "assets/forms/icb-claimant-motor-accident-report-form.pdf",
      lead: { en: "For a claimant involved in an accident with a vehicle insured by ICB.", es: "Para un reclamante involucrado en un accidente con un vehículo asegurado por ICB." },
      glyph: "people"
    },
    {
      id: "windscreen",
      anchor: "windscreen",
      name: { en: "Windscreen claim", es: "Reclamo de parabrisas" },
      formLabel: "Windscreen Claim Form",
      formFile: "assets/forms/icb-windscreen-claim-form.pdf",
      lead: { en: "For damage to the glass of a vehicle insured with ICB.", es: "Por daños al cristal de un vehículo asegurado con ICB." },
      glyph: "windscreen"
    },
    {
      id: "property",
      anchor: "property",
      name: { en: "Property claim", es: "Reclamo de propiedad" },
      formLabel: "Property Claim Form",
      formFile: "assets/forms/icb-property-claim-form.pdf",
      lead: { en: "For loss or damage at a property insured with ICB.", es: "Por pérdida o daño en una propiedad asegurada con ICB." },
      glyph: "house"
    },
    {
      id: "marine",
      anchor: "marine",
      name: { en: "Marine claim", es: "Reclamo marítimo" },
      formLabel: "Marine Claim Form",
      formFile: "assets/forms/icb-marine-claimant-form.pdf",
      lead: { en: "For loss or damage involving a vessel insured with ICB.", es: "Por pérdida o daño de una embarcación asegurada con ICB." },
      glyph: "boat"
    },
    {
      id: "hurricane",
      anchor: "hurricane",
      name: { en: "Hurricane claim", es: "Reclamo por huracán" },
      formLabel: "Hurricane Claim Form",
      formFile: "assets/forms/icb-property-catastrophe-claim-form.pdf",
      lead: { en: "For property loss or damage following a hurricane.", es: "Por pérdida o daño a la propiedad después de un huracán." },
      glyph: "storm"
    },
    {
      id: "inland-cargo",
      anchor: "inland-cargo",
      name: { en: "Inland cargo claim", es: "Reclamo de carga terrestre" },
      formLabel: "Inland Cargo Claim Form",
      formFile: "assets/forms/icb-inland-cargo-claim-form.pdf",
      lead: { en: "For loss or damage to cargo or heavy equipment in transit within Belize.", es: "Por pérdida o daño a carga o equipo pesado en tránsito dentro de Belice." },
      glyph: "container"
    },
    {
      id: "public-liability",
      anchor: "public-liability",
      name: { en: "Public liability claim", es: "Reclamo de responsabilidad civil" },
      formLabel: "Public Liability Claim Form",
      formFile: "assets/forms/icb-public-liability-claim-form.pdf",
      lead: { en: "For an accident where someone else was injured or their property damaged.", es: "Por un accidente en el que otra persona resultó lesionada o su propiedad dañada." },
      glyph: "scales"
    },
    {
      id: "personal-accident",
      anchor: "personal-accident",
      name: { en: "Personal accident claim", es: "Reclamo de accidente personal" },
      formLabel: "Personal Accident Claim Form",
      formFile: "assets/forms/icb-personal-accident-claim-form.pdf",
      lead: { en: "For medical costs after an accident, under a personal accident policy.", es: "Por gastos médicos tras un accidente, bajo una póliza de accidentes personales." },
      glyph: "shield"
    }
  ],

  /* Administrative pathway only. It describes how to reach ICB's claims
     team, not what a claim requires or how it is settled. */
  steps: [
    {
      n: 1,
      title: { en: "Identify your claim type", es: "Identifique su tipo de reclamo" },
      body: { en: "Choose the pathway that matches your situation.", es: "Elija la vía que corresponda a su situación." }
    },
    {
      n: 2,
      title: { en: "Access the relevant official ICB claim form", es: "Acceda al formulario oficial de reclamo de ICB" },
      body: { en: "Each pathway links to ICB's official claim form.", es: "Cada vía enlaza al formulario de reclamo oficial de ICB." }
    },
    {
      n: 3,
      title: { en: "Contact ICB or your preferred branch", es: "Comuníquese con ICB o con su sucursal preferida" },
      body: { en: "Reach the Corporate Office or the branch closest to you.", es: "Contacte la Oficina Corporativa o la sucursal más cercana a usted." }
    },
    {
      n: 4,
      title: { en: "The claims team will guide you through the applicable next steps", es: "El equipo de reclamos le guiará en los pasos que correspondan" },
      body: { en: "An ICB claims representative explains what happens from there.", es: "Un representante de reclamos de ICB le explica qué sigue a partir de ahí." }
    }
  ]
};

ICB.DATA.claimById = function (id) {
  var list = ICB.DATA.claims.pathways;
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id) return list[i];
  }
  return null;
};
