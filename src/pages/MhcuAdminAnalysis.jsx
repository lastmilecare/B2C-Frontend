import React, { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import CommonList from "../components/CommonList";
import CopyFilterBar from "../components/Updates/Filter";
import {
  useGetAdminAnalysisQuery,
  useLazyExportAdminAnalysisExcelQuery,
  useGetComboQuery,
} from "../redux/apiSlice";
import { cookie } from "../utils/cookie";
import {
  getAdminAnalysisProfile,
  getTenantFeatures,
} from "../config/tenantFeatures";
import {
  getAdminAnalysisColumns,
  getAdminAnalysisExportFilenamePrefix,
  getAdminAnalysisListTitle,
} from "../config/adminAnalysisColumns";
import { healthAlert } from "../utils/healthSwal";
import { downloadBlob } from "../utils/helper";

const EMPTY_M3M_FILTERS = {
  name: "",
  mobileno: "",
  uhid: "",
  date_from: "",
  date_to: "",
};

const EMPTY_MHCU_FILTERS = {
  name: "",
  mobileno: "",
  village: "",
  date_from: "",
  date_to: "",
};

/**
 * Admin analysis list + Excel export; tenant from cookie + permission.
 */
export default function MhcuAdminAnalysis() {
  const { permissions } = useSelector((state) => state.auth);
  const tenantId = cookie.get("tenantId");
  const canAccess = permissions?.includes("read:admin_analysis") ?? false;
  const tenantFeatures = getTenantFeatures(tenantId);
  const analysisProfile = getAdminAnalysisProfile(tenantId, tenantFeatures);
  const isM3mOhc = analysisProfile === "ohc_m3m";
  const listTitle = getAdminAnalysisListTitle(analysisProfile);
  const columns = useMemo(
    () => getAdminAnalysisColumns(analysisProfile),
    [analysisProfile],
  );
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [tempFilters, setTempFilters] = useState(
    isM3mOhc ? EMPTY_M3M_FILTERS : EMPTY_MHCU_FILTERS,
  );
  const [filters, setFilters] = useState({});
  const [exportExcel, { isFetching: exporting }] =
    useLazyExportAdminAnalysisExcelQuery();

  const { data: villagesRaw = [] } = useGetComboQuery("ohc-village", {
    skip: !canAccess || isM3mOhc,
  });

  const villageOptions = useMemo(() => {
    const list = Array.isArray(villagesRaw)
      ? villagesRaw
      : villagesRaw?.data || [];
    return list
      .map((v) => {
        const label = String(
          v?.label ?? v?.VillageName ?? v?.name ?? "",
        ).trim();
        return label ? { value: label, label } : null;
      })
      .filter(Boolean);
  }, [villagesRaw]);

  const { data, isLoading, refetch } = useGetAdminAnalysisQuery(
    {
      page,
      limit,
      analysis_profile: analysisProfile,
      ...filters,
    },
    { skip: !canAccess },
  );

  const rows = data?.data || [];
  const total = data?.total || 0;

  const filtersConfig = useMemo(() => {
    const base = [
      { label: "Name", name: "name", type: "text" },
      { label: "Mobile", name: "mobileno", type: "text" },
    ];
    if (isM3mOhc) {
      base.push({ label: "UHID", name: "uhid", type: "text" });
    } else {
      base.push({
        label: "Village",
        name: "village",
        type: "select",
        options: villageOptions,
      });
    }
    base.push(
      { label: "Start Date", name: "date_from", type: "date" },
      { label: "End Date", name: "date_to", type: "date" },
    );
    return base;
  }, [isM3mOhc, villageOptions]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setTempFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleApply = () => {
    const today = new Date().toISOString().split("T")[0];
    const { date_from, date_to } = tempFilters;
    if (date_to && date_to > today) {
      healthAlert({
        title: "Admin Analysis",
        text: "End date cannot be greater than today.",
        icon: "info",
      });
      return;
    }
    if (date_from && date_to && date_from > date_to) {
      healthAlert({
        title: "Admin Analysis",
        text: "Start date cannot be after end date.",
        icon: "info",
      });
      return;
    }
    setFilters(tempFilters);
    setPage(1);
  };

  const handleReset = () => {
    setTempFilters(isM3mOhc ? EMPTY_M3M_FILTERS : EMPTY_MHCU_FILTERS);
    setFilters({});
    setPage(1);
    refetch();
  };

  const handleExport = async () => {
    try {
      const blob = await exportExcel({
        ...filters,
        page: 1,
        limit: 5000,
        analysis_profile: analysisProfile,
      }).unwrap();
      const prefix = getAdminAnalysisExportFilenamePrefix(analysisProfile);
      downloadBlob(blob, `${prefix}-${Date.now()}.xlsx`);
    } catch (error) {
      healthAlert({
        title: "Export Error",
        text: error?.data?.message || "Failed to export analysis.",
        icon: "error",
      });
    }
  };

  if (!canAccess) {
    return (
      <div className="p-6">
        <p className="text-slate-600">
          You do not have permission to view Admin Analysis.
        </p>
      </div>
    );
  }

  return (
    <div className="p-0">
      <h1 className="text-2xl font-semibold text-gray-700 mb-6">
        Admin Analysis
      </h1>
      <CopyFilterBar
        filtersConfig={filtersConfig}
        tempFilters={tempFilters}
        onChange={handleChange}
        onApply={handleApply}
        onReset={handleReset}
        onExport={handleExport}
      />
      {exporting && (
        <p className="mb-2 text-sm text-slate-500">Preparing Excel export…</p>
      )}
      <CommonList
        title={listTitle}
        columns={columns}
        data={rows}
        totalRows={total}
        currentPage={page}
        perPage={limit}
        onPageChange={setPage}
        onPerPageChange={(n) => {
          setLimit(n);
          setPage(1);
        }}
        isLoading={isLoading}
        enableActions={false}
      />
    </div>
  );
}