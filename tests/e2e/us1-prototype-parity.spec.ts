import fs from "node:fs/promises";
import path from "node:path";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { PNG } from "playwright-core/lib/utilsBundle";

const REQUIRED_SECTION_IDS = ["how", "pilot", "privacy", "faq", "apply"] as const;

const REQUIRED_HEADINGS = [
  /show the new smile while the patient is still in the chair\./i,
  /one photo\. a few seconds\. a decision made together\./i,
  /help us prove the chairside moment\./i,
  /patient privacy is the gate, not a feature\./i,
  /questions practices ask first\./i,
  /apply for the founding pilot\./i
] as const;

const LAUNCH_PLACEHOLDER_TOKENS = [
  "[CONTACT EMAIL]",
  "[PILOT TERMS]",
  "[POST-PILOT TERMS]",
  "[BEFORE IMAGE]",
  "[AFTER IMAGE]"
] as const;
const LOOP_AUDIO_ASSET_PATH = path.resolve(
  process.cwd(),
  "ouein-landing-page-prototype",
  "assets",
  "ouein-loop.m4a"
);
const LOOP_START_SECONDS = 1;
const LOOP_DURATION_SECONDS = 26;
const AUDIO_OFFSET_TOLERANCE_SECONDS = 0.3;
const PARITY_DESKTOP_PROJECT_NAME = "parity-desktop";
const PARITY_MOBILE_PROJECT_NAME = "parity-mobile";
const PARITY_DESKTOP_VIEWPORT = { width: 1366, height: 768 } as const;
const PARITY_MOBILE_VIEWPORT = { width: 390, height: 844 } as const;
const PARITY_VIEWPORT_BY_PROJECT = {
  [PARITY_DESKTOP_PROJECT_NAME]: PARITY_DESKTOP_VIEWPORT,
  [PARITY_MOBILE_PROJECT_NAME]: PARITY_MOBILE_VIEWPORT
} as const;
const PARITY_ARTIFACT_ROOT = path.resolve(process.cwd(), process.env.PARITY_ARTIFACT_ROOT ?? "test-results");
const PARITY_ARTIFACT_DIR_BY_PROJECT = {
  [PARITY_DESKTOP_PROJECT_NAME]: path.join(PARITY_ARTIFACT_ROOT, "parity-desktop-artifacts"),
  [PARITY_MOBILE_PROJECT_NAME]: path.join(PARITY_ARTIFACT_ROOT, "parity-mobile-artifacts")
} as const;
const PROTOTYPE_BASE_URL = process.env.PARITY_PROTOTYPE_BASE_URL ?? "http://127.0.0.1:4173";
const PARITY_PAUSED_FRAME_SECONDS = 10;
const VISUAL_DIFF_METRICS_FILE_BY_PROJECT = {
  [PARITY_DESKTOP_PROJECT_NAME]: "us1-desktop-visual-diff-metrics.json",
  [PARITY_MOBILE_PROJECT_NAME]: "us1-mobile-visual-diff-metrics.json"
} as const;
const REQUIRED_VISUAL_COMPARISON_SURFACES = [
  { id: "full-page", section: "full-page", selector: "#top", fullPage: true },
  { id: "header", section: "header", selector: "header" },
  { id: "hero", section: "hero", selector: "section[aria-labelledby='hero-title']" },
  { id: "gap", section: "gap", selector: "section[aria-labelledby='gap-title']" },
  { id: "how-it-works", section: "how-it-works", selector: "section#how" },
  { id: "example", section: "example", selector: "section#example" },
  { id: "why", section: "why", selector: "section[aria-labelledby='why-title']" },
  { id: "pilot", section: "pilot", selector: "section#pilot" },
  { id: "privacy", section: "privacy", selector: "section#privacy" },
  { id: "faq", section: "faq", selector: "section#faq" },
  { id: "apply", section: "apply", selector: "section#apply" },
  { id: "footer", section: "footer", selector: "footer" }
] as const;
const REQUIRED_VISUAL_COMPARISON_IDS = REQUIRED_VISUAL_COMPARISON_SURFACES.map((surface) => surface.id);
const REQUIRED_FONT_FAMILIES = ["Inter", "Space Grotesk", "IBM Plex Mono"] as const;
const TIMELINE_VISIBILITY_THRESHOLD = 0.55;
const REQUIRED_TIMELINE_CHECKPOINTS: TimelineCheckpointExpectation[] = [
  {
    seconds: 0,
    expectedCaptionClasses: [],
    cameraVisible: false,
    clockVisible: false,
    checkVisible: false,
    lockVisible: false,
  },
  {
    seconds: 5,
    expectedCaptionClasses: ["ou-c2"],
    cameraVisible: false,
    clockVisible: false,
    checkVisible: false,
    lockVisible: false,
  },
  {
    seconds: 10,
    expectedCaptionClasses: ["ou-c3"],
    cameraVisible: true,
    clockVisible: false,
    checkVisible: false,
    lockVisible: false,
  },
  {
    seconds: 15,
    expectedCaptionClasses: ["ou-c4"],
    cameraVisible: false,
    clockVisible: true,
    checkVisible: false,
    lockVisible: false,
  },
  {
    seconds: 20,
    expectedCaptionClasses: ["ou-c5"],
    cameraVisible: false,
    clockVisible: false,
    checkVisible: true,
    lockVisible: false,
  },
  {
    seconds: 25,
    expectedCaptionClasses: [],
    cameraVisible: false,
    clockVisible: false,
    checkVisible: false,
    lockVisible: true,
  }
];
type ParityProjectName = keyof typeof PARITY_VIEWPORT_BY_PROJECT;

type AudioSyncSample = {
  providedOffset: number;
  expectedOffset: number;
};

type TimelineCheckpointExpectation = {
  seconds: number;
  expectedCaptionClasses: string[];
  cameraVisible: boolean;
  clockVisible: boolean;
  checkVisible: boolean;
  lockVisible: boolean;
};

type AudioProbe = {
  suspendCalls: number;
  resumeCalls: number;
  syncSamples: AudioSyncSample[];
};

type TimelineCheckpointSnapshot = {
  visibleCaptionClasses: string[];
  cameraVisible: boolean;
  clockVisible: boolean;
  checkVisible: boolean;
  lockVisible: boolean;
};

