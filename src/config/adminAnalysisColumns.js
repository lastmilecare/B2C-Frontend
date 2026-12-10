import { formatDate } from "../utils/helper";

const dash = (v) =>
  v === null || v === undefined || v === "" ? "-" : String(v);

const joinIdProof = (row) =>
  [row.id_proof_name, row.id_proof_number].filter(Boolean).join(" / ") || "-";

/** MHCU — existing admin analysis grid */
export const getMhcuAdminAnalysisColumns = () => [
  { name: "SL.NO", selector: (row) => row.sl_no, width: "70px" },
  {
    name: "Visit Date",
    selector: (row) => (row.visit_date ? formatDate(row.visit_date) : "-"),
    width: "120px",
  },
  { name: "UHID", selector: (row) => row.uhid || "-", width: "150px" },
  { name: "Name", selector: (row) => row.patient_name || "-", width: "160px" },
  {
    name: "Village",
    selector: (row) => row.village_name || row.local_address || "-",
    width: "140px",
  },
  {
    name: "ID Proof",
    selector: (row) => joinIdProof(row),
    width: "160px",
  },
  { name: "Age", selector: (row) => row.age || "-", width: "90px" },
  {
    name: "DOB",
    selector: (row) => (row.dob ? String(row.dob).split("T")[0] : "-"),
    width: "110px",
  },
  { name: "Gender", selector: (row) => row.gender || "-", width: "90px" },
  { name: "Mobile", selector: (row) => row.mobile || "-", width: "120px" },
  { name: "BP Sys", selector: (row) => row.bp_systolic ?? "-", width: "80px" },
  { name: "BP Dia", selector: (row) => row.bp_diastolic ?? "-", width: "80px" },
  { name: "Pulse", selector: (row) => row.pulse_rate ?? "-", width: "70px" },
  { name: "SpO₂", selector: (row) => row.spo2 ?? "-", width: "70px" },
  { name: "Temp", selector: (row) => row.temperature ?? "-", width: "70px" },
  { name: "Ht", selector: (row) => row.height ?? "-", width: "60px" },
  { name: "Wt", selector: (row) => row.weight ?? "-", width: "60px" },
  { name: "Glucose", selector: (row) => row.glucose ?? "-", width: "80px" },
  { name: "Hb", selector: (row) => row.haemoglobin ?? "-", width: "70px" },
  {
    name: "Chief Complaint",
    selector: (row) => row.chief_complaints || "-",
    width: "180px",
  },
  {
    name: "Disease",
    selector: (row) => row.disease_name || "-",
    width: "140px",
  },
  {
    name: "Fitness",
    selector: (row) => row.fitness_status || "-",
    width: "150px",
  },
  {
    name: "Refer Details",
    selector: (row) => row.refer_details || "-",
    width: "200px",
  },
];

/** Tenant 3 (M3M) OHC — fields saved on this tenant only */
export const getOhcM3mAdminAnalysisColumns = () => [
  { name: "SL.NO", selector: (row) => row.sl_no, width: "70px" },
  {
    name: "Visit Date",
    selector: (row) => (row.visit_date ? formatDate(row.visit_date) : "-"),
    width: "120px",
  },
  { name: "Bill No", selector: (row) => dash(row.bill_no), width: "100px" },
  { name: "UHID", selector: (row) => row.uhid || "-", width: "130px" },
  { name: "Name", selector: (row) => row.patient_name || "-", width: "150px" },
  {
    name: "Address",
    selector: (row) => row.address || row.local_address || "-",
    width: "180px",
    wrap: true,
  },
  { name: "Age", selector: (row) => row.age || "-", width: "70px" },
  { name: "Gender", selector: (row) => row.gender || "-", width: "80px" },
  { name: "Mobile", selector: (row) => row.mobile || "-", width: "110px" },
  {
    name: "Category",
    selector: (row) => dash(row.patient_type),
    width: "100px",
  },
  {
    name: "Doctor",
    selector: (row) => dash(row.doctor_name),
    width: "130px",
  },
  { name: "BP Sys", selector: (row) => row.bp_systolic ?? "-", width: "75px" },
  { name: "BP Dia", selector: (row) => row.bp_diastolic ?? "-", width: "75px" },
  { name: "Pulse", selector: (row) => row.pulse_rate ?? "-", width: "65px" },
  { name: "SpO₂", selector: (row) => row.spo2 ?? "-", width: "65px" },
  { name: "Temp", selector: (row) => row.temperature ?? "-", width: "65px" },
  { name: "Glucose", selector: (row) => row.glucose ?? "-", width: "75px" },
  { name: "Ht", selector: (row) => row.height ?? "-", width: "55px" },
  { name: "Wt", selector: (row) => row.weight ?? "-", width: "55px" },
  {
    name: "Chief Complaints",
    selector: (row) => dash(row.chief_complaints),
    width: "160px",
    wrap: true,
  },
  {
    name: "Complaint Remarks",
    selector: (row) => dash(row.complaint_remarks),
    width: "140px",
    wrap: true,
  },
  {
    name: "Prescribed Medicines",
    selector: (row) => dash(row.prescribed_medicines),
    width: "220px",
    wrap: true,
  },
];

/**
 * Full OHC prescription columns (non–tenant-3 OHC tenants if used later).
 */
export const getOhcAdminAnalysisColumns = () => [
  ...getOhcM3mAdminAnalysisColumns(),
];

export const getAdminAnalysisColumns = (profile) => {
  if (profile === "ohc_m3m") return getOhcM3mAdminAnalysisColumns();
  if (profile === "ohc") return getOhcAdminAnalysisColumns();
  return getMhcuAdminAnalysisColumns();
};

export const getAdminAnalysisListTitle = (profile) => {
  if (profile === "mhcu") return "MHCU Admin Analysis";
  return "OHC Admin Analysis";
};

export const getAdminAnalysisExportFilenamePrefix = (profile) => {
  if (profile === "mhcu") return "mhcu-admin-analysis";
  return "ohc-admin-analysis";
};