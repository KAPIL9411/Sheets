/* SSC Maths — Sheet Practice
   Vanilla JS. No build step. Progress lives in localStorage and syncs to D1 in small batches. */
(function () {
  "use strict";

  // ── Constants ─────────────────────────────────────────────────────────

  const STORAGE = {
    progress: "ssc-progress-v1",
    customSheets: "ssc-custom-sheets-v1",
    sheetsPending: "ssc-sheets-pending-v1",
    settings: "ssc-settings-v1",
    queue: "ssc-sync-queue-v1",
    client: "ssc-sync-client-v1",
    lastSync: "ssc-sync-last-v1",
    owner: "ssc-progress-owner-v1",
    theme: "ssc-theme-v1",
    revisionHistory: "ssc-revision-history-v1",
    revisionPending: "ssc-revision-pending-v1",
    calcLog: "ssc-calc-v1",
  };

  const STATUS_TABS = [
    { key: "all", label: "All", dot: "all" },
    { key: "unsolved", label: "Unsolved", dot: "unsolved" },
    { key: "wrong", label: "Wrong", dot: "wrong" },
    { key: "hard", label: "Hard", dot: "hard" },
  ];

  const OPTION_KEYS = ["A", "B", "C", "D"];
  const FONT_SCALES = [0.9, 1, 1.1, 1.2, 1.3];
  const DEFAULT_FONT_INDEX = 1;
  const HARD_REVISION_TARGET = 10;
  const REVISION_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const REVISION_PLAN = [
    {
      day: 1,
      label: "Monday",
      short: "Mon",
      tasks: [
        { key: "mixture", label: "Mixture & Alligation", short: "Mixture", test: (text) => /mixture|alligation/.test(text) },
        { key: "percentage", label: "Percentage", short: "Percentage", test: (text) => /percentage/.test(text) },
        { key: "ratio", label: "Ratio & Proportion", short: "Ratio", test: (text) => /(\bratio\b|proportion)/.test(text) && !/trigono/.test(text) },
      ],
    },
    {
      day: 2,
      label: "Tuesday",
      short: "Tue",
      tasks: [
        { key: "si", label: "Simple Interest", short: "SI", test: (text) => /simple\s*interest|\bsi\b/.test(text) },
        { key: "ci", label: "Compound Interest", short: "CI", test: (text) => /compound\s*interest|\bci\b/.test(text) },
        { key: "profit", label: "Profit & Loss", short: "Profit & Loss", test: (text) => /profit|\bloss\b/.test(text) },
      ],
    },
    {
      day: 3,
      label: "Wednesday",
      short: "Wed",
      tasks: [
        { key: "average", label: "Average", short: "Average", test: (text) => /average/.test(text) },
        { key: "timework", label: "Time & Work", short: "Time & Work", test: (text) => /time.*work|work.*time/.test(text) },
        { key: "tsd", label: "Time, Speed & Distance", short: "TSD", test: (text) => /(speed|distance)/.test(text) && !/height/.test(text) },
      ],
    },
    {
      day: 4,
      label: "Thursday",
      short: "Thu",
      tasks: [
        { key: "discount", label: "Discount", short: "Discount", test: (text) => /discount/.test(text) },
        { key: "number", label: "Number System", short: "Number System", test: (text) => /number/.test(text) },
      ],
    },
    {
      day: 5,
      label: "Friday",
      short: "Fri",
      tasks: [
        { key: "algebra", label: "Algebra", short: "Algebra", test: (text) => /algebra/.test(text) },
        { key: "height", label: "Height & Distance", short: "H & D", test: (text) => /height/.test(text) },
        { key: "trigonometry", label: "Trigonometry", short: "Trigonometry", test: (text) => /trigono/.test(text) },
      ],
    },
    {
      day: 6,
      label: "Saturday",
      short: "Sat",
      tasks: [
        { key: "geometry", label: "Geometry", short: "Geometry", test: (text) => /geometry/.test(text) && !/coordinate|co ordinate|solid|\b3d\b/.test(text) },
        { key: "mensuration2d", label: "Mensuration 2D", short: "Men 2D", test: (text) => /\b2d\b/.test(text) || (/mensuration/.test(text) && !/\b3d\b/.test(text) && !/volume|solid/.test(text)) || /plane (figure|geometry)/.test(text) },
        { key: "mensuration3d", label: "Mensuration 3D", short: "Men 3D", test: (text) => /\b3d\b/.test(text) || /solid|volume|surface area/.test(text) || /cuboid|cylinder|cone|sphere|hemisphere|prism|pyramid/.test(text) },
      ],
    },
    {
      day: 0,
      label: "Sunday",
      short: "Sun",
      tasks: [
        { key: "partnership", label: "Partnership", short: "Partnership", test: (text) => /partner/.test(text) },
        { key: "quadratic", label: "Quadratic Equations", short: "Quadratic Eq.", test: (text) => /quadratic|\bqe\b/.test(text) },
        { key: "coordinate", label: "Coordinate Geometry", short: "Coordinate", test: (text) => /coordinate|co ordinate/.test(text) },
      ],
    },
  ];
  const CALC_GOAL_SEC = 15 * 60;
  const CALC_TOPICS = [
    { key: "tables", label: "Tables 11–25" },
    { key: "squares", label: "Squares 11–30" },
    { key: "cubes", label: "Cubes 5–20" },
    { key: "triplets", label: "Pythagorean triplets" },
    { key: "percent", label: "Percentage ↔ Fraction" },
    { key: "roots", label: "Underroot values" },
  ];
  const CALC_TRIPLETS = [
    [3, 4, 5], [5, 12, 13], [6, 8, 10], [7, 24, 25], [8, 15, 17],
    [9, 12, 15], [9, 40, 41], [10, 24, 26], [12, 16, 20], [12, 35, 37],
    [15, 20, 25], [20, 21, 29], [11, 60, 61], [28, 45, 53], [33, 56, 65],
    [16, 63, 65], [48, 55, 73], [13, 84, 85], [36, 77, 85], [39, 80, 89],
    [65, 72, 97], [20, 99, 101],
  ];
  const CALC_PERCENT = [
    { f: "1/2", pct: 50, pctText: "50%" },
    { f: "1/3", pct: 33.33, pctText: "33.33%" },
    { f: "1/4", pct: 25, pctText: "25%" },
    { f: "1/5", pct: 20, pctText: "20%" },
    { f: "1/6", pct: 16.67, pctText: "16.67%" },
    { f: "1/7", pct: 14.28, pctText: "14.28%" },
    { f: "1/8", pct: 12.5, pctText: "12.5%" },
    { f: "1/9", pct: 11.11, pctText: "11.11%" },
    { f: "1/10", pct: 10, pctText: "10%" },
    { f: "1/11", pct: 9.09, pctText: "9.09%" },
    { f: "1/12", pct: 8.33, pctText: "8.33%" },
    { f: "1/13", pct: 7.69, pctText: "7.69%" },
    { f: "1/14", pct: 7.14, pctText: "7.14%" },
    { f: "1/15", pct: 6.67, pctText: "6.67%" },
    { f: "1/16", pct: 6.25, pctText: "6.25%" },
    { f: "1/17", pct: 5.88, pctText: "5.88%" },
    { f: "1/18", pct: 5.55, pctText: "5.55%" },
    { f: "1/19", pct: 5.26, pctText: "5.26%" },
    { f: "1/20", pct: 5, pctText: "5%" },
    { f: "1/25", pct: 4, pctText: "4%" },
    { f: "1/40", pct: 2.5, pctText: "2.5%" },
    { f: "1/50", pct: 2, pctText: "2%" },
    { f: "1/60", pct: 1.67, pctText: "1.67%" },
    { f: "2/3", pct: 66.67, pctText: "66.67%" },
    { f: "3/4", pct: 75, pctText: "75%" },
    { f: "2/5", pct: 40, pctText: "40%" },
    { f: "3/5", pct: 60, pctText: "60%" },
    { f: "4/5", pct: 80, pctText: "80%" },
    { f: "5/6", pct: 83.33, pctText: "83.33%" },
    { f: "3/8", pct: 37.5, pctText: "37.5%" },
    { f: "5/8", pct: 62.5, pctText: "62.5%" },
    { f: "7/8", pct: 87.5, pctText: "87.5%" },
    { f: "5/12", pct: 41.67, pctText: "41.67%" },
    { f: "7/12", pct: 58.33, pctText: "58.33%" },
    { f: "7/16", pct: 43.75, pctText: "43.75%" },
    { f: "9/16", pct: 56.25, pctText: "56.25%" },
    { f: "3/20", pct: 15, pctText: "15%" },
    { f: "7/20", pct: 35, pctText: "35%" },
    { f: "9/20", pct: 45, pctText: "45%" },
    { f: "11/20", pct: 55, pctText: "55%" },
    { f: "13/20", pct: 65, pctText: "65%" },
    { f: "17/20", pct: 85, pctText: "85%" },
    { f: "19/20", pct: 95, pctText: "95%" },
    { f: "3/25", pct: 12, pctText: "12%" },
    { f: "7/25", pct: 28, pctText: "28%" },
    { f: "9/25", pct: 36, pctText: "36%" },
    { f: "11/25", pct: 44, pctText: "44%" },
    { f: "12/25", pct: 48, pctText: "48%" },
    { f: "13/25", pct: 52, pctText: "52%" },
    { f: "14/25", pct: 56, pctText: "56%" },
    { f: "16/25", pct: 64, pctText: "64%" },
    { f: "17/25", pct: 68, pctText: "68%" },
    { f: "18/25", pct: 72, pctText: "72%" },
    { f: "19/25", pct: 76, pctText: "76%" },
    { f: "21/25", pct: 84, pctText: "84%" },
    { f: "22/25", pct: 88, pctText: "88%" },
    { f: "23/25", pct: 92, pctText: "92%" },
    { f: "24/25", pct: 96, pctText: "96%" },
  ];
  const CALC_ROOTS = [
    { n: 2, value: 1.414 },
    { n: 3, value: 1.732 },
    { n: 5, value: 2.236 },
    { n: 7, value: 2.646 },
  ];
  const VALID_STATUS = new Set(["unsolved", "right", "wrong"]);
  const AUTO_SYNC_DELAY = 12000;
  const SYNC_BATCH_SIZE = 100;
  const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
  const MAX_QUESTIONS = 500;
  const MAX_TIME_SEC = 86400;
  const CLIENT_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
  const SHEET_CODE_SESSION_KEY = "ssc-sheet-code-v1";
  let sheetCode = "";

  const $ = (id) => document.getElementById(id);
  const els = {
    app: $("app"),
    leftSidebar: $("leftSidebar"),
    rightSidebar: $("rightSidebar"),
    scrim: $("scrim"),
    arena: $("arena"),
    arenaScroll: $("arenaScroll"),
    arenaInner: $("arenaInner"),
    chapterList: $("chapterList"),
    statusTabs: $("statusTabs"),
    breadcrumb: $("breadcrumb"),
    topProgress: $("topProgress"),
    topProgressFill: $("topProgressFill"),
    progressCard: $("progressCard"),
    paletteGrid: $("paletteGrid"),
    paletteMeta: $("paletteMeta"),
    rightSheetName: $("rightSheetName"),
    mobileChapter: $("mobileChapter"),
    mobileSheet: $("mobileSheet"),
    mobileProgress: $("mobileProgress"),
    openLeftBtn: $("openLeftBtn"),
    openRightBtn: $("openRightBtn"),
    closeLeftBtn: $("closeLeftBtn"),
    closeRightBtn: $("closeRightBtn"),
    themeToggle: $("themeToggle"),
    themeColorMeta: $("themeColorMeta"),
    toggleLeftBtn: $("toggleLeftBtn"),
    homeBtn: $("homeBtn"),
    importBtn: $("importBtn"),
    importFile: $("importFile"),
    codeDialog: $("codeDialog"),
    codeForm: $("codeForm"),
    codeTitle: $("codeDialogTitle"),
    codeText: $("codeDialogText"),
    codeInput: $("codeInput"),
    codeError: $("codeError"),
    codeCancelBtn: $("codeCancelBtn"),
    codeSubmitBtn: $("codeSubmitBtn"),
    exportBtn: $("exportBtn"),
    syncBtn: $("syncBtn"),
    syncLabel: $("syncLabel"),
    syncMeta: $("syncMeta"),
    accountSignedOut: $("accountSignedOut"),
    accountSignedIn: $("accountSignedIn"),
    accountText: $("accountText"),
    accountAvatar: $("accountAvatar"),
    accountName: $("accountName"),
    accountEmail: $("accountEmail"),
    watermark: $("watermarkOverlay"),
    signOutBtn: $("signOutBtn"),
    backBtn: $("backBtn"),
    nextBtn: $("nextBtn"),
    solutionBtn: $("solutionBtn"),
    resetBtn: $("resetBtn"),
    editSheetBtn: $("editSheetBtn"),
    photoDialog: $("photoDialog"),
    photoDialogImg: $("photoDialogImg"),
    photoCloseBtn: $("photoCloseBtn"),
    editDialog: $("editDialog"),
    editForm: $("editForm"),
    editTextarea: $("editTextarea"),
    editError: $("editError"),
    editCancelBtn: $("editCancelBtn"),
    editSubmitBtn: $("editSubmitBtn"),
    srStatus: $("srStatus"),
    toast: $("toast"),
  };

  const mobileQuery = window.matchMedia("(max-width: 1023px)");

  const state = {
    sheets: [],
    hierarchy: [],
    customSheets: [],
    progress: Object.create(null),
    activeSheetId: null,
    activeQuestionId: null,
    practicing: false,
    topic: "All",
    status: "all",
    expanded: new Set(),
    language: "en",
    noteOpen: false,
    leftCollapsed: false,
    timedPractice: false,
    sheetView: "sheets",
    homeSearch: "",
    fontScaleIndex: DEFAULT_FONT_INDEX,
    revision: { active: false, dateKey: "", queue: [], index: 0 },
    revisionHistory: Object.create(null),
    revisionPending: Object.create(null),
    revisionSyncing: false,
    revisionPulling: false,
    drawer: null,
    drawerTrigger: null,
    auth: {
      user: null,
      configured: null,
      clientId: "",
      ready: false,
      checking: false,
      signingIn: false,
      googleClientInitialized: "",
    },
    sync: {
      clientId: "",
      queue: Object.create(null),
      phase: "local",
      meta: "Saved locally",
      lastSyncAt: null,
      available: null,
      lastError: "",
      syncing: false,
      autoTimer: null,
      retryDelay: 15000,
    },
    sheetsSync: {
      syncing: false,
      available: null,
      lastError: "",
      retryTimer: null,
      retryDelay: 15000,
    },
    notePhoto: {
      questionId: "",
      userId: "",
      token: "",
      url: "",
      expiresAt: 0,
      status: "idle",
      error: "",
      imageExists: false,
      imageUpdatedAt: "",
      metaReady: false,
      seq: 0,
      timer: null,
    },
    chapterRev: {
      userId: "",
      loaded: false,
      loading: false,
      error: "",
      pages: Object.create(null),
      qr: { chapterKey: "", token: "", url: "", expiresAt: 0, status: "idle", error: "", seq: 0, timer: null },
    },
    calcLog: { days: Object.create(null), lastDuration: 15 },
    calc: {
      active: false,
      finished: false,
      timedOut: false,
      durationMin: 15,
      startedAt: 0,
      endsAt: 0,
      accountedSec: 0,
      question: null,
      picked: -1,
      pickedCorrect: false,
      attempts: 0,
      correct: 0,
      streak: 0,
      bestStreak: 0,
      totalResponseMs: 0,
      categoryStats: Object.create(null),
      bag: [],
      qShownAt: 0,
      nextTimer: null,
    },
  };

  // ── Small utilities ────────────────────────────────────────────────────

  const ESCAPE_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch]);
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function cleanIso(value) {
    if (typeof value !== "string" || !value) return null;
    const time = Date.parse(value);
    return Number.isFinite(time) ? new Date(time).toISOString() : null;
  }

  function clampInt(value, min, max, fallback) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(Math.max(Math.floor(number), min), max);
  }

  function formatTime(totalSeconds) {
    const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
  }

  function formatClock(iso) {
    const date = new Date(iso);
    if (!Number.isFinite(date.getTime())) return "";
    return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function readString(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (error) {
      return fallback;
    }
  }

  function writeString(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (error) {
      return false;
    }
  }

  function makeClientId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
  }

  function getClientId() {
    let id = readString(STORAGE.client, "");
    if (!CLIENT_ID_RE.test(id)) {
      id = makeClientId();
      writeString(STORAGE.client, id);
    }
    return id;
  }

  function safeImageUrl(raw) {
    if (typeof raw !== "string") return "";
    const value = raw.trim();
    if (!value) return "";
    try {
      const url = new URL(value, window.location.href);
      if (url.protocol === "http:" || url.protocol === "https:") return url.href;
      if (url.protocol === "data:" && /^data:image\/(png|jpe?g|gif|webp|avif|svg\+xml);/i.test(value)) return value;
    } catch (error) {
      return "";
    }
    return "";
  }

  function plainText(value) {
    return String(value == null ? "" : value)
      .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "$1/$2")
      .replace(/\*\*/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function announce(message) {
    els.srStatus.textContent = "";
    window.setTimeout(() => {
      els.srStatus.textContent = message;
    }, 30);
  }

  // ── Safe rich text: **bold**, \frac{a}{b}, newlines ────────────────────

  function renderRich(input) {
    const text = String(input == null ? "" : input);
    let index = 0;

    function readGroup(start) {
      if (text[start] !== "{") return null;
      let depth = 0;
      for (let cursor = start; cursor < text.length; cursor += 1) {
        if (text[cursor] === "{") depth += 1;
        else if (text[cursor] === "}") {
          depth -= 1;
          if (depth === 0) return { content: text.slice(start + 1, cursor), next: cursor + 1 };
        }
      }
      return null;
    }

    function parse(allowBold, closeOnBold) {
      let html = "";
      while (index < text.length) {
        if (text.startsWith("**", index)) {
          if (closeOnBold) return { html, closed: true };
          if (allowBold) {
            index += 2;
            const inner = parse(false, true);
            if (inner.closed) {
              index += 2;
              html += `<strong>${inner.html}</strong>`;
            } else {
              html += `**${inner.html}`;
            }
            continue;
          }
        }

        if (text.startsWith("\\frac{", index)) {
          const numerator = readGroup(index + 5);
          if (numerator) {
            const denominator = readGroup(numerator.next);
            if (denominator) {
              html += `<span class="frac" role="math"><span class="frac-num">${esc(numerator.content)}</span><span class="frac-den">${esc(denominator.content)}</span></span>`;
              index = denominator.next;
              continue;
            }
          }
        }

        const ch = text[index];
        if (ch === "\n") {
          html += "<br>";
        } else {
          html += esc(ch);
        }
        index += 1;
      }
      return { html, closed: false };
    }

    return parse(true, false).html;
  }

  // ── Sheet validation ───────────────────────────────────────────────────

  function requireText(value, label, maxLength) {
    if (typeof value !== "string") throw new Error(`${label} must be text.`);
    const trimmed = value.trim();
    if (!trimmed) throw new Error(`${label} is required.`);
    if (trimmed.length > maxLength) throw new Error(`${label} must be ${maxLength} characters or fewer.`);
    return trimmed;
  }

  function optionalText(value, label, maxLength) {
    if (value === undefined || value === null) return "";
    if (typeof value !== "string") throw new Error(`${label} must be text.`);
    const trimmed = value.trim();
    if (trimmed.length > maxLength) throw new Error(`${label} must be ${maxLength} characters or fewer.`);
    return trimmed;
  }

  function normalizeSheet(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new Error("Sheet JSON must be a single sheet object.");
    }

    const subject = requireText(raw.subject, "subject", 120);
    const chapterId = requireText(raw.chapterId, "chapterId", 120);
    const chapterName = requireText(raw.chapterName, "chapterName", 160);
    const sheetId = requireText(raw.sheetId, "sheetId", 120);
    const sheetName = requireText(raw.sheetName, "sheetName", 200);
    const sheetType = raw.sheetType === "pyq" || raw.kind === "pyq" || raw.type === "pyq" ? "pyq" : "standard";

    if (!Array.isArray(raw.questions) || raw.questions.length === 0) {
      throw new Error("questions must be a non-empty array.");
    }
    if (raw.questions.length > MAX_QUESTIONS) {
      throw new Error(`A sheet can contain at most ${MAX_QUESTIONS} questions.`);
    }

    const seenIds = new Set();
    const questions = raw.questions.map((item, index) => {
      const position = index + 1;
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        throw new Error(`Question ${position} must be an object.`);
      }

      const id = requireText(item.id, `questions[${index}].id`, 120);
      if (["__proto__", "constructor", "prototype"].includes(id)) {
        throw new Error(`Question ${position} uses a reserved id.`);
      }
      if (seenIds.has(id)) throw new Error(`Question id "${id}" is repeated inside this sheet.`);
      seenIds.add(id);

      const en = requireText(item.en, `questions[${index}].en`, 6000);
      const hi = optionalText(item.hi, `questions[${index}].hi`, 6000);
      const topic = optionalText(item.topic, `questions[${index}].topic`, 100) || "General";
      const note = optionalText(item.note, `questions[${index}].note`, 8000);

      if (!Array.isArray(item.options) || item.options.length !== 4) {
        throw new Error(`Question ${position} ("${id}") must have exactly 4 options.`);
      }
      const options = item.options.map((option, optionIndex) =>
        requireText(option, `questions[${index}].options[${optionIndex}]`, 1000)
      );

      if (!Number.isInteger(item.answer) || item.answer < 0 || item.answer > 3) {
        throw new Error(`Question ${position} ("${id}") needs an answer from 0 to 3.`);
      }

      let imageUrl = "";
      if (item.imageUrl !== undefined && item.imageUrl !== null && item.imageUrl !== "") {
        const rawUrl = typeof item.imageUrl === "string" ? item.imageUrl.trim() : "";
        if (!rawUrl || !safeImageUrl(rawUrl)) {
          throw new Error(`Question ${position} ("${id}") has an imageUrl that is not http(s), relative or an image data URL.`);
        }
        imageUrl = rawUrl;
      }

      let year = "";
      if (item.year !== undefined && item.year !== null) {
        if (typeof item.year === "number" && Number.isFinite(item.year)) year = String(Math.trunc(item.year));
        else year = optionalText(item.year, `questions[${index}].year`, 80).replace(/^\[(.*)\]$/, "$1").trim();
      }
      const exam = optionalText(item.exam, `questions[${index}].exam`, 120);

      return {
        id,
        qNo: position,
        topic,
        en,
        hi,
        options,
        answer: item.answer,
        note,
        imageUrl,
        year,
        exam,
      };
    });

    return { subject, chapterId, chapterName, sheetId, sheetName, sheetType, questions };
  }

  function validateImport(raw, existingSheets) {
    const sheet = normalizeSheet(raw);
    const otherQuestionOwners = new Map();
    for (const existing of existingSheets) {
      if (existing.sheetId === sheet.sheetId) continue;
      for (const question of existing.questions) otherQuestionOwners.set(question.id, existing.sheetName);
    }
    for (const question of sheet.questions) {
      if (otherQuestionOwners.has(question.id)) {
        throw new Error(`Question id "${question.id}" is already used in "${otherQuestionOwners.get(question.id)}". Question ids must be unique across sheets.`);
      }
    }
    const sibling = existingSheets.find(
      (existing) => existing.sheetId !== sheet.sheetId && existing.subject === sheet.subject && existing.chapterId === sheet.chapterId
    );
    if (sibling) sheet.chapterName = sibling.chapterName;
    return sheet;
  }

  let baseSheetCache = null;
  function getBaseSheets() {
    if (baseSheetCache) return baseSheetCache;
    const raw = Array.isArray(window.SSC_SHEETS) ? window.SSC_SHEETS : [];
    const result = [];
    for (const item of raw) {
      try {
        result.push(normalizeSheet(item));
      } catch (error) {
        console.error("Skipped a built-in sheet:", error.message);
      }
    }
    baseSheetCache = result;
    return result;
  }

  function loadCustomSheets() {
    const raw = readJSON(STORAGE.customSheets, []);
    if (!Array.isArray(raw)) return [];
    const result = [];
    for (const item of raw) {
      try {
        result.push(normalizeSheet(item));
      } catch (error) {
        console.warn("Skipped a saved sheet:", error.message);
      }
    }
    return result;
  }

  function mergeSheets(base, custom) {
    const byId = new Map();
    for (const sheet of base) byId.set(sheet.sheetId, sheet);
    for (const sheet of custom) byId.set(sheet.sheetId, sheet);
    return Array.from(byId.values());
  }

  // ── Progress records ───────────────────────────────────────────────────

  function normalizeProgressRecord(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    let status = VALID_STATUS.has(raw.status) ? raw.status : "unsolved";
    let selectedOption =
      Number.isInteger(raw.selectedOption) && raw.selectedOption >= 0 && raw.selectedOption <= 3
        ? raw.selectedOption
        : null;
    if (status !== "unsolved" && selectedOption === null) status = "unsolved";
    if (status === "unsolved") selectedOption = null;

    return {
      sheetId: typeof raw.sheetId === "string" ? raw.sheetId : "",
      chapterId: typeof raw.chapterId === "string" ? raw.chapterId : "",
      status,
      selectedOption,
      isHard: raw.isHard === true,
      isBookmarked: raw.isBookmarked === true,
      timeSpentSec: clampInt(raw.timeSpentSec, 0, MAX_TIME_SEC, 0),
      attempts: clampInt(raw.attempts, 0, 1000000, 0),
      lastAttemptedAt: cleanIso(raw.lastAttemptedAt),
      updatedAt: cleanIso(raw.updatedAt) || new Date(0).toISOString(),
      userNote: typeof raw.userNote === "string" ? raw.userNote : "",
    };
  }

  function loadProgress() {
    const raw = readJSON(STORAGE.progress, {});
    const out = Object.create(null);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    for (const [questionId, record] of Object.entries(raw)) {
      const clean = normalizeProgressRecord(record);
      if (clean) out[questionId] = clean;
    }
    return out;
  }

  function changePayload(questionId, record) {
    return {
      questionId,
      sheetId: record.sheetId,
      chapterId: record.chapterId,
      status: record.status,
      selectedOption: record.selectedOption === undefined ? null : record.selectedOption,
      isHard: record.isHard === true,
      isBookmarked: record.isBookmarked === true,
      timeSpentSec: clampInt(record.timeSpentSec, 0, MAX_TIME_SEC, 0),
      attempts: clampInt(record.attempts, 0, 1000000, 0),
      lastAttemptedAt: record.lastAttemptedAt || null,
      updatedAt: record.updatedAt,
      userNote: typeof record.userNote === "string" ? record.userNote : "",
    };
  }

  // ── Settings ───────────────────────────────────────────────────────────

  function loadSettings() {
    const raw = readJSON(STORAGE.settings, {});
    const safe = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    return {
      language: safe.language === "hi" ? "hi" : "en",
      currentSheetId: typeof safe.currentSheetId === "string" ? safe.currentSheetId : "",
      currentQuestionId: typeof safe.currentQuestionId === "string" ? safe.currentQuestionId : "",
      expandedChapters: Array.isArray(safe.expandedChapters)
        ? safe.expandedChapters.filter((key) => typeof key === "string")
        : null,
      leftCollapsed: safe.leftCollapsed === true,
      timedPractice: safe.timedPractice === true,
      sheetView: safe.sheetView === "pyq" ? "pyq" : "sheets",
      fontScaleIndex: clampInt(safe.fontScaleIndex, 0, FONT_SCALES.length - 1, DEFAULT_FONT_INDEX),
    };
  }

  function saveSettings() {
    writeJSON(STORAGE.settings, {
      language: state.language,
      currentSheetId: state.activeSheetId,
      currentQuestionId: state.activeQuestionId,
      expandedChapters: Array.from(state.expanded),
      leftCollapsed: state.leftCollapsed,
      timedPractice: state.timedPractice,
      sheetView: state.sheetView,
      fontScaleIndex: state.fontScaleIndex,
    });
  }

  // ── Hierarchy & sheet-scoped queries ───────────────────────────────────

  function buildHierarchy(sheets) {
    const subjectMap = new Map();
    for (const sheet of sheets) {
      if (!subjectMap.has(sheet.subject)) {
        subjectMap.set(sheet.subject, { name: sheet.subject, chapters: new Map() });
      }
      const subject = subjectMap.get(sheet.subject);
      if (!subject.chapters.has(sheet.chapterId)) {
        subject.chapters.set(sheet.chapterId, {
          id: sheet.chapterId,
          name: sheet.chapterName,
          key: `${sheet.subject}::${sheet.chapterId}`,
          sheets: [],
        });
      }
      subject.chapters.get(sheet.chapterId).sheets.push(sheet);
    }
    return Array.from(subjectMap.values()).map((subject) => ({
      name: subject.name,
      chapters: Array.from(subject.chapters.values()),
    }));
  }

  function chapterKeyFor(subject, chapterId) {
    return `${subject}::${chapterId}`;
  }

  function isPyqSheet(sheet) {
    return Boolean(sheet && sheet.sheetType === "pyq");
  }

  function splitHierarchy(sheets) {
    return {
      regular: buildHierarchy(sheets.filter((sheet) => !isPyqSheet(sheet))),
      pyq: buildHierarchy(sheets.filter(isPyqSheet)),
    };
  }

  function getSheetYears(sheet) {
    const labels = Array.from(new Set(sheet.questions.map((question) => (question.year || "").trim()).filter(Boolean)));
    if (labels.length === 0) return "";
    const years = Array.from(new Set(labels
      .map((label) => {
        const match = label.match(/\b(?:19|20)\d{2}\b/);
        return match ? match[0] : "";
      })
      .filter(Boolean)));
    if (years.length === 0) return labels.length <= 3 ? labels.join(", ") : `${labels.length} papers`;
    if (years.length === 1) return years[0];
    years.sort((a, b) => Number(a) - Number(b));
    if (years.length <= 2) return years.join(", ");
    return `${years[0]}–${years[years.length - 1]}`;
  }

  function setSheets(sheets) {
    state.sheets = sheets;
    state.hierarchy = buildHierarchy(sheets);
  }

  function getSheet(sheetId) {
    return state.sheets.find((sheet) => sheet.sheetId === sheetId) || null;
  }

  function getActiveSheet() {
    return getSheet(state.activeSheetId);
  }

  function getActiveQuestion() {
    const sheet = getActiveSheet();
    if (!sheet) return null;
    return sheet.questions.find((question) => question.id === state.activeQuestionId) || null;
  }

  function locateQuestion(questionId) {
    const active = getActiveSheet();
    if (active) {
      const question = active.questions.find((item) => item.id === questionId);
      if (question) return { sheet: active, question };
    }
    for (const sheet of state.sheets) {
      const question = sheet.questions.find((item) => item.id === questionId);
      if (question) return { sheet, question };
    }
    return null;
  }

  function computeStats(questions) {
    let right = 0;
    let wrong = 0;
    let hard = 0;
    let timeSum = 0;
    let timed = 0;

    for (const question of questions) {
      const record = state.progress[question.id];
      if (record) {
        if (record.status === "right") right += 1;
        else if (record.status === "wrong") wrong += 1;
        if (record.isHard) hard += 1;
        if (record.timeSpentSec > 0) {
          timeSum += record.timeSpentSec;
          timed += 1;
        }
      }
    }

    const total = questions.length;
    const answered = right + wrong;
    return {
      total,
      right,
      wrong,
      unsolved: total - answered,
      answered,
      hard,
      accuracy: answered ? Math.round((right / answered) * 100) : 0,
      avgTime: timed ? Math.round(timeSum / timed) : 0,
      completion: total ? Math.round((answered / total) * 100) : 0,
    };
  }

  function getTopics(sheet) {
    const topics = [];
    const seen = new Set();
    for (const question of sheet.questions) {
      const topic = question.topic || "General";
      if (!seen.has(topic)) {
        seen.add(topic);
        topics.push(topic);
      }
    }
    return topics;
  }

  function getTopicQuestions(sheet) {
    if (!sheet) return [];
    if (state.topic === "All") return sheet.questions.slice();
    return sheet.questions.filter((question) => (question.topic || "General") === state.topic);
  }

  function matchesStatus(question) {
    const record = state.progress[question.id];
    const status = record ? record.status : "unsolved";
    switch (state.status) {
      case "unsolved":
        return status === "unsolved";
      case "wrong":
        return status === "wrong";
      case "hard":
        return Boolean(record && record.isHard);
      default:
        return true;
    }
  }

  function getFilteredQuestions() {
    return getTopicQuestions(getActiveSheet()).filter(matchesStatus);
  }

  function getFilteredWithPinned() {
    const sheet = getActiveSheet();
    const list = getFilteredQuestions();
    const current = getActiveQuestion();
    if (!sheet || !current) return list;
    if (list.some((question) => question.id === current.id)) return list;

    const order = new Map(sheet.questions.map((question, index) => [question.id, index]));
    return list.concat([current]).sort((a, b) => order.get(a.id) - order.get(b.id));
  }

  function getStatusCounts(sheet) {
    const counts = { all: 0, unsolved: 0, wrong: 0, hard: 0 };
    for (const question of getTopicQuestions(sheet)) {
      counts.all += 1;
      const record = state.progress[question.id];
      const status = record ? record.status : "unsolved";
      if (status === "unsolved") counts.unsolved += 1;
      else if (status === "wrong") counts.wrong += 1;
      if (record && record.isHard) counts.hard += 1;
    }
    return counts;
  }

  function shortSheetName(name) {
    const parts = String(name).split(" — ");
    return parts[0] || String(name);
  }

  // ── Progress mutation & sync queue ─────────────────────────────────────

  let queueCounter = 0;

  function makeQueueRev() {
    queueCounter += 1;
    return `${Date.now().toString(36)}-${queueCounter.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function loadQueue() {
    const raw = readJSON(STORAGE.queue, {});
    const queue = Object.create(null);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return queue;
    for (const [questionId, entry] of Object.entries(raw)) {
      if (!entry || typeof entry !== "object" || typeof entry.updatedAt !== "string") continue;
      queue[questionId] = Object.assign({}, entry, {
        questionId,
        _rev: typeof entry._rev === "string" ? entry._rev : makeQueueRev(),
      });
    }
    return queue;
  }

  function queueCount() {
    return Object.keys(state.sync.queue).length;
  }

  function saveProgress() {
    writeJSON(STORAGE.progress, state.progress);
  }

  function saveQueue() {
    writeJSON(STORAGE.queue, state.sync.queue);
  }

  function ensureProgress(questionId) {
    if (!Object.prototype.hasOwnProperty.call(state.progress, questionId)) {
      const location = locateQuestion(questionId);
      state.progress[questionId] = {
        sheetId: location ? location.sheet.sheetId : "",
        chapterId: location ? location.sheet.chapterId : "",
        status: "unsolved",
        selectedOption: null,
        isHard: false,
        isBookmarked: false,
        timeSpentSec: 0,
        attempts: 0,
        lastAttemptedAt: null,
        updatedAt: nowIso(),
        userNote: "",
      };
    }
    return state.progress[questionId];
  }

  function enqueueChange(questionId) {
    const record = state.progress[questionId];
    if (!record) return;
    state.sync.queue[questionId] = Object.assign(changePayload(questionId, record), { _rev: makeQueueRev() });
    saveQueue();
  }

  function noteQueueActivity() {
    const pending = queueCount();
    if (!state.auth.user) {
      refreshSyncUI();
      return;
    }
    if (pending === 0) {
      refreshSyncUI();
      return;
    }
    if (state.sync.phase === "synced" || state.sync.phase === "pending" || (state.sync.phase === "local" && state.sync.available === null)) {
      setSyncPhase("pending", pendingMeta(pending));
    } else {
      refreshSyncUI();
    }
  }

  function updateProgress(questionId, patch, options = {}) {
    const record = ensureProgress(questionId);
    Object.assign(record, patch);
    record.updatedAt = nowIso();
    record.timeSpentSec = clampInt(record.timeSpentSec, 0, MAX_TIME_SEC, 0);
    record.attempts = clampInt(record.attempts, 0, 1000000, 0);
    if (record.status === "unsolved") record.selectedOption = null;
    saveProgress();

    // Timer ticks update localStorage every second, but only enter the cloud
    // queue at a checkpoint (answer, tag, reset, leaving the question, tab hide).
    // This keeps Cloud Sync quiet and avoids one request per tick.
    if (options.queueChange !== false) {
      enqueueChange(questionId);
      noteQueueActivity();
      scheduleAutoSync();
    }
    return record;
  }

  function queueCurrentTime() {
    const question = getActiveQuestion();
    if (!question) return;
    const record = state.progress[question.id];
    if (!record || record.status !== "unsolved" || record.timeSpentSec <= 0) return;
    const queued = state.sync.queue[question.id];
    if (queued && queued.updatedAt === record.updatedAt) return;
    enqueueChange(question.id);
    noteQueueActivity();
    scheduleAutoSync();
  }

  // ── Cloud sync (batched, debounced, last-write-wins) ──────────────────

  function pendingMeta(count) {
    return `${count} ${count === 1 ? "change" : "changes"} queued`;
  }

  function syncedMeta(iso) {
    const clock = formatClock(iso);
    return clock ? `Synced ${clock}` : "Synced";
  }

  function refreshSyncUI() {
    const pending = queueCount();
    const signedIn = Boolean(state.auth.user);
    let phase = state.sync.phase;
    let meta = state.sync.meta || "";
    let title = "Sync progress with Cloudflare D1";

    if (!signedIn) {
      if (!navigator.onLine) {
        phase = "offline";
        meta = "Offline · saved locally";
        title = "Offline. Progress is saved on this device.";
      } else if (state.auth.configured === false) {
        phase = "signed_out";
        meta = "Local only";
        title = "Google sign-in is not set up. Progress stays in this browser.";
      } else {
        phase = "signed_out";
        meta = "Sign in to sync";
        title = "Sign in with Google to save progress to the database.";
      }
    } else {
      if (state.sync.available === false) title = "Cloud sync is not set up. Progress stays in this browser.";
      else if (state.sync.lastError) title = state.sync.lastError;
      if (pending > 0) title += ` · ${pendingMeta(pending)}`;
    }

    els.syncBtn.dataset.state = phase;
    els.syncMeta.textContent = meta;
    els.syncBtn.title = title;
    els.syncBtn.setAttribute("aria-busy", state.sync.syncing || state.sheetsSync.syncing ? "true" : "false");
  }

  function setSyncPhase(phase, meta) {
    state.sync.phase = phase;
    state.sync.meta = meta || "";
    refreshSyncUI();
  }

  function persistLastSync(iso) {
    state.sync.lastSyncAt = iso;
    writeString(STORAGE.lastSync, iso);
  }

  function markSyncUnavailable(message) {
    state.sync.syncing = false;
    state.sync.available = false;
    state.sync.lastError = message;
    clearTimeout(state.sync.autoTimer);
    state.sync.autoTimer = null;
    state.sync.retryDelay = 15000;
    setSyncPhase("local", "Local only");
  }

  function finishSyncFailure(message, options) {
    const manual = Boolean(options && options.manual);
    const retry = Boolean(options && options.retry);
    state.sync.syncing = false;
    state.sync.lastError = message;

    if (!navigator.onLine) {
      clearTimeout(state.sync.autoTimer);
      state.sync.autoTimer = null;
      setSyncPhase("offline", "Offline · saved locally");
      if (manual) showToast(message, 4500);
      return;
    }

    if (retry && queueCount() > 0) {
      setSyncPhase("error", "Sync failed · retrying");
      scheduleRetry();
    } else {
      clearTimeout(state.sync.autoTimer);
      state.sync.autoTimer = null;
      setSyncPhase("error", "Cloud unreachable · try again");
    }
    if (manual) showToast(message, 4500);
  }

  function scheduleRetry() {
    clearTimeout(state.sync.autoTimer);
    const delay = state.sync.retryDelay;
    state.sync.retryDelay = Math.min(state.sync.retryDelay * 2, 300000);
    state.sync.autoTimer = window.setTimeout(() => {
      state.sync.autoTimer = null;
      if (!navigator.onLine) {
        setSyncPhase("offline", "Offline · saved locally");
        return;
      }
      if (queueCount() === 0) return;
      syncNow({ pull: false, reason: "retry" });
    }, delay);
  }

  function scheduleAutoSync(delay = AUTO_SYNC_DELAY) {
    const pending = queueCount();
    if (pending === 0) return;
    if (!state.auth.user) {
      refreshSyncUI();
      return;
    }

    if (!navigator.onLine) {
      clearTimeout(state.sync.autoTimer);
      state.sync.autoTimer = null;
      if (state.sync.phase !== "offline") setSyncPhase("offline", "Offline · saved locally");
      return;
    }
    if (state.sync.available === false) {
      refreshSyncUI();
      return;
    }
    if (state.sync.syncing) {
      refreshSyncUI();
      return;
    }

    // Keep the first timer in a burst. One batch goes out 12 seconds after the
    // first change; timer ticks during that window join the same batch.
    if (state.sync.autoTimer !== null) {
      refreshSyncUI();
      return;
    }

    if (state.sync.phase === "error" || state.sync.phase === "offline") {
      const retryDelay = state.sync.retryDelay;
      state.sync.retryDelay = Math.min(state.sync.retryDelay * 2, 300000);
      state.sync.autoTimer = window.setTimeout(() => {
        state.sync.autoTimer = null;
        if (!navigator.onLine) {
          setSyncPhase("offline", "Offline · saved locally");
          return;
        }
        syncNow({ pull: false, reason: "retry" });
      }, retryDelay);
      refreshSyncUI();
      return;
    }

    state.sync.autoTimer = window.setTimeout(() => {
      state.sync.autoTimer = null;
      syncNow({ pull: false, reason: "auto" });
    }, delay);
    refreshSyncUI();
  }

  async function readJsonSafe(response) {
    try {
      return await response.json();
    } catch (error) {
      return null;
    }
  }

  function isUnavailableResponse(status, data) {
    if (status === 404 || status === 405 || status === 503) return true;
    return Boolean(data && (data.error === "db_not_configured" || data.error === "db_not_migrated"));
  }

  function removeSentChanges(batch) {
    for (const sent of batch) {
      const current = state.sync.queue[sent.questionId];
      if (current && current._rev === sent._rev) delete state.sync.queue[sent.questionId];
    }
    saveQueue();
  }

  function mergeRemoteChanges(remoteChanges) {
    let changed = false;
    let queueChanged = false;

    for (const raw of remoteChanges) {
      if (!raw || typeof raw !== "object" || typeof raw.questionId !== "string") continue;
      const questionId = raw.questionId;
      const remote = normalizeProgressRecord(raw);
      if (!remote) continue;
      const local = state.progress[questionId];
      const localTime = local ? Date.parse(local.updatedAt) || 0 : -Infinity;
      const remoteTime = Date.parse(remote.updatedAt) || 0;
      const remoteWins = !local || remoteTime > localTime;
      const remoteTies = Boolean(local) && remoteTime === localTime;

      if (remoteWins) {
        state.progress[questionId] = remote;
        changed = true;
      }
      if (state.sync.queue[questionId] && (remoteWins || remoteTies)) {
        delete state.sync.queue[questionId];
        queueChanged = true;
      } else if (local && localTime > remoteTime && !state.sync.queue[questionId]) {
        state.sync.queue[questionId] = Object.assign(changePayload(questionId, local), { _rev: makeQueueRev() });
        queueChanged = true;
      }
    }

    if (changed) saveProgress();
    if (queueChanged) saveQueue();
    return { changed, queueChanged };
  }

  async function syncNow(options = {}) {
    let pull = options.pull === true;
    const reason = options.reason || "manual";
    const keepalive = options.keepalive === true;
    const manual = reason === "manual";

    if (state.sync.syncing) {
      if (manual) showToast("Sync is already running.");
      return;
    }
    if (!state.auth.user) {
      refreshSyncUI();
      if (manual) {
        showToast(state.auth.configured === false
          ? "Google sign-in is not set up yet. Progress stays in this browser."
          : "Sign in with Google to save your progress to the database.", 4600);
      }
      return;
    }
    if (!navigator.onLine) {
      clearTimeout(state.sync.autoTimer);
      state.sync.autoTimer = null;
      setSyncPhase("offline", "Offline · saved locally");
      if (manual) showToast("You are offline. Progress is saved on this device.");
      return;
    }
    if (!pull && queueCount() === 0) {
      if (!manual) return;
      pull = true;
    }

    if (state.sync.autoTimer !== null) {
      clearTimeout(state.sync.autoTimer);
      state.sync.autoTimer = null;
    }
    state.sync.syncing = true;
    setSyncPhase("syncing", "Syncing…");

    try {
      if (pull) {
        let response;
        try {
          response = await fetch("/api/sync", {
            method: "GET",
            headers: { Accept: "application/json" },
            credentials: "same-origin",
            cache: "no-store",
            keepalive,
          });
        } catch (error) {
          finishSyncFailure("Could not reach cloud sync. Progress is safe on this device.", { manual, retry: queueCount() > 0 });
          return;
        }

        const data = await readJsonSafe(response);
        if (!response.ok) {
          if (response.status === 401) {
            handleSyncUnauthorized();
            showToast(manual
              ? "Sign in with Google to save your progress to the database."
              : "Google session ended. Sign in again to resume cloud sync.", 4800);
            return;
          }
          if (isUnavailableResponse(response.status, data)) {
            markSyncUnavailable((data && data.message) || "Cloud sync is not set up. Progress stays in this browser.");
            if (manual) showToast("Cloud sync is not set up yet. Progress is saved in this browser.", 4600);
            return;
          }
          finishSyncFailure("Cloud sync is unavailable right now.", { manual, retry: queueCount() > 0 });
          return;
        }

        const remoteChanges = data && Array.isArray(data.changes) ? data.changes : [];
        const merged = mergeRemoteChanges(remoteChanges);
        state.sync.available = true;
        state.sync.lastError = "";
        state.sync.retryDelay = 15000;
        persistLastSync(cleanIso(data && data.serverTime) || nowIso());
        if (merged.changed) renderAll();
      }

      let sentTotal = 0;
      const limit = keepalive ? 50 : SYNC_BATCH_SIZE;
      let rounds = 0;
      while (queueCount() > 0 && rounds < 100) {
        rounds += 1;
        const batch = Object.values(state.sync.queue).slice(0, limit).map((entry) => Object.assign({}, entry));
        if (batch.length === 0) break;

        let response;
        try {
          response = await fetch("/api/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({ changes: batch }),
            keepalive,
          });
        } catch (error) {
          finishSyncFailure("Could not reach cloud sync. Progress is safe on this device.", { manual, retry: true });
          return;
        }

        const data = await readJsonSafe(response);
        if (!response.ok) {
          if (response.status === 401) {
            handleSyncUnauthorized();
            showToast(manual
              ? "Sign in with Google to save your progress to the database."
              : "Google session ended. Sign in again to resume cloud sync.", 4800);
            return;
          }
          if (isUnavailableResponse(response.status, data)) {
            markSyncUnavailable((data && data.message) || "Cloud sync is not set up. Progress stays in this browser.");
            if (manual) showToast("Cloud sync is not set up yet. Progress is saved in this browser.", 4600);
            return;
          }
          finishSyncFailure("Cloud sync could not save right now. Your changes are queued.", { manual, retry: true });
          return;
        }

        removeSentChanges(batch);
        sentTotal += batch.length;
        state.sync.available = true;
        state.sync.lastError = "";
        state.sync.retryDelay = 15000;
        persistLastSync(cleanIso(data && data.serverTime) || nowIso());
      }

      state.sync.syncing = false;
      const pending = queueCount();
      if (pending > 0) {
        setSyncPhase("pending", pendingMeta(pending));
        scheduleAutoSync(800);
      } else {
        setSyncPhase("synced", syncedMeta(state.sync.lastSyncAt));
      }

      if (manual) {
        const message = sentTotal > 0
          ? `Progress synced. ${sentTotal} ${sentTotal === 1 ? "change" : "changes"} saved to cloud.`
          : "Progress is up to date.";
        showToast(message);
        pullRevisionHistory();
      }
    } catch (error) {
      finishSyncFailure("Cloud sync hit an unexpected error. Progress is saved on this device.", { manual, retry: queueCount() > 0 });
    }
  }

  // ── Google sign-in and account ─────────────────────────────────────────

  let googleScriptPromise = null;

  function loadGoogleScript() {
    if (window.google && window.google.accounts && window.google.accounts.id) return Promise.resolve();
    if (googleScriptPromise) return googleScriptPromise;
    googleScriptPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-google-gis="1"]');
      if (existing) {
        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener("error", () => {
          googleScriptPromise = null;
          reject(new Error("Google sign-in could not load."));
        }, { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.dataset.googleGis = "1";
      script.addEventListener("load", () => resolve(), { once: true });
      script.addEventListener("error", () => {
        googleScriptPromise = null;
        reject(new Error("Google sign-in could not load."));
      }, { once: true });
      document.head.appendChild(script);
    });
    return googleScriptPromise;
  }

  function resetGoogleButtons() {
    document.querySelectorAll(".google-signin-slot").forEach((slot) => {
      slot.innerHTML = "";
      delete slot.dataset.googleRendered;
    });
  }

  async function mountGoogleButtons() {
    if (!state.auth.configured || !state.auth.clientId || state.auth.user) return;
    const slots = Array.from(document.querySelectorAll(".google-signin-slot"));
    if (slots.length === 0) return;
    try {
      await loadGoogleScript();
      if (!window.google || !window.google.accounts || !window.google.accounts.id) return;
      if (state.auth.googleClientInitialized !== state.auth.clientId) {
        window.google.accounts.id.initialize({
          client_id: state.auth.clientId,
          callback: handleGoogleCredential,
          auto_select: false,
          cancel_on_tap_outside: true,
          ux_mode: "popup",
        });
        state.auth.googleClientInitialized = state.auth.clientId;
      }
      for (const slot of slots) {
        if (slot.dataset.googleRendered === state.auth.clientId) continue;
        slot.innerHTML = "";
        const width = Math.max(180, Math.min(260, Math.floor(slot.clientWidth || 220)));
        window.google.accounts.id.renderButton(slot, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "rectangular",
          text: "signin_with",
          logo_alignment: "left",
          width,
        });
        slot.dataset.googleRendered = state.auth.clientId;
      }
    } catch (error) {
      console.warn("Google sign-in button could not load:", error && error.message ? error.message : error);
    }
  }

  function refreshAuthUI() {
    const user = state.auth.user;
    if (els.accountSignedOut && els.accountSignedIn) {
      els.accountSignedOut.hidden = Boolean(user);
      els.accountSignedIn.hidden = !user;
      if (user) {
        els.accountName.textContent = user.name || user.email || "Google account";
        els.accountEmail.textContent = user.email || "";
        if (user.picture) {
          els.accountAvatar.src = user.picture;
          els.accountAvatar.hidden = false;
        } else {
          els.accountAvatar.hidden = true;
          els.accountAvatar.removeAttribute("src");
        }
      } else if (els.accountText) {
        if (state.auth.configured === false) {
          els.accountText.textContent = "Google sign-in is not set up yet. Set GOOGLE_CLIENT_ID on the server to enable it.";
        } else if (!state.auth.ready) {
          els.accountText.textContent = "Checking Google sign-in…";
        } else {
          els.accountText.textContent = "Sign in with Google to save your progress to the database and continue on any device.";
        }
      }
    }
    if (els.signOutBtn) els.signOutBtn.disabled = state.auth.signingIn;
    applyWatermark(true);
    refreshSyncUI();
    mountGoogleButtons();
  }

  function queueAllLocalProgress() {
    let count = 0;
    for (const [questionId, record] of Object.entries(state.progress)) {
      if (!record) continue;
      state.sync.queue[questionId] = Object.assign(changePayload(questionId, record), { _rev: makeQueueRev() });
      count += 1;
    }
    if (count > 0) saveQueue();
    return count;
  }

  function clearLocalProgress() {
    clearTimeout(state.sync.autoTimer);
    state.sync.autoTimer = null;
    state.progress = Object.create(null);
    state.sync.queue = Object.create(null);
    state.sync.lastSyncAt = null;
    state.sync.available = null;
    state.sync.lastError = "";
    state.revisionHistory = Object.create(null);
    state.revisionPending = Object.create(null);
    saveProgress();
    saveQueue();
    saveRevisionHistory();
    saveRevisionPending();
    try {
      localStorage.removeItem(STORAGE.lastSync);
      localStorage.removeItem(STORAGE.owner);
    } catch (error) {
      // Ignore storage failures; in-memory progress is already cleared.
    }
  }

  async function adoptAuthUser(user, options = {}) {
    const previousOwner = readString(STORAGE.owner, "");
    const ownerChanged = Boolean(previousOwner) && previousOwner !== user.id;
    if (ownerChanged) clearLocalProgress();
    const shouldQueueAll = !previousOwner && Object.keys(state.progress).length > 0;
    writeString(STORAGE.owner, user.id);
    state.auth.user = user;
    state.auth.ready = true;
    state.auth.signingIn = false;
    state.sync.available = null;
    state.sync.lastError = "";
    state.sync.retryDelay = 15000;
    if (shouldQueueAll) queueAllLocalProgress();
    if (options.login) {
      const pending = queueCount();
      setSyncPhase(pending > 0 ? "pending" : "syncing", pending > 0 ? pendingMeta(pending) : "Syncing…");
    }
    refreshAuthUI();
    renderAll();
    if (!navigator.onLine) {
      setSyncPhase("offline", "Offline · saved locally");
      return;
    }
    await pullRevisionHistory();
    await syncNow({ pull: true, reason: options.reason || (options.login ? "login" : "initial") });
  }

  function handleSyncUnauthorized() {
    clearTimeout(state.sync.autoTimer);
    state.sync.autoTimer = null;
    state.sync.syncing = false;
    state.auth.user = null;
    state.auth.ready = true;
    state.sync.available = null;
    state.sync.lastError = "";
    setSyncPhase("signed_out", "Sign in to sync");
    refreshAuthUI();
    renderAll();
  }

  async function handleGoogleCredential(response) {
    const credential = response && typeof response.credential === "string" ? response.credential : "";
    if (!credential) {
      showToast("Google sign-in did not finish. Try again.", 3800);
      return;
    }
    if (state.auth.signingIn) return;
    state.auth.signingIn = true;
    refreshAuthUI();
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ credential }),
      });
      const data = await readJsonSafe(res);
      if (!res.ok || !data || !data.ok || !data.user) {
        throw new Error((data && data.message) || "Google sign-in failed. Try again.");
      }
      await adoptAuthUser(data.user, { login: true, reason: "login" });
      showToast(`Signed in as ${data.user.email}. Progress is saved to your Google account.`, 4400);
    } catch (error) {
      showToast((error && error.message) || "Google sign-in failed. Try again.", 4800);
    } finally {
      state.auth.signingIn = false;
      refreshAuthUI();
    }
  }

  async function signOut() {
    if (state.auth.signingIn) return;
    if (!navigator.onLine) {
      showToast("Connect to the internet to sign out.", 3800);
      return;
    }
    state.auth.signingIn = true;
    refreshAuthUI();
    try {
      const res = await fetch("/api/auth/logout", {
        method: "POST",
        headers: { Accept: "application/json" },
        credentials: "same-origin",
      });
      if (!res.ok) throw new Error("Could not sign out right now. Try again.");
      clearLocalProgress();
      state.auth.user = null;
      state.auth.ready = true;
      state.sync.phase = "signed_out";
      state.sync.meta = "Sign in to sync";
      if (window.google && window.google.accounts && window.google.accounts.id && typeof window.google.accounts.id.disableAutoSelect === "function") {
        window.google.accounts.id.disableAutoSelect();
      }
      resetGoogleButtons();
      refreshAuthUI();
      renderAll({ scrollTop: true });
      showToast("Signed out. Sign in again to load your cloud progress.", 4200);
    } catch (error) {
      showToast((error && error.message) || "Could not sign out right now. Try again.", 4200);
    } finally {
      state.auth.signingIn = false;
      refreshAuthUI();
    }
  }

  async function initAuth() {
    if (state.auth.checking) return;
    state.auth.checking = true;
    try {
      const res = await fetch("/api/auth/me", {
        headers: { Accept: "application/json" },
        cache: "no-store",
        credentials: "same-origin",
      });
      const data = await readJsonSafe(res);
      if (!res.ok || !data || !data.ok) {
        throw new Error((data && data.message) || "Could not check Google sign-in.");
      }
      state.auth.configured = Boolean(data.configured);
      state.auth.clientId = typeof data.clientId === "string" ? data.clientId : "";
      state.auth.ready = true;
      if (data.authenticated && data.user) {
        await adoptAuthUser(data.user, { login: false, reason: "initial" });
        return;
      }
      state.auth.user = null;
      if (state.sync.phase !== "offline") setSyncPhase("signed_out", "Sign in to sync");
      refreshAuthUI();
      renderAll();
    } catch (error) {
      state.auth.ready = true;
      if (state.auth.configured === null) state.auth.configured = false;
      if (!navigator.onLine) {
        setSyncPhase("offline", "Offline · saved locally");
      } else {
        setSyncPhase("signed_out", "Sign in to sync");
      }
      refreshAuthUI();
      renderAll();
    } finally {
      state.auth.checking = false;
    }
  }

  function handleOnline() {
    state.sync.retryDelay = 15000;
    state.sheetsSync.retryDelay = 15000;
    if ((pendingSheetCount() > 0 && sheetCode) || state.sheetsSync.available === false) {
      syncSheetsFromCloud({ pull: true, reason: "online" });
    }
    if (!state.auth.user) {
      if (state.auth.configured !== false) initAuth();
      else refreshSyncUI();
      return;
    }
    if (state.sync.available === false) {
      refreshSyncUI();
      return;
    }
    pullRevisionHistory();
    if (queueCount() > 0 || state.sync.phase === "offline" || state.sync.phase === "error") {
      syncNow({ pull: true, reason: "online" });
    }
  }

  function handleOffline() {
    clearTimeout(state.sync.autoTimer);
    state.sync.autoTimer = null;
    if (state.sheetsSync.retryTimer !== null) {
      clearTimeout(state.sheetsSync.retryTimer);
      state.sheetsSync.retryTimer = null;
    }
    if (!state.sync.syncing) setSyncPhase("offline", "Offline · saved locally");
  }

  // ── Toast & theme ──────────────────────────────────────────────────────

  let toastTimer = null;
  function showToast(message, duration = 3600) {
    clearTimeout(toastTimer);
    els.toast.textContent = message;
    els.toast.classList.add("is-visible");
    toastTimer = window.setTimeout(() => {
      els.toast.classList.remove("is-visible");
    }, duration);
  }

  function applyTheme(theme) {
    const next = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    els.themeColorMeta.setAttribute("content", next === "light" ? "#F5F3EE" : "#121417");
    const label = next === "light" ? "Switch to dark mode" : "Switch to light mode";
    els.themeToggle.setAttribute("aria-label", label);
    els.themeToggle.title = label;
    writeString(STORAGE.theme, next);
    applyWatermark(true);
  }

  function toggleTheme() {
    applyTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
  }

  function applyReadingScale() {
    const scale = FONT_SCALES[state.fontScaleIndex] || 1;
    document.documentElement.style.setProperty("--reading-scale", String(scale));
    applyWatermark(true);
  }

  // ── Anti-piracy watermark ──────────────────────────────────────────────

  const WATERMARK_BASE_STYLE =
    "position: absolute; inset: 0px; pointer-events: none; user-select: none; z-index: 50; overflow: hidden; " +
    "opacity: 1; visibility: visible; display: block; background-repeat: repeat;";

  let watermarkKey = "";
  let watermarkStyle = WATERMARK_BASE_STYLE;
  let watermarkObserver = null;

  function watermarkIdentity() {
    const user = state.auth && state.auth.user;
    if (user) {
      const name = typeof user.name === "string" ? user.name.trim() : "";
      const email = typeof user.email === "string" ? user.email.trim() : "";
      if (name && email) return `${name} • ${email}`;
      if (name) return name;
      if (email) return email;
    }
    return "Protected Content";
  }

  function watermarkSvgDataUrl(text, fontSize, tileWidth, tileHeight, fill) {
    const cx = tileWidth / 2;
    const cy = tileHeight / 2;
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${tileWidth}" height="${tileHeight}" viewBox="0 0 ${tileWidth} ${tileHeight}">` +
      `<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" transform="rotate(-25 ${cx} ${cy})" ` +
      `fill="${fill}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif" ` +
      `font-size="${fontSize}" font-weight="600">${esc(text)}</text></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }

  function startWatermarkObserver() {
    const target = els.watermark;
    const arena = els.arena;
    if (typeof MutationObserver !== "function" || !target || !arena) return;
    if (!watermarkObserver) {
      watermarkObserver = new MutationObserver((records) => {
        for (const record of records) {
          if (record.type === "attributes") {
            applyWatermark(true);
            return;
          }
          if (record.type === "childList") {
            if (record.target === arena) {
              if (!els.watermark || els.watermark.parentElement !== arena) {
                applyWatermark(true);
                return;
              }
            } else if (record.target === els.watermark) {
              if (els.watermark.firstChild) {
                applyWatermark(true);
                return;
              }
            }
          }
        }
      });
    }
    watermarkObserver.observe(target, {
      attributes: true,
      attributeFilter: ["style", "class", "id", "hidden"],
      childList: true,
    });
    watermarkObserver.observe(arena, { childList: true });
  }

  function applyWatermark(force) {
    const target = els.watermark;
    const arena = els.arena;
    if (!target || !arena) return;
    const text = watermarkIdentity();
    const scale = FONT_SCALES[state.fontScaleIndex] || 1;
    const light = document.documentElement.dataset.theme === "light";
    const key = `${text}|${scale}|${light ? "light" : "dark"}`;
    if (!force && key === watermarkKey && target.parentElement === arena) return;
    watermarkKey = key;

    const fill = light ? "rgba(0, 0, 0, 0.03)" : "rgba(255, 255, 255, 0.022)";
    const fontSize = Math.round(15 * scale * 100) / 100;
    const tileWidth = Math.round(Math.max(340, text.length * 8.4 + 90) * scale);
    const tileHeight = Math.round(170 * scale);
    watermarkStyle =
      `${WATERMARK_BASE_STYLE} background-image: ${watermarkSvgDataUrl(text, fontSize, tileWidth, tileHeight, fill)}; ` +
      `background-size: ${tileWidth}px ${tileHeight}px; color: transparent;`;

    if (watermarkObserver) watermarkObserver.disconnect();
    if (target.firstChild) target.textContent = "";
    target.removeAttribute("hidden");
    if (target.id !== "watermarkOverlay") target.id = "watermarkOverlay";
    if (target.className !== "watermark-overlay") target.className = "watermark-overlay";
    target.style.cssText = watermarkStyle;
    if (target.parentElement !== arena) arena.appendChild(target);
    startWatermarkObserver();
  }

  function guardWatermark() {
    const target = els.watermark;
    const arena = els.arena;
    if (!target || !arena) return;
    if (target.parentElement !== arena) {
      applyWatermark(true);
      return;
    }
    const style = window.getComputedStyle(target);
    const onHome = els.app && els.app.classList.contains("is-home");
    const tampered =
      style.pointerEvents !== "none" ||
      style.userSelect !== "none" ||
      style.zIndex !== "50" ||
      Number(style.opacity) < 0.99 ||
      style.visibility !== "visible" ||
      style.position !== "absolute" ||
      style.overflow !== "hidden" ||
      (!onHome && style.display === "none");
    if (tampered) applyWatermark(true);
  }

  function updateReadingControls() {
    const box = els.arenaInner.querySelector(".font-size-toggle");
    if (!box) return;
    const label = box.querySelector("[data-font-size-label]");
    if (label) label.textContent = `${Math.round((FONT_SCALES[state.fontScaleIndex] || 1) * 100)}%`;
    const dec = box.querySelector('[data-action="font-dec"]');
    const inc = box.querySelector('[data-action="font-inc"]');
    if (dec) dec.disabled = state.fontScaleIndex <= 0;
    if (inc) inc.disabled = state.fontScaleIndex >= FONT_SCALES.length - 1;
  }

  function stepReadingScale(delta) {
    const next = Math.min(FONT_SCALES.length - 1, Math.max(0, state.fontScaleIndex + delta));
    if (next === state.fontScaleIndex) return;
    state.fontScaleIndex = next;
    applyReadingScale();
    saveSettings();
    updateReadingControls();
    announce(`Reading text size ${Math.round(FONT_SCALES[next] * 100)} percent.`);
  }

  function resetReadingScale() {
    if (state.fontScaleIndex === DEFAULT_FONT_INDEX) return;
    state.fontScaleIndex = DEFAULT_FONT_INDEX;
    applyReadingScale();
    saveSettings();
    updateReadingControls();
    announce("Reading text size reset to 100 percent.");
  }

  // ── Navigation & practice actions ──────────────────────────────────────

  function setActiveQuestion(questionId, options = {}) {
    const scrollTop = options.scrollTop !== false;
    if (state.activeQuestionId === questionId) {
      if (scrollTop) els.arenaScroll.scrollTop = 0;
      return;
    }
    queueCurrentTime();
    state.activeQuestionId = questionId;
    state.noteOpen = false;
    saveSettings();
    renderAll({ scrollTop });
  }

  function findNextIndex(filtered, direction, currentId) {
    const sheet = getActiveSheet();
    if (!sheet || filtered.length === 0) return -1;
    const order = new Map(sheet.questions.map((question, index) => [question.id, index]));
    const currentIndex = filtered.findIndex((question) => question.id === currentId);
    if (currentIndex !== -1) return (currentIndex + direction + filtered.length) % filtered.length;

    const currentOrder = order.has(currentId) ? order.get(currentId) : -1;
    if (direction > 0) {
      const next = filtered.find((question) => order.get(question.id) > currentOrder);
      return next ? filtered.indexOf(next) : 0;
    }
    const reversed = filtered.slice().reverse();
    const previous = reversed.find((question) => order.get(question.id) < currentOrder);
    return previous ? filtered.indexOf(previous) : filtered.length - 1;
  }

  function navigate(direction) {
    const rev = activeRevision();
    if (rev) {
      stepRevision(direction);
      return;
    }
    const filtered = getFilteredQuestions();
    if (filtered.length === 0) return;
    const current = getActiveQuestion();
    if (filtered.length === 1 && current && filtered[0].id === current.id) return;
    const nextIndex = findNextIndex(filtered, direction, state.activeQuestionId);
    if (nextIndex < 0) return;
    setActiveQuestion(filtered[nextIndex].id, { scrollTop: true });
  }

  function firstQuestionToStart(sheet) {
    if (!sheet || sheet.questions.length === 0) return null;
    const saved = sheet.questions.find((question) => question.id === state.activeQuestionId);
    if (state.activeSheetId === sheet.sheetId && saved) return saved;
    const unsolved = sheet.questions.find((question) => {
      const record = state.progress[question.id];
      return !record || record.status === "unsolved";
    });
    return unsolved || sheet.questions[0];
  }

  function switchSheet(sheetId) {
    const sheet = getSheet(sheetId);
    if (!sheet) return;
    if (state.calc.active) stopCalcSession();
    exitRevision();
    const changed = !state.practicing || sheetId !== state.activeSheetId;
    if (changed) queueCurrentTime();
    state.practicing = true;
    state.activeSheetId = sheetId;
    if (changed) {
      state.topic = "All";
      state.status = "all";
      state.noteOpen = false;
      const target = firstQuestionToStart(sheet);
      state.activeQuestionId = target ? target.id : null;
    } else if (!sheet.questions.some((question) => question.id === state.activeQuestionId)) {
      const target = firstQuestionToStart(sheet);
      state.activeQuestionId = target ? target.id : null;
    }
    const key = chapterKeyFor(sheet.subject, sheet.chapterId);
    if (!state.expanded.has(key)) state.expanded.add(key);
    saveSettings();
    renderAll({ scrollTop: true });
    closeDrawers({ restoreFocus: false });
  }

  function setTopic(topic) {
    const sheet = getActiveSheet();
    if (!sheet) return;
    if (topic !== "All" && !getTopics(sheet).includes(topic)) return;
    state.topic = topic;
    const filtered = getFilteredQuestions();
    const currentStillVisible = filtered.some((question) => question.id === state.activeQuestionId);
    if (!currentStillVisible) {
      queueCurrentTime();
      state.activeQuestionId = filtered.length ? filtered[0].id : null;
      state.noteOpen = false;
    }
    saveSettings();
    renderAll({ scrollTop: !currentStillVisible });
  }

  function setStatus(status) {
    if (!STATUS_TABS.some((tab) => tab.key === status)) return;
    state.status = status;
    const filtered = getFilteredQuestions();
    const currentStillVisible = filtered.some((question) => question.id === state.activeQuestionId);
    if (!currentStillVisible) {
      queueCurrentTime();
      state.activeQuestionId = filtered.length ? filtered[0].id : null;
      state.noteOpen = false;
    }
    saveSettings();
    renderAll({ scrollTop: !currentStillVisible });
  }

  function clearFilters() {
    const sheet = getActiveSheet();
    if (!sheet) return;
    state.topic = "All";
    state.status = "all";
    const stillThere = sheet.questions.some((question) => question.id === state.activeQuestionId);
    if (!stillThere) {
      queueCurrentTime();
      state.activeQuestionId = sheet.questions.length ? sheet.questions[0].id : null;
      state.noteOpen = false;
    }
    saveSettings();
    renderAll({ scrollTop: true });
  }

  function goToQuestion(questionId) {
    const sheet = getActiveSheet();
    if (!sheet || !sheet.questions.some((question) => question.id === questionId)) return;
    exitRevision();
    if (mobileQuery.matches) closeDrawers({ restoreFocus: false });
    if (questionId === state.activeQuestionId) return;
    setActiveQuestion(questionId, { scrollTop: true });
  }

  function currentQuestionAnswered() {
    const question = getActiveQuestion();
    if (!question) return false;
    const record = state.progress[question.id];
    return Boolean(record && (record.status === "right" || record.status === "wrong"));
  }

  function reconcileAfterFilterSensitiveEdit(questionId) {
    const filtered = getFilteredQuestions();
    if (filtered.some((question) => question.id === questionId)) return false;
    const sheet = getActiveSheet();
    if (!sheet) return false;
    const order = new Map(sheet.questions.map((question, index) => [question.id, index]));
    const currentOrder = order.has(questionId) ? order.get(questionId) : -1;
    const next = filtered.find((question) => order.get(question.id) > currentOrder) || filtered[0] || null;
    state.activeQuestionId = next ? next.id : null;
    state.noteOpen = false;
    saveSettings();
    renderAll({ scrollTop: true });
    return true;
  }

  function toggleHard() {
    const question = getActiveQuestion();
    if (!question) return;
    const record = ensureProgress(question.id);
    const nextHard = !record.isHard;
    updateProgress(question.id, { isHard: nextHard });
    if (!reconcileAfterFilterSensitiveEdit(question.id)) renderAll();
    announce(nextHard ? `Question ${question.qNo} marked as hard.` : `Hard tag removed from question ${question.qNo}.`);
  }

  function toggleLanguage(forcedLanguage) {
    const question = getActiveQuestion();
    const next = forcedLanguage === "en" || forcedLanguage === "hi"
      ? forcedLanguage
      : state.language === "en" ? "hi" : "en";
    if (next === state.language) return;
    state.language = next;
    saveSettings();
    if (next === "hi" && question && !(question.hi && question.hi.trim())) {
      showToast("Hindi text is not available for this question.");
    }
    renderAll();
  }

  function toggleNote(force) {
    const question = getActiveQuestion();
    if (!question) return;
    state.noteOpen = typeof force === "boolean" ? force : !state.noteOpen;
    renderAll();
  }

  function saveUserNoteValue(value, queue = true) {
    const question = getActiveQuestion();
    if (!question) return;
    const cleaned = typeof value === "string" ? value : "";
    if (queue) {
      updateProgress(question.id, { userNote: cleaned });
    } else {
      const record = ensureProgress(question.id);
      record.userNote = cleaned;
      saveProgress();
    }
  }

  // ── Handwritten solution photo via QR ──────────────────────────────────

  function makeQrSvg(text) {
    if (typeof window.qrcode !== "function") return "";
    try {
      const qr = window.qrcode(0, "M");
      qr.addData(text);
      qr.make();
      const count = qr.getModuleCount();
      const quiet = 2;
      let path = "";
      for (let row = 0; row < count; row += 1) {
        for (let col = 0; col < count; col += 1) {
          if (qr.isDark(row, col)) path += `M${col + quiet} ${row + quiet}h1v1h-1z`;
        }
      }
      const size = count + quiet * 2;
      return `<svg viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="QR code to add a handwritten solution from your phone" style="fill:none;stroke:none;width:100%;height:100%"><rect width="${size}" height="${size}" style="fill:#ffffff;stroke:none"/><path d="${path}" style="fill:#000000;stroke:none"/></svg>`;
    } catch (error) {
      return "";
    }
  }

  function stopNotePhotoTimer() {
    if (state.notePhoto.timer !== null) {
      window.clearInterval(state.notePhoto.timer);
      state.notePhoto.timer = null;
    }
  }

  function resetNotePhoto(questionId, userId) {
    stopNotePhotoTimer();
    const np = state.notePhoto;
    np.seq += 1;
    np.questionId = questionId || "";
    np.userId = userId || "";
    np.token = "";
    np.url = "";
    np.expiresAt = 0;
    np.status = "idle";
    np.error = "";
    np.imageExists = false;
    np.imageUpdatedAt = "";
    np.metaReady = false;
  }

  async function loadNotePhotoToken(question) {
    const np = state.notePhoto;
    const seq = np.seq;
    const sheet = getActiveSheet();
    try {
      const res = await fetch("/api/note-upload-token", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          questionId: question.id,
          sheetId: sheet ? sheet.sheetId : "",
          chapterId: sheet ? sheet.chapterId : "",
        }),
      });
      const data = await readJsonSafe(res);
      if (seq !== np.seq || state.activeQuestionId !== question.id) return;
      if (!res.ok || !data || !data.ok || typeof data.url !== "string") {
        np.status = "error";
        np.error = (data && data.message) || "QR code is not available right now.";
        renderNotePhoto();
        return;
      }
      np.token = typeof data.token === "string" ? data.token : "";
      np.url = data.url;
      np.expiresAt = Date.parse(data.expiresAt || "") || 0;
      np.status = "ready";
      np.error = "";
      renderNotePhoto();
    } catch (error) {
      if (seq !== np.seq || state.activeQuestionId !== question.id) return;
      np.status = "error";
      np.error = "Could not create the QR code. Check your internet connection.";
      renderNotePhoto();
    }
  }

  async function refreshNotePhotoMeta() {
    const np = state.notePhoto;
    const question = state.practicing ? getActiveQuestion() : null;
    if (!question || !state.auth.user || np.questionId !== question.id) return;
    const seq = np.seq;
    try {
      const res = await fetch(`/api/note-image?questionId=${encodeURIComponent(question.id)}&meta=1`, {
        headers: { Accept: "application/json" },
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = await readJsonSafe(res);
      if (seq !== np.seq || state.activeQuestionId !== question.id) return;
      if (!res.ok || !data || !data.ok) return;
      const exists = Boolean(data.exists);
      const updatedAt = typeof data.updatedAt === "string" ? data.updatedAt : "";
      const changed = exists !== np.imageExists || updatedAt !== np.imageUpdatedAt;
      const firstCheck = !np.metaReady;
      np.metaReady = true;
      np.imageExists = exists;
      np.imageUpdatedAt = updatedAt;
      if (changed && !firstCheck && exists) {
        showToast("Handwritten solution photo saved to this question.", 3600);
      }
      if (changed) renderNotePhoto();
    } catch (error) {
      /* Offline or temporary network error; the next poll retries. */
    }
  }

  function startNotePhotoTimer() {
    stopNotePhotoTimer();
    state.notePhoto.timer = window.setInterval(() => {
      const np = state.notePhoto;
      const question = state.practicing ? getActiveQuestion() : null;
      if (!question || !state.auth.user || np.questionId !== question.id) {
        stopNotePhotoTimer();
        return;
      }
      if (document.hidden) return;
      if (np.expiresAt && np.expiresAt <= Date.now()) {
        np.status = "loading";
        np.token = "";
        np.url = "";
        np.expiresAt = 0;
        renderNotePhoto();
        loadNotePhotoToken(question);
      }
      refreshNotePhotoMeta();
    }, 4500);
  }

  function renderNotePhoto() {
    const box = document.getElementById("notePhotoBox");
    if (!box) return;
    const np = state.notePhoto;
    const question = state.practicing ? getActiveQuestion() : null;
    if (!question) {
      box.innerHTML = "";
      return;
    }
    if (!state.auth.user) {
      box.innerHTML = '<p class="note-photo-hint">Sign in with Google to add a handwritten solution photo from your phone.</p>';
      return;
    }
    const previewHtml = np.imageExists
      ? `<figure class="note-photo-preview"><button type="button" class="note-photo-open" data-open-photo aria-label="Open handwritten solution photo for question ${esc(String(question.qNo))}" title="Click to open full photo"><img src="/api/note-image?questionId=${encodeURIComponent(np.questionId)}&v=${encodeURIComponent(np.imageUpdatedAt)}" alt="Handwritten solution for question ${esc(String(question.qNo))}"></button><figcaption><span>Saved to cloud · Click photo to open</span><button type="button" class="note-photo-delete" data-delete-photo>Delete photo</button></figcaption></figure>`
      : '<p class="note-photo-empty">No handwritten solution photo yet.</p>';
    let qrHtml = "";
    if (np.status === "ready" && np.url) {
      const svg = makeQrSvg(np.url);
      if (svg) {
        qrHtml = `<div class="note-qr">${svg}</div>
          <div class="note-qr-text"><strong>Scan to add photo</strong><span>Scan with your phone camera, then take a photo of your handwritten solution. It saves with this question.</span></div>`;
      } else {
        qrHtml = '<div class="note-qr-text">QR code could not be drawn in this browser.</div>';
      }
    } else if (np.status === "error") {
      qrHtml = `<div class="note-qr-text">${esc(np.error || "QR code is not available right now.")}</div>`;
    } else {
      qrHtml = '<div class="note-qr-text">Preparing QR code…</div>';
    }
    box.innerHTML = `<div class="note-photo-grid">
      <div class="note-photo-preview-slot">${previewHtml}</div>
      <div class="note-qr-row">${qrHtml}</div>
    </div>`;
  }

  function openNotePhotoViewer(src, alt) {
    if (!els.photoDialog || !els.photoDialogImg || !src) return;
    els.photoDialogImg.src = src;
    els.photoDialogImg.alt = alt || "Handwritten solution";
    if (typeof els.photoDialog.showModal === "function") {
      if (!els.photoDialog.open) els.photoDialog.showModal();
    } else {
      els.photoDialog.setAttribute("open", "");
    }
  }

  function closeNotePhotoViewer() {
    if (!els.photoDialog) return;
    if (els.photoDialog.open) {
      if (typeof els.photoDialog.close === "function") els.photoDialog.close();
      else els.photoDialog.removeAttribute("open");
    }
    if (els.photoDialogImg) els.photoDialogImg.removeAttribute("src");
  }

  async function deleteNotePhoto(question) {
    if (!question || !state.auth.user) return;
    if (!window.confirm("Delete the handwritten solution photo for this question?")) return;
    const np = state.notePhoto;
    const seq = np.seq;
    try {
      const res = await fetch(`/api/note-image?questionId=${encodeURIComponent(question.id)}`, {
        method: "DELETE",
        headers: { Accept: "application/json" },
        credentials: "same-origin",
      });
      const data = await readJsonSafe(res);
      if (seq !== np.seq || state.activeQuestionId !== question.id) return;
      if (!res.ok || !data || !data.ok) {
        showToast((data && data.message) || "Could not delete the photo. Try again.", 3600);
        return;
      }
      closeNotePhotoViewer();
      np.imageExists = false;
      np.imageUpdatedAt = "";
      renderNotePhoto();
      showToast("Handwritten solution photo deleted.", 3000);
    } catch (error) {
      if (seq !== np.seq || state.activeQuestionId !== question.id) return;
      showToast("Could not delete the photo. Check your internet connection.", 3600);
    }
  }

  function syncNotePhoto() {
    const np = state.notePhoto;
    const question = state.practicing ? getActiveQuestion() : null;
    const user = state.auth.user;
    const activeId = question ? question.id : "";
    const userId = user ? user.id : "";

    if (!question || !user) {
      stopNotePhotoTimer();
      if (np.questionId !== activeId || np.userId !== userId) resetNotePhoto(activeId, userId);
      renderNotePhoto();
      return;
    }

    if (np.questionId !== activeId || np.userId !== userId) {
      resetNotePhoto(activeId, userId);
    }

    if (np.status === "ready" && np.expiresAt && np.expiresAt <= Date.now()) {
      np.status = "loading";
      np.token = "";
      np.url = "";
      np.expiresAt = 0;
    }

    renderNotePhoto();

    if (np.status === "idle") {
      np.status = "loading";
      loadNotePhotoToken(question);
      refreshNotePhotoMeta();
      renderNotePhoto();
    }
    if (np.timer === null) startNotePhotoTimer();
  }

  // ── Chapter revision sheets (handwritten pages via phone QR) ───────────

  function chapterRevPages(chapterKey) {
    const pages = state.chapterRev.pages[chapterKey];
    return Array.isArray(pages) ? pages : [];
  }

  function findChapterByKey(key) {
    for (const subject of state.hierarchy) {
      for (const chapter of subject.chapters) {
        if (chapter.key === key) return chapter;
      }
    }
    return null;
  }

  function stopChapterRevTimer() {
    const qr = state.chapterRev.qr;
    if (qr.timer !== null) {
      window.clearInterval(qr.timer);
      qr.timer = null;
    }
  }

  function closeChapterRevQr() {
    stopChapterRevTimer();
    const qr = state.chapterRev.qr;
    qr.seq += 1;
    qr.chapterKey = "";
    qr.token = "";
    qr.url = "";
    qr.expiresAt = 0;
    qr.status = "idle";
    qr.error = "";
  }

  function resetChapterRev(userId) {
    closeChapterRevQr();
    const cr = state.chapterRev;
    cr.userId = userId || "";
    cr.loaded = false;
    cr.loading = false;
    cr.error = "";
    cr.pages = Object.create(null);
  }

  function renderHomeAfterChapterRev(force) {
    if (state.practicing) return;
    if (!force) {
      const active = document.activeElement;
      if (active && active.matches && active.matches("[data-home-search]")) return;
    }
    renderQuestion();
  }

  async function loadChapterRevPages(options = {}) {
    const cr = state.chapterRev;
    const user = state.auth.user;
    if (!user || cr.loading) return false;
    const userId = user.id;
    cr.loading = true;
    try {
      const res = await fetch("/api/revision-sheet?meta=1", {
        headers: { Accept: "application/json" },
        credentials: "same-origin",
        cache: "no-store",
      });
      const data = await readJsonSafe(res);
      if (!state.auth.user || state.auth.user.id !== userId) return false;
      if (!res.ok || !data || !data.ok) {
        cr.error = (data && data.message) || "";
        if (options.announce) showToast(cr.error || "Could not load revision sheets.", 3600);
        return false;
      }
      const before = JSON.stringify(cr.pages);
      const pages = Object.create(null);
      for (const item of Array.isArray(data.sheets) ? data.sheets : []) {
        if (!item || typeof item.chapterKey !== "string" || !Array.isArray(item.pages)) continue;
        pages[item.chapterKey] = item.pages
          .filter((page) => page && typeof page.pageId === "string" && page.pageId)
          .map((page) => ({
            pageId: page.pageId,
            byteSize: Number(page.byteSize || 0),
            updatedAt: String(page.updatedAt || ""),
            position: Number(page.position || 0),
          }));
      }
      cr.pages = pages;
      cr.loaded = true;
      cr.error = "";
      const changed = before !== JSON.stringify(pages);
      if (changed && options.rerender !== false) renderHomeAfterChapterRev(false);
      return changed;
    } catch (error) {
      return false;
    } finally {
      cr.loading = false;
    }
  }

  async function loadChapterRevToken(chapterKey) {
    const qr = state.chapterRev.qr;
    if (qr.chapterKey !== chapterKey) return;
    const seq = ++qr.seq;
    qr.status = "loading";
    qr.error = "";
    renderHomeAfterChapterRev(true);
    try {
      const res = await fetch("/api/note-upload-token", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ kind: "revision", chapterKey }),
      });
      const data = await readJsonSafe(res);
      if (seq !== qr.seq || qr.chapterKey !== chapterKey) return;
      if (!res.ok || !data || !data.ok || typeof data.url !== "string") {
        qr.status = "error";
        qr.error = (data && data.message) || "QR code is not available right now.";
        renderHomeAfterChapterRev(true);
        return;
      }
      qr.token = typeof data.token === "string" ? data.token : "";
      qr.url = data.url;
      qr.expiresAt = Date.parse(data.expiresAt || "") || 0;
      qr.status = "ready";
      qr.error = "";
      renderHomeAfterChapterRev(true);
      startChapterRevTimer();
    } catch (error) {
      if (seq !== qr.seq || qr.chapterKey !== chapterKey) return;
      qr.status = "error";
      qr.error = "Could not create the QR code. Check your internet connection.";
      renderHomeAfterChapterRev(true);
    }
  }

  function startChapterRevTimer() {
    stopChapterRevTimer();
    const qr = state.chapterRev.qr;
    qr.timer = window.setInterval(async () => {
      if (document.hidden || !qr.chapterKey) return;
      const chapterKey = qr.chapterKey;
      if (qr.expiresAt && qr.expiresAt <= Date.now()) {
        loadChapterRevToken(chapterKey);
        return;
      }
      if (!state.chapterRev.loaded) {
        await loadChapterRevPages({ rerender: true });
        return;
      }
      const before = chapterRevPages(chapterKey).length;
      const changed = await loadChapterRevPages({ rerender: false });
      if (qr.chapterKey !== chapterKey) return;
      if (changed) {
        const after = chapterRevPages(chapterKey).length;
        if (after > before) {
          const chapter = findChapterByKey(chapterKey);
          showToast(`Revision sheet page added${chapter ? ` for ${chapter.name}` : ""}.`, 3600);
        }
        renderHomeAfterChapterRev(true);
      }
    }, 4500);
  }

  function toggleChapterRevQr(chapterKey) {
    const cr = state.chapterRev;
    const qr = cr.qr;
    if (!state.auth.user) {
      showToast("Sign in with Google to add revision sheets from your phone.");
      return;
    }
    if (qr.chapterKey === chapterKey) {
      closeChapterRevQr();
      renderHomeAfterChapterRev(true);
      return;
    }
    stopChapterRevTimer();
    qr.seq += 1;
    qr.chapterKey = chapterKey;
    qr.token = "";
    qr.url = "";
    qr.expiresAt = 0;
    qr.status = "loading";
    qr.error = "";
    renderHomeAfterChapterRev(true);
    loadChapterRevToken(chapterKey);
  }

  async function deleteChapterRevPage(chapterKey, pageId) {
    const user = state.auth.user;
    if (!user || !chapterKey || !pageId) return;
    const chapter = findChapterByKey(chapterKey);
    const name = chapter ? chapter.name : "this chapter";
    if (!window.confirm(`Delete this revision sheet page from ${name}?`)) return;
    try {
      const res = await fetch(`/api/revision-sheet?chapterKey=${encodeURIComponent(chapterKey)}&pageId=${encodeURIComponent(pageId)}`, {
        method: "DELETE",
        headers: { Accept: "application/json" },
        credentials: "same-origin",
      });
      const data = await readJsonSafe(res);
      if (!res.ok || !data || !data.ok) {
        showToast((data && data.message) || "Could not delete the revision sheet page. Try again.", 3600);
        return;
      }
      const list = chapterRevPages(chapterKey).filter((page) => page.pageId !== pageId);
      if (list.length) state.chapterRev.pages[chapterKey] = list;
      else delete state.chapterRev.pages[chapterKey];
      renderHomeAfterChapterRev(true);
      showToast("Revision sheet page deleted.", 3000);
    } catch (error) {
      showToast("Could not delete the revision sheet page. Check your internet connection.", 3600);
    }
  }

  function syncChapterRevisionSheets() {
    const cr = state.chapterRev;
    const user = state.auth.user;
    const userId = user ? user.id : "";
    if (state.practicing && cr.qr.chapterKey) closeChapterRevQr();
    if (cr.userId !== userId) resetChapterRev(userId);
    if (!user) return;
    if (!cr.loaded && !cr.loading) loadChapterRevPages({ rerender: true });
  }

  function renderChapterRevision(chapter) {
    const qr = state.chapterRev.qr;
    if (!state.auth.user) {
      return `<div class="chap-rev chap-rev--guest" aria-label="${esc(chapter.name)} revision sheet">
        <div class="chap-rev-head">
          <div class="chap-rev-head-main">
            <span class="chap-rev-title">Revision Sheet</span>
            <span class="chap-rev-meta">Sign in with Google to add and view handwritten revision sheets.</span>
          </div>
        </div>
      </div>`;
    }
    const pages = chapterRevPages(chapter.key);
    const qrOpen = qr.chapterKey === chapter.key;
    const pageHtml = pages.length
      ? `<div class="chap-rev-pages">${pages.map((page, index) => {
        const src = `/api/revision-sheet?chapterKey=${encodeURIComponent(chapter.key)}&pageId=${encodeURIComponent(page.pageId)}&v=${encodeURIComponent(page.updatedAt)}`;
        return `<figure class="chap-rev-page">
          <button type="button" class="chap-rev-open" data-open-rev-sheet="${esc(src)}" title="Open page ${index + 1} full size" aria-label="Open ${esc(chapter.name)} revision sheet page ${index + 1} full size">
            <img src="${esc(src)}" alt="${esc(chapter.name)} revision sheet page ${index + 1}" loading="lazy">
          </button>
          <figcaption><span>Page ${index + 1}</span><button type="button" class="chap-rev-delete" data-delete-rev-sheet data-chapter-key="${esc(chapter.key)}" data-page-id="${esc(page.pageId)}">Delete</button></figcaption>
        </figure>`;
      }).join("")}</div>`
      : '<p class="chap-rev-empty">No revision sheet yet. Scan the QR code with your phone camera and take a photo of your handwritten 1–2 page sheet.</p>';
    const meta = pages.length
      ? `${pages.length} ${pages.length === 1 ? "page" : "pages"} saved · Click a page to revise`
      : "Handwritten 1–2 page sheet";
    let qrHtml = "";
    if (qrOpen) {
      if (qr.status === "ready" && qr.url) {
        const svg = makeQrSvg(qr.url);
        qrHtml = svg
          ? `<div class="chap-rev-qr-row">
              <div class="note-qr">${svg}</div>
              <div class="note-qr-text"><strong>Scan to add a page</strong><span>Scan with your phone camera, then take a photo of your handwritten revision sheet page. It saves to this chapter.</span></div>
            </div>`
          : '<p class="chap-rev-empty">QR code could not be drawn in this browser.</p>';
      } else if (qr.status === "error") {
        qrHtml = `<p class="chap-rev-empty chap-rev-error">${esc(qr.error || "QR code is not available right now.")}</p>`;
      } else {
        qrHtml = '<p class="chap-rev-empty">Preparing QR code…</p>';
      }
    }
    const qrLabel = qrOpen ? "Hide QR" : pages.length ? "Add page via QR" : "Add via phone QR";
    return `<div class="chap-rev${qrOpen ? " is-open" : ""}" aria-label="${esc(chapter.name)} revision sheet">
      <div class="chap-rev-head">
        <div class="chap-rev-head-main">
          <span class="chap-rev-title">Revision Sheet</span>
          <span class="chap-rev-meta">${esc(meta)}</span>
        </div>
        <button type="button" class="chap-rev-qr-btn" data-chap-rev-qr="${esc(chapter.key)}" aria-expanded="${qrOpen}">${qrLabel}</button>
      </div>
      ${pageHtml}
      ${qrHtml}
    </div>`;
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  let confettiFrame = 0;

  function launchOptionConfetti(button) {
    if (prefersReducedMotion() || !button) return;
    const rect = button.getBoundingClientRect();
    if (rect.width < 24 || rect.height < 12) return;

    const existing = document.getElementById("confettiCanvas");
    if (existing) existing.remove();
    if (confettiFrame) cancelAnimationFrame(confettiFrame);
    confettiFrame = 0;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const canvas = document.createElement("canvas");
    canvas.id = "confettiCanvas";
    canvas.className = "confetti-canvas";
    canvas.setAttribute("aria-hidden", "true");
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    canvas.style.width = `${vw}px`;
    canvas.style.height = `${vh}px`;
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      canvas.remove();
      return;
    }
    ctx.scale(dpr, dpr);

    const styles = getComputedStyle(document.documentElement);
    const cssColor = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
    const palette = [
      cssColor("--correct-text", "#4ADE80"),
      cssColor("--correct-border", "#2E8B57"),
      cssColor("--hard-text", "#FBBF24"),
      cssColor("--accent", "#3B82F6"),
      "#F0ABFC",
      cssColor("--text", "#E6E8EC"),
    ];

    const rand = (min, max) => min + Math.random() * (max - min);
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height * 0.4;
    const fan = Math.min(rect.width * 0.22, 90);
    const count = Math.max(56, Math.min(96, Math.round(rect.width / 8)));
    const pieces = [];
    for (let i = 0; i < count; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const angle = -Math.PI / 2 + side * rand(0.15, 1.05);
      const speed = rand(7, 16);
      const shapeRoll = Math.random();
      const shape = shapeRoll < 0.22 ? "circle" : shapeRoll < 0.6 ? "rect" : "ribbon";
      pieces.push({
        x: originX + side * rand(4, fan) + rand(-10, 10),
        y: originY + rand(-4, 4),
        vx: Math.cos(angle) * speed + side * rand(0.6, 2.2),
        vy: Math.sin(angle) * speed,
        w: shape === "circle" ? rand(4, 7) : rand(5, 9),
        h: shape === "ribbon" ? rand(11, 18) : rand(6, 11),
        color: palette[Math.floor(Math.random() * palette.length)],
        shape,
        rot: rand(0, Math.PI * 2),
        vrot: rand(-0.28, 0.28),
        tilt: rand(0, Math.PI * 2),
        vtilt: rand(0.08, 0.22),
        life: 0,
        ttl: rand(1050, 1700),
      });
    }

    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(40, now - last);
      last = now;
      const k = dt / 16.6667;
      ctx.clearRect(0, 0, vw, vh);
      let alive = 0;
      for (const piece of pieces) {
        piece.life += dt;
        if (piece.life >= piece.ttl) continue;
        alive += 1;
        piece.vy += 0.3 * k;
        piece.vx *= Math.pow(0.988, k);
        piece.vy *= Math.pow(0.992, k);
        piece.x += piece.vx * k;
        piece.y += piece.vy * k;
        piece.rot += piece.vrot * k;
        piece.tilt += piece.vtilt * k;
        const progress = piece.life / piece.ttl;
        const alpha = progress < 0.72 ? 1 : Math.max(0, 1 - (progress - 0.72) / 0.28);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(piece.x, piece.y);
        ctx.rotate(piece.rot);
        ctx.fillStyle = piece.color;
        if (piece.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, piece.w / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const flutter = Math.max(0.18, Math.abs(Math.cos(piece.tilt)));
          ctx.fillRect(-piece.w / 2, (-piece.h / 2) * flutter, piece.w, piece.h * flutter);
        }
        ctx.restore();
      }
      if (alive > 0) {
        confettiFrame = requestAnimationFrame(step);
      } else {
        confettiFrame = 0;
        canvas.remove();
      }
    };
    confettiFrame = requestAnimationFrame(step);
  }

  function celebrateCorrectOption(index) {
    const button = els.arenaInner.querySelector(`[data-option-index="${index}"]`);
    if (!button) return;
    button.classList.add("is-celebrating");
    window.setTimeout(() => button.classList.remove("is-celebrating"), 460);
    launchOptionConfetti(button);
  }

  function reactWrongOption(index, answerIndex) {
    const wrongButton = els.arenaInner.querySelector(`[data-option-index="${index}"]`);
    if (wrongButton) {
      wrongButton.classList.add("is-shaking");
      window.setTimeout(() => wrongButton.classList.remove("is-shaking"), 480);
    }
    const correctButton = els.arenaInner.querySelector(`[data-option-index="${answerIndex}"]`);
    if (correctButton) {
      correctButton.classList.add("is-revealing");
      window.setTimeout(() => correctButton.classList.remove("is-revealing"), 920);
    }
  }

  function selectOption(index) {
    const question = getActiveQuestion();
    if (!question || !Number.isInteger(index) || index < 0 || index > 3) return;
    const existing = state.progress[question.id];
    if (existing && (existing.status === "right" || existing.status === "wrong")) return;

    const record = ensureProgress(question.id);
    const isRight = index === question.answer;
    updateProgress(question.id, {
      status: isRight ? "right" : "wrong",
      selectedOption: index,
      attempts: record.attempts + 1,
      lastAttemptedAt: nowIso(),
    });
    renderAll();
    if (isRight) celebrateCorrectOption(index);
    else reactWrongOption(index, question.answer);
    announce(isRight
      ? `Correct. Option ${OPTION_KEYS[index]} is the answer.`
      : `Incorrect. You chose option ${OPTION_KEYS[index]}. The correct answer is option ${OPTION_KEYS[question.answer]}.`);
    const activeRev = activeRevision();
    if (activeRev && activeRev.queue.length > 0 && activeRev.queue.every((item) => isAttemptedOn(item.questionId, activeRev.dateKey))) {
      showToast("Revision session complete. All queued questions are done today.");
    }
  }

  function selectIfUnanswered(index) {
    if (currentQuestionAnswered()) return;
    selectOption(index);
  }

  function resetCurrent() {
    const question = getActiveQuestion();
    if (!question) return;
    ensureProgress(question.id);
    updateProgress(question.id, { status: "unsolved", selectedOption: null, timeSpentSec: 0 });
    state.noteOpen = false;
    if (!reconcileAfterFilterSensitiveEdit(question.id)) renderAll();
    announce(state.timedPractice
      ? `Question ${question.qNo} reset. The timer starts again.`
      : `Question ${question.qNo} reset.`);
  }

  function toggleTimedPractice() {
    state.timedPractice = !state.timedPractice;
    saveSettings();
    renderAll();
    if (state.timedPractice) {
      showToast("Timed practice on. The timer is visible.");
      announce("Timed practice on. The timer is visible.");
    } else {
      showToast("Timed practice off. The timer is hidden.");
      announce("Timed practice off. The timer is hidden.");
    }
  }

  // ── Full screen ────────────────────────────────────────────────────────

  function fullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function updateFullscreenUI() {
    const active = Boolean(fullscreenElement());
    const button = els.arenaInner.querySelector('[data-action="toggle-fullscreen"]');
    if (!button) return;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
    const label = button.querySelector("[data-fullscreen-label]");
    if (label) label.textContent = active ? "Exit Full Screen" : "Full Screen";
    const text = active ? "Exit full screen (F)" : "Full screen (F)";
    button.title = text;
    button.setAttribute("aria-label", text);
  }

  async function toggleFullscreen() {
    const root = document.documentElement;
    try {
      if (fullscreenElement()) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else if (root.requestFullscreen) {
        await root.requestFullscreen();
      } else if (root.webkitRequestFullscreen) {
        root.webkitRequestFullscreen();
      } else {
        showToast("Full screen is not available in this browser.", 4200);
      }
    } catch (error) {
      showToast("Full screen is not available right now.", 4200);
    }
  }

  // ── Stopwatch ──────────────────────────────────────────────────────────

  function timerShouldRun() {
    if (!state.timedPractice) return false;
    if (document.hidden) return false;
    if (document.querySelector("dialog[open]")) return false;
    if (mobileQuery.matches && state.drawer) return false;
    if (!getActiveQuestion()) return false;
    return !currentQuestionAnswered();
  }

  function onTick() {
    if (state.calc.active) tickCalc();
    if (!timerShouldRun()) return;
    const question = getActiveQuestion();
    if (!question) return;
    const record = state.progress[question.id];
    if (record && (record.status === "right" || record.status === "wrong")) return;

    const nextSeconds = (record ? record.timeSpentSec : 0) + 1;
    updateProgress(question.id, { timeSpentSec: nextSeconds }, { queueChange: false });

    const display = els.arenaInner.querySelector("[data-timer-display]");
    if (display) {
      display.textContent = formatTime(nextSeconds);
      const timer = display.closest(".timer");
      if (timer) timer.setAttribute("aria-label", `Time on this question: ${formatTime(nextSeconds)}`);
    }
  }

  // ── Cloud sheet library (D1-backed, shared across browsers) ────────────

  function loadSheetCode() {
    try {
      return sessionStorage.getItem(SHEET_CODE_SESSION_KEY) || "";
    } catch (error) {
      return "";
    }
  }

  function saveSheetCode(code) {
    sheetCode = typeof code === "string" ? code : "";
    try {
      if (sheetCode) sessionStorage.setItem(SHEET_CODE_SESSION_KEY, sheetCode);
      else sessionStorage.removeItem(SHEET_CODE_SESSION_KEY);
    } catch (error) {
      /* Session storage can be blocked; the code stays in memory for this tab. */
    }
  }

  function sheetCodeHeaders(extra) {
    const headers = Object.assign({ Accept: "application/json" }, extra || {});
    if (sheetCode) headers["X-Sheets-Code"] = sheetCode;
    return headers;
  }

  async function verifySheetCode(code) {
    if (!code) return { ok: false, message: "Enter the secret code." };
    let response;
    try {
      response = await fetch("/api/sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json", "X-Sheets-Code": code },
        body: JSON.stringify({ action: "verify" }),
      });
    } catch (error) {
      return { ok: false, network: true, message: "Could not reach the server to check the secret code." };
    }
    const data = await readJsonSafe(response);
    if (response.ok) return { ok: true };
    if (response.status === 401) {
      return { ok: false, invalid: true, message: (data && data.message) || "The secret code is not correct." };
    }
    if (isUnavailableResponse(response.status, data)) {
      return { ok: false, message: (data && data.message) || "Cloud sheet storage is not set up yet." };
    }
    return { ok: false, message: (data && data.message) || "The secret code could not be checked right now." };
  }

  let codeDialogResolve = null;
  let editDialogResolve = null;

  function showCodeError(message) {
    els.codeError.textContent = message || "";
    els.codeError.hidden = !message;
  }

  function closeCodeDialog(result) {
    const resolve = codeDialogResolve;
    codeDialogResolve = null;
    if (els.codeDialog.open) els.codeDialog.close();
    if (resolve) resolve(result);
  }

  function openCodeDialog(options = {}) {
    if (codeDialogResolve) closeCodeDialog(null);
    els.codeTitle.textContent = options.title || "Secret Code";
    els.codeText.textContent = options.text || "Enter the secret code to manage sheets.";
    els.codeSubmitBtn.textContent = options.submitLabel || "Unlock";
    els.codeSubmitBtn.disabled = false;
    els.codeInput.value = "";
    showCodeError("");
    return new Promise((resolve) => {
      codeDialogResolve = resolve;
      if (typeof els.codeDialog.showModal === "function") els.codeDialog.showModal();
      else els.codeDialog.setAttribute("open", "");
      window.setTimeout(() => els.codeInput.focus(), 0);
    });
  }

  async function requestSheetCode(options = {}) {
    if (sheetCode) {
      const cached = await verifySheetCode(sheetCode);
      if (cached.ok) return sheetCode;
      saveSheetCode("");
      if (cached.network) {
        showToast("Connect to the internet to check the secret code.", 4600);
        return null;
      }
    }
    const entered = await openCodeDialog(options);
    return typeof entered === "string" && entered ? entered : null;
  }

  function showEditError(message) {
    if (!els.editError) return;
    els.editError.textContent = message || "";
    els.editError.hidden = !message;
  }

  function closeEditDialog(result) {
    const resolve = editDialogResolve;
    editDialogResolve = null;
    if (els.editDialog && els.editDialog.open) els.editDialog.close();
    if (resolve) resolve(result);
  }

  function openEditDialog(initialText) {
    if (editDialogResolve) closeEditDialog(null);
    if (els.editTextarea) els.editTextarea.value = initialText || "";
    showEditError("");
    return new Promise((resolve) => {
      editDialogResolve = resolve;
      if (typeof els.editDialog.showModal === "function") els.editDialog.showModal();
      else els.editDialog.setAttribute("open", "");
      window.setTimeout(() => els.editTextarea && els.editTextarea.focus(), 0);
    });
  }

  async function handleEditSheetClick() {
    const sheet = getActiveSheet();
    if (!sheet) {
      showToast("Open a sheet first.");
      return;
    }
    const code = await requestSheetCode({
      title: "Secret Code",
      text: "Enter the secret code to edit this sheet.",
      submitLabel: "Unlock edit",
    });
    if (!code) return;

    const entered = await openEditDialog(JSON.stringify(sheet, null, 2));
    if (typeof entered !== "string") return;

    let parsed;
    try {
      parsed = JSON.parse(entered);
    } catch (error) {
      showToast("Edit failed: the text is not valid JSON.", 4800);
      return;
    }

    try {
      if (Array.isArray(parsed)) throw new Error("Sheet JSON must be a single sheet object, not a list.");
      const existingSheets = mergeSheets(getBaseSheets(), state.customSheets);
      const imported = validateImport(parsed, existingSheets);
      const nextCustom = state.customSheets.filter((item) => item.sheetId !== imported.sheetId).concat([imported]);
      if (!writeJSON(STORAGE.customSheets, nextCustom)) {
        throw new Error("Could not save the sheet in this browser. Storage may be full.");
      }

      state.customSheets = nextCustom;
      setSheets(mergeSheets(getBaseSheets(), state.customSheets));
      state.expanded.add(chapterKeyFor(imported.subject, imported.chapterId));
      state.practicing = true;
      state.activeSheetId = imported.sheetId;
      if (!imported.questions.some((q) => q.id === state.activeQuestionId)) {
        state.activeQuestionId = imported.questions[0].id;
      }
      state.topic = "All";
      state.status = "all";
      state.noteOpen = false;
      saveSettings();
      renderAll({ scrollTop: true });

      const baseMessage = `Updated “${imported.sheetName}” with ${imported.questions.length} questions.`;
      markSheetPending(imported.sheetId);
      showToast(`${baseMessage} Saving to cloud…`, 2600);
      announce(baseMessage);

      const cloudResult = await syncSheetsFromCloud({ pull: false, reason: "import" });
      const stillPending = loadPendingSheetIds().has(imported.sheetId);
      let message = baseMessage;
      if (!stillPending) {
        message += " Saved to cloud.";
      } else if (cloudResult.offline) {
        message += " Saved in this browser; it will upload when you are online.";
      } else if (cloudResult.unavailable) {
        message += " Saved in this browser; cloud sheet storage is not set up yet.";
      } else if (!cloudResult.retryable && cloudResult.message) {
        message += ` Saved in this browser; cloud save failed: ${cloudResult.message}`;
      } else {
        message += " Saved in this browser; cloud save is pending.";
      }
      showToast(message, stillPending ? 6200 : 4400);
      announce(message);
    } catch (error) {
      showToast(`Edit failed: ${error.message || "Invalid sheet JSON."}`, 5200);
    }
  }

  async function onCodeFormSubmit(event) {
    event.preventDefault();
    const code = els.codeInput.value.trim();
    if (!code) {
      showCodeError("Enter the secret code.");
      els.codeInput.focus();
      return;
    }
    els.codeSubmitBtn.disabled = true;
    els.codeSubmitBtn.textContent = "Checking…";
    const result = await verifySheetCode(code);
    if (!result.ok) {
      els.codeSubmitBtn.disabled = false;
      els.codeSubmitBtn.textContent = "Unlock";
      showCodeError(result.message);
      els.codeInput.select();
      return;
    }
    saveSheetCode(code);
    closeCodeDialog(code);
  }

  function loadPendingSheetIds() {
    const raw = readJSON(STORAGE.sheetsPending, []);
    const ids = new Set();
    if (Array.isArray(raw)) {
      for (const id of raw) {
        if (typeof id === "string" && id) ids.add(id);
      }
    }
    return ids;
  }

  function savePendingSheetIds(ids) {
    writeJSON(STORAGE.sheetsPending, Array.from(ids));
  }

  function markSheetPending(sheetId) {
    const ids = loadPendingSheetIds();
    ids.add(sheetId);
    savePendingSheetIds(ids);
  }

  function pendingSheetCount() {
    return loadPendingSheetIds().size;
  }

  function ensureValidSelection() {
    let changed = false;

    if (!state.practicing) {
      if (state.activeSheetId !== null || state.activeQuestionId !== null) {
        state.activeSheetId = null;
        state.activeQuestionId = null;
        changed = true;
      }
      if (state.topic !== "All" || state.status !== "all") {
        state.topic = "All";
        state.status = "all";
        changed = true;
      }
      if (state.noteOpen) {
        state.noteOpen = false;
        changed = true;
      }
      return changed;
    }

    const sheet = getActiveSheet();
    if (!sheet) {
      state.practicing = false;
      state.activeSheetId = null;
      state.activeQuestionId = null;
      state.topic = "All";
      state.status = "all";
      state.noteOpen = false;
      return true;
    }

    if (!state.activeQuestionId || !sheet.questions.some((question) => question.id === state.activeQuestionId)) {
      const target = firstQuestionToStart(sheet);
      state.activeQuestionId = target ? target.id : null;
      state.noteOpen = false;
      changed = true;
    }
    if (state.topic !== "All" && !getTopics(sheet).includes(state.topic)) {
      state.topic = "All";
      state.status = "all";
      changed = true;
    }
    return changed;
  }

  function applyCustomSheets(nextCustom) {
    const changed = JSON.stringify(nextCustom) !== JSON.stringify(state.customSheets);
    state.customSheets = nextCustom;
    if (changed) writeJSON(STORAGE.customSheets, nextCustom);
    setSheets(mergeSheets(getBaseSheets(), nextCustom));
    const selectionChanged = ensureValidSelection();
    if (changed || selectionChanged) {
      saveSettings();
      renderAll({ scrollTop: selectionChanged });
    }
    return changed || selectionChanged;
  }

  function scheduleSheetRetry() {
    if (state.sheetsSync.retryTimer !== null) return;
    if (!navigator.onLine || state.sheetsSync.available === false) return;
    const delay = state.sheetsSync.retryDelay;
    state.sheetsSync.retryDelay = Math.min(state.sheetsSync.retryDelay * 2, 300000);
    state.sheetsSync.retryTimer = window.setTimeout(() => {
      state.sheetsSync.retryTimer = null;
      if (!navigator.onLine || pendingSheetCount() === 0) return;
      syncSheetsFromCloud({ pull: false, reason: "retry" });
    }, delay);
  }

  async function doSheetSync(options = {}) {
    const pull = options.pull === true;
    if (!navigator.onLine) {
      if (state.sheetsSync.retryTimer !== null) {
        clearTimeout(state.sheetsSync.retryTimer);
        state.sheetsSync.retryTimer = null;
      }
      return {
        ok: false,
        offline: true,
        pulled: false,
        pushed: 0,
        pending: pendingSheetCount(),
        unavailable: false,
        retryable: true,
        message: "You are offline.",
      };
    }

    state.sheetsSync.syncing = true;
    if (state.sheetsSync.retryTimer !== null) {
      clearTimeout(state.sheetsSync.retryTimer);
      state.sheetsSync.retryTimer = null;
    }

    let pulled = false;
    let pushed = 0;
    let unavailable = false;
    let retryable = true;
    let errorMsg = "";

    try {
      if (pull) {
        let response = null;
        try {
          response = await fetch("/api/sheets", {
            method: "GET",
            headers: { Accept: "application/json" },
            cache: "no-store",
          });
        } catch (error) {
          errorMsg = "Could not reach cloud sheet storage.";
        }

        if (!errorMsg) {
          const data = await readJsonSafe(response);
          if (!response.ok) {
            if (isUnavailableResponse(response.status, data)) {
              unavailable = true;
              retryable = false;
              state.sheetsSync.available = false;
              errorMsg = (data && data.message) || "Cloud sheet storage is not set up.";
            } else {
              errorMsg = "Cloud sheet storage is unavailable right now.";
            }
          } else {
            const remoteSheets = [];
            for (const raw of data && Array.isArray(data.sheets) ? data.sheets : []) {
              try {
                remoteSheets.push(normalizeSheet(raw));
              } catch (error) {
                console.warn("Skipped an invalid cloud sheet:", error.message);
              }
            }

            const pending = loadPendingSheetIds();
            const localById = new Map(state.customSheets.map((sheet) => [sheet.sheetId, sheet]));
            const remoteIds = new Set();
            const next = [];

            for (const remoteSheet of remoteSheets) {
              remoteIds.add(remoteSheet.sheetId);
              if (pending.has(remoteSheet.sheetId) && localById.has(remoteSheet.sheetId)) {
                // A local import or replacement has not reached the server yet.
                next.push(localById.get(remoteSheet.sheetId));
              } else {
                next.push(remoteSheet);
                if (pending.has(remoteSheet.sheetId)) pending.delete(remoteSheet.sheetId);
              }
            }
            for (const localSheet of state.customSheets) {
              if (remoteIds.has(localSheet.sheetId)) continue;
              // Keep a local import that has not reached the server yet. Any other
              // local sheet was deleted from the cloud library, so drop the stale copy.
              if (pending.has(localSheet.sheetId)) next.push(localSheet);
            }
            savePendingSheetIds(pending);
            applyCustomSheets(next);
            pulled = true;
            state.sheetsSync.available = true;
          }
        }
      }

      if (!errorMsg && pendingSheetCount() > 0 && !sheetCode) {
        retryable = false;
        errorMsg = "Enter the secret code to save sheets to cloud.";
      }

      while (!errorMsg && pendingSheetCount() > 0) {
        const pending = loadPendingSheetIds();
        const sheetId = pending.values().next().value;
        const sheet = state.customSheets.find((item) => item.sheetId === sheetId);
        if (!sheet) {
          pending.delete(sheetId);
          savePendingSheetIds(pending);
          continue;
        }

        let response = null;
        try {
          response = await fetch("/api/sheets", {
            method: "POST",
            headers: sheetCodeHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({ sheet }),
          });
        } catch (error) {
          errorMsg = "Could not reach cloud sheet storage.";
          break;
        }

        const data = await readJsonSafe(response);
        if (!response.ok) {
          if (response.status === 401) {
            saveSheetCode("");
            retryable = false;
            errorMsg = (data && data.message) || "The secret code is not correct.";
          } else if (isUnavailableResponse(response.status, data)) {
            unavailable = true;
            retryable = false;
            state.sheetsSync.available = false;
            errorMsg = (data && data.message) || "Cloud sheet storage is not set up.";
          } else {
            retryable = !(response.status === 400 || response.status === 409 || response.status === 413);
            errorMsg = (data && data.message) || "Cloud sheet save failed.";
          }
          break;
        }

        const latest = loadPendingSheetIds();
        latest.delete(sheetId);
        savePendingSheetIds(latest);
        state.sheetsSync.available = true;
        pushed += 1;
      }
    } catch (error) {
      console.error("Sheet sync error:", error);
      errorMsg = "Cloud sheet storage hit an unexpected error.";
    } finally {
      state.sheetsSync.syncing = false;
    }

    const pendingLeft = pendingSheetCount();
    const ok = !errorMsg;
    if (ok) {
      state.sheetsSync.lastError = "";
    } else {
      state.sheetsSync.lastError = errorMsg;
    }

    if (pendingLeft === 0) {
      if (state.sheetsSync.retryTimer !== null) {
        clearTimeout(state.sheetsSync.retryTimer);
        state.sheetsSync.retryTimer = null;
      }
      state.sheetsSync.retryDelay = 15000;
    } else if (!ok && retryable && !unavailable) {
      scheduleSheetRetry();
    }

    return {
      ok,
      offline: false,
      pulled,
      pushed,
      pending: pendingLeft,
      unavailable,
      retryable,
      message: errorMsg,
    };
  }

  let sheetSyncPromise = null;

  function startSheetSync(options) {
    const run = doSheetSync(options)
      .catch((error) => {
        console.error("Sheet sync error:", error);
        return {
          ok: false,
          offline: false,
          pulled: false,
          pushed: 0,
          pending: pendingSheetCount(),
          unavailable: false,
          retryable: true,
          message: "Cloud sheet storage hit an unexpected error.",
        };
      })
      .finally(() => {
        if (sheetSyncPromise === run) sheetSyncPromise = null;
      });
    sheetSyncPromise = run;
    return run;
  }

  function syncSheetsFromCloud(options = {}) {
    if (sheetSyncPromise) {
      return sheetSyncPromise.then((result) => {
        if (options.pull === true || pendingSheetCount() > 0) {
          return startSheetSync(Object.assign({}, options, { reason: options.reason || "followup" }));
        }
        return result;
      });
    }
    return startSheetSync(options);
  }

  async function manualCloudSync() {
    if (!state.auth.user) {
      refreshSyncUI();
      if (state.auth.configured === false) {
        showToast("Google sign-in is not set up yet. Progress stays in this browser.", 4600);
      } else {
        showToast("Sign in with Google to save your progress to the database.", 4400);
        if (mobileQuery.matches) openDrawer("left");
      }
      return;
    }
    if (state.sync.syncing || state.sheetsSync.syncing || sheetSyncPromise) {
      showToast("Sync is already running.");
      return;
    }

    await syncNow({ pull: true, reason: "manual" });
    const result = await syncSheetsFromCloud({ pull: true, reason: "manual" });
    if (result.offline) return;

    if (result.unavailable) {
      showToast("Progress synced. Sheet cloud storage is not set up yet. Run schema.sql.", 5200);
    } else if (!result.ok) {
      showToast(`Progress synced, but sheets could not be saved to cloud. ${result.message || "They stay on this device."}`, 5600);
    } else if (result.pushed > 0) {
      const count = result.pushed;
      showToast(`Cloud sync complete. ${count} ${count === 1 ? "sheet" : "sheets"} saved to cloud.`, 4200);
    } else if (result.pending > 0) {
      showToast("Cloud sync incomplete. Imported sheets are still pending.", 4600);
    }
  }

  async function deleteSheetFromCloud(sheetId) {
    const sheet = state.customSheets.find((item) => item.sheetId === sheetId);
    if (!sheet) {
      showToast("That sheet is not stored in the cloud library.", 4200);
      return;
    }
    if (!navigator.onLine) {
      showToast("Connect to the internet to delete a cloud sheet.", 4600);
      return;
    }

    const code = await requestSheetCode({
      title: "Secret Code",
      text: `Enter the secret code to delete “${sheet.sheetName}”.`,
      submitLabel: "Unlock delete",
    });
    if (!code) return;

    let confirmed = false;
    try {
      confirmed = window.confirm(`Delete “${sheet.sheetName}” from the cloud library? This removes it for every visitor.`);
    } catch (error) {
      confirmed = false;
    }
    if (!confirmed) return;

    let response;
    try {
      response = await fetch(`/api/sheets?sheetId=${encodeURIComponent(sheetId)}`, {
        method: "DELETE",
        headers: sheetCodeHeaders(),
      });
    } catch (error) {
      showToast("Could not reach cloud sheet storage. Try again.", 4600);
      return;
    }

    const data = await readJsonSafe(response);
    if (response.status === 401) {
      saveSheetCode("");
      showToast("The secret code is not correct. Try again.", 4600);
      return;
    }
    if (!response.ok && response.status !== 404) {
      showToast((data && data.message) || "Could not delete the sheet from cloud.", 5200);
      return;
    }

    const pending = loadPendingSheetIds();
    pending.delete(sheetId);
    savePendingSheetIds(pending);
    applyCustomSheets(state.customSheets.filter((item) => item.sheetId !== sheetId));
    const message = response.status === 404
      ? `“${sheet.sheetName}” was already removed from cloud.`
      : `Deleted “${sheet.sheetName}” from cloud.`;
    showToast(message, 4400);
    announce(message);
  }

  // ── Import sheet JSON / export progress JSON ───────────────────────────

  async function handleImportClick() {
    const code = await requestSheetCode({
      title: "Secret Code",
      text: "Enter the secret code to import sheet JSON.",
      submitLabel: "Unlock import",
    });
    if (!code) return;
    els.importFile.value = "";
    els.importFile.click();
  }

  async function onImportFileSelected(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = "";
    if (!file) return;

    if (file.size > MAX_IMPORT_BYTES) {
      showToast("That file is larger than 2 MB. Import a smaller Sheet JSON.", 4600);
      return;
    }

    let text;
    try {
      text = await file.text();
    } catch (error) {
      showToast("Could not read that file. Try again.", 4600);
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      showToast("Import failed: the file is not valid JSON.", 4600);
      return;
    }

    try {
      if (Array.isArray(parsed)) throw new Error("Sheet JSON must be a single sheet object, not a list.");
      const imported = validateImport(parsed, mergeSheets(getBaseSheets(), state.customSheets));
      const existing = getSheet(imported.sheetId);
      const nextCustom = state.customSheets.filter((sheet) => sheet.sheetId !== imported.sheetId).concat([imported]);
      if (!writeJSON(STORAGE.customSheets, nextCustom)) {
        throw new Error("Could not save the sheet in this browser. Storage may be full.");
      }

      state.customSheets = nextCustom;
      setSheets(mergeSheets(getBaseSheets(), state.customSheets));
      state.expanded.add(chapterKeyFor(imported.subject, imported.chapterId));
      state.practicing = true;
      state.activeSheetId = imported.sheetId;
      state.activeQuestionId = imported.questions[0].id;
      state.topic = "All";
      state.status = "all";
      state.noteOpen = false;
      saveSettings();
      renderAll({ scrollTop: true });
      closeDrawers({ restoreFocus: false });

      const baseMessage = existing
        ? `Replaced “${imported.sheetName}” with ${imported.questions.length} questions.`
        : `Imported “${imported.sheetName}” with ${imported.questions.length} questions.`;
      markSheetPending(imported.sheetId);
      showToast(`${baseMessage} Saving to cloud…`, 2600);
      announce(baseMessage);

      const cloudResult = await syncSheetsFromCloud({ pull: false, reason: "import" });
      const stillPending = loadPendingSheetIds().has(imported.sheetId);
      let message = baseMessage;
      if (!stillPending) {
        message += " Saved to cloud.";
      } else if (cloudResult.offline) {
        message += " Saved in this browser; it will upload when you are online.";
      } else if (cloudResult.unavailable) {
        message += " Saved in this browser; cloud sheet storage is not set up yet.";
      } else if (!cloudResult.retryable && cloudResult.message) {
        message += ` Saved in this browser; cloud save failed: ${cloudResult.message}`;
      } else {
        message += " Saved in this browser; cloud save is pending.";
      }
      showToast(message, stillPending ? 6200 : 4400);
      announce(message);
    } catch (error) {
      showToast(`Import failed: ${error.message || "Invalid sheet JSON."}`, 5200);
    }
  }

  function exportProgress() {
    try {
      const blob = new Blob([`${JSON.stringify(state.progress, null, 2)}\n`], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const stamp = new Date().toISOString().slice(0, 10);
      anchor.href = url;
      anchor.download = `ssc-maths-progress-${stamp}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("Progress exported as JSON.");
    } catch (error) {
      showToast("Could not export progress in this browser.", 4600);
    }
  }

  // ── Rendering: left sidebar ────────────────────────────────────────────

  function renderSidebarTree(hierarchy, activeId, counter) {
    const html = [];
    for (const subject of hierarchy) {
      html.push('<div class="subject-block">');
      html.push(`<div class="subject-label">${esc(subject.name)}</div>`);
      for (const chapter of subject.chapters) {
        const panelId = `chapter-panel-${counter.value}`;
        const expanded = state.expanded.has(chapter.key);
        html.push(`<button type="button" class="chapter-toggle" data-chapter-toggle="${esc(chapter.key)}" aria-expanded="${expanded}" aria-controls="${panelId}">`);
        html.push('<svg class="chapter-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>');
        html.push(`<span class="chapter-name">${esc(chapter.name)}</span>`);
        html.push(`<span class="chapter-count" title="${chapter.sheets.length} ${chapter.sheets.length === 1 ? "sheet" : "sheets"}">${chapter.sheets.length}</span>`);
        html.push('</button>');
        html.push(`<div class="sheet-list" id="${panelId}"${expanded ? "" : " hidden"}>`);
        for (const sheet of chapter.sheets) {
          const stats = computeStats(sheet.questions);
          const active = sheet.sheetId === activeId;
          const complete = stats.total > 0 && stats.answered === stats.total;
          html.push('<div class="sheet-row">');
          html.push(`<button type="button" class="sheet-item${active ? " is-active" : ""}" data-sheet-id="${esc(sheet.sheetId)}"${active ? ' aria-current="true"' : ""} title="${esc(sheet.sheetName)}">`);
          html.push(`<span class="sheet-name">${esc(sheet.sheetName)}</span>`);
          if (isPyqSheet(sheet)) html.push('<span class="pyq-badge" title="Previous Year Questions">PYQ</span>');
          html.push(`<span class="sheet-badge${complete ? " is-complete" : ""}" title="${stats.answered} of ${stats.total} answered">${stats.answered}/${stats.total}</span>`);
          html.push('</button>');
          html.push(`<button type="button" class="sheet-delete" data-delete-sheet="${esc(sheet.sheetId)}" aria-label="Delete ${esc(sheet.sheetName)}" title="Delete sheet (secret code required)">`);
          html.push('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M7 7l1 12a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1l1-12M10 11v6M14 11v6"/></svg>');
          html.push('</button>');
          html.push('</div>');
        }
        html.push('</div>');
        counter.value += 1;
      }
      html.push('</div>');
    }
    return html.join("");
  }

  function sheetViewCounts() {
    const pyq = state.sheets.filter(isPyqSheet).length;
    return { sheets: state.sheets.length - pyq, pyq };
  }

  function renderViewToggle(scope, counts) {
    const view = state.sheetView === "pyq" ? "pyq" : "sheets";
    const option = (key, label) => {
      const active = view === key;
      return `<button type="button" class="view-toggle-btn${active ? " is-active" : ""}" role="tab" aria-selected="${active}" data-view-toggle="${key}" data-view-scope="${scope}">` +
        `<span class="view-toggle-label">${label}</span>` +
        `<span class="view-toggle-count">${counts[key]}</span>` +
        "</button>";
    };
    return `<div class="view-toggle" role="tablist" aria-label="Choose Sheets or PYQ">${option("sheets", "Sheets")}${option("pyq", "PYQ")}</div>`;
  }

  function setSheetView(view) {
    const next = view === "pyq" ? "pyq" : "sheets";
    if (state.sheetView === next) return;
    state.sheetView = next;
    saveSettings();
    renderAll({ scrollTop: !state.practicing });
    announce(next === "pyq" ? "Showing PYQ sheets." : "Showing practice sheets.");
  }

  function renderSidebar() {
    const activeId = state.activeSheetId;
    if (state.sheets.length === 0) {
      els.chapterList.innerHTML = '<p class="side-empty">No sheets found. Import a Sheet JSON file below.</p>';
    } else {
      const split = splitHierarchy(state.sheets);
      const view = state.sheetView === "pyq" ? "pyq" : "sheets";
      const html = [renderViewToggle("sidebar", sheetViewCounts())];
      const counter = { value: 0 };
      if (view === "pyq") {
        if (split.pyq.length > 0) html.push(renderSidebarTree(split.pyq, activeId, counter));
        else html.push('<p class="side-empty">No PYQ sheets yet. Import a sheet with "sheetType": "pyq".</p>');
      } else {
        if (split.regular.length > 0) html.push(renderSidebarTree(split.regular, activeId, counter));
        else html.push('<p class="side-empty">No practice sheets yet. Import a Sheet JSON file below.</p>');
      }
      els.chapterList.innerHTML = html.join("");
    }
    renderStatusTabs();
  }

  function renderStatusTabs() {
    const sheet = getActiveSheet();
    const counts = getStatusCounts(sheet);
    els.statusTabs.innerHTML = STATUS_TABS.map((tab) => {
      const active = tab.key === state.status;
      return `<button type="button" class="status-tab${active ? " is-active" : ""}" role="tab" aria-selected="${active}" data-status="${tab.key}" title="${tab.label}: ${counts[tab.key]}">` +
        `<span class="status-name"><span class="status-dot status-dot--${tab.dot}" aria-hidden="true"></span>${tab.label}</span>` +
        `<span class="status-count">${counts[tab.key]}</span>` +
        "</button>";
    }).join("");
  }

  // ── Rendering: breadcrumb, mobile bar, progress ────────────────────────

  function renderBreadcrumb() {
    const sheet = getActiveSheet();
    if (state.calc.active) {
      els.breadcrumb.innerHTML = '<span class="breadcrumb-seg breadcrumb-seg--current">Calculation Practice</span>';
      return;
    }
    if (!state.practicing || !sheet) {
      els.breadcrumb.innerHTML = '<span class="breadcrumb-seg breadcrumb-seg--current">Practice Home</span>';
      return;
    }
    const question = getActiveQuestion();
    const separator = '<svg class="breadcrumb-sep" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
    const parts = [];
    if (isPyqSheet(sheet)) parts.push('<span class="breadcrumb-seg breadcrumb-seg--pyq">PYQ</span>', separator);
    parts.push(
      `<span class="breadcrumb-seg" title="${esc(sheet.chapterName)}">${esc(sheet.chapterName)}</span>`,
      separator,
      `<span class="breadcrumb-seg" title="${esc(sheet.sheetName)}">${esc(sheet.sheetName)}</span>`,
    );
    if (question) {
      parts.push(separator, `<span class="breadcrumb-seg breadcrumb-seg--current">Q${question.qNo}</span>`);
    }
    els.breadcrumb.innerHTML = parts.join("");
  }

  function renderMobileBar() {
    const sheet = getActiveSheet();
    if (!sheet) {
      els.mobileChapter.textContent = "SSC Maths";
      els.mobileSheet.textContent = "Sheet Practice";
      els.mobileProgress.textContent = "0/0";
      return;
    }
    const stats = computeStats(sheet.questions);
    const question = getActiveQuestion();
    const shortName = shortSheetName(sheet.sheetName);
    els.mobileChapter.textContent = sheet.chapterName;
    els.mobileSheet.textContent = question ? `${shortName} · Q${question.qNo} of ${sheet.questions.length}` : shortName;
    els.mobileProgress.textContent = `${stats.answered}/${stats.total}`;
  }

  function renderTopProgress() {
    if (state.calc.active) {
      const calc = state.calc;
      const total = Math.max(1, calc.durationMin * 60000);
      const remaining = calc.finished ? 0 : Math.max(0, calc.endsAt - Date.now());
      const value = calc.finished ? 100 : Math.max(0, Math.min(100, Math.round(((total - remaining) / total) * 100)));
      els.topProgressFill.style.width = `${value}%`;
      els.topProgress.setAttribute("aria-valuenow", String(value));
      els.topProgress.setAttribute("aria-valuetext", calc.finished ? "Drill complete" : `Time left ${formatTime(Math.ceil(remaining / 1000))}`);
      return;
    }
    const sheet = getActiveSheet();
    const stats = sheet ? computeStats(sheet.questions) : null;
    const value = stats ? stats.completion : 0;
    els.topProgressFill.style.width = `${value}%`;
    els.topProgress.setAttribute("aria-valuenow", String(value));
    els.topProgress.setAttribute("aria-valuetext", stats ? `${stats.answered} of ${stats.total} answered` : "No sheet selected");
  }

  // ── Rendering: right sidebar ───────────────────────────────────────────

  function renderProgressCard() {
    const sheet = getActiveSheet();
    if (!sheet) {
      els.rightSheetName.textContent = "";
      els.progressCard.innerHTML = "";
      return;
    }
    els.rightSheetName.textContent = sheet.sheetName;
    const stats = computeStats(sheet.questions);
    els.progressCard.innerHTML = `
      <div class="progress-top">
        <div class="progress-big" role="img" aria-label="${stats.answered} of ${stats.total} answered">
          <span class="progress-big-num">${stats.answered}</span>
          <span class="progress-big-den">/ ${stats.total}</span>
        </div>
        <div class="progress-caption">
          <span class="progress-caption-label">answered</span>
          <span class="progress-caption-pct">${stats.completion}%</span>
        </div>
      </div>
      <div class="accuracy-row">
        <span class="accuracy-label">Accuracy</span>
        <span class="accuracy-value">${stats.accuracy}%</span>
      </div>
      <div class="accuracy-bar" aria-hidden="true"><div class="accuracy-fill" style="width:${stats.accuracy}%"></div></div>
      <div class="breakdown">
        <div class="stat"><span class="stat-label">Right</span><span class="stat-value stat-value--right">${stats.right}</span></div>
        <div class="stat"><span class="stat-label">Wrong</span><span class="stat-value stat-value--wrong">${stats.wrong}</span></div>
        <div class="stat"><span class="stat-label">Hard</span><span class="stat-value stat-value--hard">${stats.hard}</span></div>
        <div class="stat"><span class="stat-label">Avg Time/Q</span><span class="stat-value">${formatTime(stats.avgTime)}</span></div>
      </div>`;
  }

  function renderPalette() {
    const sheet = getActiveSheet();
    if (!sheet) {
      els.paletteGrid.innerHTML = "";
      els.paletteMeta.textContent = "";
      return;
    }

    const filteredActive = state.topic !== "All" || state.status !== "all";
    const list = getFilteredWithPinned();
    els.paletteMeta.textContent = filteredActive ? `${list.length} shown` : `${sheet.questions.length} questions`;

    els.paletteGrid.innerHTML = list.map((question) => {
      const record = state.progress[question.id];
      const status = record ? record.status : "unsolved";
      const isCurrent = question.id === state.activeQuestionId;
      const classes = ["palette-cell", `is-${status}`];
      if (record && record.isHard) classes.push("is-hard");
      if (isCurrent) classes.push("is-current");

      const labels = [`Question ${question.qNo}`, status === "right" ? "Right" : status === "wrong" ? "Wrong" : "Unsolved"];
      if (question.year) labels.push(/^\d{4}$/.test(question.year) ? `Year ${question.year}` : question.year);
      if (record && record.isHard) labels.push("Hard");
      if (isCurrent) labels.push("Current");
      return `<button type="button" class="${classes.join(" ")}" data-question-id="${esc(question.id)}"${isCurrent ? ' aria-current="true"' : ""} aria-label="${esc(labels.join(", "))}" title="${esc(labels.slice(0, -1).join(" · ") || labels[0])}">${question.qNo}</button>`;
    }).join("");
  }

  function renderRight() {
    renderProgressCard();
    renderPalette();
  }

  // ── Rendering: question arena ──────────────────────────────────────────

  function renderHomeChapterSection(chapter) {
    const revHtml = renderChapterRevision(chapter);
    let chapterQuestions = 0;
    let chapterAnswered = 0;
    let chapterRight = 0;
    let chapterWrong = 0;
    let chapterHard = 0;
    const sheetHtml = chapter.sheets.map((sheet) => {
      const stats = computeStats(sheet.questions);
      chapterQuestions += stats.total;
      chapterAnswered += stats.answered;
      chapterRight += stats.right;
      chapterWrong += stats.wrong;
      chapterHard += stats.hard;
      const complete = stats.total > 0 && stats.answered === stats.total;
      const started = stats.answered > 0;
      const label = complete ? "Review" : started ? "Continue" : "Start";
      const left = stats.total - stats.answered;
      const years = isPyqSheet(sheet) ? getSheetYears(sheet) : "";
      const yearMeta = years ? ` · PYQ ${esc(years)}` : "";
      return `<button type="button" class="home-sheet${complete ? " is-complete" : ""}${isPyqSheet(sheet) ? " is-pyq" : ""}" data-home-sheet="${esc(sheet.sheetId)}" title="${esc(`${label} ${sheet.sheetName}`)}">
        <span class="home-sheet-main">
          <span class="home-sheet-name">${isPyqSheet(sheet) ? '<span class="pyq-badge">PYQ</span> ' : ""}${esc(sheet.sheetName)}</span>
          <span class="home-sheet-meta">${stats.answered} of ${stats.total} answered · ${left} left · ${stats.completion}%${yearMeta}</span>
          <span class="home-sheet-bar" aria-hidden="true"><span class="home-sheet-fill" style="width:${stats.completion}%"></span></span>
        </span>
        <span class="home-sheet-action">${label}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></span>
      </button>`;
    }).join("");
    const chapterLeft = chapterQuestions - chapterAnswered;
    const chapterPct = chapterQuestions ? Math.round((chapterAnswered / chapterQuestions) * 100) : 0;
    const chapterAccuracy = chapterAnswered ? Math.round((chapterRight / chapterAnswered) * 100) : 0;
    return `<section class="home-chapter" aria-label="${esc(chapter.name)}">
      <div class="home-chapter-head">
        <h2 class="home-chapter-name">${esc(chapter.name)}</h2>
        <span class="home-chapter-meta">${chapter.sheets.length} ${chapter.sheets.length === 1 ? "sheet" : "sheets"} · ${chapterQuestions} ${chapterQuestions === 1 ? "question" : "questions"} · ${chapterAnswered} answered · ${chapterLeft} left</span>
      </div>
      <div class="home-chapter-progress">
        <div class="home-chapter-bar" role="progressbar" aria-label="${esc(chapter.name)} completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${chapterPct}" aria-valuetext="${chapterAnswered} of ${chapterQuestions} answered">
          <div class="home-chapter-fill" style="width:${chapterPct}%"></div>
        </div>
        <span class="home-chapter-pct">${chapterPct}% complete</span>
      </div>
      <div class="home-chapter-stats">
        <span class="home-chapter-stat"><strong>${chapterQuestions}</strong> total</span>
        <span class="home-chapter-stat"><strong>${chapterAnswered}</strong> answered</span>
        <span class="home-chapter-stat"><strong>${chapterLeft}</strong> left</span>
        <span class="home-chapter-stat home-chapter-stat--right"><strong>${chapterRight}</strong> right</span>
        <span class="home-chapter-stat home-chapter-stat--wrong"><strong>${chapterWrong}</strong> wrong</span>
        <span class="home-chapter-stat home-chapter-stat--hard"><strong>${chapterHard}</strong> hard</span>
        <span class="home-chapter-stat"><strong>${chapterAccuracy}%</strong> accuracy</span>
      </div>
      ${revHtml}
      <div class="home-sheet-grid">${sheetHtml}</div>
    </section>`;
  }

  function renderHomeHierarchy(hierarchy) {
    return hierarchy.map((subject) => `<div class="home-subject">
      <div class="home-subject-label">${esc(subject.name)}</div>
      ${subject.chapters.map(renderHomeChapterSection).join("")}
    </div>`).join("");
  }

  // ── Daily revision plan ────────────────────────────────────────────────

  function localDateKey(value) {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function dateLabelFor(date) {
    return `${date.getDate()} ${REVISION_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  }

  function normalizeChapterText(chapter) {
    return `${chapter.name || ""} ${chapter.id || ""}`
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[-_/]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function isAttemptedOn(questionId, dateKey) {
    const record = state.progress[questionId];
    if (!record || (record.status !== "right" && record.status !== "wrong")) return false;
    return Boolean(record.lastAttemptedAt) && localDateKey(record.lastAttemptedAt) === dateKey;
  }

  function loadRevisionHistory() {
    const raw = readJSON(STORAGE.revisionHistory, {});
    const history = Object.create(null);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return history;
    const cutoff = Date.now() - 180 * 24 * 60 * 60 * 1000;
    for (const [id, value] of Object.entries(raw)) {
      const time = typeof value === "number" ? value : Date.parse(value);
      if (Number.isFinite(time) && time > cutoff) history[id] = time;
    }
    return history;
  }

  function saveRevisionHistory() {
    writeJSON(STORAGE.revisionHistory, state.revisionHistory);
  }

  function loadRevisionPending() {
    const raw = readJSON(STORAGE.revisionPending, {});
    const pending = Object.create(null);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return pending;
    for (const [id, value] of Object.entries(raw)) {
      const time = typeof value === "number" ? value : Date.parse(value);
      if (Number.isFinite(time) && time > 0) pending[id] = time;
    }
    return pending;
  }

  function saveRevisionPending() {
    writeJSON(STORAGE.revisionPending, state.revisionPending);
  }

  async function flushRevisionHistory() {
    if (!state.auth.user || !navigator.onLine) return;
    if (state.revisionSyncing) return;
    const ids = Object.keys(state.revisionPending);
    if (ids.length === 0) return;
    state.revisionSyncing = true;
    try {
      for (let offset = 0; offset < ids.length; offset += 200) {
        const chunk = ids.slice(offset, offset + 200);
        const items = chunk.map((questionId) => ({
          questionId,
          servedAt: new Date(state.revisionPending[questionId]).toISOString(),
        }));
        const response = await fetch("/api/revision-history", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ items }),
        });
        if (!response.ok) break;
        for (const item of items) {
          if (state.revisionPending[item.questionId] === Date.parse(item.servedAt)) {
            delete state.revisionPending[item.questionId];
          }
        }
        saveRevisionPending();
      }
    } catch (error) {
      /* Keep pending entries; they retry on the next sync or online event. */
    } finally {
      state.revisionSyncing = false;
    }
  }

  function mergeRemoteRevisionHistory(remoteItems) {
    let merged = false;
    let queued = false;
    const remoteMap = new Map();
    for (const raw of remoteItems) {
      if (!raw || typeof raw !== "object" || typeof raw.questionId !== "string") continue;
      const servedAt = typeof raw.servedAt === "number" ? raw.servedAt : Date.parse(raw.servedAt);
      if (!Number.isFinite(servedAt) || servedAt <= 0) continue;
      remoteMap.set(raw.questionId, servedAt);
      const local = state.revisionHistory[raw.questionId] || 0;
      if (servedAt > local) {
        state.revisionHistory[raw.questionId] = servedAt;
        merged = true;
      }
    }
    for (const [questionId, localTime] of Object.entries(state.revisionHistory)) {
      const remoteTime = remoteMap.get(questionId) || 0;
      const pendingTime = state.revisionPending[questionId] || 0;
      if (localTime > remoteTime && localTime > pendingTime) {
        state.revisionPending[questionId] = localTime;
        queued = true;
      }
    }
    if (merged) saveRevisionHistory();
    if (queued) saveRevisionPending();
    return { merged, queued };
  }

  async function pullRevisionHistory() {
    if (!state.auth.user || !navigator.onLine) return;
    if (state.revisionPulling) return;
    state.revisionPulling = true;
    try {
      const response = await fetch("/api/revision-history", {
        method: "GET",
        headers: { Accept: "application/json" },
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!response.ok) return;
      const data = await readJsonSafe(response);
      if (!data || !Array.isArray(data.history)) return;
      mergeRemoteRevisionHistory(data.history);
      await flushRevisionHistory();
    } catch (error) {
      /* Offline or server unavailable; local rotation still works. */
    } finally {
      state.revisionPulling = false;
    }
  }

  function markRevisionServed(queue) {
    if (!queue || queue.length === 0) return;
    const now = Date.now();
    for (const item of queue) {
      state.revisionHistory[item.questionId] = now;
      state.revisionPending[item.questionId] = now;
    }
    saveRevisionHistory();
    saveRevisionPending();
    flushRevisionHistory();
  }

  function revisionPlanForDay(dayIndex) {
    return REVISION_PLAN.find((entry) => entry.day === dayIndex) || REVISION_PLAN[0];
  }

  function buildRevisionDay(entry, todayKey) {
    const baseTarget = entry.tasks.length >= 3 ? 15 : entry.tasks.length === 2 ? 20 : 25;
    const allChapters = [];
    for (const subject of state.hierarchy) {
      for (const chapter of subject.chapters) allChapters.push(chapter);
    }
    const usedChapters = new Set();

    const tasks = entry.tasks.map((task) => {
      const matched = [];
      for (const chapter of allChapters) {
        if (usedChapters.has(chapter.key)) continue;
        if (!task.test(normalizeChapterText(chapter))) continue;
        usedChapters.add(chapter.key);
        matched.push(chapter);
      }
      let total = 0;
      let done = 0;
      let hard = 0;
      let pyq = 0;
      let bestSheet = "";
      let bestPending = -1;
      for (const chapter of matched) {
        for (const sheet of chapter.sheets) {
          let sheetPending = 0;
          for (const question of sheet.questions) {
            total += 1;
            if (isAttemptedOn(question.id, todayKey)) {
              done += 1;
            } else {
              sheetPending += 1;
            }
            const record = state.progress[question.id];
            if (record && record.isHard) hard += 1;
          }
          if (isPyqSheet(sheet)) pyq += sheet.questions.length;
          if (sheetPending > bestPending) {
            bestPending = sheetPending;
            bestSheet = sheet.sheetId;
          }
        }
      }
      return {
        key: task.key,
        label: task.label,
        total,
        done,
        hard,
        pyq,
        target: total > 0 ? Math.min(baseTarget, total) : 0,
        sheetId: bestSheet,
        sheets: matched.flatMap((chapter) => chapter.sheets),
      };
    });

    let hardTotal = 0;
    let hardDone = 0;
    const hardDue = [];
    for (const sheet of state.sheets) {
      for (const question of sheet.questions) {
        const record = state.progress[question.id];
        if (!record || !record.isHard) continue;
        hardTotal += 1;
        if (isAttemptedOn(question.id, todayKey)) {
          hardDone += 1;
          continue;
        }
        hardDue.push({
          id: question.id,
          qNo: question.qNo,
          sheetId: sheet.sheetId,
          sheetName: sheet.sheetName,
          chapterName: sheet.chapterName,
          status: record.status,
        });
      }
    }
    hardDue.sort((a, b) => (a.status === "wrong" ? 0 : 1) - (b.status === "wrong" ? 0 : 1) || a.qNo - b.qNo);
    const hardTarget = Math.min(HARD_REVISION_TARGET, hardTotal);
    const totalTarget = tasks.reduce((sum, task) => sum + task.target, 0) + hardTarget;
    const totalDone = tasks.reduce((sum, task) => sum + Math.min(task.done, task.target), 0)
      + Math.min(hardDone, hardTarget);

    return {
      entry,
      tasks,
      hardTotal,
      hardDone,
      hardTarget,
      hardDue,
      totalTarget,
      totalDone,
    };
  }

  function renderRevisionCard() {
    const now = new Date();
    const todayKey = localDateKey(now);
    const dayIndex = now.getDay();
    const today = buildRevisionDay(revisionPlanForDay(dayIndex), todayKey);
    const pct = today.totalTarget ? Math.round((today.totalDone / today.totalTarget) * 100) : 0;
    const complete = today.totalTarget > 0 && today.totalDone >= today.totalTarget;
    const left = Math.max(0, today.totalTarget - today.totalDone);
    const nowOffset = (dayIndex + 6) % 7;

    const weekHtml = REVISION_PLAN.map((entry) => {
      const offset = (entry.day + 6) % 7;
      const isToday = entry.day === dayIndex;
      const classes = ["rev-day"];
      if (isToday) classes.push("is-today");
      else if (offset < nowOffset) classes.push("is-past");
      return `<div class="${classes.join(" ")}" role="listitem">
        <span class="rev-day-name">${isToday ? `${entry.short} · Today` : entry.short}</span>
        <span class="rev-day-chapters">${entry.tasks.map((task) => esc(task.short)).join(" · ")}</span>
      </div>`;
    }).join("");

    const taskRows = today.tasks.map((task) => {
      const done = task.target > 0 ? Math.min(task.done, task.target) : 0;
      const p = task.target > 0 ? Math.min(100, Math.round((done / task.target) * 100)) : 0;
      const isDone = task.target > 0 && done >= task.target;
      const meta = task.total === 0
        ? "No sheet imported for this chapter yet"
        : `${done} / ${task.target} done today · ${task.total} in library${task.pyq ? ` (${task.pyq} PYQ)` : ""}${task.hard ? ` · ${task.hard} hard` : ""}`;
      const action = task.sheetId
        ? `<button type="button" class="rev-task-btn" data-rev-task="${esc(task.key)}">${isDone ? "Practice more" : "Start"}</button>`
        : '<button type="button" class="rev-task-btn" disabled>No sheet</button>';
      return `<div class="rev-task${isDone ? " is-done" : ""}">
        <div class="rev-task-main">
          <span class="rev-task-name">${esc(task.label)}${isDone ? " ✓" : ""}</span>
          <span class="rev-task-meta">${esc(meta)}</span>
          <span class="rev-task-bar" aria-hidden="true"><span class="rev-task-fill" style="width:${p}%"></span></span>
        </div>
        ${action}
      </div>`;
    }).join("");

    const hardDone = Math.min(today.hardDone, today.hardTarget);
    const hardP = today.hardTarget ? Math.min(100, Math.round((hardDone / today.hardTarget) * 100)) : 0;
    const hardComplete = today.hardTarget > 0 && hardDone >= today.hardTarget;
    const hardMeta = today.hardTotal === 0
      ? "No hard questions yet. Press H on a tough question to add it."
      : `${hardDone} / ${today.hardTarget} done today · ${today.hardTotal} hard marked · ${today.hardDue.length} due`;
    const hardAction = today.hardDue.length > 0
      ? `<button type="button" class="rev-task-btn" data-rev-hard="1">Review</button>`
      : `<button type="button" class="rev-task-btn" disabled>${hardComplete ? "Done" : "None"}</button>`;

    const hardListHtml = today.hardDue.length > 0
      ? `<div class="rev-hard">
          <div class="rev-hard-head">Hard questions due today <span class="rev-hard-count">${today.hardDue.length}</span></div>
          <div class="rev-hard-list">
            ${today.hardDue.slice(0, 8).map((item) => `<button type="button" class="rev-hard-item" data-rev-question="${esc(item.id)}" title="Open ${esc(item.chapterName)} · Q${item.qNo}">
              <span class="rev-hard-chapter">${esc(item.chapterName)}</span>
              <span class="rev-hard-meta">${esc(shortSheetName(item.sheetName))} · Q${item.qNo}${item.status === "wrong" ? " · Wrong" : ""}</span>
            </button>`).join("")}
          </div>
          ${today.hardDue.length > 8 ? `<span class="rev-hard-more">+${today.hardDue.length - 8} more due</span>` : ""}
        </div>`
      : "";

    const startLabel = today.totalTarget === 0
      ? "No target yet"
      : complete ? "Today's target complete" : "Start today's revision";

    return `<section class="rev-card${complete ? " is-complete" : ""}" aria-label="Daily revision plan">
      <header class="rev-head">
        <div>
          <div class="home-kicker">Daily Revision</div>
          <h2 class="rev-title">${today.entry.label} Plan · ${dateLabelFor(now)}</h2>
          <p class="rev-sub">${today.totalTarget === 0
            ? "Import your chapterwise sheets to get today's target."
            : complete
              ? "Today's target is complete. Strong work, keep this rhythm."
              : `${left} questions left today. Finish the target before you close the desk.`}</p>
        </div>
        <button type="button" class="rev-start rev-start--head" data-rev-start${complete || today.totalTarget === 0 ? " disabled" : ""}>${esc(startLabel)}</button>
        <div class="rev-score" role="img" aria-label="${today.totalDone} of ${today.totalTarget} questions done today">
          <span class="rev-score-num">${today.totalDone}</span>
          <span class="rev-score-den">/ ${today.totalTarget}</span>
          <span class="rev-score-label">today</span>
        </div>
      </header>
      <div class="rev-bar" aria-hidden="true"><div class="rev-fill" style="width:${pct}%"></div></div>
      <div class="rev-week" role="list" aria-label="Weekly revision plan">${weekHtml}</div>
      <div class="rev-tasks">
        ${taskRows}
        <div class="rev-task${hardComplete ? " is-done" : ""}">
          <div class="rev-task-main">
            <span class="rev-task-name">Hard Questions Revision${hardComplete ? " ✓" : ""}</span>
            <span class="rev-task-meta">${esc(hardMeta)}</span>
            <span class="rev-task-bar" aria-hidden="true"><span class="rev-task-fill" style="width:${hardP}%"></span></span>
          </div>
          ${hardAction}
        </div>
      </div>
      ${hardListHtml}
      <footer class="rev-foot">
        <span class="rev-note">To revise a solved question: open it, tap Reset Question, then answer again. It counts in today's target.</span>
      </footer>
    </section>`;
  }

  function activeRevision() {
    const rev = state.revision;
    if (!rev || !rev.active) return null;
    if (rev.dateKey !== localDateKey(new Date())) return null;
    return rev;
  }

  function exitRevision() {
    if (!state.revision || !state.revision.active) return;
    state.revision = { active: false, dateKey: "", queue: [], index: 0 };
  }

  function shuffleInPlace(list) {
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = list[i];
      list[i] = list[j];
      list[j] = temp;
    }
    return list;
  }

  function roundRobinTake(lists, count, seen, queue) {
    let added = 0;
    let round = 0;
    let progressed = true;
    while (added < count && progressed) {
      progressed = false;
      for (const list of lists) {
        if (added >= count) break;
        const item = list[round];
        if (!item) continue;
        progressed = true;
        if (seen.has(item.questionId)) continue;
        seen.add(item.questionId);
        queue.push(item);
        added += 1;
      }
      round += 1;
    }
    return added;
  }

  function pickTaskQuestions(task, count, todayKey, seen, queue) {
    const RECENT_MS = 8 * 24 * 60 * 60 * 1000;
    const nowMs = Date.now();
    const freshLists = [];
    const staleLists = [];
    for (const sheet of shuffleInPlace(task.sheets.slice())) {
      const fresh = [];
      const stale = [];
      let order = 0;
      for (const question of sheet.questions) {
        order += 1;
        if (isAttemptedOn(question.id, todayKey)) continue;
        const record = state.progress[question.id];
        const status = record ? record.status : "unsolved";
        let rank = 3;
        if (status === "wrong") rank = 0;
        else if (record && record.isHard) rank = 1;
        else if (status === "unsolved") rank = 2;
        const servedAt = state.revisionHistory[question.id] || 0;
        const item = {
          sheetId: sheet.sheetId,
          questionId: question.id,
          label: `${sheet.chapterName || shortSheetName(sheet.sheetName)}${isPyqSheet(sheet) ? " · PYQ" : ""}`,
          rank,
          order,
          servedAt,
        };
        if (servedAt && nowMs - servedAt <= RECENT_MS) stale.push(item);
        else fresh.push(item);
      }
      const prepare = (list, oldestFirst) => {
        shuffleInPlace(list);
        if (oldestFirst) list.sort((a, b) => a.servedAt - b.servedAt || a.rank - b.rank);
        else list.sort((a, b) => a.rank - b.rank);
        return list.map((item) => ({ sheetId: item.sheetId, questionId: item.questionId, label: item.label }));
      };
      if (fresh.length > 0) freshLists.push(prepare(fresh, false));
      if (stale.length > 0) staleLists.push(prepare(stale, true));
    }
    const freshAdded = roundRobinTake(freshLists, count, seen, queue);
    if (freshAdded < count) roundRobinTake(staleLists, count - freshAdded, seen, queue);
  }

  function buildRevisionQueue(today, options = {}) {
    const todayKey = localDateKey(new Date());
    const queue = [];
    const seen = new Set();
    if (!options.hardOnly) {
      const tasks = options.taskKey
        ? today.tasks.filter((task) => task.key === options.taskKey)
        : today.tasks;
      for (const task of tasks) {
        const need = Math.max(0, task.target - Math.min(task.done, task.target));
        if (need <= 0) continue;
        pickTaskQuestions(task, need, todayKey, seen, queue);
      }
    }
    if (!options.taskKey) {
      const hardNeed = today.hardTarget - Math.min(today.hardDone, today.hardTarget);
      if (hardNeed > 0) {
        const groups = new Map();
        for (const item of today.hardDue) {
          if (seen.has(item.id)) continue;
          if (!groups.has(item.sheetId)) groups.set(item.sheetId, []);
          groups.get(item.sheetId).push({
            sheetId: item.sheetId,
            questionId: item.id,
            label: item.chapterName || shortSheetName(item.sheetName),
            status: item.status,
          });
        }
        const lists = shuffleInPlace(Array.from(groups.values())).map((list) => (
          shuffleInPlace(list).sort((a, b) => (a.status === "wrong" ? 0 : 1) - (b.status === "wrong" ? 0 : 1))
        ));
        roundRobinTake(lists, hardNeed, seen, queue);
      }
    }
    return queue;
  }

  function openRevisionQueueItem(index) {
    const rev = activeRevision();
    if (!rev || !rev.queue[index]) return;
    const item = rev.queue[index];
    const loc = locateQuestion(item.questionId);
    if (!loc) return;
    rev.index = index;
    queueCurrentTime();
    state.practicing = true;
    state.activeSheetId = loc.sheet.sheetId;
    state.activeQuestionId = loc.question.id;
    state.topic = "All";
    state.status = "all";
    state.noteOpen = false;
    const key = chapterKeyFor(loc.sheet.subject, loc.sheet.chapterId);
    if (!state.expanded.has(key)) state.expanded.add(key);
    saveSettings();
    renderAll({ scrollTop: true });
    closeDrawers({ restoreFocus: false });
  }

  function stepRevision(direction) {
    const rev = activeRevision();
    if (!rev) return;
    const next = rev.index + direction;
    if (next < 0 || next >= rev.queue.length) return;
    openRevisionQueueItem(next);
  }

  function startTodayRevision() {
    const now = new Date();
    const todayKey = localDateKey(now);
    const today = buildRevisionDay(revisionPlanForDay(now.getDay()), todayKey);
    if (today.totalTarget === 0) {
      showToast("Import sheets to get your daily target.");
      return;
    }
    if (today.totalDone >= today.totalTarget) {
      showToast("Today's revision target is complete.");
      return;
    }
    const queue = buildRevisionQueue(today);
    if (queue.length === 0) {
      showToast("Today's revision target is complete.");
      return;
    }
    markRevisionServed(queue);
    state.revision = { active: true, dateKey: todayKey, queue, index: 0 };
    openRevisionQueueItem(0);
    showToast(`Mixed revision started: ${queue.length} questions from today's chapters and hard list.`);
  }

  function startRevisionTask(taskKey) {
    const now = new Date();
    const todayKey = localDateKey(now);
    const today = buildRevisionDay(revisionPlanForDay(now.getDay()), todayKey);
    const task = today.tasks.find((item) => item.key === taskKey);
    if (!task || !task.sheetId) {
      showToast("No sheet imported for this chapter yet.");
      return;
    }
    if (task.done >= task.target) {
      switchSheet(task.sheetId);
      showToast(`${task.label}: today's target is done. Extra practice opened.`);
      return;
    }
    const queue = buildRevisionQueue(today, { taskKey });
    if (queue.length === 0) {
      switchSheet(task.sheetId);
      showToast(`${task.label}: no fresh questions to queue. Opened a sheet.`);
      return;
    }
    markRevisionServed(queue);
    state.revision = { active: true, dateKey: todayKey, queue, index: 0 };
    openRevisionQueueItem(0);
    showToast(`${task.label}: ${queue.length} mixed questions queued.`);
  }

  function startHardRevision() {
    const now = new Date();
    const todayKey = localDateKey(now);
    const today = buildRevisionDay(revisionPlanForDay(now.getDay()), todayKey);
    const queue = buildRevisionQueue(today, { hardOnly: true });
    if (queue.length === 0) {
      showToast("No hard questions due today.");
      return;
    }
    markRevisionServed(queue);
    state.revision = { active: true, dateKey: todayKey, queue, index: 0 };
    openRevisionQueueItem(0);
    showToast(`Hard revision started: ${queue.length} hard questions queued.`);
  }

  function openRevisionQuestion(questionId) {
    exitRevision();
    const loc = locateQuestion(questionId);
    if (!loc) return;
    if (!state.practicing || state.activeSheetId !== loc.sheet.sheetId) {
      switchSheet(loc.sheet.sheetId);
    } else {
      state.topic = "All";
      state.status = "all";
      renderAll();
    }
    if (state.activeQuestionId !== questionId) setActiveQuestion(questionId, { scrollTop: true });
    closeDrawers({ restoreFocus: false });
  }

  function homeSearchInitials(value) {
    return String(value || "")
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean)
      .map((word) => word.charAt(0))
      .join("");
  }

  function homeSearchMatches(sheet, query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return true;
    const subject = sheet.subject || "";
    const chapter = sheet.chapterName || "";
    const sheetName = sheet.sheetName || "";
    const haystack = `${subject} ${chapter} ${sheetName}`.toLowerCase();
    if (haystack.includes(q)) return true;
    const qCompact = q.replace(/[^a-z0-9]/g, "");
    const chapterInitials = homeSearchInitials(chapter);
    const subjectInitials = homeSearchInitials(subject);
    const sheetInitials = homeSearchInitials(sheetName);
    const allInitials = chapterInitials + subjectInitials + sheetInitials;
    if (qCompact && (chapterInitials.startsWith(qCompact) || subjectInitials.startsWith(qCompact) || sheetInitials.startsWith(qCompact) || allInitials.includes(qCompact))) {
      return true;
    }
    const tokens = q.split(/\s+/).filter(Boolean);
    const words = haystack.split(/[^a-z0-9]+/).filter(Boolean);
    return tokens.every((token) => {
      const tokenCompact = token.replace(/[^a-z0-9]/g, "");
      return words.some((word) => word === token || word.startsWith(token) || word.includes(token)) ||
        (tokenCompact && (chapterInitials.includes(tokenCompact) || subjectInitials.includes(tokenCompact) || sheetInitials.includes(tokenCompact) || allInitials.includes(tokenCompact)));
    });
  }

  function renderHome() {
    if (state.sheets.length === 0) {
      els.arenaInner.innerHTML = `
        <div class="home">
          <div class="empty-state">
            <div class="empty-kicker">Sheet Library</div>
            <h1 class="empty-title">No sheets yet.</h1>
            <p class="empty-text">Import a Sheet JSON file from the sidebar to start practising. Add "sheetType": "pyq" to put a sheet in the PYQ section.</p>
          </div>
          ${renderCalcCard()}
          ${renderRevisionCard()}
        </div>`;
      return;
    }

    const chapterKeys = new Set();
    for (const sheet of state.sheets) chapterKeys.add(chapterKeyFor(sheet.subject, sheet.chapterId));
    const allStats = computeStats(state.sheets.flatMap((sheet) => sheet.questions));
    const chapterCount = chapterKeys.size;
    const sheetCount = state.sheets.length;
    const questionCount = allStats.total;
    const answeredCount = allStats.answered;

    const homeQuery = String(state.homeSearch || "").trim().toLowerCase();
    const filteredSheets = homeQuery
      ? state.sheets.filter((sheet) => homeSearchMatches(sheet, homeQuery))
      : state.sheets;
    const split = splitHierarchy(filteredSheets);
    const view = state.sheetView === "pyq" ? "pyq" : "sheets";
    const viewCounts = sheetViewCounts();
    const regularHtml = renderHomeHierarchy(split.regular);
    const pyqSheetCount = viewCounts.pyq;
    const pyqQuestionCount = state.sheets.filter(isPyqSheet).reduce((sum, sheet) => sum + sheet.questions.length, 0);
    const sheetsHtml = regularHtml || (homeQuery
      ? '<p class="home-pyq-empty">No chapters match your search.</p>'
      : '<p class="home-pyq-empty">No practice sheets yet. Import a Sheet JSON file from the sidebar.</p>');
    const pyqEmpty = homeQuery
      ? '<p class="home-pyq-empty">No PYQ chapters match your search.</p>'
      : '<p class="home-pyq-empty">No PYQ sheets yet. Import a sheet JSON with "sheetType": "pyq" and add a "year" to each question.</p>';
    const pyqHtml = split.pyq.length > 0
      ? renderHomeHierarchy(split.pyq)
      : pyqEmpty;
    const bodyHtml = view === "pyq"
      ? `<section class="home-pyq" aria-label="Previous Year Questions">
          <header class="home-pyq-head">
            <div class="home-kicker">PYQ Section</div>
            <h2 class="home-pyq-title">Previous Year Questions</h2>
            <p class="home-pyq-text">Chapterwise previous year questions with exam year. ${pyqSheetCount} ${pyqSheetCount === 1 ? "sheet" : "sheets"} · ${pyqQuestionCount} ${pyqQuestionCount === 1 ? "question" : "questions"}.</p>
          </header>
          ${pyqHtml}
        </section>`
      : sheetsHtml;

    els.arenaInner.innerHTML = `
      <div class="home">
        <header class="home-head">
          <div class="home-kicker">Practice Desk</div>
          <div class="home-head-row">
            <h1 class="home-title">What do you want to practice today?</h1>
            <div class="home-search">
              <input type="search" class="home-search-input" data-home-search placeholder="Search chapters…" value="${esc(state.homeSearch)}" aria-label="Search chapters" autocomplete="off">
            </div>
          </div>
          <p class="home-text">Pick a chapter and a sheet to begin. Your progress is saved automatically.</p>
          <div class="home-summary" aria-label="Library summary">
            <span><strong>${chapterCount}</strong> ${chapterCount === 1 ? "chapter" : "chapters"}</span>
            <span><strong>${sheetCount}</strong> ${sheetCount === 1 ? "sheet" : "sheets"}</span>
            <span><strong>${questionCount}</strong> ${questionCount === 1 ? "question" : "questions"}</span>
            <span><strong>${answeredCount}</strong> answered</span>
            <span><strong>${questionCount - answeredCount}</strong> left</span>
          </div>
        </header>
        ${renderCalcCard()}
        ${renderRevisionCard()}
        ${renderHomeAuth()}
        <div class="home-view-bar">${renderViewToggle("home", viewCounts)}</div>
        ${bodyHtml}
      </div>`;
  }

  function renderHomeAuth() {
    if (state.auth.user || state.auth.configured !== true) return "";
    return `<div class="home-auth">
      <div class="home-auth-copy">
        <span class="home-auth-title">Save your progress to your Google account</span>
        <span class="home-auth-text">Your answers are saved in this browser only. Sign in with Google to keep them in the database and continue on any device.</span>
      </div>
      <div class="google-signin-slot google-signin-slot--home"></div>
    </div>`;
  }

  // ── Daily calculation practice (SSC CGL) ───────────────────────────────

  function calcRandomInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function calcPick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function loadCalcLog() {
    const raw = readJSON(STORAGE.calcLog, {});
    const safe = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const days = Object.create(null);
    const cutoff = localDateKey(new Date(Date.now() - 60 * 24 * 60 * 60 * 1000));
    const source = safe.days && typeof safe.days === "object" && !Array.isArray(safe.days) ? safe.days : {};
    for (const [key, value] of Object.entries(source)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || key < cutoff) continue;
      if (!value || typeof value !== "object") continue;
      const categories = Object.create(null);
      if (value.categories && typeof value.categories === "object") {
        for (const topic of CALC_TOPICS) {
          const item = value.categories[topic.key];
          if (!item || typeof item !== "object") continue;
          categories[topic.key] = {
            attempts: clampInt(item.attempts, 0, 100000, 0),
            correct: clampInt(item.correct, 0, 100000, 0),
          };
        }
      }
      days[key] = {
        seconds: clampInt(value.seconds, 0, 86400, 0),
        attempts: clampInt(value.attempts, 0, 100000, 0),
        correct: clampInt(value.correct, 0, 100000, 0),
        categories,
      };
    }
    return {
      days,
      lastDuration: safe.lastDuration === 20 ? 20 : 15,
    };
  }

  function saveCalcLog() {
    writeJSON(STORAGE.calcLog, state.calcLog);
  }

  function calcTodayRecord(create) {
    const key = localDateKey(new Date());
    let record = state.calcLog.days[key];
    if (!record && create) {
      record = { seconds: 0, attempts: 0, correct: 0, categories: Object.create(null) };
      state.calcLog.days[key] = record;
    }
    return record;
  }

  function calcStreak() {
    let streak = 0;
    const day = new Date();
    const isDone = (date) => {
      const record = state.calcLog.days[localDateKey(date)];
      return Boolean(record && record.seconds >= CALC_GOAL_SEC);
    };
    if (!isDone(day)) day.setDate(day.getDate() - 1);
    while (isDone(day) && streak < 400) {
      streak += 1;
      day.setDate(day.getDate() - 1);
    }
    return streak;
  }

  function calcTopicLabel(key) {
    const topic = CALC_TOPICS.find((item) => item.key === key);
    return topic ? topic.label : key;
  }

  function calcNumericOptions(answer, candidates, exclude) {
    const blocked = exclude || new Set();
    const values = new Set([answer]);
    for (const value of shuffleInPlace(candidates.slice())) {
      if (values.size >= 4) break;
      if (Number.isFinite(value) && value > 0 && !values.has(value) && !blocked.has(value)) values.add(value);
    }
    let step = 1;
    while (values.size < 4) {
      for (const value of [answer + step, answer - step]) {
        if (values.size >= 4) break;
        if (value > 0 && !values.has(value) && !blocked.has(value)) values.add(value);
      }
      step += 1;
    }
    const sorted = Array.from(values).sort((a, b) => a - b);
    return { options: sorted.map(String), answer: sorted.indexOf(answer) };
  }

  function calcStringOptions(correct, optionIsPercent) {
    const text = (item) => (optionIsPercent ? item.pctText : item.f);
    const map = new Map();
    map.set(text(correct), correct);
    for (const item of shuffleInPlace(CALC_PERCENT.slice())) {
      if (map.size >= 4) break;
      if (text(item) !== text(correct)) map.set(text(item), item);
    }
    const sorted = Array.from(map.entries()).sort((a, b) => a[1].pct - b[1].pct);
    return {
      options: sorted.map((entry) => entry[0]),
      answer: sorted.findIndex((entry) => entry[1] === correct),
    };
  }

  function calcRootOptions(index) {
    const correct = CALC_ROOTS[index];
    const fmt = (value) => value.toFixed(3);
    const values = new Map([[fmt(correct.value), correct.value]]);
    for (const other of shuffleInPlace(CALC_ROOTS.slice())) {
      if (values.size >= 4) break;
      if (other.n !== correct.n) values.set(fmt(other.value), other.value);
    }
    const sorted = Array.from(values.entries()).sort((a, b) => a[1] - b[1]);
    return {
      options: sorted.map((entry) => entry[0]),
      answer: sorted.findIndex((entry) => entry[0] === fmt(correct.value)),
    };
  }

  function buildCalcQuestion(category) {
    if (category === "tables") {
      const a = calcRandomInt(11, 25);
      const b = calcRandomInt(2, 10);
      const answer = a * b;
      const built = calcNumericOptions(answer, [
        a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b,
        answer + 1, answer - 1, answer + 10, answer - 10, a * (b + 2), (a + 2) * b,
      ]);
      return { cat: category, prompt: `${a} × ${b} = ?`, explain: `${a} × ${b} = ${answer}`, ...built };
    }
    if (category === "squares") {
      const n = calcRandomInt(11, 30);
      const answer = n * n;
      const built = calcNumericOptions(answer, [
        (n - 1) * (n - 1), (n + 1) * (n + 1), answer - n, answer + n,
        answer - 10, answer + 10, n * (n + 2), n * (n - 2),
      ]);
      return { cat: category, prompt: `${n}² = ?`, explain: `${n}² = ${n} × ${n} = ${answer}`, ...built };
    }
    if (category === "cubes") {
      const n = calcRandomInt(5, 20);
      const answer = n * n * n;
      const built = calcNumericOptions(answer, [
        (n - 1) * (n - 1) * (n - 1), (n + 1) * (n + 1) * (n + 1),
        answer - n * n, answer + n * n, answer - n, answer + n,
        answer - 100, answer + 100,
      ]);
      return { cat: category, prompt: `${n}³ = ?`, explain: `${n}³ = ${n} × ${n} × ${n} = ${answer}`, ...built };
    }
    if (category === "triplets") {
      const [a, b, c] = calcPick(CALC_TRIPLETS);
      let prompt;
      let answer;
      let explain;
      let shown;
      if (Math.random() < 0.5) {
        prompt = `Right triangle: ${a}, ${b}, ? (hypotenuse)`;
        answer = c;
        shown = [a, b];
        explain = `${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c} = ${c}² → ${c}`;
      } else if (Math.random() < 0.5) {
        prompt = `Right triangle: ${a}, ?, ${c}`;
        answer = b;
        shown = [a, c];
        explain = `${c}² − ${a}² = ${c * c} − ${a * a} = ${b * b} = ${b}² → ${b}`;
      } else {
        prompt = `Right triangle: ?, ${b}, ${c}`;
        answer = a;
        shown = [b, c];
        explain = `${c}² − ${b}² = ${c * c} − ${b * b} = ${a * a} = ${a}² → ${a}`;
      }
      const built = calcNumericOptions(answer, [
        answer + 1, answer - 1, answer + 2, answer - 2, answer + 3, answer - 3, answer + 4, answer - 4,
        a + b, c - b, c - a, b - a,
      ], new Set(shown));
      return { cat: category, prompt, explain, ...built };
    }
    if (category === "percent") {
      const item = calcPick(CALC_PERCENT);
      const askPercent = Math.random() < 0.5;
      if (askPercent) {
        const built = calcStringOptions(item, true);
        return { cat: category, prompt: `${item.f} = ?`, explain: `${item.f} = ${item.pctText}`, ...built };
      }
      const built = calcStringOptions(item, false);
      return { cat: category, prompt: `${item.pctText} = ?`, explain: `${item.pctText} = ${item.f}`, ...built };
    }
    const index = calcRandomInt(0, CALC_ROOTS.length - 1);
    const root = CALC_ROOTS[index];
    const built = calcRootOptions(index);
    return { cat: "roots", prompt: `√${root.n} ≈ ?`, explain: `√${root.n} ≈ ${root.value.toFixed(3)}`, ...built };
  }

  function accountCalcTime(endMs) {
    const calc = state.calc;
    const elapsedMs = Math.max(0, Math.min(endMs, calc.endsAt) - calc.startedAt);
    const wholeSec = Math.floor(elapsedMs / 1000);
    const delta = wholeSec - calc.accountedSec;
    if (delta <= 0) return;
    calc.accountedSec = wholeSec;
    const record = calcTodayRecord(true);
    record.seconds = Math.min(86400, record.seconds + delta);
    saveCalcLog();
  }

  function updateCalcTimerDom(remainingMs) {
    const calc = state.calc;
    const sec = Math.max(0, Math.ceil(remainingMs / 1000));
    const label = els.arenaInner.querySelector("[data-calc-time]");
    if (label) label.textContent = formatTime(sec);
    const timer = els.arenaInner.querySelector(".calc-timer");
    if (timer) {
      timer.classList.toggle("is-low", sec <= 60 && !calc.finished);
      timer.setAttribute("aria-label", `Time left: ${formatTime(sec)}`);
    }
    const fill = els.arenaInner.querySelector("[data-calc-progress]");
    if (fill) {
      const total = Math.max(1, calc.durationMin * 60000);
      const elapsedPct = Math.max(0, Math.min(100, Math.round(((total - Math.max(0, remainingMs)) / total) * 100)));
      fill.style.width = `${elapsedPct}%`;
    }
  }

  function tickCalc() {
    const calc = state.calc;
    if (!calc.active || calc.finished) return;
    const now = Date.now();
    const remaining = calc.endsAt - now;
    accountCalcTime(Math.min(now, calc.endsAt));
    updateCalcTimerDom(Math.max(0, remaining));
    if (remaining <= 0) finishCalcDrill("timeup");
  }

  function nextCalcQuestion() {
    const calc = state.calc;
    if (!calc.active || calc.finished) return;
    if (!calc.bag || calc.bag.length === 0) {
      calc.bag = shuffleInPlace(CALC_TOPICS.map((topic) => topic.key));
    }
    calc.question = buildCalcQuestion(calc.bag.pop());
    calc.picked = -1;
    calc.pickedCorrect = false;
    calc.qShownAt = Date.now();
    calc.nextTimer = null;
    renderAll();
  }

  function startCalcDrill(minutes) {
    const durationMin = minutes === 20 ? 20 : 15;
    const calc = state.calc;
    if (calc.nextTimer) window.clearTimeout(calc.nextTimer);
    const now = Date.now();
    state.calcLog.lastDuration = durationMin;
    saveCalcLog();
    calc.active = true;
    calc.finished = false;
    calc.timedOut = false;
    calc.durationMin = durationMin;
    calc.startedAt = now;
    calc.endsAt = now + durationMin * 60000;
    calc.accountedSec = 0;
    calc.question = null;
    calc.picked = -1;
    calc.pickedCorrect = false;
    calc.attempts = 0;
    calc.correct = 0;
    calc.streak = 0;
    calc.bestStreak = 0;
    calc.totalResponseMs = 0;
    calc.categoryStats = Object.create(null);
    calc.bag = [];
    calc.nextTimer = null;
    exitRevision();
    state.practicing = false;
    state.noteOpen = false;
    saveSettings();
    closeDrawers({ restoreFocus: false });
    nextCalcQuestion();
    announce(`Calculation drill started. ${durationMin} minutes.`);
  }

  function setCalcDuration(minutes) {
    state.calcLog.lastDuration = minutes === 20 ? 20 : 15;
    saveCalcLog();
    renderAll();
    announce(`${state.calcLog.lastDuration} minute drill selected.`);
  }

  function answerCalc(index) {
    const calc = state.calc;
    if (!calc.active || calc.finished || !calc.question) return;
    if (calc.picked >= 0) return;
    if (!Number.isInteger(index) || index < 0 || index >= calc.question.options.length) return;
    if (Date.now() >= calc.endsAt) {
      finishCalcDrill("timeup");
      return;
    }
    const question = calc.question;
    const isRight = index === question.answer;
    calc.picked = index;
    calc.pickedCorrect = isRight;
    calc.attempts += 1;
    if (isRight) {
      calc.correct += 1;
      calc.streak += 1;
      if (calc.streak > calc.bestStreak) calc.bestStreak = calc.streak;
    } else {
      calc.streak = 0;
    }
    calc.totalResponseMs += Math.max(0, Date.now() - calc.qShownAt);
    const topic = calc.categoryStats[question.cat] || { attempts: 0, correct: 0 };
    topic.attempts += 1;
    if (isRight) topic.correct += 1;
    calc.categoryStats[question.cat] = topic;

    const record = calcTodayRecord(true);
    record.attempts += 1;
    if (isRight) record.correct += 1;
    const dayTopic = record.categories[question.cat] || { attempts: 0, correct: 0 };
    dayTopic.attempts += 1;
    if (isRight) dayTopic.correct += 1;
    record.categories[question.cat] = dayTopic;
    saveCalcLog();

    renderAll();
    const delay = isRight ? 420 : 1150;
    if (calc.nextTimer) window.clearTimeout(calc.nextTimer);
    calc.nextTimer = window.setTimeout(() => {
      calc.nextTimer = null;
      if (state.calc.active && !state.calc.finished) nextCalcQuestion();
    }, delay);
  }

  function finishCalcDrill(reason) {
    const calc = state.calc;
    if (!calc.active || calc.finished) return;
    accountCalcTime(Math.min(Date.now(), calc.endsAt));
    if (calc.nextTimer) {
      window.clearTimeout(calc.nextTimer);
      calc.nextTimer = null;
    }
    calc.finished = true;
    calc.timedOut = reason === "timeup";
    renderAll({ scrollTop: true });
    announce(calc.timedOut ? "Time is up. Drill complete." : "Drill complete.");
  }

  function stopCalcSession() {
    const calc = state.calc;
    if (!calc.active) return;
    if (!calc.finished) accountCalcTime(Math.min(Date.now(), calc.endsAt));
    if (calc.nextTimer) window.clearTimeout(calc.nextTimer);
    calc.nextTimer = null;
    calc.active = false;
    calc.finished = false;
    calc.question = null;
    calc.picked = -1;
  }

  function closeCalcDrill() {
    stopCalcSession();
    renderAll({ scrollTop: true });
  }

  function renderCalcCard() {
    const now = new Date();
    const today = calcTodayRecord(false) || { seconds: 0, attempts: 0, correct: 0 };
    const seconds = today.seconds || 0;
    const minutesDone = Math.min(15, Math.floor(seconds / 60));
    const pct = Math.min(100, Math.round((seconds / CALC_GOAL_SEC) * 100));
    const goalDone = seconds >= CALC_GOAL_SEC;
    const accuracy = today.attempts ? Math.round((today.correct / today.attempts) * 100) : 0;
    const streak = calcStreak();
    const duration = state.calcLog.lastDuration;
    const topicsHtml = CALC_TOPICS.map((topic) => `<span class="calc-topic">${esc(topic.label)}</span>`).join("");
    const sub = goalDone
      ? "Today's 15-minute goal is complete. Extra practice is always open."
      : "A mixed 15–20 minute drill from all six topics. One session a day keeps calculation fast.";
    return `<section class="calc-card${goalDone ? " is-complete" : ""}" aria-label="Daily calculation practice">
      <header class="calc-card-head">
        <div>
          <div class="home-kicker">SSC CGL Calculation</div>
          <h2 class="calc-title">Daily Calculation Drill · ${dateLabelFor(now)}</h2>
          <p class="calc-sub">${esc(sub)}</p>
        </div>
        <button type="button" class="rev-start rev-start--head" data-calc-start>Start ${duration}-min drill</button>
        <div class="rev-score" role="img" aria-label="${minutesDone} of 15 minutes done today">
          <span class="rev-score-num">${minutesDone}</span>
          <span class="rev-score-den">/ 15</span>
          <span class="rev-score-label">min today</span>
        </div>
      </header>
      <div class="calc-bar" aria-hidden="true"><div class="calc-fill" style="width:${pct}%"></div></div>
      <div class="calc-topics">${topicsHtml}</div>
      <footer class="calc-card-foot">
        <div class="calc-durations" role="group" aria-label="Drill length">
          <button type="button" class="calc-duration${duration === 15 ? " is-active" : ""}" data-calc-duration="15" aria-pressed="${duration === 15}">15 min</button>
          <button type="button" class="calc-duration${duration === 20 ? " is-active" : ""}" data-calc-duration="20" aria-pressed="${duration === 20}">20 min</button>
        </div>
        <span class="calc-meta">${today.attempts} ${today.attempts === 1 ? "question" : "questions"} today · ${accuracy}% accuracy · ${streak} ${streak === 1 ? "day" : "days"} streak</span>
      </footer>
    </section>`;
  }

  function renderCalcScreen() {
    const calc = state.calc;
    if (calc.finished) return renderCalcSummary();
    const question = calc.question;
    if (!question) return "";
    const remainingMs = Math.max(0, calc.endsAt - Date.now());
    const remainingSec = Math.ceil(remainingMs / 1000);
    const totalMs = Math.max(1, calc.durationMin * 60000);
    const elapsedPct = Math.max(0, Math.min(100, Math.round(((totalMs - remainingMs) / totalMs) * 100)));
    const answered = calc.picked >= 0;
    const wrong = calc.attempts - calc.correct;
    const optionButtons = question.options.map((option, index) => {
      let className = "calc-option";
      if (answered) {
        if (index === question.answer) className += " is-correct";
        else if (index === calc.picked) className += " is-wrong";
        else className += " is-dim";
      }
      return `<button type="button" class="${className}" data-calc-option="${index}"${answered ? " disabled" : ""} aria-label="${esc(`${OPTION_KEYS[index]}. ${option}`)}">
        <span class="calc-option-badge" aria-hidden="true">${OPTION_KEYS[index]}</span>
        <span class="calc-option-text">${esc(option)}</span>
      </button>`;
    }).join("");
    let feedbackHtml = "";
    if (answered) {
      feedbackHtml = calc.pickedCorrect
        ? `<strong>Correct ✓</strong><span>${esc(question.explain)}</span>`
        : `<strong>Wrong · Answer ${esc(question.options[question.answer])}</strong><span>${esc(question.explain)}</span>`;
    }
    return `<div class="calc-drill">
      <header class="calc-drill-head">
        <div class="calc-timer${remainingSec <= 60 ? " is-low" : ""}" role="timer" aria-label="Time left: ${formatTime(remainingSec)}">
          <strong data-calc-time>${formatTime(remainingSec)}</strong>
          <span>left</span>
        </div>
        <div class="calc-stats" aria-label="Drill score">
          <span><strong>${calc.correct}</strong> correct</span>
          <span><strong>${wrong}</strong> wrong</span>
          <span><strong>${calc.streak}</strong> streak</span>
        </div>
        <button type="button" class="calc-end" data-calc-end>End drill</button>
      </header>
      <div class="calc-progress" aria-hidden="true"><div class="calc-progress-fill" data-calc-progress style="width:${elapsedPct}%"></div></div>
      <section class="calc-stage" aria-label="Calculation question">
        <span class="calc-cat">${esc(calcTopicLabel(question.cat))}</span>
        <div class="calc-prompt">${esc(question.prompt)}</div>
        <div class="calc-options" role="group" aria-label="Answer options">${optionButtons}</div>
        <div class="calc-feedback${answered ? (calc.pickedCorrect ? " is-right" : " is-wrong") : ""}" role="status" aria-live="polite">${feedbackHtml}</div>
      </section>
      <p class="calc-hint">Press 1–4 or A–D to answer. Answers count toward today's 15-minute goal.</p>
    </div>`;
  }

  function renderCalcSummary() {
    const calc = state.calc;
    const accuracy = calc.attempts ? Math.round((calc.correct / calc.attempts) * 100) : 0;
    const avgSec = calc.attempts ? Math.round((calc.totalResponseMs / calc.attempts / 1000) * 10) / 10 : 0;
    const today = calcTodayRecord(false) || { seconds: 0, attempts: 0, correct: 0 };
    const daySec = today.seconds || 0;
    const dayPct = Math.min(100, Math.round((daySec / CALC_GOAL_SEC) * 100));
    const goalDone = daySec >= CALC_GOAL_SEC;
    const catRows = CALC_TOPICS.map((topic) => {
      const stats = calc.categoryStats[topic.key];
      const attempts = stats ? stats.attempts : 0;
      const correct = stats ? stats.correct : 0;
      const pct = attempts ? Math.round((correct / attempts) * 100) : 0;
      return `<div class="calc-cat-row">
        <span class="calc-cat-name">${esc(topic.label)}</span>
        <span class="calc-cat-meta">${correct} / ${attempts} correct · ${pct}%</span>
        <span class="calc-cat-bar" aria-hidden="true"><span class="calc-cat-fill" style="width:${pct}%"></span></span>
      </div>`;
    }).join("");
    const sessionMin = Math.floor((calc.accountedSec || 0) / 60);
    const sessionRest = (calc.accountedSec || 0) % 60;
    return `<div class="calc-drill">
      <section class="calc-summary" aria-label="Drill result">
        <header class="calc-summary-head">
          <div>
            <div class="home-kicker">SSC CGL Calculation</div>
            <h1 class="calc-summary-title">${calc.timedOut ? "Time up! Drill complete" : "Drill ended"}</h1>
            <p class="calc-sub">${goalDone ? "Today's 15-minute goal is complete." : `${formatTime(Math.max(0, CALC_GOAL_SEC - daySec))} more to finish today's 15-minute goal.`}</p>
          </div>
        </header>
        <div class="calc-summary-grid">
          <div class="calc-summary-stat"><span class="calc-summary-num">${calc.attempts}</span><span class="calc-summary-label">Questions</span></div>
          <div class="calc-summary-stat"><span class="calc-summary-num">${calc.correct}</span><span class="calc-summary-label">Correct</span></div>
          <div class="calc-summary-stat"><span class="calc-summary-num">${accuracy}%</span><span class="calc-summary-label">Accuracy</span></div>
          <div class="calc-summary-stat"><span class="calc-summary-num">${calc.bestStreak}</span><span class="calc-summary-label">Best streak</span></div>
        </div>
        <p class="calc-summary-line">${sessionMin} min ${sessionRest} sec practiced · ${avgSec} sec per question · Today ${Math.min(15, Math.floor(daySec / 60))}/15 min (${dayPct}%)</p>
        <div class="calc-bar" aria-hidden="true"><div class="calc-fill" style="width:${dayPct}%"></div></div>
        <div class="calc-cat-list">${catRows}</div>
        <div class="calc-summary-actions">
          <button type="button" class="rev-start" data-calc-again>Practice again (${calc.durationMin} min)</button>
          <button type="button" class="rev-banner-btn" data-calc-exit>Back to Home</button>
        </div>
      </section>
    </div>`;
  }

  function renderQuestion() {
    if (state.calc.active) {
      els.arenaInner.innerHTML = renderCalcScreen();
      return;
    }
    if (!state.practicing || !getActiveSheet()) {
      renderHome();
      return;
    }
    const sheet = getActiveSheet();
    const filterActive = state.topic !== "All" || state.status !== "all";

    if (!sheet) {
      els.arenaInner.innerHTML = `
        <div class="empty-state">
          <div class="empty-kicker">Sheet Library</div>
          <h1 class="empty-title">No sheets yet.</h1>
          <p class="empty-text">Import a Sheet JSON file from the sidebar to start practising.</p>
        </div>`;
      return;
    }

    const question = getActiveQuestion();
    if (!question) {
      els.arenaInner.innerHTML = `
        <div class="empty-state">
          <div class="empty-kicker">${filterActive ? "Filtered view" : "Sheet"}</div>
          <h1 class="empty-title">${filterActive ? "No questions match." : "This sheet is empty."}</h1>
          <p class="empty-text">${filterActive
            ? "Nothing in this sheet matches the active sub-topic and status filters. Clear the filters to return to the full sheet."
            : "Import another Sheet JSON file to add questions."}</p>
          ${filterActive ? '<button type="button" class="nav-btn nav-btn--ghost" data-action="clear-filters">Clear filters</button>' : ""}
        </div>`;
      return;
    }

    const record = state.progress[question.id] || null;
    const answered = Boolean(record && (record.status === "right" || record.status === "wrong"));
    const isHard = Boolean(record && record.isHard);
    const timeSec = record ? record.timeSpentSec : 0;
    const selected = record && Number.isInteger(record.selectedOption) ? record.selectedOption : null;
    const hasHindi = Boolean(question.hi && question.hi.trim());
    const useHindi = state.language === "hi" && hasHindi;
    const yearText = question.year ? String(question.year).trim() : "";
    const examText = question.exam ? String(question.exam).trim() : "";
    let yearLabel = "";
    if (examText && yearText) {
      yearLabel = yearText.toLowerCase().startsWith(examText.toLowerCase()) ? yearText : `${examText} ${yearText}`;
    } else {
      yearLabel = yearText || examText;
    }
    const questionText = useHindi ? question.hi : question.en;
    const imageUrl = question.imageUrl ? safeImageUrl(question.imageUrl) : "";

    const optionButtons = question.options.map((option, index) => {
      let className = "option";
      let mark = "";
      const isCorrect = index === question.answer;
      const isChosen = index === selected;
      if (answered) {
        if (isCorrect) {
          className += " is-correct";
          mark = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
        } else if (isChosen) {
          className += " is-wrong";
          mark = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
        } else {
          className += " is-dim";
        }
      }
      const resultLabel = answered ? (isCorrect ? ", correct answer" : isChosen ? ", your answer, incorrect" : "") : "";
      return `<button type="button" class="${className}" data-option-index="${index}"${answered ? " disabled" : ""} aria-label="${esc(`${OPTION_KEYS[index]}. ${plainText(option)}${resultLabel}`)}">` +
        `<span class="option-badge" aria-hidden="true">${OPTION_KEYS[index]}</span>` +
        `<span class="option-text" aria-hidden="true">${renderRich(option)}</span>` +
        `<span class="option-mark" aria-hidden="true">${mark}</span>` +
        "</button>";
    }).join("");

    const solutionResult = answered
      ? `<span class="solution-result solution-result--${record.status}">${record.status === "right" ? "Correct" : "Incorrect"}</span>`
      : "";
    const solutionHtml = question.note && question.note.trim()
      ? renderRich(question.note)
      : '<span class="solution-empty">No solution added for this question.</span>';

    const rev = activeRevision();
    let revBannerHtml = "";
    if (rev) {
      const revItem = rev.queue[rev.index] || null;
      const revDone = rev.queue.filter((item) => isAttemptedOn(item.questionId, rev.dateKey)).length;
      const currentCounted = isAttemptedOn(question.id, rev.dateKey);
      const revTip = answered && !currentCounted
        ? "Already answered earlier. Press Reset Question, then solve again to count it today."
        : currentCounted ? "Counted in today's target." : "";
      revBannerHtml = `<div class="rev-banner" role="status">
        <div class="rev-banner-main">
          <span class="rev-banner-title">Daily Revision · ${esc(revisionPlanForDay(new Date().getDay()).label)}</span>
          <span class="rev-banner-meta">Question ${rev.index + 1} of ${rev.queue.length}${revItem && revItem.label ? ` · ${esc(revItem.label)}` : ""} · ${revDone} of ${rev.queue.length} done today</span>
          ${revTip ? `<span class="rev-banner-tip">${esc(revTip)}</span>` : ""}
        </div>
        <div class="rev-banner-actions">
          <button type="button" class="rev-banner-btn" data-action="rev-prev"${rev.index <= 0 ? " disabled" : ""}>Back</button>
          <button type="button" class="rev-banner-btn" data-action="rev-next"${rev.index >= rev.queue.length - 1 ? " disabled" : ""}>Next</button>
          <button type="button" class="rev-banner-btn rev-banner-exit" data-action="rev-exit">Exit</button>
        </div>
      </div>`;
    }

    els.arenaInner.innerHTML = `
      ${revBannerHtml}
      <header class="q-head">
        <div class="q-head-left">
          <div class="q-number"><span class="q-number-main">Q${question.qNo}</span><span class="q-number-of">of ${sheet.questions.length}</span></div>
          <span class="q-topic">${esc(question.topic || "General")}</span>
          ${yearLabel ? `<span class="q-year" title="Previous year question">${esc(yearLabel)}</span>` : ""}
        </div>
        <div class="q-tools">
          ${state.timedPractice ? `
          <div class="timer${answered ? " is-answered" : ""}" role="timer" aria-label="Time on this question: ${formatTime(timeSec)}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6M12 2v3"/></svg>
            <span data-timer-display>${formatTime(timeSec)}</span>
          </div>` : ""}
          <button type="button" class="tag-btn tag-btn--timer${state.timedPractice ? " is-active" : ""}" data-action="toggle-timer" aria-pressed="${state.timedPractice}" aria-keyshortcuts="T" title="${state.timedPractice ? "Turn timed practice off (T)" : "Turn timed practice on (T)"}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6M12 2v3"/></svg>
            <span>${state.timedPractice ? "Timer On" : "Timer"}</span><kbd aria-hidden="true">T</kbd>
          </button>
          <button type="button" class="tag-btn tag-btn--fullscreen" data-action="toggle-fullscreen" aria-pressed="${Boolean(fullscreenElement())}" aria-keyshortcuts="F" aria-label="Full screen (F)" title="Full screen (F)">
            <svg class="fs-enter" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg>
            <svg class="fs-exit" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5"/></svg>
            <span data-fullscreen-label>${fullscreenElement() ? "Exit Full Screen" : "Full Screen"}</span><kbd aria-hidden="true">F</kbd>
          </button>
          <div class="lang-toggle" role="group" aria-label="Question language">
            <button type="button" class="lang-btn${!useHindi ? " is-active" : ""}" data-action="lang-en" aria-pressed="${!useHindi}" title="English (L toggles)">EN</button>
            <span class="lang-sep" aria-hidden="true">/</span>
            <button type="button" class="lang-btn${useHindi ? " is-active" : ""}" data-action="lang-hi" aria-pressed="${useHindi}"${hasHindi ? "" : " disabled"} title="${hasHindi ? "Hindi (L toggles)" : "Hindi text is not available"}">HI</button>
          </div>
          <div class="font-size-toggle" role="group" aria-label="Reading text size">
            <button type="button" class="font-btn" data-action="font-dec" aria-label="Decrease text size" title="Smaller question text"${state.fontScaleIndex <= 0 ? " disabled" : ""}>A−</button>
            <button type="button" class="font-btn font-btn--value" data-action="font-reset" aria-label="Reset text size to 100%" title="Reset text size"><span data-font-size-label>${Math.round(FONT_SCALES[state.fontScaleIndex] * 100)}%</span></button>
            <button type="button" class="font-btn" data-action="font-inc" aria-label="Increase text size" title="Larger question text"${state.fontScaleIndex >= FONT_SCALES.length - 1 ? " disabled" : ""}>A+</button>
          </div>
          <button type="button" class="tag-btn tag-btn--hard${isHard ? " is-active" : ""}" data-action="toggle-hard" aria-pressed="${isHard}" aria-keyshortcuts="H" title="Mark as Hard (H)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 14.6 9l6 .8-4.4 4.2 1.1 6L12 17.2 6.7 20l1.1-6L3.4 9.8l6-.8L12 3.5Z"/></svg>
            <span>Hard</span><kbd aria-hidden="true">H</kbd>
          </button>
        </div>
      </header>
      <article class="q-body">
        <div class="q-text" lang="${useHindi ? "hi" : "en"}">${renderRich(questionText)}</div>
        ${imageUrl ? `<figure class="q-figure"><img src="${esc(imageUrl)}" alt="Figure for question ${question.qNo}" loading="lazy"></figure>` : ""}
      </article>
      <div class="options" role="group" aria-label="Answer options">${optionButtons}</div>
      <section class="solution-box" aria-label="Solution">
        <button type="button" class="solution-toggle${state.noteOpen ? " is-open" : ""}" data-action="toggle-note" aria-expanded="${state.noteOpen}" aria-controls="solutionPanel" aria-keyshortcuts="S" title="${state.noteOpen ? "Hide solution (S)" : "Show solution (S)"}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.6 1 1.5 1 2.5h6c0-1 .3-1.9 1-2.5A6 6 0 0 0 12 3Z"/></svg>
          <span>${state.noteOpen ? "Hide Solution" : "Show Solution"}</span>
          <kbd aria-hidden="true">S</kbd>
        </button>
        <div class="solution-panel" id="solutionPanel"${state.noteOpen ? "" : " hidden"}>
          <div class="solution-head">
            <span class="solution-label">Solution</span>
            ${solutionResult}
          </div>
          <div class="solution-content">${solutionHtml}</div>
        </div>
      </section>
      <section class="user-note-box" aria-label="Your note">
        <label class="user-note-label" for="userNoteInput">Your note</label>
        <textarea id="userNoteInput" class="user-note-input" rows="3" placeholder="Write your note for this question..." data-user-note>${esc(record && record.userNote ? record.userNote : "")}</textarea>
        <div class="note-photo" id="notePhotoBox"></div>
      </section>`;
  }

  function renderFooter() {
    const question = getActiveQuestion();
    const filtered = getFilteredQuestions();
    let canNavigate = false;
    if (question && filtered.length > 0) {
      const inFiltered = filtered.some((item) => item.id === question.id);
      canNavigate = filtered.length > 1 || !inFiltered;
    }
    const rev = activeRevision();
    if (rev) {
      els.backBtn.disabled = rev.index <= 0;
      els.nextBtn.disabled = rev.index >= rev.queue.length - 1;
    } else {
      els.backBtn.disabled = !canNavigate;
      els.nextBtn.disabled = !canNavigate;
    }
    els.solutionBtn.disabled = !question;
    els.resetBtn.disabled = !question;
    if (els.editSheetBtn) els.editSheetBtn.disabled = !state.practicing || !getSheet(state.activeSheetId);
    const solutionOpen = Boolean(question && state.noteOpen);
    els.solutionBtn.classList.toggle("is-active", solutionOpen);
    els.solutionBtn.setAttribute("aria-expanded", String(solutionOpen));
    const solutionLabel = els.solutionBtn.querySelector("[data-solution-label]");
    if (solutionLabel) solutionLabel.textContent = solutionOpen ? "Hide Solution" : "Show Solution";
    els.solutionBtn.title = solutionOpen ? "Hide solution (S)" : "Show solution (S)";
  }

  function renderAll(options = {}) {
    const previousScroll = els.arenaScroll.scrollTop;
    els.app.classList.toggle("is-home", !state.practicing);
    els.app.classList.toggle("is-calc", Boolean(state.calc.active));
    renderSidebar();
    renderBreadcrumb();
    renderMobileBar();
    renderTopProgress();
    renderQuestion();
    syncChapterRevisionSheets();
    syncNotePhoto();
    updateFullscreenUI();
    renderRight();
    renderFooter();
    refreshSyncUI();
    mountGoogleButtons();
    els.arenaScroll.scrollTop = options.scrollTop ? 0 : previousScroll;
  }

  // ── Mobile drawers ─────────────────────────────────────────────────────

  function applyInertness() {
    const collapsed = !mobileQuery.matches && state.leftCollapsed;
    els.app.classList.toggle("is-left-collapsed", collapsed);
    els.toggleLeftBtn.classList.toggle("is-collapsed", collapsed);
    const toggleLabel = collapsed ? "Show sheet library" : "Collapse sheet library";
    els.toggleLeftBtn.setAttribute("aria-label", toggleLabel);
    els.toggleLeftBtn.title = toggleLabel;
    els.toggleLeftBtn.setAttribute("aria-expanded", String(!collapsed));

    if (mobileQuery.matches) {
      els.leftSidebar.inert = state.drawer !== "left";
      els.rightSidebar.inert = state.drawer !== "right";
      els.arena.inert = Boolean(state.drawer);
    } else {
      els.leftSidebar.inert = collapsed;
      els.rightSidebar.inert = false;
      els.arena.inert = false;
    }
  }

  function goHome() {
    if (state.calc.active) {
      closeCalcDrill();
      announce("Practice Home.");
      return;
    }
    if (!state.practicing) return;
    exitRevision();
    queueCurrentTime();
    state.practicing = false;
    state.activeSheetId = null;
    state.activeQuestionId = null;
    state.topic = "All";
    state.status = "all";
    state.noteOpen = false;
    saveSettings();
    renderAll({ scrollTop: true });
    closeDrawers({ restoreFocus: false });
    announce("Practice Home.");
  }

  function toggleLeftSidebar() {
    if (mobileQuery.matches) return;
    state.leftCollapsed = !state.leftCollapsed;
    saveSettings();
    applyInertness();
  }

  function openDrawer(side) {
    if (!mobileQuery.matches || state.drawer === side) return;
    state.drawer = side;
    state.drawerTrigger = side === "left" ? els.openLeftBtn : els.openRightBtn;
    els.leftSidebar.classList.toggle("is-open", side === "left");
    els.rightSidebar.classList.toggle("is-open", side === "right");
    els.scrim.hidden = false;
    els.openLeftBtn.setAttribute("aria-expanded", String(side === "left"));
    els.openRightBtn.setAttribute("aria-expanded", String(side === "right"));
    applyInertness();
    window.setTimeout(() => {
      if (state.drawer !== side) return;
      const button = side === "left" ? els.closeLeftBtn : els.closeRightBtn;
      try {
        button.focus({ preventScroll: true });
      } catch (error) {
        button.focus();
      }
    }, 30);
  }

  function closeDrawers(options = {}) {
    const restoreFocus = options.restoreFocus !== false;
    if (!state.drawer) {
      applyInertness();
      return;
    }
    const trigger = state.drawerTrigger;
    state.drawer = null;
    state.drawerTrigger = null;
    els.leftSidebar.classList.remove("is-open");
    els.rightSidebar.classList.remove("is-open");
    els.scrim.hidden = true;
    els.openLeftBtn.setAttribute("aria-expanded", "false");
    els.openRightBtn.setAttribute("aria-expanded", "false");
    applyInertness();
    if (restoreFocus && trigger) {
      try {
        trigger.focus({ preventScroll: true });
      } catch (error) {
        trigger.focus();
      }
    }
  }

  function onViewportChange() {
    if (!mobileQuery.matches) {
      state.drawer = null;
      state.drawerTrigger = null;
      els.leftSidebar.classList.remove("is-open");
      els.rightSidebar.classList.remove("is-open");
      els.scrim.hidden = true;
      els.openLeftBtn.setAttribute("aria-expanded", "false");
      els.openRightBtn.setAttribute("aria-expanded", "false");
    }
    applyInertness();
  }

  // ── Event handlers ─────────────────────────────────────────────────────

  function eventElement(event) {
    return event.target instanceof Element ? event.target : null;
  }

  function bindClick(element, handler) {
    element.addEventListener("click", (event) => {
      if (event.detail > 0) element.blur();
      handler(event);
    });
  }

  function onChapterListClick(event) {
    const target = eventElement(event);
    if (!target) return;

    const viewToggle = target.closest("[data-view-toggle]");
    if (viewToggle && els.chapterList.contains(viewToggle)) {
      if (event.detail > 0) viewToggle.blur();
      setSheetView(viewToggle.getAttribute("data-view-toggle"));
      return;
    }

    const toggle = target.closest("[data-chapter-toggle]");
    if (toggle && els.chapterList.contains(toggle)) {
      const key = toggle.getAttribute("data-chapter-toggle");
      const wasExpanded = state.expanded.has(key);
      if (wasExpanded) state.expanded.delete(key);
      else state.expanded.add(key);
      toggle.setAttribute("aria-expanded", String(!wasExpanded));
      const panel = document.getElementById(toggle.getAttribute("aria-controls"));
      if (panel) panel.hidden = wasExpanded;
      saveSettings();
      if (event.detail > 0) toggle.blur();
      return;
    }

    const deleteButton = target.closest("[data-delete-sheet]");
    if (deleteButton && els.chapterList.contains(deleteButton)) {
      if (event.detail > 0) deleteButton.blur();
      deleteSheetFromCloud(deleteButton.getAttribute("data-delete-sheet"));
      return;
    }

    const sheetButton = target.closest("[data-sheet-id]");
    if (sheetButton && els.chapterList.contains(sheetButton)) {
      switchSheet(sheetButton.getAttribute("data-sheet-id"));
    }
  }

  function onStatusClick(event) {
    const target = eventElement(event);
    if (!target) return;
    const button = target.closest("[data-status]");
    if (!button || !els.statusTabs.contains(button)) return;
    setStatus(button.getAttribute("data-status"));
  }

  function onArenaClick(event) {
    const target = eventElement(event);
    if (!target) return;

    const calcOption = target.closest("[data-calc-option]");
    if (calcOption && els.arenaInner.contains(calcOption)) {
      if (event.detail > 0) calcOption.blur();
      answerCalc(Number(calcOption.getAttribute("data-calc-option")));
      return;
    }

    const calcStart = target.closest("[data-calc-start]");
    if (calcStart && els.arenaInner.contains(calcStart)) {
      if (event.detail > 0) calcStart.blur();
      startCalcDrill(state.calcLog.lastDuration);
      return;
    }

    const calcDuration = target.closest("[data-calc-duration]");
    if (calcDuration && els.arenaInner.contains(calcDuration)) {
      if (event.detail > 0) calcDuration.blur();
      setCalcDuration(Number(calcDuration.getAttribute("data-calc-duration")));
      return;
    }

    const calcEnd = target.closest("[data-calc-end]");
    if (calcEnd && els.arenaInner.contains(calcEnd)) {
      if (event.detail > 0) calcEnd.blur();
      finishCalcDrill("ended");
      return;
    }

    const calcAgain = target.closest("[data-calc-again]");
    if (calcAgain && els.arenaInner.contains(calcAgain)) {
      if (event.detail > 0) calcAgain.blur();
      startCalcDrill(state.calc.durationMin);
      return;
    }

    const calcExit = target.closest("[data-calc-exit]");
    if (calcExit && els.arenaInner.contains(calcExit)) {
      if (event.detail > 0) calcExit.blur();
      closeCalcDrill();
      return;
    }

    const viewToggle = target.closest("[data-view-toggle]");
    if (viewToggle && els.arenaInner.contains(viewToggle)) {
      if (event.detail > 0) viewToggle.blur();
      setSheetView(viewToggle.getAttribute("data-view-toggle"));
      return;
    }

    const revQuestion = target.closest("[data-rev-question]");
    if (revQuestion && els.arenaInner.contains(revQuestion)) {
      if (event.detail > 0) revQuestion.blur();
      openRevisionQuestion(revQuestion.getAttribute("data-rev-question"));
      return;
    }

    const revTask = target.closest("[data-rev-task]");
    if (revTask && els.arenaInner.contains(revTask)) {
      if (event.detail > 0) revTask.blur();
      startRevisionTask(revTask.getAttribute("data-rev-task"));
      return;
    }

    const revHard = target.closest("[data-rev-hard]");
    if (revHard && els.arenaInner.contains(revHard)) {
      if (event.detail > 0) revHard.blur();
      startHardRevision();
      return;
    }

    const revStart = target.closest("[data-rev-start]");
    if (revStart && els.arenaInner.contains(revStart)) {
      if (event.detail > 0) revStart.blur();
      startTodayRevision();
      return;
    }

    const chapRevQr = target.closest("[data-chap-rev-qr]");
    if (chapRevQr && els.arenaInner.contains(chapRevQr)) {
      if (event.detail > 0) chapRevQr.blur();
      toggleChapterRevQr(chapRevQr.getAttribute("data-chap-rev-qr"));
      return;
    }

    const homeSheet = target.closest("[data-home-sheet]");
    if (homeSheet && els.arenaInner.contains(homeSheet)) {
      if (event.detail > 0) homeSheet.blur();
      switchSheet(homeSheet.getAttribute("data-home-sheet"));
      return;
    }

    const optionButton = target.closest("[data-option-index]");
    if (optionButton && els.arenaInner.contains(optionButton)) {
      if (event.detail > 0) optionButton.blur();
      selectOption(Number(optionButton.getAttribute("data-option-index")));
      return;
    }

    const actionButton = target.closest("[data-action]");
    if (!actionButton || !els.arenaInner.contains(actionButton) || actionButton.disabled) return;
    const action = actionButton.getAttribute("data-action");
    if (event.detail > 0) actionButton.blur();

    if (action === "toggle-hard") toggleHard();
    else if (action === "toggle-note") toggleNote();
    else if (action === "lang-en") toggleLanguage("en");
    else if (action === "lang-hi") toggleLanguage("hi");
    else if (action === "toggle-timer") toggleTimedPractice();
    else if (action === "toggle-fullscreen") toggleFullscreen();
    else if (action === "font-dec") stepReadingScale(-1);
    else if (action === "font-inc") stepReadingScale(1);
    else if (action === "font-reset") resetReadingScale();
    else if (action === "rev-prev") stepRevision(-1);
    else if (action === "rev-next") stepRevision(1);
    else if (action === "rev-exit") {
      exitRevision();
      renderAll();
      announce("Revision session ended.");
    }
    else if (action === "clear-filters") clearFilters();
  }

  function onArenaImageError(event) {
    const target = event.target;
    if (target instanceof HTMLImageElement) {
      const figure = target.closest(".q-figure");
      if (figure) figure.hidden = true;
    }
  }

  function onPaletteClick(event) {
    const target = eventElement(event);
    if (!target) return;
    const button = target.closest("[data-question-id]");
    if (!button || !els.paletteGrid.contains(button)) return;
    // If the current cell is clicked, it is not re-rendered. Blur it so Enter
    // returns to "Next question" instead of activating the palette again.
    if (event.detail > 0) button.blur();
    goToQuestion(button.getAttribute("data-question-id"));
  }

  function onKeyDown(event) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.querySelector("dialog[open]")) return;

    const key = event.key.toLowerCase();
    if (key === "escape") {
      if (state.drawer) {
        event.preventDefault();
        closeDrawers();
      }
      return;
    }
    if (state.drawer) return;

    const target = eventElement(event);
    const tag = target ? target.tagName.toLowerCase() : "";
    if (target && (target.isContentEditable || tag === "input" || tag === "textarea" || tag === "select")) return;
    if (state.calc.active) {
      if (!state.calc.finished) {
        const calcKeys = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };
        if (!event.repeat && Object.prototype.hasOwnProperty.call(calcKeys, key)) {
          event.preventDefault();
          answerCalc(calcKeys[key]);
        }
      }
      return;
    }
    const interactive = target ? target.closest("button, a, summary, [role='button'], [contenteditable='true']") : null;

    if (key === "enter") {
      if (interactive) return;
      event.preventDefault();
      if (!event.repeat) navigate(1);
      return;
    }

    if (event.repeat) return;

    if (key === "arrowright") {
      event.preventDefault();
      navigate(1);
      return;
    }
    if (key === "arrowleft") {
      event.preventDefault();
      navigate(-1);
      return;
    }
    if (key === "1" || key === "2" || key === "3" || key === "4") {
      event.preventDefault();
      selectIfUnanswered(Number(key) - 1);
      return;
    }
    switch (key) {
      case "a":
        event.preventDefault();
        selectIfUnanswered(0);
        break;
      case "b":
        event.preventDefault();
        selectIfUnanswered(1);
        break;
      case "c":
        event.preventDefault();
        selectIfUnanswered(2);
        break;
      case "d":
        event.preventDefault();
        selectIfUnanswered(3);
        break;
      case "h":
        event.preventDefault();
        toggleHard();
        break;
      case "s":
        event.preventDefault();
        toggleNote();
        break;
      case "l":
        event.preventDefault();
        toggleLanguage();
        break;
      case "t":
        event.preventDefault();
        toggleTimedPractice();
        break;
      case "f":
        event.preventDefault();
        toggleFullscreen();
        break;
      default:
        break;
    }
  }

  function onVisibilityChange() {
    if (!document.hidden) {
      if (state.notePhoto.status === "ready") refreshNotePhotoMeta();
      if (!state.practicing && state.auth.user) {
        if (state.chapterRev.loaded) loadChapterRevPages({ rerender: true });
        const qr = state.chapterRev.qr;
        if (qr.chapterKey && qr.expiresAt && qr.expiresAt <= Date.now()) loadChapterRevToken(qr.chapterKey);
      }
      return;
    }
    if (document.hidden) {
      queueCurrentTime();
      saveProgress();
      saveQueue();
      saveSettings();
      // Leaving the tab is a checkpoint: flush the elapsed time now instead of
      // leaving it queued for the next debounce window.
      if (state.auth.user && navigator.onLine && queueCount() > 0 && !state.sync.syncing && state.sync.available !== false) {
        syncNow({ pull: false, reason: "hidden", keepalive: true });
      }
    }
  }

  function onPageHide() {
    queueCurrentTime();
    saveProgress();
    saveQueue();
    saveSettings();
    if (state.auth.user && navigator.onLine && queueCount() > 0 && !state.sync.syncing && state.sync.available !== false) {
      syncNow({ pull: false, reason: "pagehide", keepalive: true });
    }
  }

  function bindEvents() {
    bindClick(els.themeToggle, toggleTheme);
    bindClick(els.toggleLeftBtn, toggleLeftSidebar);
    bindClick(els.homeBtn, goHome);
    bindClick(els.backBtn, () => navigate(-1));
    bindClick(els.nextBtn, () => navigate(1));
    bindClick(els.solutionBtn, () => toggleNote());
    bindClick(els.resetBtn, resetCurrent);
    bindClick(els.editSheetBtn, handleEditSheetClick);
    bindClick(els.importBtn, handleImportClick);
    bindClick(els.exportBtn, exportProgress);
    bindClick(els.syncBtn, manualCloudSync);
    bindClick(els.signOutBtn, signOut);

    els.importFile.addEventListener("change", onImportFileSelected);
    els.codeForm.addEventListener("submit", onCodeFormSubmit);
    els.codeCancelBtn.addEventListener("click", () => closeCodeDialog(null));
    els.editCancelBtn.addEventListener("click", () => closeEditDialog(null));
    els.editDialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeEditDialog(null);
    });
    els.editForm.addEventListener("submit", (event) => {
      event.preventDefault();
      closeEditDialog(els.editTextarea.value);
    });
    els.codeDialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeCodeDialog(null);
    });
    els.chapterList.addEventListener("click", onChapterListClick);
    els.statusTabs.addEventListener("click", onStatusClick);
    els.arenaInner.addEventListener("click", onArenaClick);
    els.arenaInner.addEventListener("error", onArenaImageError, true);
    els.arenaInner.addEventListener("input", (event) => {
      const target = event.target;
      if (target && target.matches && target.matches("[data-user-note]") && els.arenaInner.contains(target)) {
        saveUserNoteValue(target.value, false);
        return;
      }
      if (target && target.matches && target.matches("[data-home-search]") && els.arenaInner.contains(target)) {
        const cursor = target.selectionStart;
        state.homeSearch = target.value;
        renderHome();
        const input = els.arenaInner.querySelector("[data-home-search]");
        if (input) {
          input.focus();
          const pos = cursor == null ? input.value.length : Math.min(cursor, input.value.length);
          input.setSelectionRange(pos, pos);
        }
      }
    });
    els.arenaInner.addEventListener("change", (event) => {
      const target = event.target;
      if (target && target.matches && target.matches("[data-user-note]") && els.arenaInner.contains(target)) {
        saveUserNoteValue(target.value, true);
      }
    });
    els.paletteGrid.addEventListener("click", onPaletteClick);

    els.arenaInner.addEventListener("click", (event) => {
      const target = eventElement(event);
      const revDeleteBtn = target ? target.closest("[data-delete-rev-sheet]") : null;
      if (revDeleteBtn && els.arenaInner.contains(revDeleteBtn)) {
        deleteChapterRevPage(revDeleteBtn.getAttribute("data-chapter-key"), revDeleteBtn.getAttribute("data-page-id"));
        return;
      }
      const revOpenBtn = target ? target.closest("[data-open-rev-sheet]") : null;
      if (revOpenBtn && els.arenaInner.contains(revOpenBtn)) {
        const img = revOpenBtn.querySelector("img");
        openNotePhotoViewer(revOpenBtn.getAttribute("data-open-rev-sheet"), img ? img.alt : "Revision sheet page");
        return;
      }
      const deleteBtn = target ? target.closest("[data-delete-photo]") : null;
      if (deleteBtn && els.arenaInner.contains(deleteBtn)) {
        deleteNotePhoto(state.practicing ? getActiveQuestion() : null);
        return;
      }
      const trigger = target ? target.closest("[data-open-photo]") : null;
      if (!trigger || !els.arenaInner.contains(trigger)) return;
      const img = trigger.querySelector("img");
      if (img) openNotePhotoViewer(img.currentSrc || img.src, img.alt);
    });
    if (els.photoCloseBtn) els.photoCloseBtn.addEventListener("click", closeNotePhotoViewer);
    if (els.photoDialog) {
      els.photoDialog.addEventListener("cancel", (event) => {
        event.preventDefault();
        closeNotePhotoViewer();
      });
      els.photoDialog.addEventListener("click", (event) => {
        if (event.target === els.photoDialog) closeNotePhotoViewer();
      });
    }

    els.openLeftBtn.addEventListener("click", () => openDrawer("left"));
    els.openRightBtn.addEventListener("click", () => openDrawer("right"));
    els.closeLeftBtn.addEventListener("click", () => closeDrawers());
    els.closeRightBtn.addEventListener("click", () => closeDrawers());
    els.scrim.addEventListener("click", () => closeDrawers());

    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", onVisibilityChange);
    document.addEventListener("fullscreenchange", updateFullscreenUI);
    document.addEventListener("webkitfullscreenchange", updateFullscreenUI);
    window.addEventListener("pagehide", onPageHide);

    if (typeof mobileQuery.addEventListener === "function") {
      mobileQuery.addEventListener("change", onViewportChange);
    } else if (typeof mobileQuery.addListener === "function") {
      mobileQuery.addListener(onViewportChange);
    }
  }

  // ── Boot ───────────────────────────────────────────────────────────────

  function init() {
    applyTheme(document.documentElement.dataset.theme);

    const settings = loadSettings();
    state.language = settings.language;
    state.leftCollapsed = settings.leftCollapsed;
    state.timedPractice = settings.timedPractice;
    state.sheetView = settings.sheetView;
    state.fontScaleIndex = settings.fontScaleIndex;
    applyReadingScale();
    sheetCode = loadSheetCode();
    state.customSheets = loadCustomSheets();
    setSheets(mergeSheets(getBaseSheets(), state.customSheets));
    state.progress = loadProgress();
    state.revisionHistory = loadRevisionHistory();
    state.revisionPending = loadRevisionPending();
    state.calcLog = loadCalcLog();
    state.sync.clientId = getClientId();
    state.sync.queue = loadQueue();
    state.sync.lastSyncAt = cleanIso(readString(STORAGE.lastSync, "")) || null;

    const chapterKeys = [];
    for (const subject of state.hierarchy) {
      for (const chapter of subject.chapters) chapterKeys.push(chapter.key);
    }
    if (Array.isArray(settings.expandedChapters)) {
      state.expanded = new Set(settings.expandedChapters.filter((key) => chapterKeys.includes(key)));
    } else {
      state.expanded = new Set(chapterKeys);
    }

    // Always open on the practice chooser. No sheet starts until the user picks one.
    state.practicing = false;
    state.activeSheetId = null;
    state.activeQuestionId = null;
    state.topic = "All";
    state.status = "all";
    state.noteOpen = false;

    const pending = queueCount();
    if (!navigator.onLine) {
      state.sync.phase = "offline";
      state.sync.meta = "Offline · saved locally";
    } else if (pending > 0) {
      state.sync.phase = "pending";
      state.sync.meta = pendingMeta(pending);
    } else if (state.sync.lastSyncAt) {
      state.sync.phase = "synced";
      state.sync.meta = syncedMeta(state.sync.lastSyncAt);
    } else {
      state.sync.phase = "local";
      state.sync.meta = "Saved locally";
    }

    bindEvents();
    refreshAuthUI();
    applyInertness();
    renderAll({ scrollTop: true });
    window.setInterval(onTick, 1000);
    window.setInterval(guardWatermark, 1200);

    if (!navigator.onLine) {
      state.sync.phase = "offline";
      state.sync.meta = "Offline · saved locally";
      refreshSyncUI();
      return;
    }
    initAuth();
    syncSheetsFromCloud({ pull: true, reason: "initial" });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

})();
