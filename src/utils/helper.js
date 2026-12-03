// Generate readable filename
export const generateFileName = (baseName, options = {}) => {
  const sanitize = (name) => name.replace(/[^a-zA-Z0-9-_]/g, "_");

  const safeBase = sanitize(baseName);
  const extension = options.extension || "xlsx";

  const now = new Date();

  const formatDate = (date) =>
    date.getFullYear() +
    "-" +
    String(date.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(date.getDate()).padStart(2, "0");

  const formatTime = (date) =>
    String(date.getHours()).padStart(2, "0") +
    "-" +
    String(date.getMinutes()).padStart(2, "0") +
    "-" +
    String(date.getSeconds()).padStart(2, "0");

  if (options.dateFrom && options.dateTo) {
    return (
      safeBase +
      "_" +
      options.dateFrom +
      "_to_" +
      options.dateTo +
      "." +
      extension
    );
  }

  return (
    safeBase + "_" + formatDate(now) + "_" + formatTime(now) + "." + extension
  );
};

export const downloadBlob = (blob, fileName) => {
  const url = window.URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.URL.revokeObjectURL(url);
};

export function cleanCurrency(value) {
  if (value === null || value === undefined) return "0.00";

  // Convert to string safely
  const str = String(value);

  // Remove $ and any extra spaces
  const cleaned = str.replace(/\$/g, "").trim();

  return cleaned;
}

export const getPharmaSellingFromCP = (item, qty, discountPercent) => {
  const cp = parseCurrency(item?.CP);
  const cgstPercent = parseCurrency(item?.CGST);
  const sgstPercent = parseCurrency(item?.SGST);

  const totalGstPercent = cgstPercent + sgstPercent;
  const markupPercent = 10;

  if (discountPercent > markupPercent) {
    throw new Error("Discount cannot exceed markup percent");
  }

  const to2 = (n) => Number(n.toFixed(2));

  const baseCost = cp * qty;
  const markupAmount = (baseCost * markupPercent) / 100;
  const discountAmount = (baseCost * discountPercent) / 100;
  const effectiveMarkupAmount = markupAmount - discountAmount;
  const priceBeforeGST = baseCost + effectiveMarkupAmount;
  const totalGstAmount = (priceBeforeGST * totalGstPercent) / 100;
  const cgstAmount = totalGstAmount / 2;
  const sgstAmount = totalGstAmount / 2;
  const finalPrice = priceBeforeGST + totalGstAmount;
  const salePrice = finalPrice / qty;

  return {
    qty,

    salePrice: to2(salePrice),

    baseCost: to2(baseCost),

    markupPercent,
    markupAmount: to2(markupAmount),

    discountPercent,
    discountAmount: to2(discountAmount),

    effectiveMarkupAmount: to2(effectiveMarkupAmount),

    priceBeforeGST: to2(priceBeforeGST),

    cgstAmount: to2(cgstAmount),
    sgstAmount: to2(sgstAmount),

    total: to2(finalPrice),
  };
};

export const parseCurrency = (value) => {
  if (value === null || value === undefined || value === "") {
    return 0;
  }

  if (typeof value === "number") {
    return value;
  }

  const cleaned = String(value).replace(/[^0-9.-]+/g, "");

  const parsed = Number(cleaned);

  return isNaN(parsed) ? 0 : parsed;
};

const correctServerDate = (value) => {
  if (!value) return null;

  try {
    let date;

    if (value instanceof Date) {
      date = new Date(value.getTime());
    } else if (typeof value === "string") {
      // Handle "YYYY-MM-DD HH:mm:ss"
      const normalized = value.includes("T") ? value : value.replace(" ", "T");

      date = new Date(normalized);
    } else {
      date = new Date(value);
    }

    if (Number.isNaN(date.getTime())) {
      return null;
    }

    // Server has already added +5:30 incorrectly.
    // Reverse it to get the original IST stored in DB.
    date.setMinutes(date.getMinutes() - 330);

    return date;
  } catch {
    return null;
  }
};

export const formatDate = (value) => {
  if (value === null || value === undefined || value === "") return "-";

  const isoOnly =
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
  if (isoOnly) {
    const [y, m, d] = value.trim().split("-").map(Number);
    const local = new Date(y, m - 1, d);
    if (!Number.isNaN(local.getTime())) {
      return local.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    }
  }

  const date = correctServerDate(value);

  if (!date) return "-";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

export const formatTimeVal = (value) => {
  const date = correctServerDate(value);

  if (!date) return "-";

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
};

/** Visit Health Summary: HH:MM (24h, IST). */
export const formatVisitTimeHM = (value) => {
  const date = correctServerDate(value);
  if (!date) return "—";
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata",
  });
};

