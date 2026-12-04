import React, { useState, useRef, useEffect } from "react";
import CommonList from "../components/CommonList";
import CopyFilterBar from "../components/Updates/Filter";
import {
  useTogglePrescriptionStatusMutation,
  useLazyExportPrescriptionsExcelQuery,
  useSearchOpdBillNoQuery,
  useGetPrescriptionsListQuery,
  useGetHindiPrescriptionPrintMutation,
} from "../redux/apiSlice";
import { useReactToPrint } from "react-to-print";
import PrescriptionPrint from "./PrescriptionPrint";
import OhcPrescriptionPrint from "./OhcPrescriptionPrint";
import OhcPrescriptionPrintHindi from "./OhcPrescriptionPrintHindi";
import { useNavigate } from "react-router-dom";
import useDebounce from "../hooks/useDebounce";
import { healthAlerts, healthAlert } from "../utils/healthSwal";
import { generateFileName, downloadBlob } from "../utils/helper";
import Avatar from "../components/common/Avatar";
import { formatDate, formatTimeVal } from "../utils/helper";
import { cookie } from "../utils/cookie";
import { getTenantFeatures } from "../config/tenantFeatures";

const OhcPrescriptionList = () => {
  const role = cookie.get("role");
  const tenantFeatures = getTenantFeatures(cookie.get("tenantId"));
  const useCompactOhcPrint = tenantFeatures.enableOpdCostFreeBilling;
  const showHindiPrint = tenantFeatures.enableHindiPrescriptionPrint;
  const [exportExcel] = useLazyExportPrescriptionsExcelQuery();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [billSearch, setBillSearch] = useState("");
  const [tempFilters, setTempFilters] = useState({
    name: "",
    mobileno: "",
    category: "",
    date_from: "",
    date_to: "",
    bill_no: "",
  });
  const debouncedBillSearch = useDebounce(billSearch, 500);
  const { data: billSuggestions = [] } = useSearchOpdBillNoQuery(
    debouncedBillSearch,
    {
      skip: debouncedBillSearch.length < 1,
    },
  );
  const [toggleStatus] = useTogglePrescriptionStatusMutation();
  const [filters, setFilters] = useState({});
  const [printRow, setPrintRow] = useState(null);
  const [printRowHindi, setPrintRowHindi] = useState(null);
  const [hindiPrintLoading, setHindiPrintLoading] = useState(false);
  const [fetchHindiPrint] = useGetHindiPrescriptionPrintMutation();
  const printRef = useRef();
  const printHindiRef = useRef();
  const { data, isLoading, isError, error } = useGetPrescriptionsListQuery(
    {
      page,
      limit,
      ...filters,
    },
    { skip: !page || !limit },
  );

  const patients = data?.data || [];
  const pagination = data?.pagination || { currentPage: page, totalRecords: 0 };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "bill_no") {
      if (!/^\d*$/.test(value)) return;
    }
    if (name === "mobileno") {
      if (!/^\d*$/.test(value)) return;
    }

    setTempFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleSelectBillSuggestion = (val) => {
    setTempFilters((prev) => ({ ...prev, bill_no: val }));
    setBillSearch("");
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const handleExport = async () => {
    try {
      const blob = await exportExcel(filters).unwrap();
      const fileName = generateFileName("prescriptions", {
        dateFrom: filters?.date_from,
        dateTo: filters?.date_to,
        extension: "xlsx",
      });

      downloadBlob(blob, fileName);
    } catch (error) {
      healthAlert({
        title: "Prescriptions Error",
        text: error?.data?.message || "Something went wrong",
        icon: "error",
      });
    }
  };
  const handleApplyFilters = () => {
    const today = new Date().toISOString().split("T")[0];
    const { date_from, date_to } = tempFilters;
    if (date_to && date_to > today) {
      healthAlerts.success("End date cannot be greater than today.");
      return;
    }
    if (date_from && date_to && date_from > date_to) {
      healthAlerts.warning("Start date cannot be after end date.");
      return;
    }
    // setFilters(tempFilters);
    const cleanedFilters = Object.fromEntries(
      Object.entries(tempFilters).filter(
        ([_, value]) => value !== "" && value !== null && value !== undefined,
      ),
    );

    setFilters(cleanedFilters);
    setPage(1);
  };

  const handleResetFilters = () => {
    setTempFilters({
      Name_: "",
      mobileno: "",
      date_from: "",
      date_to: "",
      bill_no: "",
      status: "",
    });
    setFilters({});
    setPage(1);
  };
  const filtersConfig = [
    {
      label: "Bill No",
      name: "bill_no",
      type: "text",
      inputMode: "numeric",
      pattern: "[0-9]*",
      suggestionConfig: {
        minLength: 1,
        keyField: "ID",
        valueField: "ID",
        secondaryField: "name",
      },
    },
    { label: "Name", name: "Name_", type: "text" },
    { label: "Start Date", name: "date_from", type: "date" },
    { label: "End Date", name: "date_to", type: "date" },
    { label: "Mobile", name: "mobileno", type: "text" },
    {
      label: "Status",
      name: "status",
      type: "select",
      options: [
        { label: "Active", value: "true" },
        { label: "Inactive", value: "false" },
      ],
    },
  ];
  const safeString = (v, fallback = "-") =>
    v === null || v === undefined || v === "" ? fallback : String(v);
  const columns = [
    {
      name: "S.No",
      title: "Serial Number",
      selector: (row, i) => (page - 1) * limit + i + 1,
      width: "70px",
    },
    {
      name: "Bill No",
      title: "Bill Number",
      selector: (row) => safeString(row?.billNo, "-"),
      sortable: true,
      width: "110px",
    },
    {
      name: "Patient",
      center: true,
      width: "250px",

      cell: (row) => (
        <div className="flex items-center gap-3 w-[250px] mx-auto text-left">
          <div className="relative shrink-0">
            <Avatar name={row.patientName} gender={row.gender} age={row.age} />

            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full"></span>
          </div>

          <div className="leading-tight min-w-0 flex-1">
            <p className="font-semibold text-gray-800 truncate">
              {row.patientName || "-"}
            </p>

            <p className="text-xs text-gray-500 truncate">
              UHID : {row.picasoId || "-"}
            </p>
          </div>
        </div>
      ),
    },
    {
      name: "Age",
      center: true,
      width: "150px",
      cell: (row) => (
        <span className="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded">
          {`${row.age ? `${row.age}` : "N/A"}`}
        </span>
      ),
    },
    {
      name: "Gender",
      center: true,
      cell: (row) => {
        const gender = row.gender?.toLowerCase();

        return (
          <span
            className={`px-2 py-1 text-xs rounded-full font-medium

   ${
     gender === "male"
       ? "bg-blue-100 text-blue-700"
       : "bg-pink-100 text-pink-700"
   }

   `}
          >
            {gender === "male" ? "👨 Male" : "👩 Female"}
          </span>
        );
      },
    },
    {
      name: "Phone",
      center: true,
      title: "Mobile Number",
      selector: (row) => safeString(row?.contactNo, "-"),

      grow: 1,
    },
    {
      name: "Address",
      title: "Address",
      selector: (row) => row.address || "-",
      grow: 2,
      wrap: true,
    },
    {
      name: "Chief Complaint",
      title: "Chief Complaint",
      selector: (row) => safeString(row?.chiefComplaints),
      grow: 2,
      wrap: true,
    },

    {
      name: "Added On",
      center: true,
      cell: (row) => (
        <div className="flex flex-col text-xs">
          <span className="font-medium text-slate-700">
            {formatDate(row.addedDate)}
          </span>

          <span className="text-slate-400">{formatTimeVal(row.addedDate)}</span>
        </div>
      ),
    },
    {
      name: "Status",
      center: true,
      cell: (row) => {
        const active = row.isActive;

        return (
          <span
            className={`px-2 py-1 rounded-full text-xs font-semibold

   ${active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}

   `}
          >
            {active ? "Active" : "Inactive"}
          </span>
        );
      },
    },
  ];

  const navigate = useNavigate();
  const handleEdit = (row) => {
    if (!row?.ID) return;

    navigate(`/ohc-prescription-form/${row.ID}`, {
      state: {
        row,
        goToForm: true,
      },
    });
  };

  const handleDelete = async (row) => {
    try {
      await toggleStatus(row.ID).unwrap();
      healthAlerts.warning("Prescription Deleted Successfully");
    } catch (error) {
      healthAlert({
        title: "Prescription Error",
        text: error?.data?.message || "Something went wrong",
        icon: "error",
      });
    }
  };

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: "Prescription",
    pageStyle: useCompactOhcPrint
      ? `
      @page { size: A4 portrait; margin: 8mm; }
      html, body { width: 100% !important; margin: 0 !important; padding: 0 !important; }
      * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    `
      : undefined,
  });

  const onPrint = (row) => {
    setPrintRow(null);

    setTimeout(() => {
      setPrintRow({ ...row });

      setTimeout(() => {
        if (printRef.current) {
          handlePrint();
        }
      }, 300);
    }, 50);
  };

  const handlePrintHindi = useReactToPrint({
    contentRef: printHindiRef,
    documentTitle: "Prescription (Hindi)",
    pageStyle: useCompactOhcPrint
      ? `
      @page { size: A4 portrait; margin: 8mm; }
      html, body { width: 100% !important; margin: 0 !important; padding: 0 !important; }
      * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    `
      : undefined,
  });

  const onPrintInHindi = async (row) => {
    if (hindiPrintLoading) return;
    const prescriptionId = row?.ID ?? row?.id;
    if (!prescriptionId) {
      healthAlert({
        title: "Hindi Print",
        text: "Prescription ID is missing.",
        icon: "error",
      });
      return;
    }

    setHindiPrintLoading(true);
    setPrintRowHindi(null);

    try {
      const response = await fetchHindiPrint(prescriptionId).unwrap();
      const hindiPrint = response?.hindiPrint;
      if (!hindiPrint) {
        throw new Error("Invalid Hindi print response");
      }

      setPrintRowHindi({ ...row, hindiPrint });

      setTimeout(() => {
        if (printHindiRef.current) {
          handlePrintHindi();
        }
      }, 300);
    } catch (error) {
      healthAlert({
        title: "Hindi Print",
        text:
          error?.data?.message ||
          error?.message ||
          "Could not prepare Hindi prescription. English print is unchanged.",
        icon: "error",
      });
    } finally {
      setHindiPrintLoading(false);
    }
  };

  const baseActionButtons =
    role === "DOCTOR" ? ["edit", "print"] : ["edit", "delete", "print"];

  const listActionButtons = showHindiPrint
    ? [...baseActionButtons, "printHindi"]
    : baseActionButtons;

  return (
    <div className="max-w-7xl mx-auto">
      <h1 className="text-2xl font-semibold text-gray-700 mb-6">
        Prescription List
        {hindiPrintLoading ? (
          <span className="ml-3 text-sm font-normal text-emerald-700">
            Preparing Hindi print…
          </span>
        ) : null}
      </h1>
      <CopyFilterBar
        filtersConfig={filtersConfig}
        tempFilters={tempFilters}
        onChange={(e) => {
          const { name, value } = e.target;
          if (name === "bill_no") {
            setBillSearch(value);
          }
          handleChange(e);
        }}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
        onExport={handleExport}
        suggestions={billSuggestions}
        onSelectSuggestion={handleSelectBillSuggestion}
      />
      <CommonList
        title="Prescription List"
        data={patients}
        columns={columns}
        totalRows={pagination.totalRecords || 0}
        currentPage={pagination.currentPage || page}
        perPage={limit}
        onPageChange={(p) => setPage(p)}
        onPerPageChange={(l) => {
          setLimit(l);
          setPage(1);
        }}
        enableActions
        actionButtons={listActionButtons}
        isLoading={isLoading}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onPrint={onPrint}
        onPrintHindi={onPrintInHindi}
        enableAdd
        addButtonText="Add"
        onAdd={() =>
          navigate("/ohc-prescription-form", {
            state: {
              goToForm: true,
            },
          })
        }
      />
      {printRow && (
        <div style={{ display: "none" }}>
          {useCompactOhcPrint ? (
            <OhcPrescriptionPrint ref={printRef} data={printRow} />
          ) : (
            <PrescriptionPrint ref={printRef} data={printRow} />
          )}
        </div>
      )}
      {printRowHindi && useCompactOhcPrint && (
        <div style={{ display: "none" }}>
          <OhcPrescriptionPrintHindi ref={printHindiRef} data={printRowHindi} />
        </div>
      )}
    </div>
  );
};

export default OhcPrescriptionList;
