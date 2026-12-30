import { LAUNCH_CONTACT_EMAIL, PILOT_TERMS_COPY, POST_PILOT_TERMS_COPY } from "@/lib/content/launch-content";

export const en = {
  seo: {
    title: "Ouein | Chairside smile previews for dental practices",
    description: "Show patients a simulation of their own smile during the consultation. Apply for the Ouein founding practice pilot."
  },
  nav: {
    home: "Ouein home", primary: "Primary navigation", footer: "Footer navigation", language: "Language",
    openMenu: "Open menu", closeMenu: "Close menu", skip: "Skip to content",
    example: "Examples", how: "How it works", evidence: "Evidence", pilot: "Pilot", team: "Who we are", privacy: "Privacy", faq: "FAQ",
    apply: "Apply for the pilot", policy: "Privacy policy"
  },
  hero: {
    tagline: "Bring their smile into the light.",
    title: "Show the new smile while the patient is still in the chair.",
    body: "A realistic preview of the treatment you propose, on the patient’s own smile, during the consultation.",
    how: "See how it works", pilot: "Applications are open for the founding practice pilot.",
    consultation: "Consultation · in progress", ready: "Preview ready", reviewed: "Reviewed together, chairside"
  },
  examples: {
    title: "What the patient sees, before they leave the chair.",
    body: "One consultation photo, and the proposed treatment shown on the patient’s own smile.",
    caseLabel: "Case", choose: "Choose a case", before: "Current smile", after: "Ouein preview",
    slider: "Compare the current smile and Ouein preview", revealed: "Preview visible",
    note: "Each preview is a simulation, not a treatment result.", previewOnly: "Patient photos are available only in the local preview.",
    illustration: "Illustrated example of a smile comparison",
    images: [
      { before: "Close-up of the front teeth with one upper front tooth missing.", after: "Simulation filling the gap with a tooth shaped to match its neighbor." },
      { before: "Front view of the teeth with brown and yellow patches on the upper teeth.", after: "Simulation showing a more even shade across the upper and lower teeth." },
      { before: "A smile with a narrow gap between the upper front teeth.", after: "Simulation closing the gap between the upper front teeth." },
      { before: "A smile with short upper front teeth and a visible gumline.", after: "Simulation with longer upper front teeth and less gum showing." },
      { before: "Close-up of the teeth with a missing upper incisor and redness around the gap.", after: "Simulation showing two similarly shaped upper central incisors." },
      { before: "Smile with brown and white patches and a small gap between the upper front teeth.", after: "Simulation showing a more even shade and a closed gap between the front teeth." }
    ]
  },
  how: {
    title: "From one photo to a decision, in the same visit.",
    description: "The animation shows a consultation photo becoming a smile preview for the patient and clinician to review together.",
    captions: ["The plan is clear to you.", "The patient has to imagine it.", "A photo, taken during the consult.", "A realistic preview, in seconds.", "A decision, made together."],
    steps: [
      { title: "Capture", body: "Take a smile photo, the way your team already does." },
      { title: "Simulate", body: "Get a realistic preview of the treatment you proposed." },
      { title: "Decide", body: "Review it together, so the patient leaves with a clear picture to remember." }
    ],
    pause: "Pause animation", play: "Play animation", sound: "Sound", pilotOpen: "Founding pilot now open",
    uses: "Made for esthetic and restorative consults",
    treatments: ["Porcelain veneers", "Whitening", "Implants", "All-on-X", "Bridges", "Dentures", "Aligners and orthodontics", "Full smile makeovers"]
  },
  research: {
    title: "What the research says about seeing a preview.",
    body: "Published studies examine how digital smile previews affect preferences and conversations about treatment.",
    sources: "See all sources", read: "Read the study", followup: "That’s why Ouein is built for the consultation, with you leading it.",
    disclosure: "These studies examined digital smile simulation, not Ouein. Their results describe the study groups, not expected outcomes for your practice.",
    cards: [
      { title: "Preferred way to preview", body: "Of 500 survey respondents, 68.8% preferred digital smile design.", design: "Survey · 500 respondents", scale: "Selected responses (% of respondents)", bars: ["Verbal explanation", "Dental wax-up", "Digital smile design"] },
      { title: "Willingness to pursue orthodontics", body: "Patients who saw a simulation reported greater willingness to pursue orthodontics before restorative treatment. The trial measured immediate responses, not treatment uptake.", design: "Randomized dental trial · 60 patients", scale: "Patients in the randomized trial", bars: [] },
      { title: "Treatment acceptance", body: "68 of 80 patients accepted proposed treatment after seeing a simulation. The same patients were assessed before and after; there was no separate control group.", design: "Prospective study · 80 patients", scale: "Ability to picture the result (1–5 scale)", bars: ["After verbal consultation", "After simulation"] }
    ]
  },
  pilot: {
    eyebrow: "Founding practice pilot", title: "Try chairside previews in your own consults.",
    body: "Built by a practicing dentist. We’re partnering with a small group of practices to try previews in real consultations.",
    offer: "What you get", offers: ["Chairside previews during agreed consultation windows", "A direct line to the founding team", "A say in what Ouein becomes before launch"],
    fit: "A good fit if you’re", fits: ["A practice offering cosmetic or restorative treatment", "A team where a dentist or treatment coordinator presents treatment plans", "A practice holding regular cosmetic consultations", "A dentist or practice lead willing to share candid feedback"],
    gate: "The pilot begins once the required privacy safeguards are confirmed.", terms: PILOT_TERMS_COPY
  },
  team: {
    title: "A dentist and an engineer.", body: "The plan is clear to the clinician. We’re building Ouein so the patient can see it too, during the consultation.",
    profiles: [
      { role: "General dentist and researcher", body: "Dr. Abanoub Aioub is a practicing dentist who has studied dental care in the US, the UK, and Germany. His experience in the operatory shapes the pilot." },
      { role: "Senior Software Product Engineer", body: "Fadi Michel combines software architecture, product engineering, and process optimization. He shapes the technology behind OUEIN, turning complex challenges into intuitive solutions for modern dentistry." }
    ]
  },
  privacy: {
    title: "No patient photos until safeguards are in place.",
    items: [
      { title: "No patient data before safeguards", body: "We won’t handle patient images until the agreements and safeguards required for your practice are in place and confirmed in writing." },
      { title: "No training on patient photos", body: "Under the pilot terms, patient photos may be used only for the patient’s preview, not to train models." },
      { title: "Nothing clinical through this site", body: "The application is about your practice. Do not send patient photos, records, or health information." },
      { title: "Enterprise infrastructure only", body: "Pilot previews will run on enterprise infrastructure covered by the required data-protection agreements, not on consumer apps." }
    ]
  },
  faq: {
    title: "Questions practices ask first.", contact: "Ask in your application or write to",
    items: [
      { title: "When will we see the pilot terms?", body: PILOT_TERMS_COPY },
      { title: "How is a preview made?", body: "During the pilot a dentist on our team uses AI image generation to visualize the treatment you propose on a consultation photo. You decide what to show the patient." },
      { title: "How would we share a patient photo?", body: "Only through the secure channel agreed with your team after the required safeguards are confirmed in writing. Never send photos by email, by text, or through this site." },
      { title: "When are previews available?", body: "We agree on consultation windows with your team in advance so you can review previews while the patient is still with you." },
      { title: "Does Ouein diagnose or plan treatment?", body: "No. Ouein visualizes a treatment you have already proposed. Clinical decisions remain with you." },
      { title: "What does the preview represent?", body: "It’s a visual aid for the discussion, not a clinical prediction or a treatment result." },
      { title: "Does it replace my imaging or smile-design software?", body: "No. Ouein works alongside your photography, treatment planning, and lab workflows." },
      { title: "What happens after the pilot?", body: POST_PILOT_TERMS_COPY }
    ]
  },
  apply: {
    title: "Apply for the founding pilot.", body: "Tell us about your practice. Someone from the founding team will reply personally.",
    steps: ["We review your application", "A short call about how you present treatment", "We agree on consultation windows once safeguards are confirmed"]
  },
  form: {
    picker: { searchCountry: "Search countries", searchCallingCode: "Search countries or calling codes", empty: "No matching results.", callingCode: "Phone calling code", residenceCode: "Use the residence country’s code", notSpecified: "Not specified", retainedCode: "Your entered number keeps its calling code." },
    labels: { name: "Your name", practice: "Practice name", email: "Work email", country: "Country", city: "City", state: "State / region", phone: "Phone number", role: "Your role", volume: "Esthetic or restorative consults per month", notes: "What would make chairside previews useful for you?", website: "Leave this field empty", marketingConsent: "Send me occasional Ouein updates. I can unsubscribe at any time." },
    roles: { owner: "Dentist / practice owner", associate: "Associate dentist", manager: "Office or practice manager", other: "Other" },
    optional: "(optional)", selectOne: "Select one", selectCountry: "Select a country", more: "Add more details", over30: "More than 30",
    phoneHint: "Include the calling code for a number outside your selected country.",
    patientNotice: "Practice details only. Do not submit patient data, photos, or health information.",
    policyLead: "See how we use your data in our", contact: "We’ll contact you about your application regardless of whether you choose marketing updates.",
    submitting: "Submitting…", retry: `Your application didn't go through. Try again, or contact ${LAUNCH_CONTACT_EMAIL}.`,
    duplicate: "We’ve already received a similar application. There’s no need to send it again.",
    rateLimited: "Too many submissions. Please try again later.",
    summary: "Please correct the following:", required: "This field is required.",
    invalid: { name: "Enter a name with 2–120 valid characters.", practice: "Enter a practice name with 2–160 valid characters.", email: "Enter a valid work email address.", country: "Select a valid country or territory.", city: "Enter a city with 2–120 valid characters.", state: "Enter a state or region of up to 120 valid characters.", phone: "Enter a valid phone number, with a country code if international.", role: "Select a role.", volume: "Select a consult volume.", notes: "Use plain text with no more than 2,000 characters.", website: "Leave this field empty.", marketingConsent: "Choose whether to receive marketing updates." },
    invalidPayload: "We couldn’t validate this application.", patientForbidden: "Remove all patient information before trying again.",
    sent: "Thank you, application received.", reply: "Someone from the founding team will reply personally.", reset: "Send another application", unsubscribe: "Manage marketing updates"
  },
  footer: { pronunciation: "/oo-AYN/ · Coptic ⲟⲩⲱⲓⲛⲓ: light", disclaimer: "Currently in pilot. Ouein does not provide diagnosis or treatment planning." },
  policy: {
    label: "Ouein policy", title: "Privacy policy", updated: "Last updated",
    sections: [
      { title: "What this policy covers", body: "This policy applies to the Ouein website and founding pilot application." },
      { title: "What we collect", body: "We collect the practice and business contact details you submit, including country, city, and any region, phone number, consult volume, or notes you provide. Do not include patient photos, records, or health information." },
      { title: "How we use it", body: "We use the details to review your application, contact you about the pilot, provide internal reporting to authorized staff, and maintain security and anti-spam controls." },
      { title: "Optional marketing updates", body: "Marketing updates are separate from application replies. We record your choice and when it was made. You can withdraw an opt-in using your unsubscribe link; we record when you withdraw." },
      { title: "Access and protection", body: "Access to stored applications is restricted to authorized operations users. Technical and process controls reduce the risk of unauthorized access." },
      { title: "Contact", body: "Questions about this policy can be sent to" }
    ]
  },
  unsubscribe: {
    title: "Unsubscribe from Ouein updates", body: "Stop optional marketing updates. This won’t change how we contact you about your pilot application.",
    action: "Unsubscribe", working: "Updating…", done: "You’re unsubscribed from Ouein marketing updates.",
    invalid: "Open the unsubscribe link you received to change your preferences.", retry: "We couldn’t update your preference. Please try again.", home: "Back to Ouein"
  }
};

export type MarketingCopy = typeof en;