export const formatTime = (value) => {
  if (!value) return "-";

  const date = new Date(value);

  if (isNaN(date.getTime())) return "-";

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

export const getApiErrorMessage = (err, fallback = "Something went wrong") => {
  const message = err?.data?.message;

  if (Array.isArray(message)) {
    return message.filter(Boolean).join(", ");
  }

  if (typeof message === "string" && message.trim()) {
    return message;
  }

  if (typeof err?.data?.error === "string" && err.data.error.trim()) {
    return err.data.error;
  }

  if (typeof err?.message === "string" && err.message.trim()) {
    return err.message;
  }

  return fallback;
};

export const formatDateTime = (value) => {
  if (!value) return "-";

  const date = new Date(value);

  if (isNaN(date.getTime())) return "-";

  return `${formatDate(date)} ${formatTime(date)}`;
};

export const isSuperAdminAndTenantAdmin = (role) => {
  return role === "LMC_ADMIN" || role === "TENANT_ADMIN";
};

export const ROLE_ASSIGNMENT_MAP = {
  LMC_ADMIN: [
    "LMC_ADMIN",
    "TENANT_ADMIN",
    "CENTER_ADMIN",
    "STAFF",
    "EDITOR",
    "VIEWER",
    "SUPPORT",
    "AUDITOR",
    "DOCTOR",
    "PHARMACY",
    "NURSE",
    "LABORATORY",
    "RADIOLOGY",
    "OPHTHALMOLOGY"
  ],

  TENANT_ADMIN: [
    "CENTER_ADMIN",
    "STAFF",
    "EDITOR",
    "VIEWER",
    "DOCTOR",
    "NURSE",
    "PHARMACY",
    "LABORATORY",
    "RADIOLOGY",
    "OPHTHALMOLOGY"
  ],

  CENTER_ADMIN: ["STAFF", "DOCTOR", "NURSE", "PHARMACY", "LABORATORY", "RADIOLOGY","OPHTHALMOLOGY"],

  STAFF: [],
};

export const formatDateOnly = (date) => {
  if (!date) return "";

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(date.getDate()).padStart(2, "0")}`;
};

const correctServerDate1 = (value) => {
  if (!value) return null;

  try {
    let date;

    if (value instanceof Date) {
      date = new Date(value.getTime());
    } else if (typeof value === "string") {
      const [datePart, timePart = "00:00:00"] = value.split(" ");

      const [year, month, day] = datePart.split("-").map(Number);
      const [hour, minute, second] = timePart
        .split(":")
        .map((v) => parseInt(v, 10));

      // Create exactly what server sent (no timezone conversion)
      date = new Date(year, month - 1, day, hour, minute, second);
    } else {
      date = new Date(value);
    }

    if (Number.isNaN(date.getTime())) return null;

    // Reverse the incorrect +5:30 added by the server
    date.setMinutes(date.getMinutes() - 330);

    return date;
  } catch {
    return null;
  }
};

export const formatDateTime2 = (value) => {
  const date = correctServerDate1(value);
  if (!date) return "-";

  const formattedDate = date.toLocaleDateString("en-GB");

  const formattedTime = date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  return `${formattedDate} ${formattedTime}`;
};

export const formatINR = (amount) => {
  const n = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);
};

export const formatPeriodLabel = (periodMonth) => {
  if (!periodMonth) return '-';
  const d = new Date(periodMonth);
  if (Number.isNaN(d.getTime())) return periodMonth;
  return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
};

export const toPeriodMonth = (year, monthIndex) => {
  const y = Number(year);
  const m = Number(monthIndex);
  const mm = String(m + 1).padStart(2, '0');
  return `${y}-${mm}-01`;
};
