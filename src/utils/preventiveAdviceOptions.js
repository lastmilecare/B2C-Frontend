/**
 * MHCU preset preventive advice (EN / HI). Serialized with " # " between items.
 */

export const PREVENTIVE_ADVICE_OPTIONS = [
  {
    id: "hydration",
    en: "Drink adequate water and fluids.",
    hi: "पर्याप्त मात्रा में पानी एवं तरल पदार्थों का सेवन करें।",
  },
  {
    id: "low_salt",
    en: "Reduce salt intake in meals.",
    hi: "भोजन में नमक का सेवन कम करें।",
  },
  {
    id: "avoid_fried_sweets",
    en: "Avoid fried foods, high-carbohydrate and sweet foods.",
    hi: "तले-भुने, अधिक कार्बोहाइड्रेट एवं मीठे खाद्य पदार्थों से परहेज करें।",
  },
  {
    id: "aerobic_exercise",
    en: "Do aerobic exercise regularly.",
    hi: "नियमित रूप से एरोबिक व्यायाम करें।",
  },
  {
    id: "walk_15min",
    en: "Walk at least 15 minutes daily.",
    hi: "प्रतिदिन कम से कम 15 मिनट टहलें।",
  },
  {
    id: "health_charting",
    en: "Maintain a daily record (charting) of health and diet.",
    hi: "प्रतिदिन अपने स्वास्थ्य एवं खान-पान का रिकॉर्ड (चार्टिंग) बनाए रखें।",
  },
  {
    id: "sleep_6_8h",
    en: "Get 6–8 hours of adequate sleep daily.",
    hi: "प्रतिदिन 6–8 घंटे की पर्याप्त नींद लें।",
  },
  {
    id: "fiber_low_carb",
    en: "Increase fiber-rich foods and reduce carbohydrate intake.",
    hi: "आहार में फाइबर युक्त खाद्य पदार्थ बढ़ाएँ एवं कार्बोहाइड्रेट का सेवन कम करें।",
  },
  {
    id: "no_smoking_alcohol",
    en: "Completely avoid smoking and alcohol.",
    hi: "धूम्रपान एवं शराब के सेवन से पूरी तरह बचें।",
  },
  {
    id: "ors_2h",
    en: "Take ORS every 2 hours as per medical advice.",
    hi: "चिकित्सकीय सलाह के अनुसार हर 2 घंटे के अंतराल पर ORS का सेवन करें।",
  },
  {
    id: "beet_carrot_vitc",
    en: "Include beetroot, carrot and vitamin C–rich fruits in daily diet.",
    hi: "प्रतिदिन अपने आहार में चुकंदर, गाजर एवं विटामिन-C युक्त फल शामिल करें।",
  },
];

const SEPARATOR = " # ";

/** One stored line for DB / print */
export function formatPreventiveAdviceItem(option) {
  return `${option.en} / ${option.hi}`;
}

export function optionToSelectItem(option) {
  return {
    id: option.id,
    name: formatPreventiveAdviceItem(option),
  };
}

export function parsePreventiveAdviceToItems(advice) {
  const { selectedIds, customLines } = parsePreventiveAdviceString(advice);
  const presetItems = PREVENTIVE_ADVICE_OPTIONS.filter((o) =>
    selectedIds.includes(o.id),
  ).map(optionToSelectItem);
  const customItems = customLines.map((line, index) => ({
    id: `custom-${index}-${line.slice(0, 12)}`,
    name: line,
    isManual: true,
  }));
  return [...presetItems, ...customItems];
}

export function itemsToPreventiveAdviceString(items = []) {
  const parts = items.map((item) => {
    const preset = PREVENTIVE_ADVICE_OPTIONS.find((o) => o.id === item.id);
    if (preset) return formatPreventiveAdviceItem(preset);
    return item.name;
  });
  return parts.filter(Boolean).join(SEPARATOR);
}

export function serializePreventiveAdvice(selectedIds, customLines) {
  const presetParts = PREVENTIVE_ADVICE_OPTIONS.filter((o) =>
    selectedIds.includes(o.id),
  ).map(formatPreventiveAdviceItem);

  const custom = (customLines || [])
    .map((line) => line.trim())
    .filter(Boolean);

  return [...presetParts, ...custom].join(SEPARATOR);
}

function normalizePart(s) {
  return String(s || "")
    .trim()
    .replace(/\s+/g, " ");
}

/** Parse saved advice back into preset ids + custom lines */
export function parsePreventiveAdviceString(advice) {
  if (!advice?.trim()) {
    return { selectedIds: [], customLines: [] };
  }

  const parts = advice.split(/\s*#\s*/).map(normalizePart).filter(Boolean);
  const selectedIds = [];
  const customLines = [];

  const presetSerialized = new Map(
    PREVENTIVE_ADVICE_OPTIONS.map((o) => [
      normalizePart(formatPreventiveAdviceItem(o)),
      o.id,
    ]),
  );
  const presetHi = new Map(
    PREVENTIVE_ADVICE_OPTIONS.map((o) => [normalizePart(o.hi), o.id]),
  );
  const presetEn = new Map(
    PREVENTIVE_ADVICE_OPTIONS.map((o) => [normalizePart(o.en), o.id]),
  );

  for (const part of parts) {
    const id =
      presetSerialized.get(part) ||
      presetHi.get(part) ||
      presetEn.get(part) ||
      PREVENTIVE_ADVICE_OPTIONS.find(
        (o) =>
          part.includes(o.en) && part.includes(o.hi),
      )?.id;

    if (id && !selectedIds.includes(id)) {
      selectedIds.push(id);
    } else {
      customLines.push(part);
    }
  }

  return { selectedIds, customLines };
}