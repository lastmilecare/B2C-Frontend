/**
 * Hindi display for prescription print only (Devanagari + medical Hindi).
 * Does not mutate stored data.
 */

import {
  transliterateMixedText,
  transliterateProperName,
  transliterateLatinWord,
} from "./romanToDevanagari";

const DEVANAGARI_RE = /[\u0900-\u097F]/;

const EXACT_MAP = {
  male: "पुरुष",
  female: "महिला",
  other: "अन्य",
  tablet: "गोली",
  tablets: "गोली",
  capsule: "कैप्सूल",
  capsules: "कैप्सूल",
  syrup: "शरबत",
  injection: "इंजेक्शन",
  ointment: "मलहम",
  drops: "बूँदें",
  cream: "क्रीम",
  powder: "पाउडर",
  lotion: "लोशन",
  inhaler: "इनहेलर",
  routine: "सामान्य",
  urgent: "तत्काल",
  emergency: "आपातकालीन",
  chc: "सामुदायिक स्वास्थ्य केंद्र (CHC)",
  "district hospital": "जिला अस्पताल",
  specialist: "विशेषज्ञ",
  fit: "फिट",
  "fit with medication": "दवा के साथ फिट",
  "unfit & refer": "अनुपयुक्त एवं रेफर",
  "unfit and refer": "अनुपयुक्त एवं रेफर",
  morning: "सुबह",
  evening: "शाम",
  night: "रात",
  afternoon: "दोपहार",
  "early morning": "ब्रह्म मुहूर्त",
  midnight: "आधी रात",
  "before food": "भोजन से पहले",
  "after food": "भोजन के बाद",
  "before meals": "भोजन से पहले",
  "after meals": "भोजन के बाद",
  "with food": "भोजन के साथ",
  "empty stomach": "खाली पेट",
  "once daily": "दिन में एक बार",
  "twice daily": "दिन में दो बार",
  "thrice daily": "दिन में तीन बार",
  "three times a day": "दिन में तीन बार",
  "two times a day": "दिन में दो बार",
  "one time a day": "दिन में एक बार",
  bd: "दिन में दो बार",
  bid: "दिन में दो बार",
  tid: "दिन में तीन बार",
  tds: "दिन में तीन बार",
  od: "दिन में एक बार",
  qd: "दिन में एक बार",
  qid: "दिन में चार बार",
  hs: "सोते समय",
  stat: "तुरंत",
  noon: "दोपहार",
  bedtime: "सोते समय",
  sos: "आवश्यकता अनुसार",
  prn: "आवश्यकता अनुसार",
  "as needed": "आवश्यकता अनुसार",
  "cost free": "निःशुल्क",
  employee: "कर्मचारी",
  worker: "कार्यकर्ता",
  contractor: "ठेकेदार",
  visitor: "आगंतुक",
  driver: "चालक",
  staff: "कर्मचारी",
  "non employee": "गैर-कर्मचारी",
  "non-employee": "गैर-कर्मचारी",
  dependent: "आश्रित",
  family: "परिवार",
  self: "स्वयं",
  company: "कंपनी",
  ohc: "ओएचसी",
  temporary: "अस्थायी",
  permanent: "स्थायी",
  trainee: "प्रशिक्षु",
  apprentice: "प्रशिक्षु",
  apl: "ए.पी.एल.",
  bpl: "बी.पी.एल.",
  "above poverty line": "गरीबी रेखा से ऊपर (ए.पी.एल.)",
  "below poverty line": "गरीबी रेखा से नीचे (बी.पी.एल.)",
  fever: "बुखार",
  headache: "सिरदर्द",
  cough: "खांसी",
  cold: "सर्दी",
  "body ache": "शरीर में दर्द",
  weakness: "कमजोरी",
  vomiting: "उल्टी",
  diarrhea: "दस्त",
  "abdominal pain": "पेट दर्द",
  "chest pain": "सीने में दर्द",
  "breathing difficulty": "सांस लेने में कठिनाई",
  hypertension: "उच्च रक्तचाप",
  diabetes: "मधुमेह",
  injury: "चोट",
  wound: "घाव",
  allergy: "एलर्जी",
  rest: "आराम",
  take: "लें",
  daily: "रोज़",
};