type VisualComparisonSurface = (typeof REQUIRED_VISUAL_COMPARISON_SURFACES)[number];

type VisualMaskSelector = {
  selector: string;
  target: "prototype" | "implementation";
};

type VisualNondeterministicPolicy = {
  reason: string;
  docReference: string;
  channelTolerance: number;
  allowedDiffPixelRatio: number;
  masks: VisualMaskSelector[];
};

type VisualMaskRegion = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type PngImageData = {
  width: number;
  height: number;
  data: Buffer;
};

type VisualDiffMetricRecord = {
  comparisonId: string;
  section: string;
  viewport: { width: number; height: number };
  frameSeconds: number;
  baselineImage: string;
  implementationImage: string;
  sideBySideImage: string;
  diffImage: string;
  comparedPixels: number;
  maskedPixels: number;
  differentPixels: number;
  diffRatio: number;
  toleranceApplied: boolean;
  channelTolerance: number;
  allowedDiffPixelRatio: number | null;
  withinTolerance: boolean | null;
  nondeterministicReason: string | null;
  docReference: string | null;
};

type DiffComputationResult = {
  diffBuffer: Buffer;
  comparedPixels: number;
  maskedPixels: number;
  differentPixels: number;
  diffRatio: number;
};

const VISUAL_NONDETERMINISTIC_POLICY_BY_COMPARISON: Partial<
  Record<string, VisualNondeterministicPolicy>
> = {};

const expectSectionReached = async (page: Page, hash: string): Promise<void> => {
  await expect(page).toHaveURL(new RegExp(`${hash}$`));
  await expect(page.locator(`section${hash}`)).toBeInViewport();
};

const ROLE_LABEL_BY_VALUE: Readonly<Record<string, RegExp>> = {
  owner: /dentist \/ practice owner/i,
  associate: /associate dentist/i,
  manager: /office or practice manager/i,
  other: /other/i
};

const chooseLabeledOption = async (
  form: Locator,
  label: RegExp,
  value: string,
  optionLabel: RegExp
): Promise<void> => {
  const field = form.getByRole("combobox", { name: label });
  const tagName = await field.evaluate((element) => element.tagName.toLowerCase());

  if (tagName === "select") {
    await field.selectOption(value);
    return;
  }

  await field.click();
  await field.page().getByRole("option", { name: optionLabel }).click();
};

const expectLabeledSelection = async (
  form: Locator,
  label: RegExp,
  value: string,
  optionLabel: RegExp
): Promise<void> => {
  const field = form.getByRole("combobox", { name: label });
  const tagName = await field.evaluate((element) => element.tagName.toLowerCase());

  if (tagName === "select") {
    await expect(field).toHaveValue(value);
    return;
  }

  await expect(field).toHaveText(optionLabel);
};

const expectEmptySelection = async (form: Locator, label: RegExp, placeholderLabel: RegExp): Promise<void> => {
  const field = form.getByRole("combobox", { name: label });
  const tagName = await field.evaluate((element) => element.tagName.toLowerCase());

  if (tagName === "select") {
    await expect(field).toHaveValue("");
    return;
  }

  await expect(field).toHaveText(placeholderLabel);
};

const fillRequiredFields = async (form: Locator, suffix: string): Promise<void> => {
  await form.getByLabel(/contact person name/i).fill("Amina Ali");
  await form.getByLabel(/clinic\/practice name/i).fill(`Parity Clinic ${suffix}`);
  await chooseLabeledOption(form, /^role/i, "manager", ROLE_LABEL_BY_VALUE.manager);
  await form.getByLabel(/work email/i).fill(`parity+${suffix}@clinic.example`);
  await form.getByRole("textbox", { name: /^city$/i }).fill("Austin");
  await chooseLabeledOption(form, /^state$/i, "TX", /^texas$/i);
};

const captureFeature004 = async (surface: Locator, testInfo: TestInfo, fileName: string): Promise<void> => {
  if (!isParityProject(testInfo.project.name)) return;
  const directory = PARITY_ARTIFACT_DIR_BY_PROJECT[testInfo.project.name];
  await fs.mkdir(directory, { recursive: true });
  await surface.screenshot({ path: path.join(directory, fileName), animations: "disabled" });
};

const readAudioProbe = async (page: Page): Promise<AudioProbe> =>
  page.evaluate(() => {
    const probe = (window as Window & { __oueinAudioProbe?: AudioProbe }).__oueinAudioProbe;
    return probe ?? { suspendCalls: 0, resumeCalls: 0, syncSamples: [] };
  });

const readTimelineCheckpointSnapshot = async (
  page: Page,
  checkpointSeconds: number
): Promise<TimelineCheckpointSnapshot> =>
  page.locator("#ou-mg").evaluate(
    (motionGraphic, args) => {
      const root = motionGraphic as HTMLElement;
      const { checkpointSeconds: targetSeconds, visibilityThreshold } = args;
      const checkpointMs = targetSeconds * 1000;

      for (const animation of root.getAnimations({ subtree: true })) {
        animation.pause();
        animation.currentTime = checkpointMs;
      }

      const readOpacity = (selector: string): number => {
        const element = root.querySelector<HTMLElement>(selector);
        if (!element) {
          return 0;
        }

        const opacity = Number.parseFloat(window.getComputedStyle(element).opacity);
        return Number.isFinite(opacity) ? opacity : 0;
      };

      const captionClasses = ["ou-c1", "ou-c2", "ou-c3", "ou-c4", "ou-c5"];
      return {
        visibleCaptionClasses: captionClasses.filter(
          (captionClass) => readOpacity(`.${captionClass}`) >= visibilityThreshold
        ),
        cameraVisible: readOpacity(".ou-cam") >= visibilityThreshold,
        clockVisible: readOpacity(".ou-clock") >= visibilityThreshold,
        checkVisible: readOpacity(".ou-check") >= visibilityThreshold,
        lockVisible: readOpacity(".ou-lock") >= visibilityThreshold
      };
    },
    { checkpointSeconds, visibilityThreshold: TIMELINE_VISIBILITY_THRESHOLD }
  );

