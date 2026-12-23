import { cookie } from "./cookie";

/** Dedicated feedback-calling portal login (cookie user_id). */
export const FEEDBACK_PORTAL_USER_ID = 618;

export function isFeedbackPortalUser() {
  return Number(cookie.get("user_id")) === FEEDBACK_PORTAL_USER_ID;
}

function baseTenantName(tenantId) {
  if (tenantId == 1) return "Honda";
  if (tenantId == 2) return "AMP";
  if (tenantId == 3) return "M3M";
  if (tenantId == 4) return "MHCU";
  return "";
}

/** Dashboard subtitle: "SUPPORT of …" */
export function resolveTenantName(tenantId) {
  if (isFeedbackPortalUser()) return "FEEDBACK";
  return baseTenantName(tenantId);
}

/** Header label before "Center" (e.g. "Feedback Center"). */
export function resolveHeaderCenterName(tenantId) {
  if (isFeedbackPortalUser()) return "Feedback";
  return baseTenantName(tenantId);
}