/** Full instruction / complaint phrases (English → Hindi) */
const SENTENCE_PHRASES = [
  ["take one tablet daily", "रोज़ एक गोली लें"],
  ["take 1 tablet daily", "रोज़ एक गोली लें"],
  ["take one tab daily", "रोज़ एक गोली लें"],
  ["take one capsule daily", "रोज़ एक कैप्सूल लें"],
  ["take one tablet twice daily", "दिन में दो बार एक गोली लें"],
  ["take one tablet three times daily", "दिन में तीन बार एक गोली लें"],
  ["after food", "भोजन के बाद"],
  ["before food", "भोजन से पहले"],
  ["with plenty of water", "पर्याप्त पानी के साथ"],
  ["plenty of fluids", "खूब तरल पदार्थ लें"],
  ["chief complaint", "मुख्य शिकायत"],
];

const PHRASE_REPLACEMENTS = [
  ["Fever", "बुखार"],
  ["fever", "बुखार"],
  ["Headache", "सिरदर्द"],
  ["headache", "सिरदर्द"],
  ["Cough", "खांसी"],
  ["cough", "खांसी"],
  ["Cold", "सर्दी"],
  ["cold", "सर्दी"],
  ["Body ache", "शरीर में दर्द"],
  ["body ache", "शरीर में दर्द"],
  ["Weakness", "कमजोरी"],
  ["weakness", "कमजोरी"],
  ["Vomiting", "उल्टी"],
  ["vomiting", "उल्टी"],
  ["Diarrhea", "दस्त"],
  ["diarrhea", "दस्त"],
  ["Abdominal pain", "पेट दर्द"],
  ["abdominal pain", "पेट दर्द"],
  ["Chest pain", "सीने में दर्द"],
  ["Breathing difficulty", "सांस लेने में कठिनाई"],
  ["Hypertension", "उच्च रक्तचाप"],
  ["Diabetes", "मधुमेह"],
  ["Injury", "चोट"],
  ["Wound", "घाव"],
  ["Allergy", "एलर्जी"],
  ["Follow up", "अनुवर्ती परीक्षण"],
  ["Rest", "आराम"],
  ["Lab test", "प्रयोगशाला परीक्षण"],
  ["X-ray", "एक्स-रे"],
  ["Blood test", "रक्त परीक्षण"],
  ["CBC", "पूर्ण रक्त गणना"],
  ["days", "दिन"],
  ["Days", "दिन"],
  ["day", "दिन"],
  ["Day", "दिन"],
  ["Morning", "सुबह"],
  ["morning", "सुबह"],
  ["Evening", "शाम"],
  ["evening", "शाम"],
  ["Night", "रात"],
  ["night", "रात"],
  ["Afternoon", "दोपहार"],
  ["afternoon", "दोपहार"],
  ["tablet", "गोली"],
  ["Tablets", "गोली"],
  ["Tablet", "गोली"],
  ["Sore throat", "गले में खराश"],
  ["sore throat", "गले में खराश"],
  ["Back pain", "पीठ दर्द"],
  ["back pain", "पीठ दर्द"],
  ["Joint pain", "जोड़ों का दर्द"],
  ["joint pain", "जोड़ों का दर्द"],
  ["Skin rash", "त्वचा पर चकत्ते"],
  ["skin rash", "त्वचा पर चकत्ते"],
  ["Burning urination", "पेशाब में जलन"],
  ["burning urination", "पेशाब में जलन"],
  ["Loose motion", "दस्त"],
  ["loose motion", "दस्त"],
  ["Constipation", "कब्ज"],
  ["constipation", "कब्ज"],
  ["Giddiness", "चक्कर आना"],
  ["giddiness", "चक्कर आना"],
  ["Dizziness", "चक्कर आना"],
  ["dizziness", "चक्कर आना"],
  ["Weakness general", "सामान्य कमजोरी"],
  ["General weakness", "सामान्य कमजोरी"],
  ["Pain abdomen", "पेट दर्द"],
  ["Abdominal discomfort", "पेट में असहजता"],
  ["Breathlessness", "सांस की तकलीफ"],
  ["breathlessness", "सांस की तकलीफ"],
  ["Shortness of breath", "सांस की तकलीफ"],
  ["URTI", "ऊपरी श्वसन संक्रमण"],
  ["Upper respiratory tract infection", "ऊपरी श्वसन पथ संक्रमण"],
  ["Acidity", "अम्लता"],
  ["acidity", "अम्लता"],
  ["Gastritis", "आमाशयशोथ"],
  ["gastritis", "आमाशयशोथ"],
  ["Burning sensation", "जलन की अनुभूति"],
  ["Itching", "खुजली"],
  ["itching", "खुजली"],
  ["Pain", "दर्द"],
  ["pain", "दर्द"],
  ["Swelling", "सूजन"],
  ["swelling", "सूजन"],
  ["Nausea", "मतली"],
  ["nausea", "मतली"],
  ["Malaria", "मलेरिया"],
  ["malaria", "मलेरिया"],
  ["Typhoid", "टाइफाइड"],
  ["typhoid", "टाइफाइड"],
  ["Dengue", "डेंगू"],
  ["dengue", "डेंगू"],
  ["TB", "तपेदिक"],
  ["Asthma", "दमा"],
  ["asthma", "दमा"],
];