const isParityProject = (projectName: string): projectName is ParityProjectName => {
  return projectName in PARITY_VIEWPORT_BY_PROJECT;
};

const assertParityViewportClass = (page: Page, testInfo: TestInfo): void => {
  if (!isParityProject(testInfo.project.name)) {
    return;
  }

  expect(page.viewportSize()).toEqual(PARITY_VIEWPORT_BY_PROJECT[testInfo.project.name]);
};

const captureParityArtifact = async (
  page: Page,
  testInfo: TestInfo,
  fileNameByProject: Partial<Record<ParityProjectName, string>>
): Promise<void> => {
  if (!isParityProject(testInfo.project.name)) {
    return;
  }

  const fileName = fileNameByProject[testInfo.project.name];
  if (!fileName) {
    return;
  }

  await fs.mkdir(PARITY_ARTIFACT_DIR_BY_PROJECT[testInfo.project.name], { recursive: true });
  await page.screenshot({
    path: path.join(PARITY_ARTIFACT_DIR_BY_PROJECT[testInfo.project.name], fileName),
    fullPage: true
  });
};

const assertVisualPolicyDocumentation = (
  comparisonId: string,
  policy: VisualNondeterministicPolicy
): void => {
  expect(
    policy.reason.trim().length,
    `Nondeterministic policy for "${comparisonId}" must include a reason.`
  ).toBeGreaterThan(0);
  expect(
    policy.docReference.trim().length,
    `Nondeterministic policy for "${comparisonId}" must include a documentation reference.`
  ).toBeGreaterThan(0);
  expect(
    /nondeterministic/i.test(policy.reason),
    `Nondeterministic policy reason for "${comparisonId}" must explicitly mention nondeterministic rendering.`
  ).toBe(true);
};

const getVisualPolicy = (comparisonId: string): VisualNondeterministicPolicy | null => {
  const policy = VISUAL_NONDETERMINISTIC_POLICY_BY_COMPARISON[comparisonId];
  if (!policy) {
    return null;
  }

  assertVisualPolicyDocumentation(comparisonId, policy);
  return policy;
};

const waitForRequiredFonts = async (page: Page): Promise<void> => {
  const loadedFonts = await page.evaluate(async (fontFamilies) => {
    await document.fonts.ready;
    return fontFamilies.map((family) => ({
      family,
      loaded: document.fonts.check(`16px "${family}"`)
    }));
  }, REQUIRED_FONT_FAMILIES);

  for (const font of loadedFonts) {
    expect(font.loaded, `Expected "${font.family}" font to be loaded before visual capture.`).toBe(true);
  }
};

const stabilizeParityFrame = async (page: Page, frameSeconds: number): Promise<void> => {
  await waitForRequiredFonts(page);
  await expect(page.locator("#top")).toBeVisible();

  await page.evaluate((targetFrameSeconds) => {
    const targetMs = targetFrameSeconds * 1000;
    const motionGraphic = document.querySelector<HTMLElement>("#ou-mg");
    const scopedAnimations = motionGraphic?.getAnimations({ subtree: true }) ?? [];
    for (const animation of scopedAnimations) {
      animation.pause();
      animation.currentTime = targetMs;
    }

    if (motionGraphic) {
      motionGraphic.classList.add("ou-paused");
    }

    const motionToggle = document.querySelector<HTMLButtonElement>("#mg-toggle");
    if (motionToggle) {
      motionToggle.setAttribute("aria-pressed", "false");
      motionToggle.setAttribute("aria-label", "Play animation");
    }

    const soundToggle = document.querySelector<HTMLButtonElement>("#sound-toggle");
    if (soundToggle) {
      soundToggle.setAttribute("aria-pressed", "false");
    }
  }, frameSeconds);

  await page.waitForTimeout(100);
};

const goToAndStabilize = async (page: Page, url: string, frameSeconds: number): Promise<void> => {
  await page.goto(url, { waitUntil: "networkidle" });
  await stabilizeParityFrame(page, frameSeconds);
};

const ensureSurfaceVisible = async (page: Page, surface: VisualComparisonSurface): Promise<void> => {
  if ("fullPage" in surface && surface.fullPage) {
    await expect(page.locator(surface.selector)).toBeVisible();
    return;
  }

  const locator = page.locator(surface.selector);
  await expect(locator).toBeVisible();
  await locator.scrollIntoViewIfNeeded();
  await expect(locator).toBeVisible();
};

const captureSurfaceBuffer = async (page: Page, surface: VisualComparisonSurface): Promise<Buffer> => {
  if ("fullPage" in surface && surface.fullPage) {
    return page.screenshot({ fullPage: true, animations: "allow" });
  }

  return page.locator(surface.selector).screenshot({ animations: "allow" });
};

const decodePng = (buffer: Buffer): PngImageData => {
  const png = PNG.sync.read(buffer) as PngImageData;
  return { width: png.width, height: png.height, data: Buffer.from(png.data) };
};

const toPixelOffset = (x: number, y: number, width: number): number => {
  return (y * width + x) * 4;
};

const sampleChannel = (image: PngImageData, x: number, y: number): [number, number, number, number] => {
  if (x < 0 || y < 0 || x >= image.width || y >= image.height) {
    return [255, 255, 255, 255];
  }

  const offset = toPixelOffset(x, y, image.width);
  return [
    image.data[offset],
    image.data[offset + 1],
    image.data[offset + 2],
    image.data[offset + 3]
  ];
};

const isMaskedPixel = (x: number, y: number, masks: readonly VisualMaskRegion[]): boolean => {
  return masks.some((mask) => x >= mask.x && x < mask.x + mask.width && y >= mask.y && y < mask.y + mask.height);
};

