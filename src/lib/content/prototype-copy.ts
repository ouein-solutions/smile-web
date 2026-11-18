const toSvgDataUri = (svg: string): string => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

const BEFORE_PLACEHOLDER_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 720" role="img" aria-label="Before consultation smile placeholder">
  <rect width="960" height="720" fill="#F1F3EF" />
  <rect x="80" y="70" width="800" height="580" rx="18" fill="#FAFBF9" stroke="#5E8B76" stroke-width="8" stroke-dasharray="14 18" />
  <text x="480" y="318" text-anchor="middle" fill="#4B5B62" font-family="Inter, Arial, sans-serif" font-size="40" font-weight="600">Before image placeholder</text>
  <text x="480" y="378" text-anchor="middle" fill="#4B5B62" font-family="Inter, Arial, sans-serif" font-size="28">Consenting volunteer or licensed model photo</text>
</svg>
`;

const AFTER_PLACEHOLDER_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 720" role="img" aria-label="After simulation smile placeholder">
  <rect width="960" height="720" fill="#FFFFFF" />
  <rect x="80" y="70" width="800" height="580" rx="18" fill="#FAFBF9" stroke="#3F6455" stroke-width="8" />
  <text x="480" y="318" text-anchor="middle" fill="#3F6455" font-family="Inter, Arial, sans-serif" font-size="40" font-weight="600">After simulation placeholder</text>
  <text x="480" y="378" text-anchor="middle" fill="#4B5B62" font-family="Inter, Arial, sans-serif" font-size="28">Same photo with the Ouein simulation applied</text>
</svg>
`;

export const PROTOTYPE_CONTACT_EMAIL = "founders@ouein.com";
export const PROTOTYPE_CONTACT_EMAIL_MAILTO = `mailto:${PROTOTYPE_CONTACT_EMAIL}`;

export const PROTOTYPE_PILOT_TERMS =
  "Pilot terms are shared in writing during application review before onboarding begins.";
export const PROTOTYPE_POST_PILOT_TERMS =
  "After the pilot window, participating practices receive first-access commercial terms and transition guidance in writing.";

