import React, { useMemo, useState } from "react";
import {
  useGetPatientsQuery,
  useSearchUHIDQuery,
  useDownloadBulkTemplateMutation,
  useBulkUploadPatientsMutation,
  useDeletePatientMutation,
  useGetComboQuery,
  useLazyExportPatientExcelQuery,
} from "../redux/apiSlice";
import PatientTable from "../components/Updates/PatientTable";
import CopyFilterBar from "../components/Updates/Filter";
import useDebounce from "../hooks/useDebounce";
import { healthAlert } from "../utils/healthSwal";
import Avatar from "../components/common/Avatar";
import { useNavigate } from "react-router-dom";
import BulkUploadModal from "./BulkUploadModal";
import { downloadBlob, getBulkTemplateFilename } from "../utils/downloadBlob";
import { cookie } from "../utils/cookie";
import { generateFileName } from "../utils/helper";
const CONFIGURED_TENANT_ID = Number(import.meta.env.VITE_TENANT_ID);

const PatientListohc = () => {
  const navigate = useNavigate();
  const isMhcuTenant = Number(cookie.get("tenantId")) === CONFIGURED_TENANT_ID;
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [uhidSearch, setUhidSearch] = useState("");
  const debouncedUhid = useDebounce(uhidSearch, 500);
  const [exportExcel] = useLazyExportPatientExcelQuery();
  const { data: suggestions = [] } = useSearchUHIDQuery(debouncedUhid, {
    skip: debouncedUhid.length < 2,
  });
  const [showBulkUpload, setShowBulkUpload] = useState(false);

  const [tempFilters, setTempFilters] = useState({
    name: "",
    contactNumber: "",
    gender: "",
    category: "",
    startDate: "",
    endDate: "",
    external_id: "",
    idProof_number: "",
    localAddress: "",
  });

  const [downloadTemplate] = useDownloadBulkTemplateMutation();
  const [bulkUpload] = useBulkUploadPatientsMutation();
  const [deletePatient] = useDeletePatientMutation();
  const [filters, setFilters] = useState({});

  const { data, isLoading, refetch } = useGetPatientsQuery({
    page,
    limit,
    ...filters,
  });

  const patients = data?.data || [];
  const pagination = data?.pagination || {};

  const { data: vendors = [] } = useGetComboQuery("ohc-vendor", {
    skip: isMhcuTenant,
  });
  const { data: villages = [] } = useGetComboQuery("ohc-village", {
    skip: !isMhcuTenant,
  });
  const vendorNameById = useMemo(() => {
    const map = {};
    vendors.forEach((vendor) => {
      map[vendor.id] = vendor.name;
      map[String(vendor.id)] = vendor.name;
    });
    return map;
  }, [vendors]);

  const resolveVendorName = (row) => {
    const vendorId = row.vendor_id ?? row.vendorId;
    if (vendorId == null || vendorId === "") return "—";
    return (
      vendorNameById[vendorId] ||
      vendorNameById[String(vendorId)] ||
      vendorNameById[Number(vendorId)] ||
      "—"
    );
  };

  const resolveVillageName = (row) => {
    const villageName = row.localAddress?.trim();
    return villageName || "—";
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let finalValue = value;

    if (name === "external_id") {
      finalValue = value.toUpperCase();
      setUhidSearch(finalValue);
    }

    if (name === "contactNumber") {
      finalValue = value.replace(/[^0-9]/g, "").slice(0, 10);
    }

    setTempFilters((prev) => ({
      ...prev,
      [name]: finalValue,
    }));
  };

  const handleSelectSuggestion = (val) => {
    setTempFilters((prev) => ({ ...prev, external_id: val }));
    setUhidSearch("");
  };

  const handleApplyFilters = () => {
    const today = new Date().toISOString().split("T")[0];
    const { startDate, endDate } = tempFilters;

    if (endDate && endDate > today) {
      healthAlert({
        title: "Invalid Date",
        text: "End date cannot be greater than today",
        icon: "info",
      });
      return;
    }

    if (startDate && endDate && startDate > endDate) {
      healthAlert({
        title: "Date Range Error",
        text: "Start date cannot be after end date",
        icon: "info",
      });
      return;
    }

    setFilters(tempFilters);
    setPage(1);
  };

  const handleResetFilters = () => {
    setTempFilters({
      name: "",
      contactNumber: "",
      gender: "",
      category: "",
      startDate: "",
      endDate: "",
      external_id: "",
      idProof_number: "",
      localAddress: "",
    });
    setFilters({});
    setPage(1);
  };
  const handleDownloadTemplate = async () => {
    try {
      const result = await downloadTemplate().unwrap();
      downloadBlob(result, getBulkTemplateFilename()); // ← triggers actual download
      healthAlert({
        title: "Downloaded",
        text: "Excel template downloaded successfully",
        icon: "success",
      });
    } catch (err) {
      healthAlert({
        title: "Download Failed",
        text: err?.data?.message || "Could not download template",
        icon: "error",
      });
    }
  };
  const filtersConfig = [
    {
      label: "UHID",
      name: "external_id",
      type: "text",
      suggestionConfig: {
        minLength: 2,
        keyField: "external_id",
        valueField: "external_id",
        secondaryField: "name",
      },
    },

    { label: "Patient Name", name: "name", type: "text" },
    { label: "Mobile", name: "contactNumber", type: "text" },

    {
      label: "Gender",
      name: "gender",
      type: "select",
      options: [
        { label: "Male", value: "male" },
        { label: "Female", value: "female" },
        { label: "Other", value: "other" },
      ],
    },

    {
      label: "Fin Category",
      name: "category",
      type: "select",
      options: [
        { label: "APL", value: "apl" },
        { label: "BPL", value: "bpl" },
      ],
    },

    ...(isMhcuTenant
      ? [
          {
            label: "Village Name",
            name: "localAddress",
            type: "select",
            options: (villages || [])
              .filter((v) => v?.label)
              .map((v) => ({
                label: v.label,
                value: v.label,
              })),
          },
        ]
      : []),

    { label: "Date from", name: "startDate", type: "date" },
    { label: "Date to", name: "endDate", type: "date" },
    { label: "Unique Id", name: "idProof_number", type: "text" },
  ];
  const handleDelete = async (row) => {
    try {
      await deletePatient(row.id).unwrap();

      healthAlert({
        title: "Success",
        text: "Patient Deleted Successfully",
        icon: "success",
      });
    } catch (err) {
      healthAlert({
        title: "Error",
        text: err?.data?.message || "Delete failed",
        icon: "error",
      });
    }
  };

  const columns = [
    {
      name: "Patient",
      cell: (row) => (
        <div className="flex items-center gap-3">
          <div className="relative">
            <Avatar name={row.name} gender={row.gender} age={row.age} />

            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full"></span>
          </div>

          <div className="leading-tight">
            <p className="font-semibold text-gray-800">{row.name}</p>

            <p className="text-xs text-gray-500">UHID : {row.external_id}</p>
          </div>
        </div>
      ),
    },

    {
      name: "Mobile",
      selector: (row) => row.contactNumber,
    },

    {
      name: "Gender",
      cell: (row) => {
        const gender = row.gender?.toLowerCase();

        return (
          <span
            className={`px-2 py-1 text-xs rounded-full font-medium

   ${
     gender === "male"
       ? "bg-blue-100 text-blue-700"
       : gender === "female"
         ? "bg-pink-100 text-pink-700"
         : "bg-gray-100 text-gray-600"
   }

   `}
          >
            {gender === "male"
              ? "👨 Male"
              : gender === "female"
                ? "👩 Female"
                : "Other"}
          </span>
        );
      },
    },

    {
      name: "Age",
      center: true,
      width: "140px",
      minWidth: "140px",
      maxWidth: "140px",
      cell: (row) => {
        const hasAge =
          row.iage != null || row.imonth != null || row.idays != null;

        return (
          <span className="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded">
            {hasAge
              ? `${row.iage || 0} y ${row.imonth || 0} m ${row.idays || 0} d`
              : "N/A"}
          </span>
        );
      },
    },

    {
      name: "Category",
      cell: (row) => {
        const category = row.category || "N/A";

        return (
          <span
            className={`px-2 py-1 rounded-full text-xs font-semibold
     ${
       category === "APL"
         ? "bg-green-100 text-green-700"
         : category === "BPL"
           ? "bg-orange-100 text-orange-700"
           : "bg-gray-100 text-gray-600"
     }
    `}
          >
            {category}
          </span>
        );
      },
    },

    isMhcuTenant
      ? {
          name: "Village Name",
          center: true,
          width: "180px",
          minWidth: "180px",
          maxWidth: "200px",
          wrap: true,
          cell: (row) => (
            <div className="w-full flex justify-center items-center px-1">
              <span className="text-xs text-slate-700 text-center leading-snug break-words">
                {resolveVillageName(row)}
              </span>
            </div>
          ),
        }
      : {
          name: "Vendor",
          center: true,
          width: "180px",
          minWidth: "180px",
          maxWidth: "200px",
          wrap: true,
          cell: (row) => (
            <div className="w-full flex justify-center items-center px-1">
              <span className="text-xs text-slate-700 text-center leading-snug break-words">
                {resolveVendorName(row)}
              </span>
            </div>
          ),
        },

    {
      name: "Added On",
      selector: (row) => new Date(row.createdAt).toISOString().split("T")[0],
    },
  ];

  const listTitle = isMhcuTenant ? "Registration List" : "Patient List";
  const handleExport = async () => {
    try {
      debugger;
      const blob = await exportExcel({
        ...filters,
        reportType: "list",
      }).unwrap();

      const fileName = generateFileName("RegistrationDetail", {
        dateFrom: filters?.startDate,
        dateTo: filters?.endDate,
        extension: "xlsx",
      });

      downloadBlob(blob, fileName);
    } catch (error) {
      const status = error?.status;
      const message = error?.data?.message || "Something went wrong";

      if (status === 404) {
        return healthAlert({
          title: "No Data Found",
          text: message,
          icon: "info",
        });
      }

      healthAlert({
        title: "Export Error",
        text: message,
        icon: "error",
      });
    }
  };
  return (
    <div className="max-w-7xl mx-auto">
      <h1 className="text-2xl font-semibold text-gray-700 mb-6">{listTitle}</h1>

      <CopyFilterBar
        filtersConfig={filtersConfig}
        tempFilters={tempFilters}
        onChange={handleChange}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
        suggestions={suggestions}
        uhidSearch={uhidSearch}
        onSelectSuggestion={handleSelectSuggestion}
        onExport={handleExport}
      />

      <PatientTable
        allowStaffEdit
        title={listTitle}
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
        isLoading={isLoading}
        onEdit={(row) => {
          navigate(`/PatientRegistrationOhc/${row.id}`);
        }}
        onDelete={handleDelete}
        enableAdd
        addButtonText="Add"
        onAdd={() =>
          navigate("/PatientRegistrationOhc", {
            state: {
              goToForm: true,
            },
          })
        }
        enableAddBulkUpload
        addBulkUploadButtonText="Bulk Upload"
        onAddBulkUpload={() => setShowBulkUpload(true)}
        enableAddBulkUploadFormat
        addBulkUploadFormatButtonText="Download Bulk Upload Format"
        onAddBulkUploadFormat={handleDownloadTemplate}
      />
      <BulkUploadModal
        isOpen={showBulkUpload}
        onClose={() => setShowBulkUpload(false)}
        onSuccess={() => refetch()}
        downloadTemplate={handleDownloadTemplate}
        uploadFile={async (file) => await bulkUpload(file).unwrap()}
      />
    </div>
  );
};

export default PatientListohc;
