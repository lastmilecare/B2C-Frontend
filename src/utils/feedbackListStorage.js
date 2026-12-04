const FEEDBACK_LIST_STORAGE_KEY = "b2c.feedbackList.state";

export function loadFeedbackListState() {
  try {
    const raw = sessionStorage.getItem(FEEDBACK_LIST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveFeedbackListState(state) {
  try {
    sessionStorage.setItem(FEEDBACK_LIST_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore quota / private mode */
  }
}

export function clearFeedbackListState() {
  try {
    sessionStorage.removeItem(FEEDBACK_LIST_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/** Rehydrate filter bar fields from last applied API filters + stored temp fields. */
export function mergeFeedbackListState(stored, emptyFilters) {
  if (!stored) {
    return { filters: {}, tempFilters: { ...emptyFilters }, page: 1, limit: 10 };
  }

  const filters =
    stored.filters && typeof stored.filters === "object" ? stored.filters : {};
  const tempFilters = {
    ...emptyFilters,
    ...(stored.tempFilters && typeof stored.tempFilters === "object"
      ? stored.tempFilters
      : {}),
  };

  if (filters.center_ids != null && String(filters.center_ids).trim()) {
    tempFilters.center_id = String(filters.center_ids);
  }

  return {
    filters,
    tempFilters,
    page: Number(stored.page) > 0 ? Number(stored.page) : 1,
    limit: Number(stored.limit) > 0 ? Number(stored.limit) : 10,
  };
}