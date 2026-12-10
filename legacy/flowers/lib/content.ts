import "server-only";

export const DATE_OPTIONS = [
  "Coffee",
  "Restorani",
  "Kino",
  "Gaseirneba da temebi",
  "Siurprizi (me avarchev)",
  "sxva idea (instagramze momcere)",
] as const;

export const FATE_WHEEL_OPTIONS = [
  { label: "ki", positive: true, angle: 0 },
  { label: "ara", positive: false, angle: 36 },
  { label: "100%", positive: true, angle: 72 },
  { label: "ew", positive: false, angle: 108 },
  { label: "ratqmaunda", positive: true, angle: 144 },
  { label: "aratqo", positive: false, angle: 180 },
  { label: "dghesve", positive: true, angle: 216 },
  { label: "araa", positive: false, angle: 252 },
  { label: "kii", positive: true, angle: 288 },
  { label: "obviously", positive: true, angle: 324 },
] as const;

export const FLOWERS_COPY = {
  invitation: {
    byline: "date invite ninucas dachisgan",
    title: "camoxval chemtan dateze?",
    rejections: [
      "eg ghilaki ar mushaobs meore scade",
      "ar mushaobstqo eg ghilaki",
      "meore ghilaki scade aba",
      "Yes roa magas unda daachiro",
    ],
  },
  planner: {
    byline: "kargi xo",
    title: "rogor dateze mivdivart?",
    choose: "aarchie idea:",
    confirm: "Daaconfirme",
    fateTitle: "bediscera",
    fatePrompt: "beds miende. unda cavidet dateze?",
    fateResult: "bedisceram tqva: ",
  },
  confirmation: {
    byline: "(kamerashi gxedav dzaan lamazi xar)",
    title: "Date chanishnulia",
    fallback: "Daascreenshote es da instagramze gamomigzavne, saiti armushaobs 😔💔",
    sent: "Gegma gadagzavnilia maghla",
  },
} as const;