export const PROTOTYPE_COPY = {
  header: {
    homeAriaLabel: "Ouein home",
    brandPrefix: "ou",
    brandSuffix: "ein",
    nav: {
      how: "How it works",
      pilot: "Pilot",
      privacy: "Privacy",
      faq: "FAQ",
      apply: "Apply for the pilot",
    },
  },
  hero: {
    eyebrow: "Bring their smile into the light.",
    title: "Show the new smile while the patient is still in the chair.",
    body: "Ouein creates a realistic cosmetic preview in seconds, so patients can see the result and decide during the consult — where case acceptance is won or lost.",
    applyCta: "Apply for the founding pilot",
    howCta: "See how it works",
    pilotNotice: "Founding pilot open to a small group of US practices.",
    consultationLabel: "Consultation · in progress",
    simulationReady: "Simulation ready",
    legendCurrent: "Current",
    legendProposed: "Proposed",
    proposedTreatmentLabel: "Proposed treatment",
    proposedTreatments: ["Porcelain veneers", "Whitening"],
    reviewedTogetherLabel: "Reviewed together, chairside",
  },
  gap: {
    eyebrow: "The gap",
    title: "The plan is clear to you. To the patient, it's still imagination.",
    body: "Shade guides, case albums and sketches ask patients to picture a result on someone else's smile. The consultation ends, the excitement fades, and a good treatment plan waits on “I'll think about it.”",
    cards: [
      {
        title: "Hard to picture",
        body: "Patients are asked to commit to a significant investment in a result they can't yet see on their own face.",
      },
      {
        title: "The moment passes",
        body: "When a preview arrives days later, it lands after the conversation — and the motivation — has moved on.",
      },
      {
        title: "Built for after the yes",
        body: "Many design workflows serve treatment planning once a patient commits — not the first conversation, where they decide.",
      },
    ],
  },
  how: {
    eyebrow: "How it works",
    title: "One photo. A few seconds. A decision made together.",
    animationDescription:
      "Animation: a dashed smile curve stands for the patient's current smile. A photo is taken during the consultation, a realistic preview comes back in seconds as the curve turns solid, and the patient decides in the chair.",
    timelineCaptions: [
      "The plan is clear to you.",
      "To the patient, it's imagination.",
      "A photo, taken during the consult.",
      "A realistic preview, in seconds.",
      "A decision, made in the chair.",
    ],
    stageLabels: ["01 Capture", "02 Simulate", "03 Decide"],
    soundToggleLabel: "Sound",
    steps: [
      {
        number: "01",
        title: "Capture",
        body: "Take a smile photo during the consultation, the way your team already does.",
      },
      {
        number: "02",
        title: "Simulate",
        body: "Ouein returns a realistic preview of the proposed cosmetic treatment in seconds.",
      },
      {
        number: "03",
        title: "Decide",
        body: "Review it side by side with the patient while the consultation is still live.",
      },
    ],
    chipsLabel: "Made for esthetic and restorative consults",
    chips: [
      "Porcelain veneers",
      "Whitening",
      "Implants",
      "All-on-X",
      "Bridges",
      "Dentures",
      "Aligners and orthodontics",
      "Full smile makeovers",
    ],
    foundingPilotLabel: "Founding pilot now open",
  },
  example: {
    eyebrow: "See the difference",
    title: "What the patient sees, before they leave the chair.",
    body: "One consultation photo, and the proposed treatment shown on the patient's own smile.",
    before: {
      label: "Current smile",
      alt: "Before consultation smile reference visual in a placeholder frame with no patient image.",
      caption: "Current smile",
      helper: "Consenting volunteer or licensed model photo — never a patient",
      src: toSvgDataUri(BEFORE_PLACEHOLDER_SVG),
    },
    after: {
      label: "Ouein simulation",
      alt: "After simulation smile visual in a placeholder frame on the same source photo.",
      caption: "Ouein simulation",
      helper: "The same photo with the Ouein simulation applied",
      src: toSvgDataUri(AFTER_PLACEHOLDER_SVG),
    },
    consentFootnote: "Example shown with the subject's written consent. Not a patient.",
  },
  why: {
    eyebrow: "Why Ouein",
    title: "Every patient deserves to see before they decide.",
    body: "Ouein was built by a practicing dentist — from the operatory, not the lab. Patients decide best when they can see the outcome while they're still talking with you. Everything we build serves that moment.",
    pronunciation: "/oo-AYN/ · Coptic ⲟⲩⲱⲓⲛⲓ — “light”",
    tagline: "Bring their smile into the light.",
  },
  pilot: {
    eyebrow: "Founding practice pilot",
    title: "Help us prove the chairside moment.",
    body: "We're partnering with a small number of US practices for a hands-on pilot. During agreed consultation windows, our team works alongside yours and turns simulations around in seconds — so you can see what an in-the-moment preview does for real conversations.",
    firstCardTitle: "What you get",
    firstCardItems: [
      "Chairside simulations during agreed consultation windows",
      "A direct line to the founding team",
      "A real say in what Ouein becomes before launch",
    ],
    secondCardTitle: "A good fit if you're",
    secondCardItems: [
      "A US practice offering cosmetic or restorative treatment",
      "Holding cosmetic consultations every month",
      "A team where a dentist or treatment coordinator presents cosmetic cases",
      "Led by a dentist or office lead who'll share honest feedback",
    ],
    applyCta: "Apply for the pilot",
    privacyLeadIn: "The pilot begins once our privacy safeguards are confirmed —",
    privacyLinkText: "here's what that means",
  },
  privacy: {
    eyebrow: "Privacy",
    title: "Patient privacy is the gate, not a feature.",
    body: "Ouein won't touch a patient photo until the legal and technical groundwork is done properly.",
    rows: [
      {
        title: "No patient data before safeguards",
        body: "We won't handle a single patient image until HIPAA safeguards — including a signed Business Associate Agreement — are in place and confirmed in writing.",
      },
      {
        title: "Nothing clinical through this site",
        body: "The pilot application asks about your practice only. It never asks for, or accepts, patient images or records.",
      },
      {
        title: "Enterprise infrastructure only",
        body: "Simulations will run on enterprise cloud infrastructure covered by a BAA — never on consumer AI apps.",
      },
    ],
  },
  faq: {
    eyebrow: "FAQ",
    title: "Questions practices ask first.",
    leadBeforeEmail: "Something else on your mind? Ask in your application, or write to us at",
    items: [
      {
        question: "Does the pilot cost anything?",
        answer: PROTOTYPE_PILOT_TERMS,
      },
      {
        question: "How does a patient photo reach you?",
        answer:
          "Only through a secure, HIPAA-covered channel we set up with your team before the first consultation — never email or text. Nothing is exchanged until our Business Associate Agreement is confirmed in writing.",
      },
      {
        question: "How long does a simulation take?",
        answer:
          "During the pilot, simulations come back in seconds, inside consultation windows we agree with you in advance.",
      },
      {
        question: "Is the preview a promise of the final result?",
        answer:
          "No. It's a visual aid for the conversation, not a treatment plan or a guarantee of outcome. You decide what's shown and how it's framed.",
      },
      {
        question: "Does it replace my imaging or smile-design software?",
        answer:
          "No. Ouein is built for the consultation moment. Keep your existing photography, planning and lab workflows — Ouein sits alongside them.",
      },
      {
        question: "What happens after the pilot?",
        answer:
          `Founding practices get first access as Ouein becomes a product, and help shape what it becomes. ${PROTOTYPE_POST_PILOT_TERMS}`,
      },
    ],
  },
  apply: {
    eyebrow: "Apply",
    title: "Apply for the founding pilot.",
    intro: "Tell us about your practice. Someone from the founding team will reply personally.",
    steps: [
      "We review your application",
      "A short call about how you run cosmetic consults",
      "We agree on consultation windows once safeguards are confirmed",
    ],
    errorMessage:
      `Sorry, your application didn't go through. Please try again in a moment, or email us at ${PROTOTYPE_CONTACT_EMAIL}.`,
    successTitle: "Thank you — application received.",
    successBody: "We'll be in touch personally. There's nothing else you need to do in the meantime.",
    successResetButton: "Submit another response",
    patientDataNotice: "Practice details only — please don't include any patient information.",
  },
  footer: {
    tagline: "Bring their smile into the light.",
    pronunciation: "/oo-AYN/ · Coptic ⲟⲩⲱⲓⲛⲓ — “light”",
    nav: {
      how: "How it works",
      pilot: "Pilot",
      privacy: "Privacy",
      faq: "FAQ",
      privacyPolicy: "/privacy",
    },
    copyright: "© 2026 Ouein. Currently in pilot — not yet available for general clinical use.",
  },
} as const;
