/* SSC Maths — Sheet Practice
   Vanilla JS. No build step. Progress lives in localStorage and syncs to D1 in small batches. */
(function () {
  "use strict";

  // ── Constants ─────────────────────────────────────────────────────────

  const STORAGE = {
    progress: "ssc-progress-v1",
    customSheets: "ssc-custom-sheets-v1",
    rules: "ssc-eng-rules-v1",
    rulesSrs: "ssc-rule-srs-v1",
    sheetsPending: "ssc-sheets-pending-v1",
    settings: "ssc-settings-v1",
    queue: "ssc-sync-queue-v1",
    client: "ssc-sync-client-v1",
    lastSync: "ssc-sync-last-v1",
    owner: "ssc-progress-owner-v1",
    theme: "ssc-theme-v1",
    revisionHistory: "ssc-revision-history-v1",
    revisionPending: "ssc-revision-pending-v1",
  };

  const STATUS_TABS = [
    { key: "all", label: "All", dot: "all" },
    { key: "unsolved", label: "Unsolved", dot: "unsolved" },
    { key: "wrong", label: "Wrong", dot: "wrong" },
    { key: "hard", label: "Hard", dot: "hard" },
    { key: "revisit", label: "Revisit", dot: "revisit" },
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
  const ENGLISH_REVISION_PLAN = [
    {
      day: 1,
      label: "Monday",
      short: "Mon",
      tasks: [
        { key: "en-error", label: "Error Spotting", short: "Error Spotting", test: (text) => /error|spotting/.test(text) },
        { key: "en-improvement", label: "Sentence Improvement", short: "Improvement", test: (text) => /improv/.test(text) },
        { key: "en-fillers", label: "Fillers", short: "Fillers", test: (text) => /filler|fill in the blank/.test(text) },
      ],
    },
    {
      day: 2,
      label: "Tuesday",
      short: "Tue",
      tasks: [
        { key: "en-narration", label: "Narration", short: "Narration", test: (text) => /narration|direct.*indirect|reported speech/.test(text) },
        { key: "en-voice", label: "Active–Passive Voice", short: "Voice", test: (text) => /\bvoice\b|passive/.test(text) },
        { key: "en-sva", label: "Subject–Verb Agreement", short: "Subject–Verb", test: (text) => /subject.*verb|agreement/.test(text) },
      ],
    },
    {
      day: 3,
      label: "Wednesday",
      short: "Wed",
      tasks: [
        { key: "en-pqrs", label: "PQRS", short: "PQRS", test: (text) => /\bpqrs\b|para ?jumble|jumble|rearrang|odd sentence/.test(text) },
        { key: "en-cloze", label: "Cloze Test", short: "Cloze", test: (text) => /cloze/.test(text) },
        { key: "en-idioms", label: "Idioms & Phrases", short: "Idioms", test: (text) => /idiom|phrase/.test(text) },
      ],
    },
    {
      day: 4,
      label: "Thursday",
      short: "Thu",
      tasks: [
        { key: "en-synonyms", label: "Synonyms", short: "Synonyms", test: (text) => /synonym/.test(text) },
        { key: "en-antonyms", label: "Antonyms", short: "Antonyms", test: (text) => /antonym/.test(text) },
        { key: "en-oneword", label: "One Word Substitution", short: "One Word", test: (text) => /one word/.test(text) },
      ],
    },
    {
      day: 5,
      label: "Friday",
      short: "Fri",
      tasks: [
        { key: "en-spelling", label: "Spelling", short: "Spelling", test: (text) => /spell/.test(text) },
        { key: "en-prepositions", label: "Prepositions", short: "Prepositions", test: (text) => /preposition/.test(text) },
        { key: "en-tenses", label: "Tenses", short: "Tenses", test: (text) => /tense/.test(text) },
      ],
    },
    {
      day: 6,
      label: "Saturday",
      short: "Sat",
      tasks: [
        { key: "en-rc", label: "Reading Comprehension", short: "RC", test: (text) => /\brc\b|comprehension|passage/.test(text) },
        { key: "en-articles", label: "Articles", short: "Articles", test: (text) => /\barticles?\b/.test(text) },
        { key: "en-conditional", label: "Conditional Sentences", short: "Conditional", test: (text) => /conditional/.test(text) },
      ],
    },
    {
      day: 0,
      label: "Sunday",
      short: "Sun",
      tasks: [
        { key: "en-error", label: "Error Spotting", short: "Error Spotting", test: (text) => /error|spotting/.test(text) },
        { key: "en-narration", label: "Narration", short: "Narration", test: (text) => /narration|direct.*indirect|reported speech/.test(text) },
        { key: "en-rc", label: "Reading Comprehension", short: "RC", test: (text) => /\brc\b|comprehension|passage/.test(text) },
      ],
    },
  ];
  const BASE_SUBJECTS = ["Maths", "English"];
  const ENGLISH_TOPICS = [
    "Error Spotting",
    "Sentence Improvement",
    "Fillers",
    "Cloze Test",
    "Narration",
    "Active–Passive Voice",
    "Subject–Verb Agreement",
    "PQRS",
    "Para Jumbles",
    "Reading Comprehension",
    "Idioms & Phrases",
    "Synonyms",
    "Antonyms",
    "One Word Substitution",
    "Spelling",
    "Prepositions",
    "Tenses",
    "Articles",
    "Conditional Sentences",
    "Sentence Connectors",
  ];
  const VALID_STATUS = new Set(["unsolved", "right", "wrong"]);
  const AUTO_SYNC_DELAY = 12000;
  const SYNC_BATCH_SIZE = 100;
  const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
  const RULES_SHEET_ID = "eng-nb-120-rules";
  const RULES_CHAPTER_ID = "nb-120-rules";
  const RULE_REVIEW_DAYS = [1, 3, 7, 14, 30];
  const RULE_MASTER_STAGE = 4;
  const DAY_MS = 24 * 60 * 60 * 1000;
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
    rulesFile: $("rulesFile"),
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
    rules: [],
    ruleSrs: Object.create(null),
    ruleRun: { active: false, queue: [], index: 0, revealed: false },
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
    subject: "",
    homeSearch: "",
    homeSearchFocused: false,
    homeSuggestIndex: -1,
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
      .replace(/<\/?u>/gi, "")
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

  // ── Safe rich text: **bold**, <u>underline</u>, \frac{a}{b}, newlines ──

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
        if (text.slice(index, index + 3).toLowerCase() === "<u>") {
          const closeAt = text.toLowerCase().indexOf("</u>", index + 3);
          if (closeAt !== -1) {
            html += `<u>${renderRich(text.slice(index + 3, closeAt))}</u>`;
            index = closeAt + 4;
            continue;
          }
        }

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

  function canonicalSubject(value) {
    const trimmed = String(value == null ? "" : value).trim();
    if (!trimmed) return "Maths";
    const key = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, "");
    if (["math", "maths", "mathematics", "quant", "quantitativeaptitude", "arithmetic"].includes(key)) return "Maths";
    if (["english", "eng", "englishlanguage", "englishgrammar"].includes(key)) return "English";
    return trimmed.replace(/\s+/g, " ");
  }

  function normalizeSheet(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new Error("Sheet JSON must be a single sheet object.");
    }

    const subject = canonicalSubject(requireText(raw.subject, "subject", 120));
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

      const en = optionalText(item.en, `questions[${index}].en`, 6000);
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

      const rawImage = item.imageUrl !== undefined && item.imageUrl !== null && item.imageUrl !== "" ? item.imageUrl : item.image;
      let imageUrl = "";
      if (rawImage !== undefined && rawImage !== null && rawImage !== "") {
        const rawUrl = typeof rawImage === "string" ? rawImage.trim() : "";
        if (!rawUrl || !safeImageUrl(rawUrl)) {
          throw new Error(`Question ${position} ("${id}") has an image that is not http(s), relative or an image data URL.`);
        }
        imageUrl = rawUrl;
      }
      const imageAlt = optionalText(item.imageAlt, `questions[${index}].imageAlt`, 300);

      if (!en && !imageUrl) {
        throw new Error(`Question ${position} ("${id}") needs English text or a diagram image.`);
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
        imageAlt,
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

  // ── Nimisha Bansal 120 Rules (English) ─────────────────────────────────

  function compareRules(a, b) {
    return a.ruleNumber - b.ruleNumber || a.id.localeCompare(b.id);
  }

  function normalizeRule(raw, index) {
    const where = `Rule ${index + 1}`;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error(`${where} must be an object.`);
    const id = requireText(raw.id, `rules[${index}].id`, 120);
    if (["__proto__", "constructor", "prototype"].includes(id)) throw new Error(`${where} uses a reserved id.`);
    const rawNumber = raw.rule_number !== undefined ? raw.rule_number : raw.ruleNumber;
    const ruleNumber = Number(rawNumber);
    if (!Number.isInteger(ruleNumber) || ruleNumber < 1 || ruleNumber > 999) {
      throw new Error(`${where} ("${id}") needs a rule_number from 1 to 999.`);
    }
    const topic = optionalText(raw.topic, `rules[${index}].topic`, 300) || `Rule ${ruleNumber}`;
    const rawType = optionalText(raw.type, `rules[${index}].type`, 60).toLowerCase().replace(/[\s-]+/g, "_");
    const question = requireText(raw.question, `rules[${index}].question`, 6000);
    const incorrectSentence = optionalText(
      raw.incorrect_sentence !== undefined ? raw.incorrect_sentence : raw.incorrectSentence,
      `rules[${index}].incorrect_sentence`,
      3000
    );
    const correctSentence = optionalText(
      raw.correct_sentence !== undefined ? raw.correct_sentence : raw.correctSentence,
      `rules[${index}].correct_sentence`,
      3000
    );
    const solution = optionalText(raw.solution, `rules[${index}].solution`, 8000);
    let options = [];
    let answerIndex = null;
    const rawOptions = raw.options;
    if (rawOptions !== undefined) {
      if (!Array.isArray(rawOptions) || rawOptions.length !== 4) {
        throw new Error(`${where} ("${id}") needs options as a list of 4 choices.`);
      }
      options = rawOptions.map((option, optionIndex) =>
        requireText(option, `rules[${index}].options[${optionIndex}]`, 1000)
      );
      const rawAnswer = raw.answer_index !== undefined ? raw.answer_index : raw.answerIndex;
      answerIndex = Number(rawAnswer);
      if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex > 3) {
        throw new Error(`${where} ("${id}") needs answer_index from 0 to 3.`);
      }
    }
    const isMcq = options.length === 4 && answerIndex !== null;
    if (!isMcq && !incorrectSentence && !correctSentence && !solution) {
      throw new Error(`${where} ("${id}") needs incorrect_sentence, correct_sentence, solution or options with answer_index.`);
    }
    return {
      id,
      ruleNumber,
      topic,
      type: rawType || "error_spotting",
      question,
      incorrectSentence,
      correctSentence,
      solution,
      options,
      answerIndex,
    };
  }

  function isMcqRule(rule) {
    return Boolean(rule && Array.isArray(rule.options) && rule.options.length === 4 && Number.isInteger(rule.answerIndex));
  }

  function parseRulesPayload(parsed) {
    let list;
    if (Array.isArray(parsed)) list = parsed;
    else if (parsed && typeof parsed === "object" && Array.isArray(parsed.rules)) list = parsed.rules;
    else if (parsed && typeof parsed === "object") list = [parsed];
    else throw new Error("Rules JSON must be a rule object or a list of rules.");
    if (list.length === 0) throw new Error("The file has no rules.");
    if (list.length > 500) throw new Error("A rules file can contain at most 500 rules.");
    const seen = new Set();
    return list.map((item, index) => {
      const rule = normalizeRule(item, index);
      if (seen.has(rule.id)) throw new Error(`Rule id "${rule.id}" is repeated in this file.`);
      seen.add(rule.id);
      return rule;
    });
  }

  function looksLikeRulesPayload(parsed) {
    const hasRuleFields = (item) => Boolean(
      item && typeof item === "object" && !Array.isArray(item) &&
      ("rule_number" in item || "ruleNumber" in item || "incorrect_sentence" in item || "correct_sentence" in item || "options" in item || "answer_index" in item)
    );
    if (Array.isArray(parsed)) return parsed.some(hasRuleFields);
    if (parsed && typeof parsed === "object") {
      if (Array.isArray(parsed.rules)) return true;
      return hasRuleFields(parsed);
    }
    return false;
  }

  function loadBuiltInRules() {
    const source = window.SSC_RULES && Array.isArray(window.SSC_RULES.rules) ? window.SSC_RULES.rules : [];
    const out = [];
    for (const item of source) {
      try {
        out.push(normalizeRule(item, out.length));
      } catch (error) {
        console.warn("Skipped a built-in rule:", error.message);
      }
    }
    return out;
  }

  function loadRules() {
    const builtIn = loadBuiltInRules();
    const builtInIds = new Set(builtIn.map((rule) => rule.id));
    const raw = readJSON(STORAGE.rules, []);
    const list = Array.isArray(raw) ? raw : [];
    const saved = [];
    let droppedOld = false;
    for (const item of list) {
      try {
        const rule = normalizeRule(item, saved.length);
        // An older imported copy without options is replaced by the built-in MCQ rule.
        if (builtInIds.has(rule.id) && !isMcqRule(rule)) {
          droppedOld = true;
          continue;
        }
        saved.push(rule);
      } catch (error) {
        console.warn("Skipped a saved rule:", error.message);
      }
    }
    if (droppedOld) saveRules(saved);
    const byId = new Map();
    for (const rule of builtIn) byId.set(rule.id, rule);
    for (const rule of saved) byId.set(rule.id, rule);
    return Array.from(byId.values()).sort(compareRules);
  }

  function saveRules(list) {
    return writeJSON(STORAGE.rules, list);
  }

  // ── Rule card scheduling (local spaced repetition) ─────────────────────

  function loadRuleSrs() {
    const raw = readJSON(STORAGE.rulesSrs, {});
    const out = Object.create(null);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    for (const [ruleId, entry] of Object.entries(raw)) {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
      const stage = clampInt(entry.stage, 0, RULE_REVIEW_DAYS.length, 0);
      const days = clampInt(entry.days, 0, 365, stage ? RULE_REVIEW_DAYS[stage - 1] : 0);
      const dueAt = Number(entry.dueAt);
      out[ruleId] = { stage, days, dueAt: Number.isFinite(dueAt) ? dueAt : 0 };
    }
    return out;
  }

  function saveRuleSrs() {
    return writeJSON(STORAGE.rulesSrs, state.ruleSrs);
  }

  function ruleReviewInfo(rule) {
    const status = ruleStatus(rule);
    if (status === "unsolved") return { status, stage: 0, days: 0, dueAt: 0, due: false };
    const entry = state.ruleSrs[rule.id];
    if (entry) {
      return { status, stage: entry.stage, days: entry.days, dueAt: entry.dueAt, due: entry.dueAt <= Date.now() };
    }
    // Cards answered before card scheduling existed: use the saved attempt record.
    const record = state.progress[rule.id];
    const last = record && record.lastAttemptedAt ? Date.parse(record.lastAttemptedAt) : 0;
    if (status === "wrong" || !Number.isFinite(last) || !last) {
      return { status, stage: 0, days: 0, dueAt: 0, due: true };
    }
    const stage = clampInt(record.attempts, 1, RULE_REVIEW_DAYS.length, 1);
    const days = RULE_REVIEW_DAYS[stage - 1];
    const dueAt = last + days * DAY_MS;
    return { status, stage, days, dueAt, due: dueAt <= Date.now() };
  }

  function markRuleReviewed(rule, status) {
    if (!rule) return;
    const now = Date.now();
    const prev = state.ruleSrs[rule.id];
    if (status === "right") {
      const stage = Math.min((prev ? prev.stage : 0) + 1, RULE_REVIEW_DAYS.length);
      const days = RULE_REVIEW_DAYS[stage - 1];
      state.ruleSrs[rule.id] = { stage, days, dueAt: now + days * DAY_MS };
    } else {
      state.ruleSrs[rule.id] = { stage: 0, days: 0, dueAt: now };
    }
    saveRuleSrs();
  }

  function clearRuleReviewed(ruleId) {
    if (!ruleId || !(ruleId in state.ruleSrs)) return;
    delete state.ruleSrs[ruleId];
    saveRuleSrs();
  }

  function ruleById(ruleId) {
    return state.rules.find((rule) => rule.id === ruleId) || null;
  }

  function ruleStatus(rule) {
    const record = rule ? state.progress[rule.id] : null;
    return record && (record.status === "right" || record.status === "wrong") ? record.status : "unsolved";
  }

  function ruleCounts() {
    let right = 0;
    let wrong = 0;
    for (const rule of state.rules) {
      const status = ruleStatus(rule);
      if (status === "right") right += 1;
      else if (status === "wrong") wrong += 1;
    }
    const total = state.rules.length;
    return { total, right, wrong, revised: right + wrong, left: total - right - wrong };
  }

  function ruleDueCount() {
    let due = 0;
    for (const rule of state.rules) {
      if (ruleReviewInfo(rule).due) due += 1;
    }
    return due;
  }

  function ruleMasteredCount() {
    let mastered = 0;
    for (const rule of state.rules) {
      const info = ruleReviewInfo(rule);
      if (info.status === "right" && info.stage >= RULE_MASTER_STAGE) mastered += 1;
    }
    return mastered;
  }

  function ruleTypeLabel(type) {
    const text = String(type || "").replace(/[_-]+/g, " ").trim();
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
  }

  function setRuleStatus(rule, status, chosenIndex) {
    if (!rule) return;
    const existing = state.progress[rule.id];
    const now = nowIso();
    const rated = status === "right" || status === "wrong";
    const selectedOption = rated
      ? (Number.isInteger(chosenIndex) ? chosenIndex : status === "right" ? 0 : 1)
      : null;
    const base = existing || {
      sheetId: RULES_SHEET_ID,
      chapterId: RULES_CHAPTER_ID,
      status: "unsolved",
      selectedOption: null,
      isHard: false,
      isBookmarked: false,
      timeSpentSec: 0,
      attempts: 0,
      lastAttemptedAt: null,
      updatedAt: now,
      userNote: "",
    };
    state.progress[rule.id] = Object.assign({}, base, {
      sheetId: RULES_SHEET_ID,
      chapterId: RULES_CHAPTER_ID,
      status: rated ? status : "unsolved",
      selectedOption,
      attempts: rated ? (base.attempts || 0) + 1 : base.attempts || 0,
      lastAttemptedAt: rated ? now : base.lastAttemptedAt || null,
      updatedAt: now,
    });
    saveProgress();
    enqueueChange(rule.id);
    noteQueueActivity();
    scheduleAutoSync();
  }

  function importRulesPayload(parsed) {
    const incoming = parseRulesPayload(parsed);
    const byId = new Map(state.rules.map((rule) => [rule.id, rule]));
    let added = 0;
    let updated = 0;
    for (const rule of incoming) {
      if (byId.has(rule.id)) updated += 1;
      else added += 1;
      byId.set(rule.id, rule);
    }
    const next = Array.from(byId.values()).sort(compareRules);
    if (!saveRules(next)) throw new Error("Could not save rules in this browser. Storage may be full.");
    state.rules = next;
    exitRuleRun();
    exitRevision();
    state.practicing = false;
    state.activeSheetId = null;
    state.activeQuestionId = null;
    state.topic = "All";
    state.status = "all";
    state.noteOpen = false;
    state.subject = "English";
    state.homeSearch = "";
    state.homeSearchFocused = false;
    state.homeSuggestIndex = -1;
    saveSettings();
    renderAll({ scrollTop: true });
    closeDrawers({ restoreFocus: false });
    const message = `Rules saved: ${added} added${updated ? `, ${updated} updated` : ""}. ${next.length} total.`;
    showToast(message, 4600);
    announce(message);
  }

  function onRulesFileSelected(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      showToast("That file is larger than 2 MB. Import a smaller Rules JSON.", 4600);
      return;
    }
    file.text().then((text) => {
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch (error) {
        showToast("Import failed: the file is not valid JSON.", 4600);
        return;
      }
      try {
        importRulesPayload(parsed);
      } catch (error) {
        showToast(`Import failed: ${error.message || "Invalid rules JSON."}`, 5200);
      }
    }).catch(() => {
      showToast("Could not read that file. Try again.", 4600);
    });
  }

  function openRulesFilePicker() {
    if (!els.rulesFile) return;
    els.rulesFile.value = "";
    els.rulesFile.click();
  }

  function rulesActive() {
    return Boolean(state.ruleRun && state.ruleRun.active && state.rules.length > 0 && activeSubject() === "English");
  }

  function currentRule() {
    const run = state.ruleRun;
    if (!run || !run.active) return null;
    return ruleById(run.queue[run.index]);
  }

  function exitRuleRun() {
    if (!state.ruleRun || !state.ruleRun.active) return;
    state.ruleRun = { active: false, queue: [], index: 0, revealed: false };
  }

  function startRuleRun(mode, startRuleId) {
    if (state.rules.length === 0) {
      showToast("No rule cards are available yet.");
      return;
    }
    state.subject = "English";
    let queue = state.rules.slice().sort(compareRules);
    if (mode === "weak") {
      queue = queue.filter((rule) => ruleStatus(rule) === "wrong");
    } else if (mode === "due") {
      queue = queue.filter((rule) => ruleReviewInfo(rule).due);
    }
    if (queue.length === 0) {
      showToast(mode === "due"
        ? "No cards are due today. Start Cards to learn new rules."
        : mode === "weak" ? "No weak cards yet. Mark cards as Again first." : "No cards in this deck.");
      return;
    }
    let index = startRuleId ? queue.findIndex((rule) => rule.id === startRuleId) : 0;
    if (index < 0) index = 0;
    exitRevision();
    state.practicing = false;
    state.activeSheetId = null;
    state.activeQuestionId = null;
    state.topic = "All";
    state.status = "all";
    state.noteOpen = false;
    state.ruleRun = { active: true, queue: queue.map((rule) => rule.id), index, revealed: false };
    saveSettings();
    renderAll({ scrollTop: true });
    closeDrawers({ restoreFocus: false });
    announce(`Card deck started with ${queue.length} ${queue.length === 1 ? "card" : "cards"}.`);
  }

  function openRuleAt(index) {
    const run = state.ruleRun;
    if (!run || !run.active || index < 0 || index >= run.queue.length) return;
    run.index = index;
    run.revealed = false;
    renderAll({ scrollTop: true });
  }

  function stepRuleRun(direction) {
    const run = state.ruleRun;
    if (!run || !run.active) return;
    openRuleAt(run.index + direction);
  }

  function applyCardFlip(flipped) {
    const card = els.arenaInner.querySelector("[data-rule-card]");
    if (!card) return false;
    card.classList.toggle("is-flipped", flipped);
    const front = card.querySelector(".rc-front");
    const back = card.querySelector(".rc-back");
    // Move focus out of the face that is about to hide, then mark it inert.
    const active = document.activeElement;
    if (flipped && active && front && front.contains(active)) active.blur();
    if (!flipped && active && back && back.contains(active)) active.blur();
    if (front) {
      front.inert = flipped;
      front.setAttribute("aria-hidden", flipped ? "true" : "false");
    }
    if (back) {
      back.inert = !flipped;
      back.setAttribute("aria-hidden", flipped ? "false" : "true");
    }
    const note = els.arenaInner.querySelector("[data-rule-note]");
    if (note) {
      const text = note.getAttribute(flipped ? "data-note-back" : "data-note-front");
      if (text) note.textContent = text;
    }
    return true;
  }

  function toggleRuleAnswer(force) {
    const run = state.ruleRun;
    if (!run || !run.active) return;
    const next = typeof force === "boolean" ? force : !run.revealed;
    if (next === run.revealed) return;
    run.revealed = next;
    if (!applyCardFlip(next)) renderAll();
    renderFooter();
    const rule = currentRule();
    if (rule) {
      if (next) announce(rule.correctSentence ? `Answer shown. Correct sentence: ${plainText(rule.correctSentence)}` : "Answer shown.");
      else announce("Card flipped back to the question.");
    }
  }

  function rateRule(status) {
    const run = state.ruleRun;
    if (!run || !run.active) return;
    if (status !== "right" && status !== "wrong") return;
    const rule = currentRule();
    if (!rule) return;
    if (!run.revealed) {
      toggleRuleAnswer(true);
      return;
    }
    setRuleStatus(rule, status);
    markRuleReviewed(rule, status);
    const info = ruleReviewInfo(rule);
    let repeats = false;
    // A missed card returns once at the end of the same deck.
    if (status === "wrong" && run.queue.indexOf(rule.id) === run.queue.lastIndexOf(rule.id) && run.queue.length < 300) {
      run.queue.push(rule.id);
      repeats = true;
    }
    const hasNext = run.index < run.queue.length - 1;
    if (hasNext) {
      run.index += 1;
      run.revealed = false;
      renderAll({ scrollTop: true });
    } else {
      renderAll();
    }
    const label = status === "right"
      ? `Got it. Next review in ${info.days} ${info.days === 1 ? "day" : "days"}.`
      : repeats ? "Again. This card comes back at the end of the deck." : "Again. This card stays due for review.";
    announce(`Rule ${rule.ruleNumber}: ${label}`);
    if (!hasNext) showToast("Deck complete. All cards in this session are done.");
  }

  function renderRulesPanel() {
    const rules = state.rules;
    const counts = ruleCounts();
    const pct = counts.total ? Math.round((counts.revised / counts.total) * 100) : 0;
    const dueCount = ruleDueCount();
    const masteredCount = ruleMasteredCount();
    const sample = [
      "{",
      '  "meta": { "source": "Nimisha Bansal 120 Rules", "format": "mcq_rules_json", "total_rules": 1, "target_exam": "SSC CGL" },',
      '  "rules": [',
      "    {",
      '      "id": "nb-120-r001",',
      '      "rule_number": 1,',
      '      "topic": "Difference between \'Each\' and \'Every\'",',
      '      "type": "error_spotting",',
      '      "question": "Identify the error in the sentence: ...",',
      '      "incorrect_sentence": "...",',
      '      "correct_sentence": "...",',
      '      "options": ["...", "...", "...", "..."],',
      '      "answer_index": 0,',
      '      "solution": "..."',
      "    }",
      "  ]",
      "}",
    ].join("\n");
    const chips = rules.map((rule) => {
      const status = ruleStatus(rule);
      const info = ruleReviewInfo(rule);
      const label = status === "right" ? "Got it right" : status === "wrong" ? "Need revision" : "Not revised yet";
      const classes = ["nb-cell", `is-${status}`];
      if (info.due) classes.push("is-due");
      return `<button type="button" class="${classes.join(" ")}" data-rule-open="${esc(rule.id)}" aria-label="${esc(`Rule ${rule.ruleNumber}: ${rule.topic}, ${label}${info.due ? ", due for review" : ""}`)}" title="${esc(`Rule ${rule.ruleNumber}: ${rule.topic}${info.due ? " · due for review" : ""}`)}">${rule.ruleNumber}</button>`;
    }).join("");
    const listHtml = rules.length
      ? `<div class="nb-grid" role="group" aria-label="All rules">${chips}</div>
        <div class="palette-legend nb-legend" aria-hidden="true">
          <span><i class="legend-swatch legend-right"></i>Got it right</span>
          <span><i class="legend-swatch legend-wrong"></i>Need practice</span>
          <span><i class="legend-swatch legend-due"></i>Due for review</span>
          <span><i class="legend-swatch legend-current"></i>Click a rule number to open that card</span>
        </div>`
      : `<div class="nb-empty">
          <span class="nb-empty-title">No rules uploaded yet</span>
          <p class="nb-empty-text">Upload your Nimisha Bansal 120 Rules JSON. A file with meta and rules, a plain list of rules, or one rule object all work. Rules stay saved in this browser, and your revision marks sync with Google when you sign in.</p>
          <pre class="nb-sample">${esc(sample)}</pre>
        </div>`;
    return `<section class="nb-rules" aria-label="Nimisha Bansal 120 Rules card deck">
      <header class="nb-head">
        <div class="nb-head-main">
          <div class="home-kicker">English · Grammar Revision</div>
          <h2 class="nb-title">Nimisha Bansal 120 Rules</h2>
          <p class="nb-sub">${counts.total
            ? "A card deck of 120 grammar rules. Recall the fix, flip the card, rate yourself. Cards you miss come back in the same deck, and cards you know return on a 1 → 3 → 7 → 14 → 30 day schedule."
            : "Upload the 120 Rules sheet to start the card deck."}</p>
        </div>
        <div class="nb-actions">
          <button type="button" class="nb-btn" data-rules-import>Import Rules JSON</button>
          ${counts.total ? `<button type="button" class="nb-btn nb-btn--primary" data-rules-start="all">Start Cards</button>` : ""}
          ${counts.total ? `<button type="button" class="nb-btn" data-rules-start="due"${dueCount ? "" : " disabled"}>Review Due${dueCount ? ` (${dueCount})` : ""}</button>` : ""}
          ${counts.total ? `<button type="button" class="nb-btn" data-rules-start="weak"${counts.wrong ? "" : " disabled"}>Weak${counts.wrong ? ` (${counts.wrong})` : ""}</button>` : ""}
        </div>
      </header>
      ${counts.total ? `<div class="nb-stats" aria-label="Deck summary">
        <span class="nb-stat"><strong>${counts.total}</strong> cards</span>
        <span class="nb-stat nb-stat--due"><strong>${dueCount}</strong> due today</span>
        <span class="nb-stat"><strong>${counts.left}</strong> new</span>
        <span class="nb-stat nb-stat--mastered"><strong>${masteredCount}</strong> mastered</span>
      </div>
      <div class="nb-progress" role="img" aria-label="${counts.revised} of ${counts.total} cards revised">
        <div class="nb-progress-track"><span class="nb-progress-fill" style="width:${pct}%"></span></div>
        <span class="nb-progress-label">${pct}% revised</span>
      </div>` : ""}
      ${listHtml}
    </section>`;
  }

  var lastRuleCardId = "";

  function ruleCardChip(info) {
    if (info.status === "unsolved") return { className: "is-new", label: "New" };
    if (info.status === "wrong") return { className: "is-again", label: "Again" };
    if (info.stage >= RULE_MASTER_STAGE) return { className: "is-mastered", label: "Mastered" };
    return { className: "is-learning", label: "Learning" };
  }

  function ruleCardSolution(rule) {
    if (!rule.solution) return "";
    return rule.solution.replace(new RegExp(`^\\s*Rule\\s+${rule.ruleNumber}\\s*[:\\-–—]\\s*`, "i"), "").trim();
  }

  function renderRulePractice() {
    const run = state.ruleRun;
    const rule = currentRule();
    if (!run || !run.active || !rule) {
      exitRuleRun();
      renderHome();
      return;
    }
    const total = run.queue.length;
    const pos = run.index + 1;
    const info = ruleReviewInfo(rule);
    const chip = ruleCardChip(info);
    const typeLabel = ruleTypeLabel(rule.type);
    const flipped = Boolean(run.revealed);
    const entering = lastRuleCardId !== rule.id;
    lastRuleCardId = rule.id;
    const padded = String(rule.ruleNumber).padStart(2, "0");
    const hasWrong = Boolean(rule.incorrectSentence);
    const prompt = hasWrong ? "Fix this sentence" : "Recall this rule";
    const frontText = hasWrong ? rule.incorrectSentence : rule.question;
    const solutionText = ruleCardSolution(rule);
    const nextDays = RULE_REVIEW_DAYS[Math.min(info.stage + 1, RULE_REVIEW_DAYS.length) - 1];
    const noteFront = "Say the fix in your head. Tap the card or press Space to flip.";
    const noteBack = info.status === "wrong"
      ? "Again brings this card back at the end of this deck."
      : `Got it schedules the next review in ${nextDays} ${nextDays === 1 ? "day" : "days"}.`;
    const faces = `
      <div class="rc-face rc-front"${flipped ? ' aria-hidden="true" inert' : ""}>
        <button type="button" class="rc-flip-hit" data-rule-flip aria-label="${esc(`Rule ${rule.ruleNumber}: ${prompt}. Flip the card to see the answer.`)}">
          <span class="rc-face-top">
            <span class="rc-tag">Rule ${esc(padded)}</span>
            <span class="rc-chip ${chip.className}">${chip.label}</span>
          </span>
          <span class="rc-topic">${esc(rule.topic)}</span>
          <span class="rc-prompt">${prompt}</span>
          <span class="rc-sentence">${renderRich(frontText)}</span>
          <span class="rc-flip-hint">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 0 1 15.5-6.2M21 12a9 9 0 0 1-15.5 6.2M18.5 2v4h-4M5.5 22v-4h4"/></svg>
            <span>Tap to flip</span>
            <kbd aria-hidden="true">Space</kbd>
          </span>
        </button>
      </div>
      <div class="rc-face rc-back"${flipped ? "" : ' aria-hidden="true" inert'}>
        <div class="rc-face-top">
          <span class="rc-tag">Rule ${esc(padded)}</span>
          <span class="rc-chip ${chip.className}">${chip.label}</span>
        </div>
        <div class="rc-topic rc-topic--back">${esc(rule.topic)}</div>
        ${hasWrong || rule.correctSentence ? `<div class="rc-lines">
          ${hasWrong ? `<div class="rc-line rc-line--bad"><span class="rc-line-tag">Wrong</span><p>${renderRich(rule.incorrectSentence)}</p></div>` : ""}
          ${rule.correctSentence ? `<div class="rc-line rc-line--good"><span class="rc-line-tag">Right</span><p>${renderRich(rule.correctSentence)}</p></div>` : ""}
        </div>` : `<div class="rc-lines"><div class="rc-line"><p>${renderRich(rule.question)}</p></div></div>`}
        ${solutionText ? `<div class="rc-why"><span class="rc-why-tag">The rule</span><p>${renderRich(solutionText)}</p></div>` : ""}
        <div class="rc-rate" role="group" aria-label="Rate this card">
          <button type="button" class="rc-rate-btn rc-rate-btn--again" data-rule-rate="wrong"><span>Again</span><kbd aria-hidden="true">1</kbd></button>
          <button type="button" class="rc-rate-btn rc-rate-btn--got" data-rule-rate="right"><span>Got it</span><kbd aria-hidden="true">2</kbd></button>
        </div>
      </div>`;

    els.arenaInner.innerHTML = `
      <header class="q-head">
        <div class="q-head-left">
          <div class="q-number"><span class="q-number-main">Card ${pos}</span><span class="q-number-of">of ${total}</span></div>
          ${typeLabel ? `<span class="q-topic">${esc(typeLabel)}</span>` : ""}
        </div>
        <div class="q-tools">
          <div class="font-size-toggle" role="group" aria-label="Reading text size">
            <button type="button" class="font-btn" data-action="font-dec" aria-label="Decrease text size" title="Smaller text"${state.fontScaleIndex <= 0 ? " disabled" : ""}>A−</button>
            <button type="button" class="font-btn font-btn--value" data-action="font-reset" aria-label="Reset text size to 100%" title="Reset text size"><span data-font-size-label>${Math.round(FONT_SCALES[state.fontScaleIndex] * 100)}%</span></button>
            <button type="button" class="font-btn" data-action="font-inc" aria-label="Increase text size" title="Larger text"${state.fontScaleIndex >= FONT_SCALES.length - 1 ? " disabled" : ""}>A+</button>
          </div>
        </div>
      </header>
      <section class="rc-deck" aria-label="Grammar rule card">
        <div class="rc-stage${entering ? " is-entering" : ""}">
          <div class="rc-card${flipped ? " is-flipped" : ""}" data-rule-card>
            ${faces}
          </div>
        </div>
        <p class="rc-note" data-rule-note data-note-front="${esc(noteFront)}" data-note-back="${esc(noteBack)}">${esc(flipped ? noteBack : noteFront)}</p>
      </section>`;
  }

  function renderRuleRight() {
    const run = state.ruleRun;
    const counts = ruleCounts();
    let sessionDone = 0;
    for (const id of run.queue) {
      const item = ruleById(id);
      if (item && ruleStatus(item) !== "unsolved") sessionDone += 1;
    }
    const sessionPct = run.queue.length ? Math.round((sessionDone / run.queue.length) * 100) : 0;
    els.rightSheetName.textContent = "Nimisha Bansal 120 Rules";
    els.progressCard.innerHTML = `
      <div class="progress-top">
        <div class="progress-big" role="img" aria-label="${counts.revised} of ${counts.total} rules revised">
          <span class="progress-big-num">${counts.revised}</span>
          <span class="progress-big-den">/ ${counts.total}</span>
        </div>
        <div class="progress-caption">
          <span class="progress-caption-label">revised</span>
          <span class="progress-caption-pct">${counts.total ? Math.round((counts.revised / counts.total) * 100) : 0}%</span>
        </div>
      </div>
      <div class="accuracy-row">
        <span class="accuracy-label">Session</span>
        <span class="accuracy-value">${sessionDone} / ${run.queue.length}</span>
      </div>
      <div class="accuracy-bar" aria-hidden="true"><div class="accuracy-fill" style="width:${sessionPct}%"></div></div>
      <div class="breakdown">
        <div class="stat"><span class="stat-label">Right</span><span class="stat-value stat-value--right">${counts.right}</span></div>
        <div class="stat"><span class="stat-label">Weak</span><span class="stat-value stat-value--wrong">${counts.wrong}</span></div>
        <div class="stat"><span class="stat-label">Left</span><span class="stat-value">${counts.left}</span></div>
        <div class="stat"><span class="stat-label">In session</span><span class="stat-value">${run.queue.length}</span></div>
      </div>`;
    els.paletteMeta.textContent = `${run.index + 1} of ${run.queue.length}`;
    els.paletteGrid.innerHTML = run.queue.map((id, index) => {
      const item = ruleById(id);
      if (!item) return "";
      const status = ruleStatus(item);
      const current = index === run.index;
      const classes = ["palette-cell", `is-${status}`];
      if (current) classes.push("is-current");
      const label = status === "right" ? "Got it right" : status === "wrong" ? "Need revision" : "Not revised";
      return `<button type="button" class="${classes.join(" ")}" data-rule-jump="${index}"${current ? ' aria-current="true"' : ""} aria-label="${esc(`Rule ${item.ruleNumber}, ${label}`)}" title="${esc(`Rule ${item.ruleNumber}: ${item.topic}`)}">${item.ruleNumber}</button>`;
    }).join("");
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
      subject: typeof safe.subject === "string" ? safe.subject : "",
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
      subject: activeSubject(),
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

  function subjectTabs() {
    const names = BASE_SUBJECTS.slice();
    for (const sheet of state.sheets) {
      const name = sheet.subject;
      if (name && !names.includes(name)) names.push(name);
    }
    return names;
  }

  function activeSubject() {
    const name = canonicalSubject(state.subject || "Maths");
    return subjectTabs().includes(name) ? name : "Maths";
  }

  function activeSubjectSheets() {
    const name = activeSubject();
    return state.sheets.filter((sheet) => sheet.subject === name);
  }

  function subjectSheetCount(name) {
    let count = 0;
    for (const sheet of state.sheets) {
      if (sheet.subject === name) count += 1;
    }
    return count;
  }

  function initialSubject(stored) {
    const tabs = subjectTabs();
    const wanted = canonicalSubject(stored || "");
    if (typeof stored === "string" && stored.trim() && tabs.includes(wanted)) return wanted;
    if (state.sheets.some((sheet) => sheet.subject === "Maths")) return "Maths";
    if (state.sheets.some((sheet) => sheet.subject === "English")) return "English";
    return "Maths";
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

  function subjectHasPyqToggle(name) {
    return canonicalSubject(name) !== "English";
  }

  function pyqViewEnabled() {
    return subjectHasPyqToggle(activeSubject());
  }

  function activeSheetView() {
    return pyqViewEnabled() && state.sheetView === "pyq" ? "pyq" : "sheets";
  }

  function revisionEnabled() {
    return canonicalSubject(activeSubject()) !== "English";
  }

  function qrEnabled() {
    return canonicalSubject(activeSubject()) !== "English";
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
      case "revisit":
        return Boolean(record && record.isBookmarked);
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
    const counts = { all: 0, unsolved: 0, wrong: 0, hard: 0, revisit: 0 };
    for (const question of getTopicQuestions(sheet)) {
      counts.all += 1;
      const record = state.progress[question.id];
      const status = record ? record.status : "unsolved";
      if (status === "unsolved") counts.unsolved += 1;
      else if (status === "wrong") counts.wrong += 1;
      if (record && record.isHard) counts.hard += 1;
      if (record && record.isBookmarked) counts.revisit += 1;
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
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || typeof document.startViewTransition !== "function") {
      applyTheme(next);
      return;
    }
    // Circular reveal from the theme button: the new theme expands over the old one.
    const rect = els.themeToggle.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    try {
      const transition = document.startViewTransition(() => applyTheme(next));
      transition.ready.then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          {
            duration: 540,
            easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      }).catch(() => {});
    } catch (error) {
      applyTheme(next);
    }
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
    if (rulesActive()) {
      stepRuleRun(direction);
      return;
    }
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
    exitRevision();
    exitRuleRun();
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
    exitRuleRun();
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

  function toggleRevisit() {
    const question = getActiveQuestion();
    if (!question) return;
    const record = ensureProgress(question.id);
    const nextRevisit = !record.isBookmarked;
    updateProgress(question.id, { isBookmarked: nextRevisit });
    if (!reconcileAfterFilterSensitiveEdit(question.id)) renderAll();
    announce(nextRevisit ? `Question ${question.qNo} marked for revisit.` : `Revisit tag removed from question ${question.qNo}.`);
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
    if (rulesActive()) {
      toggleRuleAnswer(force);
      return;
    }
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
    if (!qrEnabled()) {
      box.innerHTML = "";
      return;
    }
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
    if (!qrEnabled()) {
      if (!np.questionId && !np.userId) {
        stopNotePhotoTimer();
        return;
      }
      resetNotePhoto("", "");
      return;
    }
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
    if (!revisionEnabled()) return;
    const cr = state.chapterRev;
    const user = state.auth.user;
    const userId = user ? user.id : "";
    if (state.practicing && cr.qr.chapterKey) closeChapterRevQr();
    if (cr.userId !== userId) resetChapterRev(userId);
    if (!user) return;
    if (!cr.loaded && !cr.loading) loadChapterRevPages({ rerender: true });
  }

  function renderChapterRevision(chapter) {
    if (!revisionEnabled()) return "";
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
    if (rulesActive()) {
      const rule = currentRule();
      if (!rule) return;
      state.ruleRun.revealed = false;
      setRuleStatus(rule, "unsolved");
      clearRuleReviewed(rule.id);
      renderAll();
      announce(`Rule ${rule.ruleNumber} reset.`);
      return;
    }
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
      const sessionCode = sessionStorage.getItem(SHEET_CODE_SESSION_KEY) || "";
      if (sessionCode) return sessionCode;
    } catch (error) {
      /* Session storage can be blocked; try local storage next. */
    }
    try {
      return localStorage.getItem(SHEET_CODE_SESSION_KEY) || "";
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
    try {
      if (sheetCode) localStorage.setItem(SHEET_CODE_SESSION_KEY, sheetCode);
      else localStorage.removeItem(SHEET_CODE_SESSION_KEY);
    } catch (error) {
      /* Local storage can be blocked; the rest of the app still works. */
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
      if (looksLikeRulesPayload(parsed)) {
        importRulesPayload(parsed);
        return;
      }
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
    const scoped = activeSubjectSheets();
    const pyq = scoped.filter(isPyqSheet).length;
    return { sheets: scoped.length - pyq, pyq };
  }

  function renderSubjectToggle(scope) {
    const tabs = subjectTabs();
    if (tabs.length === 0) return "";
    const active = activeSubject();
    const options = tabs.map((name) => {
      const isActive = name === active;
      const sheets = subjectSheetCount(name);
      return `<button type="button" class="subject-toggle-btn${isActive ? " is-active" : ""}" role="tab" aria-selected="${isActive}" data-subject-toggle="${esc(name)}" data-subject-scope="${scope}">` +
        `<span class="subject-toggle-label">${esc(name)}</span>` +
        `<span class="subject-toggle-count" title="${sheets} ${sheets === 1 ? "sheet" : "sheets"}">${sheets}</span>` +
        "</button>";
    }).join("");
    return `<div class="subject-toggle" role="tablist" aria-label="Choose subject">${options}</div>`;
  }

  function setSubject(name) {
    const next = canonicalSubject(name);
    if (next === activeSubject() && !rulesActive()) return;
    if (state.practicing || rulesActive()) {
      exitRevision();
      exitRuleRun();
      queueCurrentTime();
      state.practicing = false;
      state.activeSheetId = null;
      state.activeQuestionId = null;
      state.topic = "All";
      state.status = "all";
      state.noteOpen = false;
    }
    state.subject = next;
    state.homeSearch = "";
    state.homeSearchFocused = false;
    state.homeSuggestIndex = -1;
    saveSettings();
    renderAll({ scrollTop: true });
    closeDrawers({ restoreFocus: false });
    announce(`${next} section.`);
  }

  function renderViewToggle(scope, counts) {
    if (!pyqViewEnabled()) return "";
    const view = activeSheetView();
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
      const subjectName = activeSubject();
      const scoped = activeSubjectSheets();
      const split = splitHierarchy(scoped);
      const showPyq = pyqViewEnabled();
      const view = activeSheetView();
      const html = [renderSubjectToggle("sidebar"), renderViewToggle("sidebar", sheetViewCounts())];
      const counter = { value: 0 };
      if (scoped.length === 0) {
        html.push(`<p class="side-empty">No ${esc(subjectName)} sheets yet. Import a Sheet JSON with "subject": "${esc(subjectName)}".</p>`);
      } else if (view === "pyq") {
        if (split.pyq.length > 0) html.push(renderSidebarTree(split.pyq, activeId, counter));
        else html.push(`<p class="side-empty">No ${esc(subjectName)} PYQ sheets yet. Import a sheet with "sheetType": "pyq".</p>`);
      } else {
        const tree = showPyq ? split.regular : buildHierarchy(scoped);
        if (tree.length > 0) html.push(renderSidebarTree(tree, activeId, counter));
        else html.push(`<p class="side-empty">No ${esc(subjectName)} practice sheets yet. Import a Sheet JSON file below.</p>`);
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
    if (rulesActive()) {
      const run = state.ruleRun;
      const rule = currentRule();
      const sep = '<svg class="breadcrumb-sep" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
      els.breadcrumb.innerHTML = [
        '<span class="breadcrumb-seg">120 Rules</span>',
        sep,
        `<span class="breadcrumb-seg breadcrumb-seg--current">${rule ? `Rule ${rule.ruleNumber}` : "Rules"} · ${run.index + 1} of ${run.queue.length}</span>`,
      ].join("");
      return;
    }
    const sheet = getActiveSheet();
    if (!state.practicing || !sheet) {
      els.breadcrumb.innerHTML = "";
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
    if (rulesActive()) {
      const run = state.ruleRun;
      const rule = currentRule();
      els.mobileChapter.textContent = "120 Rules";
      els.mobileSheet.textContent = rule ? `Rule ${rule.ruleNumber} · ${run.index + 1} of ${run.queue.length}` : "Nimisha Bansal";
      els.mobileProgress.textContent = `${run.index + 1}/${run.queue.length}`;
      return;
    }
    const sheet = getActiveSheet();
    if (!sheet) {
      els.mobileChapter.textContent = "SSC CGL";
      els.mobileSheet.textContent = "Maths & English";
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
    if (rulesActive()) {
      const run = state.ruleRun;
      const value = run.queue.length ? Math.round(((run.index + 1) / run.queue.length) * 100) : 0;
      els.topProgressFill.style.width = `${value}%`;
      els.topProgress.setAttribute("aria-valuenow", String(value));
      els.topProgress.setAttribute("aria-valuetext", `Rule ${run.index + 1} of ${run.queue.length}`);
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
      if (record && record.isBookmarked) classes.push("is-revisit");
      if (isCurrent) classes.push("is-current");

      const labels = [`Question ${question.qNo}`, status === "right" ? "Right" : status === "wrong" ? "Wrong" : "Unsolved"];
      if (question.year) labels.push(/^\d{4}$/.test(question.year) ? `Year ${question.year}` : question.year);
      if (record && record.isHard) labels.push("Hard");
      if (record && record.isBookmarked) labels.push("Revisit");
      if (isCurrent) labels.push("Current");
      return `<button type="button" class="${classes.join(" ")}" data-question-id="${esc(question.id)}"${isCurrent ? ' aria-current="true"' : ""} aria-label="${esc(labels.join(", "))}" title="${esc(labels.slice(0, -1).join(" · ") || labels[0])}">${question.qNo}</button>`;
    }).join("");
  }

  function renderRight() {
    if (rulesActive()) {
      renderRuleRight();
      return;
    }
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

  function revisionPlanForSubject() {
    return activeSubject() === "English" ? ENGLISH_REVISION_PLAN : REVISION_PLAN;
  }

  function revisionPlanForDay(dayIndex) {
    const plan = revisionPlanForSubject();
    return plan.find((entry) => entry.day === dayIndex) || plan[0];
  }

  function buildRevisionDay(entry, todayKey) {
    const baseTarget = entry.tasks.length >= 3 ? 15 : entry.tasks.length === 2 ? 20 : 25;
    const scopedSheets = activeSubjectSheets();
    const allChapters = [];
    for (const subject of buildHierarchy(scopedSheets)) {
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
    for (const sheet of scopedSheets) {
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
    if (!revisionEnabled()) return "";
    const now = new Date();
    const todayKey = localDateKey(now);
    const dayIndex = now.getDay();
    const today = buildRevisionDay(revisionPlanForDay(dayIndex), todayKey);
    const pct = today.totalTarget ? Math.round((today.totalDone / today.totalTarget) * 100) : 0;
    const complete = today.totalTarget > 0 && today.totalDone >= today.totalTarget;
    const left = Math.max(0, today.totalTarget - today.totalDone);
    const nowOffset = (dayIndex + 6) % 7;

    const weekHtml = revisionPlanForSubject().map((entry) => {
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
    if (!revisionEnabled()) return null;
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

  function homeChapterMatches(chapterName, query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return false;
    const haystack = String(chapterName || "").toLowerCase();
    if (haystack.includes(q)) return true;
    const qCompact = q.replace(/[^a-z0-9]/g, "");
    const chapterInitials = homeSearchInitials(chapterName);
    if (qCompact && chapterInitials.includes(qCompact)) return true;
    const tokens = q.split(/\s+/).filter(Boolean);
    const words = haystack.split(/[^a-z0-9]+/).filter(Boolean);
    return tokens.every((token) => {
      const tokenCompact = token.replace(/[^a-z0-9]/g, "");
      return words.some((word) => word === token || word.startsWith(token) || word.includes(token)) ||
        (tokenCompact && chapterInitials.includes(tokenCompact));
    });
  }

  function homeChapterSuggestions(query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return [];
    const seen = new Map();
    const out = [];
    for (const sheet of activeSubjectSheets()) {
      const chapterName = sheet.chapterName || "";
      const subject = sheet.subject || "";
      if (!homeChapterMatches(chapterName, q)) continue;
      const key = chapterKeyFor(subject, sheet.chapterId);
      let item = seen.get(key);
      if (!item) {
        item = { subject, chapterName, sheets: 0, questions: 0, pyq: 0, regular: 0, order: out.length };
        seen.set(key, item);
        out.push(item);
      }
      item.sheets += 1;
      item.questions += sheet.questions.length;
      if (isPyqSheet(sheet)) item.pyq += 1;
      else item.regular += 1;
    }
    for (const item of out) {
      item.sheetView = !pyqViewEnabled() ? "sheets" : state.sheetView === "pyq" && item.pyq > 0 ? "pyq" : item.regular > 0 ? "sheets" : "pyq";
    }
    const qCompact = q.replace(/[^a-z0-9]/g, "");
    const rank = (item) => {
      const name = item.chapterName.toLowerCase();
      const initials = homeSearchInitials(item.chapterName);
      if (name === q) return 0;
      if (name.startsWith(q)) return 1;
      if (qCompact && initials.startsWith(qCompact)) return 2;
      if (name.split(/[^a-z0-9]+/).some((word) => word.startsWith(q))) return 3;
      if (qCompact && initials.includes(qCompact)) return 4;
      return 5;
    };
    return out.sort((a, b) => rank(a) - rank(b) || a.order - b.order).slice(0, 8);
  }

  function updateHomeSuggestActive() {
    const list = els.arenaInner.querySelector(".home-suggest");
    if (!list) return;
    for (const item of list.querySelectorAll("[data-home-suggest-index]")) {
      const index = Number(item.getAttribute("data-home-suggest-index"));
      const active = index === state.homeSuggestIndex;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-selected", String(active));
      if (active) item.scrollIntoView({ block: "nearest" });
    }
  }

  function selectHomeSuggestion(chapterName, view) {
    if (!chapterName) return;
    state.homeSearch = chapterName;
    state.homeSearchFocused = false;
    state.homeSuggestIndex = -1;
    if (pyqViewEnabled() && (view === "pyq" || view === "sheets") && state.sheetView !== view) state.sheetView = view;
    saveSettings();
    renderAll();
    const target = Array.from(els.arenaInner.querySelectorAll(".home-chapter")).find((section) => {
      const nameNode = section.querySelector(".home-chapter-name");
      return nameNode && nameNode.textContent.trim() === chapterName;
    });
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (target) target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    announce(`Showing ${chapterName}.`);
  }

  function homeGreeting() {
    const hour = new Date().getHours();
    let part = "Good Evening";
    if (hour >= 5 && hour < 12) part = "Good Morning";
    else if (hour >= 12 && hour < 17) part = "Good Afternoon";
    else if (hour >= 21 || hour < 5) part = "Good Night";
    const user = state.auth && state.auth.user;
    let name = "";
    if (user && typeof user.name === "string") name = user.name.trim().split(/\s+/)[0] || "";
    else if (user && typeof user.email === "string") name = user.email.split("@")[0] || "";
    return name ? `${part}, ${name}` : part;
  }

  function renderSiteFooter() {
    return `<footer class="site-footer" aria-label="Site footer">
      <div class="site-footer-links">
        <button type="button" class="site-footer-link" data-footer-link="sheets">Practice sheets</button>
        ${revisionEnabled() ? `<button type="button" class="site-footer-link" data-footer-link="revision">Daily Revision</button>` : ""}
        ${pyqViewEnabled() ? `<button type="button" class="site-footer-link" data-footer-link="pyq">PYQ <svg class="site-footer-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></button>` : ""}
      </div>
      <div class="site-footer-brand" aria-hidden="true">sheetspractice</div>
      <div class="site-footer-sticker site-footer-sticker--left" aria-hidden="true">
        <span class="site-footer-sticker-top">PRACTICE</span>
        <span class="site-footer-sticker-bottom">
          <svg class="site-footer-clock" viewBox="0 0 44 44">
            <path d="M8.5 7.5 3 2M35.5 7.5 41 2" fill="none" stroke="#4846a8" stroke-width="3.6" stroke-linecap="round"/>
            <circle cx="22" cy="25" r="15" fill="#ffe765" stroke="#4846a8" stroke-width="3.6"/>
            <path d="M22 25v-8.5M22 25l5.6 3.6" fill="none" stroke="#4846a8" stroke-width="3.6" stroke-linecap="round"/>
          </svg>
          <strong>24|7</strong>
        </span>
      </div>
      <div class="site-footer-sticker site-footer-sticker--right" aria-hidden="true">
        <img src="/icons/sheetspractice-logo.png?v=5" alt="">
      </div>
      <div class="site-footer-bottom">
        <span class="site-footer-copy">Developed with <span class="site-footer-heart" aria-hidden="true">❤️</span> by <strong>Kapil</strong></span>
        <button type="button" class="site-footer-top" data-footer-link="top">Back to top <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>
      </div>
    </footer>`;
  }

  function scrollHomeTo(selector) {
    const node = els.arenaInner.querySelector(selector);
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = reduce ? "auto" : "smooth";
    if (node) node.scrollIntoView({ behavior, block: "start" });
    else els.arenaScroll.scrollTo({ top: 0, behavior });
  }

  function handleFooterLink(kind) {
    if (kind === "top") {
      scrollHomeTo(".home-hero");
      return;
    }
    if (kind === "pyq" || kind === "sheets") {
      if (pyqViewEnabled() && state.sheetView !== kind) setSheetView(kind);
      scrollHomeTo(".home-view-bar");
      return;
    }
    if (!revisionEnabled()) return;
    scrollHomeTo(".rev-card");
  }

  function renderSubjectEmpty(subjectName, view) {
    if (subjectName !== "English") {
      const kind = view === "pyq" ? "PYQ " : "";
      return `<p class="home-pyq-empty">No ${esc(subjectName)} ${kind}sheets yet. Import a Sheet JSON with "subject": "${esc(subjectName)}".</p>`;
    }
    const viewNote = "Each class or practice set becomes a sheet under its chapter.";
    const sample = [
      "{",
      "  \"subject\": \"English\",",
      "  \"chapterId\": \"error-spotting\",",
      "  \"chapterName\": \"Error Spotting\",",
      "  \"sheetId\": \"eng-error-class-01\",",
      "  \"sheetName\": \"Class 01\",",
      "  \"sheetType\": \"pyq\",",
      "  \"questions\": [ ... ]",
      "}",
    ].join("\n");
    return `<section class="home-subject-empty" aria-label="English section setup">
      <div class="home-kicker">English Section</div>
      <h2 class="home-subject-empty-title">English is ready for your QEng PYQ batch.</h2>
      <p class="home-subject-empty-text">Import class-wise sheets with <code>"subject": "English"</code>. ${esc(viewNote)} English chapters stay separate from Maths, with their own progress and search.</p>
      <div class="home-subject-topics" aria-label="Supported English chapters">
        ${ENGLISH_TOPICS.map((topic) => `<span class="home-subject-topic">${esc(topic)}</span>`).join("")}
      </div>
      <pre class="home-subject-sample">${esc(sample)}</pre>
    </section>`;
  }

  function renderHome() {
    if (state.sheets.length === 0) {
      const emptySubject = activeSubject();
      els.arenaInner.innerHTML = `
        <div class="home">
          <div class="empty-state">
            <div class="empty-kicker">Sheet Library</div>
            <h1 class="empty-title">No sheets yet.</h1>
            <p class="empty-text">Import a Sheet JSON file from the sidebar to start practising. Switch to English below to upload the Nimisha Bansal 120 Rules JSON.</p>
          </div>
          <div class="home-view-bar">${renderSubjectToggle("home")}</div>
          ${emptySubject === "English" ? renderRulesPanel() : ""}
          ${renderRevisionCard()}
          ${renderSiteFooter()}
        </div>`;
      return;
    }

    const subjectName = activeSubject();
    const scopedSheets = activeSubjectSheets();
    const scopedEmpty = scopedSheets.length === 0;
    const chapterKeys = new Set();
    for (const sheet of scopedSheets) chapterKeys.add(chapterKeyFor(sheet.subject, sheet.chapterId));
    const allStats = computeStats(scopedSheets.flatMap((sheet) => sheet.questions));
    const chapterCount = chapterKeys.size;
    const sheetCount = scopedSheets.length;
    const questionCount = allStats.total;
    const answeredCount = allStats.answered;
    const progressPct = questionCount > 0 ? Math.round((answeredCount / questionCount) * 100) : 0;

    const homeQuery = String(state.homeSearch || "").trim().toLowerCase();
    const filteredSheets = homeQuery
      ? scopedSheets.filter((sheet) => homeSearchMatches(sheet, homeQuery))
      : scopedSheets;
    const split = splitHierarchy(filteredSheets);
    const showPyq = pyqViewEnabled();
    const view = activeSheetView();
    const viewCounts = sheetViewCounts();
    const regularHtml = renderHomeHierarchy(showPyq ? split.regular : buildHierarchy(filteredSheets));
    const pyqSheetCount = viewCounts.pyq;
    const pyqQuestionCount = scopedSheets.filter(isPyqSheet).reduce((sum, sheet) => sum + sheet.questions.length, 0);
    const sheetsHtml = scopedEmpty
      ? renderSubjectEmpty(subjectName, "sheets")
      : regularHtml || (homeQuery
        ? '<p class="home-pyq-empty">No chapters match your search.</p>'
        : `<p class="home-pyq-empty">No ${esc(subjectName)} practice sheets yet. Import a Sheet JSON file from the sidebar.</p>`);
    const pyqEmpty = homeQuery
      ? '<p class="home-pyq-empty">No PYQ chapters match your search.</p>'
      : `<p class="home-pyq-empty">No ${esc(subjectName)} PYQ sheets yet. Import a sheet JSON with "subject": "${esc(subjectName)}", "sheetType": "pyq" and a "year" on each question.</p>`;
    const pyqHtml = scopedEmpty
      ? renderSubjectEmpty(subjectName, "pyq")
      : split.pyq.length > 0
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

    const suggestions = homeChapterSuggestions(homeQuery);
    const suggestionsHtml = !homeQuery
      ? ""
      : suggestions.length
        ? suggestions.map((item, index) => {
            const active = index === state.homeSuggestIndex;
            return `<button type="button" class="home-suggest-item${active ? " is-active" : ""}" role="option" aria-selected="${active}" data-home-suggest="${esc(item.chapterName)}" data-home-suggest-view="${item.sheetView}" data-home-suggest-index="${index}">
              <svg class="home-suggest-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h9a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z"/><path d="M5 17a3 3 0 0 1 3-3h9"/></svg>
              <span class="home-suggest-copy">
                <span class="home-suggest-name">${esc(item.chapterName)}</span>
                <span class="home-suggest-meta">${esc(item.subject)} · ${item.sheets} ${item.sheets === 1 ? "sheet" : "sheets"} · ${item.questions} ${item.questions === 1 ? "question" : "questions"}</span>
              </span>
              <svg class="home-suggest-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
            </button>`;
          }).join("")
        : `<div class="home-suggest-empty">No chapters found for “${esc(state.homeSearch.trim())}”</div>`;

    els.arenaInner.innerHTML = `
      <div class="home">
        <header class="home-hero">
          <div class="home-hero-top">
            <div class="home-hero-copy">
              <div class="home-greeting">
                <button type="button" class="icon-btn panel-toggle home-panel-toggle" data-home-toggle aria-label="Collapse sheet library" aria-controls="leftSidebar" aria-expanded="true" title="Collapse sheet library">
                  <svg class="panel-icon-collapse" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M16 9l-3 3 3 3"/></svg>
                  <svg class="panel-icon-expand" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M14 9l3 3-3 3"/></svg>
                </button>
                <span class="home-greeting-text">${esc(homeGreeting())}</span>
                <img class="home-greeting-sticker" src="/icons/hanuman-sticker.png?v=1" alt="" width="32" height="32" aria-hidden="true">
              </div>
              <h1 class="home-title">What do you want to <span class="home-title-mark">practice</span> today?</h1>
              <p class="home-text">Pick a chapter and a sheet to begin. Your progress is saved automatically.</p>
            </div>
            <div class="home-search${state.homeSearchFocused && homeQuery ? " is-open" : ""}">
              <svg class="home-search-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
              <input type="search" class="home-search-input" data-home-search placeholder="Search ${esc(subjectName)} chapters…" value="${esc(state.homeSearch)}" aria-label="Search chapters" autocomplete="off" aria-autocomplete="list" aria-controls="homeSuggestList" aria-expanded="${state.homeSearchFocused && Boolean(homeQuery)}">
              <div class="home-suggest" id="homeSuggestList" role="listbox" aria-label="Chapter suggestions">
                ${suggestionsHtml}
              </div>
            </div>
          </div>
          <div class="home-summary" aria-label="Library summary">
            <div class="home-stat"><span class="home-stat-num">${chapterCount}</span><span class="home-stat-label">Chapters</span></div>
            <div class="home-stat"><span class="home-stat-num">${sheetCount}</span><span class="home-stat-label">Sheets</span></div>
            <div class="home-stat"><span class="home-stat-num">${questionCount}</span><span class="home-stat-label">Questions</span></div>
            <div class="home-stat home-stat--answered"><span class="home-stat-num">${answeredCount}</span><span class="home-stat-label">Answered</span></div>
            <div class="home-stat"><span class="home-stat-num">${questionCount - answeredCount}</span><span class="home-stat-label">Left</span></div>
          </div>
          <div class="home-progress" role="img" aria-label="${answeredCount} of ${questionCount} questions answered">
            <div class="home-progress-track"><span class="home-progress-fill" style="width:${progressPct}%"></span></div>
            <span class="home-progress-label">${progressPct}% complete</span>
          </div>
        </header>
        ${scopedEmpty ? "" : renderRevisionCard()}
        ${renderHomeAuth()}
        <div class="home-view-bar">
          ${renderSubjectToggle("home")}
          ${renderViewToggle("home", viewCounts)}
        </div>
        ${subjectName === "English" ? renderRulesPanel() : ""}
        ${bodyHtml}
        ${renderSiteFooter()}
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

  function renderQuestion() {
    if (rulesActive()) {
      renderRulePractice();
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
    const isRevisit = Boolean(record && record.isBookmarked);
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
    const questionText = useHindi ? question.hi : (question.en || question.hi);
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
          <button type="button" class="tag-btn tag-btn--revisit${isRevisit ? " is-active" : ""}" data-action="toggle-revisit" aria-pressed="${isRevisit}" aria-keyshortcuts="R" title="${isRevisit ? "Remove revisit tag (R)" : "Mark for revisit (R)"}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
            <span>Revisit</span><kbd aria-hidden="true">R</kbd>
          </button>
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
        ${questionText ? `<div class="q-text" lang="${useHindi ? "hi" : "en"}">${renderRich(questionText)}</div>` : ""}
        ${imageUrl ? `<figure class="q-figure"><img src="${esc(imageUrl)}" alt="${esc(question.imageAlt || `Figure for question ${question.qNo}`)}" loading="lazy"></figure>` : ""}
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
        ${qrEnabled() ? '<div class="note-photo" id="notePhotoBox"></div>' : ""}
      </section>`;
  }

  function renderFooter() {
    if (rulesActive()) {
      const run = state.ruleRun;
      els.backBtn.disabled = run.index <= 0;
      els.nextBtn.disabled = run.index >= run.queue.length - 1;
      els.solutionBtn.disabled = false;
      els.resetBtn.disabled = false;
      if (els.editSheetBtn) els.editSheetBtn.disabled = true;
      const solutionOpen = Boolean(run.revealed);
      els.solutionBtn.classList.toggle("is-active", solutionOpen);
      els.solutionBtn.setAttribute("aria-expanded", String(solutionOpen));
      const solutionLabel = els.solutionBtn.querySelector("[data-solution-label]");
      if (solutionLabel) solutionLabel.textContent = solutionOpen ? "Hide Answer" : "Show Answer";
      els.solutionBtn.title = solutionOpen ? "Hide answer (S)" : "Show answer (S)";
      return;
    }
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
    els.app.classList.toggle("is-home", !state.practicing && !rulesActive());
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
    const toggleLabel = collapsed ? "Show sheet library" : "Collapse sheet library";
    for (const toggle of document.querySelectorAll(".panel-toggle")) {
      toggle.classList.toggle("is-collapsed", collapsed);
      toggle.setAttribute("aria-label", toggleLabel);
      toggle.title = toggleLabel;
      toggle.setAttribute("aria-expanded", String(!collapsed));
    }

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
    if (!state.practicing && !rulesActive()) return;
    exitRevision();
    exitRuleRun();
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

    const subjectToggle = target.closest("[data-subject-toggle]");
    if (subjectToggle && els.chapterList.contains(subjectToggle)) {
      if (event.detail > 0) subjectToggle.blur();
      setSubject(subjectToggle.getAttribute("data-subject-toggle"));
      return;
    }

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

    const homeToggle = target.closest("[data-home-toggle]");
    if (homeToggle && els.arenaInner.contains(homeToggle)) {
      if (event.detail > 0) homeToggle.blur();
      toggleLeftSidebar();
      return;
    }

    const rulesImport = target.closest("[data-rules-import]");
    if (rulesImport && els.arenaInner.contains(rulesImport)) {
      if (event.detail > 0) rulesImport.blur();
      openRulesFilePicker();
      return;
    }

    const rulesStart = target.closest("[data-rules-start]");
    if (rulesStart && els.arenaInner.contains(rulesStart)) {
      if (event.detail > 0) rulesStart.blur();
      startRuleRun(rulesStart.getAttribute("data-rules-start"));
      return;
    }

    const ruleOpen = target.closest("[data-rule-open]");
    if (ruleOpen && els.arenaInner.contains(ruleOpen)) {
      if (event.detail > 0) ruleOpen.blur();
      startRuleRun("all", ruleOpen.getAttribute("data-rule-open"));
      return;
    }

    const ruleFlip = target.closest("[data-rule-flip]");
    if (ruleFlip && els.arenaInner.contains(ruleFlip)) {
      toggleRuleAnswer();
      return;
    }

    const ruleRate = target.closest("[data-rule-rate]");
    if (ruleRate && els.arenaInner.contains(ruleRate)) {
      if (event.detail > 0) ruleRate.blur();
      rateRule(ruleRate.getAttribute("data-rule-rate"));
      return;
    }

    const homeSuggest = target.closest("[data-home-suggest]");
    if (homeSuggest && els.arenaInner.contains(homeSuggest)) {
      selectHomeSuggestion(homeSuggest.getAttribute("data-home-suggest"), homeSuggest.getAttribute("data-home-suggest-view"));
      return;
    }

    const footerLink = target.closest("[data-footer-link]");
    if (footerLink && els.arenaInner.contains(footerLink)) {
      if (event.detail > 0) footerLink.blur();
      handleFooterLink(footerLink.getAttribute("data-footer-link"));
      return;
    }

    const subjectToggle = target.closest("[data-subject-toggle]");
    if (subjectToggle && els.arenaInner.contains(subjectToggle)) {
      if (event.detail > 0) subjectToggle.blur();
      setSubject(subjectToggle.getAttribute("data-subject-toggle"));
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
    else if (action === "toggle-revisit") toggleRevisit();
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
    const ruleJump = target.closest("[data-rule-jump]");
    if (ruleJump && els.paletteGrid.contains(ruleJump)) {
      if (event.detail > 0) ruleJump.blur();
      openRuleAt(Number(ruleJump.getAttribute("data-rule-jump")));
      return;
    }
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
      if (rulesActive()) {
        if (key === "1") rateRule("wrong");
        else if (key === "2") rateRule("right");
        return;
      }
      selectIfUnanswered(Number(key) - 1);
      return;
    }
    switch (key) {
      case " ":
        if (rulesActive() && !interactive) {
          event.preventDefault();
          toggleRuleAnswer();
        }
        break;
      case "a":
        event.preventDefault();
        if (!rulesActive()) selectIfUnanswered(0);
        break;
      case "b":
        event.preventDefault();
        if (!rulesActive()) selectIfUnanswered(1);
        break;
      case "c":
        event.preventDefault();
        if (!rulesActive()) selectIfUnanswered(2);
        break;
      case "d":
        event.preventDefault();
        if (!rulesActive()) selectIfUnanswered(3);
        break;
      case "h":
        event.preventDefault();
        toggleHard();
        break;
      case "r":
        event.preventDefault();
        if (!rulesActive()) toggleRevisit();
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
    if (els.rulesFile) els.rulesFile.addEventListener("change", onRulesFileSelected);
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
        state.homeSearchFocused = true;
        state.homeSuggestIndex = -1;
        renderHome();
        const input = els.arenaInner.querySelector("[data-home-search]");
        if (input) {
          input.focus();
          const pos = cursor == null ? input.value.length : Math.min(cursor, input.value.length);
          input.setSelectionRange(pos, pos);
        }
      }
    });
    els.arenaInner.addEventListener("focusin", (event) => {
      const target = event.target;
      if (!target || !target.matches || !target.matches("[data-home-search]") || !els.arenaInner.contains(target)) return;
      state.homeSearchFocused = true;
      const wrapper = target.closest(".home-search");
      if (wrapper && state.homeSearch.trim()) wrapper.classList.add("is-open");
    });
    els.arenaInner.addEventListener("focusout", (event) => {
      const target = event.target;
      if (!target || !target.matches || !target.matches("[data-home-search]") || !els.arenaInner.contains(target)) return;
      const wrapper = target.closest(".home-search");
      if (event.relatedTarget && wrapper && wrapper.contains(event.relatedTarget)) return;
      if (!target.isConnected) return;
      state.homeSearchFocused = false;
      state.homeSuggestIndex = -1;
      if (wrapper) wrapper.classList.remove("is-open");
    });
    els.arenaInner.addEventListener("keydown", (event) => {
      const target = event.target;
      if (!target || !target.matches || !target.matches("[data-home-search]") || !els.arenaInner.contains(target)) return;
      const suggestions = homeChapterSuggestions(state.homeSearch);
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (!suggestions.length) return;
        event.preventDefault();
        const dir = event.key === "ArrowDown" ? 1 : -1;
        const count = suggestions.length;
        if (state.homeSuggestIndex < 0) state.homeSuggestIndex = dir > 0 ? 0 : count - 1;
        else state.homeSuggestIndex = (state.homeSuggestIndex + dir + count) % count;
        state.homeSearchFocused = true;
        const wrapper = target.closest(".home-search");
        if (wrapper) wrapper.classList.add("is-open");
        updateHomeSuggestActive();
        return;
      }
      if (event.key === "Enter") {
        if (!suggestions.length) return;
        event.preventDefault();
        const index = state.homeSuggestIndex >= 0 ? state.homeSuggestIndex : 0;
        const pick = suggestions[Math.min(index, suggestions.length - 1)];
        if (pick) selectHomeSuggestion(pick.chapterName, pick.sheetView);
        return;
      }
      if (event.key === "Escape") {
        state.homeSearchFocused = false;
        state.homeSuggestIndex = -1;
        const wrapper = target.closest(".home-search");
        if (wrapper && wrapper.classList.contains("is-open")) {
          event.preventDefault();
          wrapper.classList.remove("is-open");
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

  function dismissAppLoader() {
    const loader = document.getElementById("appLoader");
    if (!loader || loader.classList.contains("app-loader--done")) return;
    const hide = () => {
      loader.classList.add("app-loader--done");
      window.setTimeout(() => loader.remove(), 500);
    };
    // Keep the loader long enough to read, then wait for fonts and one painted frame.
    const minShow = Math.max(0, 520 - performance.now());
    window.setTimeout(() => {
      const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
      Promise.race([fonts, new Promise((resolve) => window.setTimeout(resolve, 700))])
        .then(() => requestAnimationFrame(() => requestAnimationFrame(hide)));
    }, minShow);
  }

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
    state.rules = loadRules();
    setSheets(mergeSheets(getBaseSheets(), state.customSheets));
    state.subject = initialSubject(settings.subject);
    state.progress = loadProgress();
    state.ruleSrs = loadRuleSrs();
    state.revisionHistory = loadRevisionHistory();
    state.revisionPending = loadRevisionPending();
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
    dismissAppLoader();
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
