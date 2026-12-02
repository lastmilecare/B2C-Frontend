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
};

const CONFIGURED_TENANT_FEATURES = {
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
};

export const getTenantFeatures = (tenantId) => {
  if (isConfiguredTenant(tenantId)) {
    return { ...DEFAULT_FEATURES, ...CONFIGURED_TENANT_FEATURES };
  }
  return { ...DEFAULT_FEATURES };
};
