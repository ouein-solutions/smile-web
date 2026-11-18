# Ouein — landing page (handover)

The front end is finished: a single static page with no framework and no build step. What's left is the **pilot application form backend** and hosting.

```
ouein-landing-page/
├── index.html            the whole page (HTML + inline CSS + a small vanilla JS block at the end)
├── assets/
│   ├── ouein-loop.m4a    background music for the animation (plays only when the visitor taps "Sound")
│   └── favicon.svg       the Ouein mark
└── README.md
```

## Run it locally

Serve the folder over HTTP. The music is loaded with `fetch`, which doesn't work from `file://`.

```bash
cd ouein-landing-page
python3 -m http.server 8000      # then open http://localhost:8000
```

## What the backend needs to do

### 1. Pilot application endpoint

The form in `#apply` sends JSON with `fetch`:

```
POST /api/pilot-applications
Content-Type: application/json
```

To change the URL, edit `APPLY_ENDPOINT` at the top of the `<script>` block in `index.html`. The form also has `action`/`method` attributes for reference only. Submission is handled entirely in JS.

| Field      | Required | Type / allowed values                                       | Notes |
|------------|----------|-------------------------------------------------------------|-------|
| `name`     | yes      | string, ≤120                                                | Applicant's name |
| `role`     | yes      | `owner` · `associate` · `manager` · `other`                 | Dentist/owner, associate, office manager, other |
| `practice` | yes      | string, ≤160                                                | Practice name |
| `email`    | yes      | email, ≤254                                                 | Work email |
| `location` | no       | string, ≤120                                                | City and state, e.g. "Austin, TX" |
| `volume`   | no       | `""` · `1-5` · `6-15` · `16-30` · `30+`                     | Cosmetic consults per month |
| `notes`    | no       | string, ≤2000                                               | Free text |
| `website`  | —        | string                                                      | **Honeypot.** Hidden from people. If it's non-empty, return 2xx and drop the submission. |

Empty optional fields arrive as `""`. Whitespace is trimmed on the client, but validate everything again on the server.

**Response contract:** any `2xx` shows the thank-you message. Anything else, including a network error, shows an inline "please try again" message and keeps what the visitor typed. The response body isn't read.

**What it should do:**
- Store the application. A simple table or a form service is fine at this stage.
- Email both founders when an application arrives.
- Optionally send the applicant a short confirmation email.
- Rate-limit by IP, and consider adding Cloudflare Turnstile or similar if spam shows up.
- If the API is on a different origin from the page, configure CORS for the page's domain only.

If you'd rather not build an API yet, a form service such as Formspree, Basin or Tally works. Point `APPLY_ENDPOINT` at it and check that it accepts JSON and returns 2xx.

### 2. Privacy rules (important)

Ouein must not receive any patient data until the HIPAA groundwork is done: a signed BAA with covered services confirmed in writing.

- This form is for **practice details only**, and the page tells visitors so. Don't add file or photo uploads to this page.
- `notes` is free text, so someone could still type patient details. Store it as ordinary business data, keep access limited to the founders, and don't send form contents to analytics, chat widgets or third-party scripts.
- Serve the site over HTTPS only.
- A privacy policy page is needed before launch. It doesn't exist yet.

## Content placeholders to fill before going live

Search `index.html` for `[`:

- `[CONTACT EMAIL]`: in the FAQ, the form's error message and the footer
- `[PILOT TERMS]`: FAQ, "Does the pilot cost anything?"
- `[POST-PILOT TERMS]`: FAQ, "What happens after the pilot?"
- `[BEFORE IMAGE]` / `[AFTER IMAGE]`: the "See the difference" section. Replace each placeholder box with an `<img>`. Use only a consenting volunteer or a licensed model photo, never a patient.

## Front-end notes

- **Brand tokens** (from the Ouein brand guide v1.0): Porcelain `#FAFBF9` / `#F1F3EF`, Ink `#16232B`, Ink-soft `#4B5B62`, Sage `#5E8B76`, Sage-deep `#3F6455` (buttons and accents; regular Sage is too low-contrast with white text), Mist `#CFE0D9` (in-progress and preview states only), Line `#DEDBD2`. Fonts: Space Grotesk (display), Inter (body), IBM Plex Mono (labels), all from Google Fonts. Corner radius is 4px.
- Most styling is inline on each element because the page was exported from a design tool. Feel free to move it into classes if you take the page further. `--accent` in `:root` controls the sage-deep accent used in inline styles.
- **Animation** ("How it works"): pure CSS keyframes on a 28 s loop (`.ou-*` classes). The pause button adds `.ou-paused`. With `prefers-reduced-motion`, a still final frame is shown instead.
- **Music:** the Web Audio API loops seconds 1–29 of `ouein-loop.m4a` (the extra second on each side makes the loop seamless) and starts in sync with the current animation scene. It never autoplays. The track is original and royalty-free.
- Tested in Chromium at 1440px and 375px widths: no horizontal scroll, form success and error states work, and the controls work.

## Not included yet

Hosting and domain, privacy policy page, analytics (if added, it needs a consent banner and must not capture form fields), and the social preview image (`og:image`).
