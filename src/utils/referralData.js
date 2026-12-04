export const REFERRAL_TO_OPTIONS = [
  "CHC",
  "District Hospital",
  "Specialist",
];

export const REFERRAL_URGENCY_OPTIONS = ["Routine", "Urgent", "Emergency"];

/** Print row label when structured referral is Specialist vs other destinations. */
export const getReferralReasonPrintLabel = (referrals, lang = "en") => {
  const isSpecialist = String(referrals ?? "").trim() === "Specialist";
  if (lang === "hi") {
    return isSpecialist
      ? "विशेषज्ञ / उपचार हेतु क्षेत्र"
      : "रेफरल का कारण";
  }
  return isSpecialist
    ? "Specialist / area for treatment"
    : "Referral Reason";
};