/** Medicine table column headings only (Hindi print). Row values stay English except instruction/time display helpers below. */
export const HINDI_MEDICINE_COLUMN_HEADERS = [
  "क्र.सं.",
  "दवा का नाम",
  "प्रकार",
  "खुराक",
  "निर्देश",
  "समय",
  "अवधि",
];

/** Vitals table column headings (Hindi print). Values remain numeric. */
export const getHindiVitalColumnHeaders = (tenantFeatures, { showHb } = {}) => [
  "बीपी (सिस)",
  "बीपी (डाय)",
  "नाड़ी",
  "ऑक्सीजन संतृप्ति",
  "तापमान",
  tenantFeatures?.enableRbsVitalLabel
    ? "यादृच्छिक रक्त शर्करा"
    : "ग्लूकोज",
  "ऊँचाई",
  "वज़न",
  ...(showHb ? ["हीमोग्लोबिन"] : []),
];

/** Bilingual row labels for Hindi prescription print (English / Hindi). */
export const HINDI_PRINT_BILINGUAL_LABELS = {
  remarks: { en: "Complaint Remarks", hi: "शिकायत पर टिप्पणी" },
  labs: { en: "Lab Tests", hi: "प्रयोगशाला परीक्षण" },
  otherLabs: { en: "Other Lab", hi: "अन्य प्रयोगशाला" },
  nextFollowup: { en: "Follow-up (Days)", hi: "अनुवर्ती (दिन)" },
  preventiveAdvice: { en: "Preventive Advice", hi: "निवारक सलाह" },
  history: { en: "History", hi: "इतिहास" },
  otherInstructions: { en: "Other Instructions", hi: "अन्य निर्देश" },
  referrals: { en: "Referred To", hi: "रेफर किया गया" },
  referralUrgency: { en: "Referral Urgency", hi: "रेफरल तात्कालिकता" },
  referralReason: { en: "Referral Reason", hi: "रेफरल का कारण" },
  referralSpecialistArea: {
    en: "Specialist / area for treatment",
    hi: "विशेषज्ञ / उपचार हेतु क्षेत्र",
  },
  referralOutcome: { en: "Referral Outcome", hi: "रेफरल परिणाम" },
  fitnessStatus: { en: "Fitness Status", hi: "फिटनेस स्थिति" },
};

export const bilingualPrintLabel = ({ en, hi }) =>
  hi ? `${en} / ${hi}` : en;

/**
 * Chief complaints: medical Hindi terms only (no Latin transliteration).
 */
export const translateChiefComplaintsForPrint = (value) => {
  if (value === null || value === undefined || value === "") return "-";
  return String(value)
    .split(",")
    .map((part) => {
      const trimmed = part.trim();
      if (!trimmed) return "";
      if (DEVANAGARI_RE.test(trimmed) && !hasLatin(trimmed)) return trimmed;

      const exact = translateExact(trimmed);
      if (exact) return exact;

      return convertTextForHindiPrint(trimmed, { mode: "instruction" });
    })
    .filter(Boolean)
    .join(", ");
};

const hindiTextForBilingual = (value) => {
  if (value === null || value === undefined || value === "") return "";
  const raw = String(value).trim();
  if (!raw) return "";

  if (DEVANAGARI_RE.test(raw) && !hasLatin(raw)) return raw;

  const exact = translateExact(raw);
  if (exact) return exact;

  let text = applySentencePhrases(raw);
  text = applyPhraseReplacements(text);
  return convertTextForHindiPrint(text, { mode: "instruction" });
};

/** English value preserved; Hindi translation appended when different. */
export const bilingualPrintValue = (value) => {
  const en =
    value === null || value === undefined || String(value).trim() === ""
      ? "-"
      : String(value).trim();
  if (en === "-") return "-";

  const hi =
    en.includes(",") && !en.includes("\n")
      ? en
          .split(",")
          .map((p) => hindiTextForBilingual(p.trim()))
          .join(", ")
      : hindiTextForBilingual(en);

  if (!hi || hi === en) return en;
  return `${en} / ${hi}`;
};

const DEGREE_ABBREVIATIONS = new Set([
  "mbbs",
  "md",
  "ms",
  "bams",
  "bhms",
  "bpt",
  "mpt",
  "dnm",
  "dnb",
  "dm",
  "mch",
]);

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeKey = (value) =>
  value === null || value === undefined
    ? ""
    : String(value).trim().toLowerCase();