const collectMaskRegions = async (
  prototypePage: Page,
  implementationPage: Page,
  policy: VisualNondeterministicPolicy | null
): Promise<VisualMaskRegion[]> => {
  if (!policy || policy.masks.length === 0) {
    return [];
  }

  const masks: VisualMaskRegion[] = [];
  for (const maskSelector of policy.masks) {
    const targetPage = maskSelector.target === "prototype" ? prototypePage : implementationPage;
    const locator = targetPage.locator(maskSelector.selector).first();
    await expect(locator).toBeVisible();
    const box = await locator.boundingBox();
    expect(box, `Mask selector "${maskSelector.selector}" must resolve to a measurable region.`).not.toBeNull();
    if (!box) {
      continue;
    }
    masks.push({
      x: Math.max(0, Math.floor(box.x)),
      y: Math.max(0, Math.floor(box.y)),
      width: Math.max(1, Math.ceil(box.width)),
      height: Math.max(1, Math.ceil(box.height))
    });
  }

  return masks;
};

const createSideBySideImage = (baselineBuffer: Buffer, implementationBuffer: Buffer): Buffer => {
  const baseline = decodePng(baselineBuffer);
  const implementation = decodePng(implementationBuffer);
  const outputWidth = baseline.width + implementation.width;
  const outputHeight = Math.max(baseline.height, implementation.height);
  const output = new PNG({ width: outputWidth, height: outputHeight }) as PngImageData;

  output.data.fill(255);

  for (let y = 0; y < baseline.height; y += 1) {
    for (let x = 0; x < baseline.width; x += 1) {
      const sourceOffset = toPixelOffset(x, y, baseline.width);
      const targetOffset = toPixelOffset(x, y, output.width);
      output.data[targetOffset] = baseline.data[sourceOffset];
      output.data[targetOffset + 1] = baseline.data[sourceOffset + 1];
      output.data[targetOffset + 2] = baseline.data[sourceOffset + 2];
      output.data[targetOffset + 3] = baseline.data[sourceOffset + 3];
    }
  }

  for (let y = 0; y < implementation.height; y += 1) {
    for (let x = 0; x < implementation.width; x += 1) {
      const sourceOffset = toPixelOffset(x, y, implementation.width);
      const targetOffset = toPixelOffset(x + baseline.width, y, output.width);
      output.data[targetOffset] = implementation.data[sourceOffset];
      output.data[targetOffset + 1] = implementation.data[sourceOffset + 1];
      output.data[targetOffset + 2] = implementation.data[sourceOffset + 2];
      output.data[targetOffset + 3] = implementation.data[sourceOffset + 3];
    }
  }

  return PNG.sync.write(output);
};

const computeVisualDiff = (
  baselineBuffer: Buffer,
  implementationBuffer: Buffer,
  channelTolerance: number,
  masks: readonly VisualMaskRegion[]
): DiffComputationResult => {
  const baseline = decodePng(baselineBuffer);
  const implementation = decodePng(implementationBuffer);
  const outputWidth = Math.max(baseline.width, implementation.width);
  const outputHeight = Math.max(baseline.height, implementation.height);
  const diffPng = new PNG({ width: outputWidth, height: outputHeight }) as PngImageData;

  let comparedPixels = 0;
  let maskedPixels = 0;
  let differentPixels = 0;

  for (let y = 0; y < outputHeight; y += 1) {
    for (let x = 0; x < outputWidth; x += 1) {
      const targetOffset = toPixelOffset(x, y, outputWidth);
      if (isMaskedPixel(x, y, masks)) {
        maskedPixels += 1;
        diffPng.data[targetOffset] = 127;
        diffPng.data[targetOffset + 1] = 127;
        diffPng.data[targetOffset + 2] = 127;
        diffPng.data[targetOffset + 3] = 255;
        continue;
      }

      comparedPixels += 1;
      const baselinePixel = sampleChannel(baseline, x, y);
      const implementationPixel = sampleChannel(implementation, x, y);

      const channelDelta = Math.max(
        Math.abs(baselinePixel[0] - implementationPixel[0]),
        Math.abs(baselinePixel[1] - implementationPixel[1]),
        Math.abs(baselinePixel[2] - implementationPixel[2]),
        Math.abs(baselinePixel[3] - implementationPixel[3])
      );

      if (channelDelta > channelTolerance) {
        differentPixels += 1;
        diffPng.data[targetOffset] = 255;
        diffPng.data[targetOffset + 1] = 0;
        diffPng.data[targetOffset + 2] = 255;
        diffPng.data[targetOffset + 3] = 255;
      } else {
        const luminance = Math.round(
          baselinePixel[0] * 0.299 + baselinePixel[1] * 0.587 + baselinePixel[2] * 0.114
        );
        diffPng.data[targetOffset] = luminance;
        diffPng.data[targetOffset + 1] = luminance;
        diffPng.data[targetOffset + 2] = luminance;
        diffPng.data[targetOffset + 3] = 255;
      }
    }
  }

  const diffRatio = comparedPixels === 0 ? 0 : differentPixels / comparedPixels;
  return {
    diffBuffer: PNG.sync.write(diffPng),
    comparedPixels,
    maskedPixels,
    differentPixels,
    diffRatio
  };
};

