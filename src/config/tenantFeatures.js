/**
 * Centralized tenant feature flags.
 * Target tenant comes from VITE_TENANT_ID (.env) — do not hardcode IDs in components.
 */
export const getConfiguredTenantId = () =>
  Number(import.meta.env.VITE_TENANT_ID);

export const isConfiguredTenant = (tenantId) =>
  Number(tenantId) === getConfiguredTenantId();

const DEFAULT_FEATURES = {
  enableHemoglobin: false,
  enableBMI: false,
  enableHealthFlags: false,
  enablePreviousVisitSummary: false,
  enableEscalationProtocol: false,
  enableOpdCostFreeBilling: false,
  enablePatientFormCustomization: false,
  enableStructuredReferral: false,
  enableTeleConsultation: false,
  enableFitnessStatus: false,
  enableAdminAnalysis: false,
  enableMhcuRegistrationAutos: false,
  enableHindiPrescriptionPrint: false,
  /** MHCU: vitals label “Random Blood Sugar (RBS)” instead of Glucose */
  enableRbsVitalLabel: false,
  /** MHCU: Patient Details table full-width column layout */
  enablePatientDetailsWideTable: false,
  /** MHCU: bilingual multi-select preventive advice on OHC prescription */
  enablePreventiveAdviceMultiSelect: false,
  /** `mhcu` | `ohc` — column layout for Admin Analysis when enabled */
  adminAnalysisProfile: null,
};

const MHCU_CONFIGURED_TENANT_FEATURES = {
  enableHemoglobin: true,
  enableBMI: true,
  enableHealthFlags: true,
  enablePreviousVisitSummary: true,
  enableEscalationProtocol: true,
  enableOpdCostFreeBilling: true,
  enablePatientFormCustomization: true,
  enableStructuredReferral: true,
  enableTeleConsultation: true,
  enableFitnessStatus: true,
  enableAdminAnalysis: true,
  enableMhcuRegistrationAutos: true,
  enableHindiPrescriptionPrint: true,
  enableRbsVitalLabel: true,
  enablePatientDetailsWideTable: true,
  enablePreventiveAdviceMultiSelect: true,
  adminAnalysisProfile: "mhcu",
};

/**
 * Per-build overrides when logged-in tenant matches VITE_TENANT_ID.
 * MHCU bundle only for the MHCU build target — other builds keep DEFAULT_FEATURES.
 */
const CONFIGURED_TENANT_PROFILES = {
  4: MHCU_CONFIGURED_TENANT_FEATURES,
};

/** @deprecated use CONFIGURED_TENANT_PROFILES[4] — kept for imports that expect the blob */
export const CONFIGURED_TENANT_FEATURES = MHCU_CONFIGURED_TENANT_FEATURES;

export const getTenantFeatures = (tenantId) => {
  let features = { ...DEFAULT_FEATURES };

  if (isConfiguredTenant(tenantId)) {
    const buildId = getConfiguredTenantId();
    features = {
      ...features,
      ...(CONFIGURED_TENANT_PROFILES[buildId] ?? {}),
    };
  }

  return features;
};

/**
 * Admin Analysis layout from cookie `tenantId` + features.
 * Tenant 3 (M3M OHC): compact columns/filters; MHCU build → mhcu layout.
 */
export const getAdminAnalysisProfile = (tenantId, tenantFeatures) => {
  if (Number(tenantId) === 3) return "ohc_m3m";
  const explicit = tenantFeatures?.adminAnalysisProfile;
  if (explicit === "mhcu" || explicit === "ohc") return explicit;
  if (tenantFeatures?.enableMhcuRegistrationAutos) return "mhcu";
  return "ohc";
};