export const translateExact = (value) => {
  if (value === null || value === undefined || value === "") return value;
  const key = normalizeKey(value);
  if (EXACT_MAP[key]) return EXACT_MAP[key];
  return null;
};

const applySentencePhrases = (text) => {
  let out = String(text);
  const lower = out.toLowerCase().trim();
  for (const [en, hi] of SENTENCE_PHRASES) {
    if (lower === en) return hi;
  }
  const sorted = [...SENTENCE_PHRASES].sort((a, b) => b[0].length - a[0].length);
  for (const [en, hi] of sorted) {
    const re = new RegExp(escapeRegExp(en), "gi");
    out = out.replace(re, hi);
  }
  return out;
};

const applyPhraseReplacements = (text) => {
  let out = String(text);
  const sorted = [...PHRASE_REPLACEMENTS].sort(
    (a, b) => b[0].length - a[0].length,
  );
  for (const [en, hi] of sorted) {
    const re = new RegExp(`\\b${escapeRegExp(en)}\\b`, "gi");
    out = out.replace(re, hi);
  }
  return out;
};

const hasLatin = (text) => /[A-Za-z]/.test(String(text));

/**
 * Medical + instructional text: Hindi terms first, then transliterate remaining Latin.
 */
export const convertTextForHindiPrint = (value, options = {}) => {
  if (value === null || value === undefined || value === "") return value;

  const { mode = "general", transliterateNumbersAsWords = false } = options;
  let text = String(value).trim();
  if (!text) return value;

  if (DEVANAGARI_RE.test(text) && !hasLatin(text)) return text;

  const exact = translateExact(text);
  if (exact) return exact;

  text = applySentencePhrases(text);
  text = applyPhraseReplacements(text);

  if (mode === "name") {
    return transliterateProperName(text);
  }

  if (mode === "address") {
    return transliterateMixedText(text, { transliterateNumbersAsWords });
  }

  return text;
};

/** Category (APL / BPL etc.): mapped Hindi only; other values shown as stored. */
/**
 * Chief complaints for Hindi print: prefer DB name_hindi (diseases master).
 */
export const resolveChiefComplaintsHindiDisplay = (
  chiefComplaints,
  { chiefComplaintsHindi, diseases = [] } = {},
) => {
  if (chiefComplaintsHindi && String(chiefComplaintsHindi).trim()) {
    return String(chiefComplaintsHindi).trim();
  }
  if (chiefComplaints === null || chiefComplaints === undefined) return chiefComplaints;
  const raw = String(chiefComplaints).trim();
  if (!raw) return raw;

  const hindiByName = new Map(
    diseases
      .filter((d) => d?.name)
      .map((d) => [
        String(d.name).toLowerCase().trim(),
        String(d.name_hindi || d.nameHindi || "").trim(),
      ])
      .filter(([, hi]) => hi),
  );

  return raw
    .split(",")
    .map((part) => {
      const english = part.trim();
      if (!english) return "";
      const fromMaster = hindiByName.get(english.toLowerCase());
      if (fromMaster) return fromMaster;
      return translateExact(english) || english;
    })
    .filter(Boolean)
    .join(", ");
};

export const translateCategoryForHindiPrint = (value) => {
  if (value === null || value === undefined || String(value).trim() === "") {
    return value;
  }
  const exact = translateExact(value);
  return exact ?? String(value).trim();
};

export const translateCommaList = (value) => {
  if (value === null || value === undefined || value === "") return value;
  return String(value)
    .split(",")
    .map((part) => convertTextForHindiPrint(part.trim()))
    .join(", ");
};

export const translateGender = (gender) => {
  const exact = translateExact(gender);
  return exact || convertTextForHindiPrint(gender, { mode: "general" });
};

const translateDosage = (row) => {
  const dosage = row?.dosage;
  if (dosage === null || dosage === undefined || dosage === "") return dosage;
  if (row.typeOfMedicine?.toLowerCase() === "syrup") {
    return `${dosage} mL`;
  }
  return String(dosage);
};

export const translateMedicineRow = (row) => {
  if (!row) return row;

  return {
    ...row,
    item: convertTextForHindiPrint(row.item),
    typeOfMedicine:
      translateExact(row.typeOfMedicine) ||
      convertTextForHindiPrint(row.typeOfMedicine),
    remarks: convertTextForHindiPrint(row.remarks, { mode: "instruction" }),
    pillsConsumption: convertTextForHindiPrint(row.pillsConsumption),
    dosage: translateDosage(row),
    duration: row.duration ? `${row.duration} दिन` : row.duration,
  };
};