test.describe("US1 prototype parity audit", () => {
  test("produces objective visual-difference evidence artifacts for prototype vs implementation", async ({
    page,
    context
  }, testInfo) => {
    if (!isParityProject(testInfo.project.name)) {
      test.skip(true, "Objective visual-difference parity evidence is required only for parity projects.");
      return;
    }

    assertParityViewportClass(page, testInfo);
    const parityProjectName = testInfo.project.name;
    const artifactRoot = PARITY_ARTIFACT_DIR_BY_PROJECT[parityProjectName];
    const baselineDir = path.join(artifactRoot, "visual-diff", "baseline");
    const implementationDir = path.join(artifactRoot, "visual-diff", "implementation");
    const sideBySideDir = path.join(artifactRoot, "visual-diff", "side-by-side");
    const diffDir = path.join(artifactRoot, "visual-diff", "diff");

    await fs.mkdir(baselineDir, { recursive: true });
    await fs.mkdir(implementationDir, { recursive: true });
    await fs.mkdir(sideBySideDir, { recursive: true });
    await fs.mkdir(diffDir, { recursive: true });

    const prototypePage = await context.newPage();
    await goToAndStabilize(prototypePage, PROTOTYPE_BASE_URL, PARITY_PAUSED_FRAME_SECONDS);
    await goToAndStabilize(page, "/", PARITY_PAUSED_FRAME_SECONDS);
    expect(prototypePage.viewportSize()).toEqual(PARITY_VIEWPORT_BY_PROJECT[parityProjectName]);
    expect(page.viewportSize()).toEqual(PARITY_VIEWPORT_BY_PROJECT[parityProjectName]);

    const metrics: VisualDiffMetricRecord[] = [];
    for (const surface of REQUIRED_VISUAL_COMPARISON_SURFACES) {
      await ensureSurfaceVisible(prototypePage, surface);
      await ensureSurfaceVisible(page, surface);

      const policy = getVisualPolicy(surface.id);
      const masks = await collectMaskRegions(prototypePage, page, policy);
      const baselineBuffer = await captureSurfaceBuffer(prototypePage, surface);
      const implementationBuffer = await captureSurfaceBuffer(page, surface);
      const sideBySideBuffer = createSideBySideImage(baselineBuffer, implementationBuffer);
      const diffComputation = computeVisualDiff(
        baselineBuffer,
        implementationBuffer,
        policy?.channelTolerance ?? 0,
        masks
      );

      const baselineFileName = `${surface.id}-baseline.png`;
      const implementationFileName = `${surface.id}-implementation.png`;
      const sideBySideFileName = `${surface.id}-side-by-side.png`;
      const diffFileName = `${surface.id}-diff.png`;
      const baselinePath = path.join(baselineDir, baselineFileName);
      const implementationPath = path.join(implementationDir, implementationFileName);
      const sideBySidePath = path.join(sideBySideDir, sideBySideFileName);
      const diffPath = path.join(diffDir, diffFileName);

      await fs.writeFile(baselinePath, baselineBuffer);
      await fs.writeFile(implementationPath, implementationBuffer);
      await fs.writeFile(sideBySidePath, sideBySideBuffer);
      await fs.writeFile(diffPath, diffComputation.diffBuffer);

      const allowedDiffPixelRatio = policy?.allowedDiffPixelRatio ?? null;
      const withinTolerance =
        allowedDiffPixelRatio === null ? null : diffComputation.diffRatio <= allowedDiffPixelRatio;
      if (allowedDiffPixelRatio !== null) {
        expect(
          withinTolerance,
          `Nondeterministic tolerance exceeded for "${surface.id}".`
        ).toBe(true);
      }

      metrics.push({
        comparisonId: surface.id,
        section: surface.section,
        viewport: PARITY_VIEWPORT_BY_PROJECT[parityProjectName],
        frameSeconds: PARITY_PAUSED_FRAME_SECONDS,
        baselineImage: path.relative(process.cwd(), baselinePath),
        implementationImage: path.relative(process.cwd(), implementationPath),
        sideBySideImage: path.relative(process.cwd(), sideBySidePath),
        diffImage: path.relative(process.cwd(), diffPath),
        comparedPixels: diffComputation.comparedPixels,
        maskedPixels: diffComputation.maskedPixels,
        differentPixels: diffComputation.differentPixels,
        diffRatio: Number(diffComputation.diffRatio.toFixed(6)),
        toleranceApplied: policy !== null,
        channelTolerance: policy?.channelTolerance ?? 0,
        allowedDiffPixelRatio,
        withinTolerance,
        nondeterministicReason: policy?.reason ?? null,
        docReference: policy?.docReference ?? null
      });
    }

    expect(metrics).toHaveLength(REQUIRED_VISUAL_COMPARISON_SURFACES.length);
    expect(new Set(metrics.map((metric) => metric.comparisonId))).toEqual(new Set(REQUIRED_VISUAL_COMPARISON_IDS));

    for (const metric of metrics) {
      await fs.access(path.resolve(process.cwd(), metric.baselineImage));
      await fs.access(path.resolve(process.cwd(), metric.implementationImage));
      await fs.access(path.resolve(process.cwd(), metric.sideBySideImage));
      await fs.access(path.resolve(process.cwd(), metric.diffImage));

      expect(
        metric.comparedPixels > 0,
        `Comparison "${metric.comparisonId}" must include image-based quantitative evidence.`
      ).toBe(true);
    }

    const metricsPath = path.join(artifactRoot, VISUAL_DIFF_METRICS_FILE_BY_PROJECT[parityProjectName]);
    await fs.writeFile(
      metricsPath,
      JSON.stringify(
        {
          evidenceType: "image-comparison-artifacts",
          notes: "MATCHED/DOM-count-only claims are invalid without linked image comparison artifacts.",
          prototypeBaseUrl: PROTOTYPE_BASE_URL,
          implementationBaseUrl: testInfo.project.use.baseURL,
          viewport: PARITY_VIEWPORT_BY_PROJECT[parityProjectName],
          frameSeconds: PARITY_PAUSED_FRAME_SECONDS,
          comparisons: metrics
        },
        null,
        2
      ),
      "utf8"
    );

    await testInfo.attach(`us1-visual-diff-metrics-${parityProjectName}.json`, {
      path: metricsPath,
      contentType: "application/json"
    });

    await prototypePage.close();
  });

  test("verifies required section, navigation-intent, interaction, and apply-form parity baseline", async ({
    page,
  }, testInfo) => {
    test.setTimeout(60_000);

    await page.addInitScript(
      ({
        loopStartSeconds,
        loopDurationSeconds
      }: {
        loopStartSeconds: number;
        loopDurationSeconds: number;
      }) => {
      const globalWindow = window as Window & { __oueinAudioProbe?: AudioProbe };
      globalWindow.__oueinAudioProbe = { suspendCalls: 0, resumeCalls: 0, syncSamples: [] };

      const AudioContextConstructor =
        window.AudioContext ??
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextConstructor) {
        return;
      }

      const audioContextPrototype = AudioContextConstructor.prototype as AudioContext;
      const originalSuspend = audioContextPrototype.suspend;
      const originalResume = audioContextPrototype.resume;

      audioContextPrototype.suspend = function () {
        const probe = globalWindow.__oueinAudioProbe;
        if (probe) {
          probe.suspendCalls += 1;
        }
        return originalSuspend.call(this);
      };

      audioContextPrototype.resume = function () {
        const probe = globalWindow.__oueinAudioProbe;
        if (probe) {
          probe.resumeCalls += 1;
        }
        return originalResume.call(this);
      };

      const bufferSourcePrototype = window.AudioBufferSourceNode?.prototype;
      if (!bufferSourcePrototype) {
        return;
      }

      const originalStart = bufferSourcePrototype.start;
      bufferSourcePrototype.start = function (when?: number, offset?: number, duration?: number) {
        const probe = globalWindow.__oueinAudioProbe;
        if (probe) {
          const progressAnimation = document
            .querySelector("#ou-mg .ou-progress")
            ?.getAnimations()
            .find(
              (entry): entry is CSSAnimation =>
                entry instanceof CSSAnimation && entry.animationName === "ou-progress"
            );
          const currentTimeMs =
            typeof progressAnimation?.currentTime === "number" ? progressAnimation.currentTime : 0;
          const computedTiming = progressAnimation?.effect?.getComputedTiming();
          const durationMs =
            typeof computedTiming?.duration === "number" &&
            Number.isFinite(computedTiming.duration) &&
            computedTiming.duration > 0
              ? computedTiming.duration
              : loopDurationSeconds * 1000;
          const normalizedCurrentTimeMs = ((currentTimeMs % durationMs) + durationMs) % durationMs;
          const progress = normalizedCurrentTimeMs / durationMs;
          probe.syncSamples.push({
            providedOffset: typeof offset === "number" ? offset : 0,
            expectedOffset: loopStartSeconds + progress * loopDurationSeconds
          });
        }

        return originalStart.call(this, when, offset, duration);
      };
    },
      { loopStartSeconds: LOOP_START_SECONDS, loopDurationSeconds: LOOP_DURATION_SECONDS }
    );

    let audioAssetRequests = 0;
    await page.route(/ouein-loop.*\.m4a(?:\?.*)?$/i, async (route) => {
      audioAssetRequests += 1;
      await route.fulfill({
        path: LOOP_AUDIO_ASSET_PATH,
        headers: { "content-type": "audio/mp4" }
      });
    });

    await page.goto("/");
    assertParityViewportClass(page, testInfo);
    await captureParityArtifact(page, testInfo, {
      [PARITY_DESKTOP_PROJECT_NAME]: "us1-desktop-visual-baseline.png",
      [PARITY_MOBILE_PROJECT_NAME]: "us1-mobile-visual-baseline.png"
    });

    for (const sectionId of REQUIRED_SECTION_IDS) {
      await expect(page.locator(`section#${sectionId}`)).toBeVisible();
    }

    for (const heading of REQUIRED_HEADINGS) {
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    }

    const footer = page.locator("footer");
    await expect(footer).toBeVisible();

    const footerNav = footer.getByRole("navigation", { name: /footer/i });
    await expect(footerNav).toBeVisible();

    const expectedFooterLinks = [
      { label: /how it works/i, href: "#how" },
      { label: /^pilot$/i, href: "#pilot" },
      { label: /^privacy$/i, href: "#privacy" },
      { label: /^faq$/i, href: "#faq" }
    ] as const;

    for (const link of expectedFooterLinks) {
      await expect(footerNav.getByRole("link", { name: link.label })).toHaveAttribute("href", link.href);
    }

    const footerContactLink = footer.locator('a[href^="mailto:"]').first();
    await expect(footerContactLink).toHaveCount(1);
    await expect(footerContactLink).toHaveAttribute("href", /^mailto:[^@\s]+@[^@\s]+\.[^@\s]+$/);
    await expect(footerContactLink).toHaveText(/@/);

    const pageMarkup = await page.content();
    expect(pageMarkup).toMatch(/pilot terms are shared in writing during application review/i);
    expect(pageMarkup).toMatch(
      /participating practices receive first-access commercial terms and transition guidance/i
    );

    await expect(
      page.getByRole("img", { name: /before consultation smile reference visual/i })
    ).toBeVisible();
    await expect(page.getByRole("img", { name: /after simulation smile visual/i })).toBeVisible();

    const faviconLink = page.locator("head link[rel~='icon']").first();
    await expect(faviconLink).toHaveCount(1);

    const faviconHref = await faviconLink.getAttribute("href");
    expect(faviconHref, "Expected a favicon href in head metadata").toBeTruthy();
    if (!faviconHref) {
      throw new Error("Expected a favicon href in head metadata");
    }

    expect(faviconHref).toMatch(/icon(?:\.svg|\?)/i);
    const faviconResponse = await page.request.get(new URL(faviconHref, page.url()).toString());
    expect(faviconResponse.ok()).toBe(true);
    expect(faviconResponse.headers()["content-type"] ?? "").toContain("image/svg+xml");

    for (const token of LAUNCH_PLACEHOLDER_TOKENS) {
      expect(pageMarkup, `Found unresolved launch placeholder token: ${token}`).not.toContain(token);
    }

    const privacyPolicyLink = page.getByRole("link", { name: /\/privacy/i }).first();
    await expect(privacyPolicyLink).toHaveAttribute("href", "/privacy");
    await privacyPolicyLink.click();
    await expect(page).toHaveURL(/\/privacy$/);
    await expect(page.getByRole("heading", { name: /privacy policy/i })).toBeVisible();
    await page.goBack();
    await expect(page.locator("main#top")).toBeVisible();

    await page.getByRole("link", { name: /see how it works/i }).click();
    await expectSectionReached(page, "#how");

    const motionGraphic = page.locator("#ou-mg");
    const motionToggle = page.locator("#mg-toggle");
    const soundToggle = page.locator("#sound-toggle");

    await expect(motionToggle).toBeVisible();
    await expect(motionToggle).toHaveAttribute("aria-pressed", "true");
    await expect(motionToggle).toHaveAttribute("aria-label", /pause animation/i);
    await motionToggle.focus();
    await expect(motionToggle).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(motionToggle).toHaveAttribute("aria-pressed", "false");
    await expect(motionToggle).toHaveAttribute("aria-label", /play animation/i);
    await expect(motionGraphic).toHaveClass(/ou-paused/);
    await page.keyboard.press("Space");
    await expect(motionToggle).toHaveAttribute("aria-pressed", "true");
    await expect(motionToggle).toHaveAttribute("aria-label", /pause animation/i);
    await expect(motionGraphic).not.toHaveClass(/ou-paused/);

    await expect(soundToggle).toHaveAttribute("aria-pressed", "false");

    await captureParityArtifact(page, testInfo, {
      [PARITY_DESKTOP_PROJECT_NAME]: "us1-desktop-behavior-controls.png",
      [PARITY_MOBILE_PROJECT_NAME]: "us1-mobile-behavior-controls.png"
    });
    await soundToggle.focus();
    await expect(soundToggle).toBeFocused();
    const audioRequestPromise = page.waitForRequest((request) =>
      /ouein-loop.*\.m4a(?:\?.*)?$/i.test(request.url())
    );
    await page.keyboard.press("Enter");
    const audioRequest = await audioRequestPromise;
    expect(audioRequest.url()).toMatch(/ouein-loop.*\.m4a(?:\?.*)?$/i);
    await expect.poll(() => audioAssetRequests).toBeGreaterThan(0);
    await expect(soundToggle).toHaveAttribute("aria-pressed", "true");

    const audioProbeAfterStart = await readAudioProbe(page);
    expect(audioProbeAfterStart.syncSamples.length).toBeGreaterThan(0);
    const lastSyncSample = audioProbeAfterStart.syncSamples.at(-1);
    expect(lastSyncSample).toBeDefined();
    if (!lastSyncSample) {
      throw new Error("Expected AudioBufferSourceNode.start sync sample");
    }
    expect(lastSyncSample.providedOffset).toBeGreaterThanOrEqual(LOOP_START_SECONDS);
    expect(lastSyncSample.providedOffset).toBeLessThanOrEqual(
      LOOP_START_SECONDS + LOOP_DURATION_SECONDS + AUDIO_OFFSET_TOLERANCE_SECONDS
    );
    expect(Math.abs(lastSyncSample.providedOffset - lastSyncSample.expectedOffset)).toBeLessThanOrEqual(
      AUDIO_OFFSET_TOLERANCE_SECONDS
    );

    const audioProbeBeforePause = await readAudioProbe(page);
    await motionToggle.focus();
    await expect(motionToggle).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(motionToggle).toHaveAttribute("aria-pressed", "false");
    await expect(motionToggle).toHaveAttribute("aria-label", /play animation/i);
    await expect(motionGraphic).toHaveClass(/ou-paused/);
    const audioProbeAfterPause = await readAudioProbe(page);
    expect(audioProbeAfterPause.suspendCalls).toBeGreaterThan(audioProbeBeforePause.suspendCalls);

    await page.keyboard.press("Space");
    await expect(motionToggle).toHaveAttribute("aria-pressed", "true");
    await expect(motionToggle).toHaveAttribute("aria-label", /pause animation/i);
    await expect(motionGraphic).not.toHaveClass(/ou-paused/);
    const audioProbeAfterPlay = await readAudioProbe(page);
    expect(audioProbeAfterPlay.resumeCalls).toBeGreaterThan(audioProbeAfterPause.resumeCalls);
    await expect(soundToggle).toHaveAttribute("aria-pressed", "true");

    await soundToggle.focus();
    await expect(soundToggle).toBeFocused();
    await page.keyboard.press("Space");
    await expect(soundToggle).toHaveAttribute("aria-pressed", "false");

    const timelineCheckpointEvidence: Array<{
      checkpointSeconds: number;
      expected: TimelineCheckpointExpectation;
      actual: TimelineCheckpointSnapshot;
    }> = [];

    for (const checkpoint of REQUIRED_TIMELINE_CHECKPOINTS) {
      const snapshot = await readTimelineCheckpointSnapshot(page, checkpoint.seconds);
      timelineCheckpointEvidence.push({
        checkpointSeconds: checkpoint.seconds,
        expected: checkpoint,
        actual: snapshot
      });

      expect(
        snapshot.visibleCaptionClasses,
        `Expected caption classes at ${checkpoint.seconds}s to match prototype checkpoint`
      ).toEqual(checkpoint.expectedCaptionClasses);
      expect(
        snapshot.cameraVisible,
        `Expected camera icon visibility at ${checkpoint.seconds}s to match prototype checkpoint`
      ).toBe(checkpoint.cameraVisible);
      expect(
        snapshot.clockVisible,
        `Expected clock icon visibility at ${checkpoint.seconds}s to match prototype checkpoint`
      ).toBe(checkpoint.clockVisible);
      expect(
        snapshot.checkVisible,
        `Expected check icon visibility at ${checkpoint.seconds}s to match prototype checkpoint`
      ).toBe(checkpoint.checkVisible);
      expect(
        snapshot.lockVisible,
        `Expected lock card visibility at ${checkpoint.seconds}s to match prototype checkpoint`
      ).toBe(checkpoint.lockVisible);

      await captureParityArtifact(page, testInfo, {
        [PARITY_DESKTOP_PROJECT_NAME]: `us1-desktop-how-timeline-${checkpoint.seconds}s.png`,
        [PARITY_MOBILE_PROJECT_NAME]: `us1-mobile-how-timeline-${checkpoint.seconds}s.png`
      });
    }

    await testInfo.attach(`us1-how-timeline-checkpoints-${testInfo.project.name}.json`, {
      body: Buffer.from(JSON.stringify(timelineCheckpointEvidence, null, 2), "utf8"),
      contentType: "application/json"
    });

    const firstFaq = page.locator("section#faq details").first();
    const firstFaqSummary = firstFaq.locator("summary");
    await expect(firstFaq).not.toHaveAttribute("open", "");
    await firstFaqSummary.focus();
    await expect(firstFaqSummary).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(firstFaq).toHaveAttribute("open", "");
    await page.keyboard.press("Space");
    await expect(firstFaq).not.toHaveAttribute("open", "");

    await page.getByRole("link", { name: /apply for the founding pilot/i }).first().click();
    await expectSectionReached(page, "#apply");

    const form = page.locator("section#apply form");
    await expect(form.locator("#website")).toHaveAttribute("name", "website");
    await expect(form.getByText(/patient-data exclusion:/i)).toBeVisible();
  });

  test("verifies evidence charts, source disclosure, and responsive presentation", async ({ page }, testInfo) => {
    await page.goto("/#evidence");
    assertParityViewportClass(page, testInfo);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const section = page.getByRole("region", { name: /what studies show about seeing a preview/i });
    await expect(section.locator("article")).toHaveCount(3);
    await expect(section.getByRole("figure", { name: /preferred preview method/i })).toContainText("68.8%");
    await expect(section.getByRole("figure", { name: /confidence in their likely result/i })).toContainText("8.9");
    await expect(section.getByRole("figure", { name: /ability to picture the result/i })).toContainText("4.8");
    await expect(section.getByText(/not in dentistry/i)).toBeVisible();
    await expect(section.getByText(/not studies of Ouein/i)).toBeVisible();
    expect(await section.evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(await section.evaluate((element) => element.clientWidth));

    const details = section.locator("details");
    const summary = details.locator("summary");
    const doiLinks = details.getByRole("link", { name: /^DOI:/i });
    await expect(summary).toHaveText(/see all sources \(3\)/i);
    await expect(details).not.toHaveAttribute("open", "");
    await summary.focus();
    await expect(summary).toBeFocused();
    await summary.press("Enter");
    await expect(details).toHaveAttribute("open", "");
    await expect(doiLinks).toHaveCount(3);
    for (const [index, doi] of ["10.2147/CCIDE.S274669", "10.1093/bjs/znab217", "10.7759/cureus.106350"].entries()) {
      await expect(doiLinks.nth(index)).toBeVisible();
      await expect(doiLinks.nth(index)).toHaveAttribute("href", `https://doi.org/${doi}`);
    }
    await captureFeature004(section, testInfo, "feature-004-evidence.png");
    await summary.press("Space");
    await expect(details).not.toHaveAttribute("open", "");
    await summary.click();
    await expect(details).toHaveAttribute("open", "");
    await summary.click();
    await expect(details).not.toHaveAttribute("open", "");
  });

  test("keeps motion behavior reduced-motion-safe", async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/#how");
    assertParityViewportClass(page, testInfo);

    await expect(page.locator("#mg-toggle")).toHaveCount(0);
    await expect(page.locator("#ou-mg")).toHaveClass(/ou-paused/);
    const progressAnimationName = await page.locator("#ou-mg .ou-progress").evaluate((element) => {
      return window.getComputedStyle(element).animationName;
    });
    expect(progressAnimationName).toBe("none");
    await expect(page.locator("#sound-toggle")).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator("section#how")).toBeVisible();
    await captureParityArtifact(page, testInfo, {
      [PARITY_DESKTOP_PROJECT_NAME]: "us1-desktop-reduced-motion.png",
      [PARITY_MOBILE_PROJECT_NAME]: "us1-mobile-reduced-motion.png"
    });
  });

  test("preserves apply-flow behavior parity for error/success/reset states", async ({
    page,
  }, testInfo) => {
    let attempt = 0;

    await page.route("**/api/pilot-applications", async (route) => {
      attempt += 1;

      if (attempt === 1) {
        await route.fulfill({
          status: 503,
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            ok: false,
            message: "Submission could not be completed."
          })
        });
        return;
      }

      await route.fulfill({
        status: 201,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ok: true,
          state: "submitted",
          submissionId: "sub-parity-e2e",
          submittedAt: new Date().toISOString()
        })
      });
    });

    await page.goto("/#apply");
    assertParityViewportClass(page, testInfo);
    const form = page.locator("section#apply form");
    const suffix = `${Date.now()}`;

    await fillRequiredFields(form, suffix);
    await form.getByLabel(/phone number/i).fill("(202) 555-0123");
    await form.getByRole("button", { name: /submit pilot application/i }).click();

    await expect(form.getByRole("alert")).toHaveText(/retry/i);
    await expect(form.getByLabel(/contact person name/i)).toHaveValue("Amina Ali");
    await expect(form.getByLabel(/clinic\/practice name/i)).toHaveValue(`Parity Clinic ${suffix}`);
    await expectLabeledSelection(form, /^role/i, "manager", ROLE_LABEL_BY_VALUE.manager);
    await expect(form.getByLabel(/work email/i)).toHaveValue(`parity+${suffix}@clinic.example`);
    await expect(form.getByRole("textbox", { name: /^city$/i })).toHaveValue("Austin");
    await expectLabeledSelection(form, /^state$/i, "TX", /^texas$/i);
    await expect(form.getByLabel(/phone number/i)).toHaveValue("(202) 555-0123");
    await captureFeature004(form, testInfo, "feature-004-form-error.png");

    await form.getByRole("button", { name: /submit pilot application/i }).click();
    await expect(form.getByRole("status")).toHaveText(/submitted successfully/i);
    const successHeading = form.locator("#apply-sent-title");
    await expect(successHeading).toHaveText(/thank you (?:-|—) application received\./i);
    await expect(successHeading).toBeFocused();
    await captureFeature004(form, testInfo, "feature-004-form-success.png");

    const resetButton = form.getByRole("button", { name: /submit another response/i });
    await expect(resetButton).toBeVisible();
    await resetButton.click();
    await expect(form.getByRole("status")).toHaveCount(0);
    await expect(form.getByRole("alert")).toHaveCount(0);
    await expect(form.getByLabel(/contact person name/i)).toHaveValue("");
    await expect(form.getByLabel(/clinic\/practice name/i)).toHaveValue("");
    await expectEmptySelection(form, /^role/i, /select one/i);
    await expect(form.getByLabel(/work email/i)).toHaveValue("");
    await expect(form.getByRole("textbox", { name: /^city$/i })).toHaveValue("");
    await expectEmptySelection(form, /^state$/i, /select a state/i);
    await expect(form.getByLabel(/phone number/i)).toHaveValue("");
    await expectEmptySelection(form, /monthly consult volume/i, /select a range/i);
    await expect(form.locator("#f-notes")).toHaveValue("");
    await expect(form.getByLabel(/contact person name/i)).toBeFocused();
    expect(attempt).toBe(2);
    await captureParityArtifact(page, testInfo, {
      [PARITY_DESKTOP_PROJECT_NAME]: "us1-desktop-apply-success.png",
      [PARITY_MOBILE_PROJECT_NAME]: "us1-mobile-apply-success.png"
    });
  });
});
