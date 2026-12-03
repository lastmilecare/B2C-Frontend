/** Pure helpers for Feedback list filter → API query (unit-tested). */

export function canFetchFeedbackList(filters) {
  const hasCenterFilter = Boolean(
    filters.center_ids && String(filters.center_ids).trim(),
  );
  const hasVisitDate = Boolean(
    filters.startDate && String(filters.startDate).trim(),
  );
  const hasCallingDate = Boolean(
    (filters.calling_from && String(filters.calling_from).trim()) ||
      (filters.calling_to && String(filters.calling_to).trim()),
  );
  return hasCallingDate || (hasCenterFilter && hasVisitDate);
}

/**
 * @returns {Record<string, string>|null} API filters, or null when validation fails
 */
export function buildFeedbackApiFilters(tempFilters, { today } = {}) {
  const todayStr =
    today || new Date().toISOString().split("T")[0];
  const {
    startDate,
    endDate,
    center_id,
    calling_from,
    calling_to,
  } = tempFilters;
  const centerId = String(center_id || "").trim();
  const callingDateSelected = Boolean(
    String(calling_from || "").trim() || String(calling_to || "").trim(),
  );

  if (!startDate && !callingDateSelected) {
    return { error: "missing_date" };
  }
  if (startDate && !callingDateSelected && !centerId) {
    return { error: "missing_center" };
  }
  if (endDate && endDate > todayStr) {
    return { error: "end_after_today" };
  }
  if (startDate && endDate && startDate > endDate) {
    return { error: "date_range" };
  }
  if (
    calling_from &&
    calling_to &&
    String(calling_from) > String(calling_to)
  ) {
    return { error: "calling_range" };
  }

  const { center_id: _c, ...rest } = tempFilters;
  const next = {};
  Object.entries(rest).forEach(([key, value]) => {
    if (value !== "" && value != null) {
      next[key] = value;
    }
  });
  if (centerId) {
    next.center_ids = centerId;
  }
  return { filters: next };
}