const translateQualification = (qualification) => {
  if (!qualification) return qualification;
  return String(qualification)
    .split(/(\s+|,)/)
    .map((part) => {
      if (/^\s+$/.test(part) || part === ",") return part;
      const key = part.replace(/\./g, "").toLowerCase();
      if (DEGREE_ABBREVIATIONS.has(key)) return part.toUpperCase();
      if (translateExact(part)) return translateExact(part);
      if (/^[A-Za-z]/.test(part)) return transliterateLatinWord(part);
      return part;
    })
    .join("");
};

/** Org address line for Hindi print header */
export const convertAddressForHindiPrint = (address) => {
  if (!address) return address;
  return convertTextForHindiPrint(address, { mode: "address" });
};

/** Hindi display for medicine instruction / remarks cell (print only). */
export const formatMedicineInstructionForHindiPrint = (value) => {
  if (value === null || value === undefined || String(value).trim() === "") {
    return value;
  }
  return convertTextForHindiPrint(value, { mode: "instruction" });
};

/** Hindi display for preferred time / frequency cell (print only). */
export const formatMedicineTimeForHindiPrint = (value) => {
  if (value === null || value === undefined || String(value).trim() === "") {
    return value;
  }
  const raw = String(value).trim();
  if (DEVANAGARI_RE.test(raw) && !hasLatin(raw)) return raw;

  const exactWhole = translateExact(raw);
  if (exactWhole) return exactWhole;

  // e.g. 1-0-1 → सुबह, रात
  if (/^\d+(\s*-\s*\d+)+$/.test(raw)) {
    const slots = ["सुबह", "दोपहार", "रात"];
    const parts = raw.split("-").map((n) => Number(String(n).trim()));
    const hindi = parts
      .map((n, i) => (n > 0 && slots[i] ? slots[i] : null))
      .filter(Boolean);
    if (hindi.length) return hindi.join(", ");
  }

  const segments = raw
    .split(/[,/|+]+|\s+and\s+|\s*&\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);

  if (segments.length > 1) {
    return segments
      .map((part) => formatMedicineTimeForHindiPrint(part))
      .filter(Boolean)
      .join(", ");
  }

  const fromExact = translateExact(raw);
  if (fromExact) return fromExact;

  let converted = applyPhraseReplacements(raw);
  converted = applySentencePhrases(converted);
  if (converted !== raw) return converted;

  return convertTextForHindiPrint(raw, { mode: "instruction" });
};

/**
 * Returns a shallow copy of prescription list row data with Hindi text for print.
 */
export const translatePrescriptionForHindiPrint = (
  data,
  tenantFeatures = {},
  diseases = [],
) => {
  if (!data) return data;

  const showReferral = tenantFeatures.enableStructuredReferral;
  const showFitness = tenantFeatures.enableFitnessStatus;

  return {
    ...data,
    patientName: transliterateProperName(data.patientName),
    gender: translateGender(data.gender),
    patientType: translateCategoryForHindiPrint(data.patientType),
    chiefComplaints: resolveChiefComplaintsHindiDisplay(data.chiefComplaints, {
      chiefComplaintsHindi: data.chiefComplaintsHindi,
      diseases,
    }),
    remarks: convertTextForHindiPrint(data.remarks, { mode: "instruction" }),
    labs: translateCommaList(data.labs),
    otherLabs: convertTextForHindiPrint(data.otherLabs),
    preventiveAdvice: convertTextForHindiPrint(data.preventiveAdvice, {
      mode: "instruction",
    }),
    history: convertTextForHindiPrint(data.history),
    otherInstructions: convertTextForHindiPrint(data.otherInstructions, {
      mode: "instruction",
    }),
    ...(showReferral
      ? {
          referrals: convertTextForHindiPrint(data.referrals),
          referralUrgency:
            translateExact(data.referralUrgency) ||
            convertTextForHindiPrint(data.referralUrgency),
          referralReason: convertTextForHindiPrint(data.referralReason),
          referralOutcome: convertTextForHindiPrint(data.referralOutcome),
        }
      : {}),
    ...(showFitness
      ? {
          fitnessStatus:
            translateExact(data.fitnessStatus) ||
            convertTextForHindiPrint(data.fitnessStatus),
        }
      : {}),
    doctor: data.doctor
      ? {
          ...data.doctor,
          qualification: translateQualification(data.doctor.qualification),
        }
      : data.doctor,
    adviceList: data.adviceList,
    nextFollowup: data.nextFollowup
      ? `${data.nextFollowup} दिन`
      : data.nextFollowup,
  };
};