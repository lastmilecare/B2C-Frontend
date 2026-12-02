import React, { useState, useMemo, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import DataTable from "react-data-table-component";
import {
  EllipsisVerticalIcon,
  ArrowDownTrayIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";
import { healthAlert } from "../utils/healthSwal";
import GlobalLoader from "./common/GlobalLoader";
import { cookie } from "../utils/cookie";
const CommonList = ({
  title = "Records",
  columns = [],
  data = [],
  totalRows = 0,
  currentPage = 1,
  perPage = 10,
  onPageChange = () => {},
  onPerPageChange = () => {},
  enableActions = false,
  enableExport = false,
  onEdit = () => {},
  onView = () => {},
  onDelete = () => {},
  onStatus = () => {},
  onExport = () => {},
  onPrint = () => {},
  onPrintCS = () => {},
  onPrintHindi = () => {},
  isLoading = false,
  filtersConfig = [],
  onFilterApply = () => {},
  actionButtons = [],
  expandableRows = false,
  expandableRowsComponent = null,
  enableAdd = false,
  addButtonText = "Add",
  onAdd = () => {},
  enableAddBulkUpload = false,
  addBulkUploadButtonText = "Add Bulk Upload",
  onAddBulkUpload = () => {},
  enableAddBulkUploadFormat = false,
  addBulkUploadFormatButtonText = "Add Bulk Upload Format",
  onAddBulkUploadFormat = () => {},
  allowStaffActions = false,
  statusOptions = [],
  getRowStatus,
  responsive = true,
  /** Stretch table to full container width (hides empty right gap on wide screens). */
  fillWidth = false,
}) => {
  const [tempFilters, setTempFilters] = useState({});
  const [openMenuRow, setOpenMenuRow] = useState(null);
  const today = new Date().toISOString().split("T")[0];

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setTempFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleApply = () => {
    const { startDate, endDate } = tempFilters;
    if (endDate && endDate > today) {
      healthAlert({
        title: "Invalid Date",
        text: "End date cannot be greater than today.",
        icon: "info",
      });

      return;
    }
    if (startDate && endDate && startDate > endDate) {
      healthAlert({
        title: "Date Range Error",
        text: "Start date cannot be after end date.",
        icon: "info",
      });
      return;
    }
    onFilterApply(tempFilters);
    setOpenMenuRow(null);
  };

  const handleReset = () => {
    setTempFilters({});
    onFilterApply({});
    setOpenMenuRow(null);
  };

  const customStyles = {
    ...(fillWidth
      ? {
          table: {
            style: {
              width: "100%",
              tableLayout: "fixed",
            },
          },
          tableWrapper: {
            style: {
              width: "100%",
              overflowX: "auto",
            },
          },
        }
      : {}),
    headCells: {
      style: {
        backgroundColor: "#f8fafc",
        color: "#0369a1",
        fontWeight: "600",
        fontSize: "11px",
        padding: fillWidth ? "6px 10px" : "6px 8px",
      },
    },
    rows: {
      style: {
        fontSize: "11px",
        color: "#334155",
        minHeight: "48px",
        alignItems: "center",
        "&:hover": { backgroundColor: "#e0f2fe" },
      },
    },
    cells: {
      style: {
        paddingTop: "6px",
        paddingBottom: "6px",
        paddingLeft: fillWidth ? "10px" : "8px",
        paddingRight: fillWidth ? "10px" : "8px",
        alignItems: "center",
      },
    },
    pagination: {
      style: {
        borderTop: "1px solid #e2e8f0",
        fontSize: "11px",
        padding: "4px",
      },
    },
  };

  const visibleColumns = useMemo(
    () =>
      columns
        .filter((col) => !col.hidden)
        .map((col) => ({
          ...col,
          name: (
            <span title={col.title || col.name} className="cursor-help">
              {col.name}
            </span>
          ),
          grow: col.grow,
          width:
            fillWidth && col.grow
              ? undefined
              : fillWidth && col.width
                ? col.width
                : col.width || "auto",
          minWidth: col.minWidth || (fillWidth ? "72px" : "100px"),
          wrap: col.wrap ?? true,
        })),
    [columns, fillWidth],
  );

  const enhancedColumns = useMemo(() => {
    if (!enableActions) return visibleColumns;
    const role = cookie.get("role");
    const isAdmin = cookie.get("isAdmin") === "true" || role === "LMC_ADMIN";
    const filteredActionButtons = isAdmin
      ? actionButtons
      : allowStaffActions
        ? actionButtons.filter((btn) => btn !== "delete")
        : actionButtons.filter((btn) => btn !== "edit" && btn !== "delete");
    if (filteredActionButtons.length === 0) {
      return visibleColumns;
    }
    const buttonConfig = {
      view: { label: "View", color: "text-sky-700", handler: onView },
      edit: { label: "Edit", color: "text-yellow-600", handler: onEdit },
      delete: { label: "Delete", color: "text-red-600", handler: onDelete },
      print: { label: "Print", color: "text-green-700", handler: onPrint },
      printCS: {
        label: "Print CS",
        color: "text-purple-700",
        handler: onPrintCS,
      },
      printHindi: {
        label: "Print in Hindi",
        color: "text-emerald-700",
        handler: onPrintHindi,
      },
      status: { label: "Status", color: "", handler: onStatus },
    };

    return [
      ...visibleColumns,
      {
        name: "Actions",
        width: "80px",
        minWidth: "80px",
        wrap: false,
        center: true,
        ignoreRowClick: true,

        cell: (row) => (
          <ActionMenu
            row={row}
            actionButtons={filteredActionButtons}
            buttonConfig={buttonConfig}
            openMenuRow={openMenuRow}
            setOpenMenuRow={setOpenMenuRow}
            statusOptions={statusOptions}
            getRowStatus={getRowStatus}
          />
        ),
      },
    ];
  }, [
    visibleColumns,
    enableActions,
    actionButtons,
    onEdit,
    onDelete,
    onView,
    onPrint,
    onPrintCS,
    onPrintHindi,
    onStatus,
    openMenuRow,
    allowStaffActions,
    statusOptions,
    getRowStatus,
  ]);

  return (
    <div className="bg-white shadow-md rounded-xl p-3 border border-gray-100">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-semibold text-sky-700">{title}</h2>

        <div className="flex items-center gap-2">
          {enableAdd && (
            <button
              onClick={onAdd}
              className="inline-flex items-center gap-1 bg-sky-600 text-white px-3 py-1 rounded text-xs hover:bg-sky-700"
            >
              <PlusIcon className="w-4 h-4" />
              {addButtonText}
            </button>
          )}

          {enableAddBulkUpload && (
            <button
              onClick={onAddBulkUpload}
              className="inline-flex items-center gap-1 bg-sky-600 text-white px-3 py-1 rounded text-xs hover:bg-sky-700"
            >
              <PlusIcon className="w-4 h-4" />
              {addBulkUploadButtonText}
            </button>
          )}

          {enableAddBulkUploadFormat && (
            <button
              onClick={onAddBulkUploadFormat}
              className="inline-flex items-center gap-1 bg-sky-600 text-white px-3 py-1 rounded text-xs hover:bg-sky-700"
            >
              <PlusIcon className="w-4 h-4" />
              {addBulkUploadFormatButtonText}
            </button>
          )}
        </div>
      </div>
      <div className="flex flex-wrap justify-between items-center mb-3 gap-2">
        {enableExport && (
          <button
            onClick={onExport}
            className="inline-flex items-center gap-1 bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700 text-xs"
          >
            <ArrowDownTrayIcon className="w-4 h-4" />
            Export
          </button>
        )}
      </div>
      <div className="flex flex-wrap justify-between items-center mb-3 gap-2">
        {enableExport && (
          <button
            onClick={onExport}
            className="inline-flex items-center gap-1 bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700 text-xs"
          >
            <ArrowDownTrayIcon className="w-4 h-4" />
            Export
          </button>
        )}
      </div>

      {filtersConfig.length > 0 && (
        <div className="w-full bg-sky-50 p-3 rounded-lg border border-sky-100 mb-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
            {filtersConfig.map((filter) => (
              <div key={filter.name}>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                  {filter.label}
                </label>
                {filter.type === "text" && (
                  <input
                    type="text"
                    name={filter.name}
                    value={tempFilters[filter.name] || ""}
                    onChange={handleFilterChange}
                    className="w-full border px-2 py-1 rounded text-xs focus:ring-1 focus:ring-sky-400"
                    placeholder={filter.placeholder || `Enter ${filter.label}`}
                  />
                )}
                {filter.type === "select" && (
                  <select
                    name={filter.name}
                    value={tempFilters[filter.name] || ""}
                    onChange={handleFilterChange}
                    className="w-full border px-2 py-1 rounded text-xs focus:ring-1 focus:ring-sky-400"
                  >
                    <option value="">Select</option>
                    {filter.options?.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}
                {filter.type === "date" && (
                  <input
                    type="date"
                    name={filter.name}
                    value={tempFilters[filter.name] || ""}
                    onChange={handleFilterChange}
                    className="w-full border px-2 py-1 rounded text-xs focus:ring-1 focus:ring-sky-400"
                    max={
                      filter.name === "endDate"
                        ? today
                        : tempFilters.endDate || today
                    }
                  />
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap justify-end gap-2 mt-3 border-t border-sky-100 pt-2">
            <button
              onClick={handleReset}
              className="bg-gray-200 text-gray-700 px-3 py-1 rounded text-xs hover:bg-gray-300"
            >
              Reset
            </button>
            <button
              onClick={handleApply}
              className="bg-sky-600 text-white px-3 py-1 rounded text-xs hover:bg-sky-700"
            >
              Apply
            </button>
            {enableExport && (
              <button
                onClick={onExport}
                className="inline-flex items-center gap-1 bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700 text-xs"
              >
                <ArrowDownTrayIcon className="w-4 h-4" />
                Export
              </button>
            )}
          </div>
        </div>
      )}

      <DataTable
        columns={enhancedColumns}
        data={data}
        progressPending={isLoading}
        progressComponent={<GlobalLoader />}
        pagination
        paginationServer
        paginationTotalRows={totalRows}
        paginationCurrentPage={currentPage}
        paginationPerPage={perPage}
        onChangeRowsPerPage={onPerPageChange}
        onChangePage={onPageChange}
        expandableRows={expandableRows}
        expandableRowsComponent={expandableRowsComponent}
        highlightOnHover
        pointerOnHover
        customStyles={customStyles}
        responsive={responsive}
        dense
      />
    </div>
  );
};

export default CommonList;

const ActionMenu = ({
  row,
  actionButtons,
  buttonConfig,
  openMenuRow,
  setOpenMenuRow,
  statusOptions = [],
  getRowStatus,
}) => {
  const isOpen = openMenuRow === row;
  const currentStatus = getRowStatus ? getRowStatus(row) : row.status;
  const [menuStyle, setMenuStyle] = useState({});
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const MENU_WIDTH = 130;
  const MENU_HEIGHT = 160;

  const handleClick = (e) => {
    e.stopPropagation();
    if (isOpen) {
      setOpenMenuRow(null);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const spaceBelow = viewportHeight - rect.bottom;
    const opensUp = spaceBelow < MENU_HEIGHT;

    let left = rect.right - MENU_WIDTH;
    if (left < 5) left = rect.left;
    if (left + MENU_WIDTH > viewportWidth)
      left = viewportWidth - MENU_WIDTH - 10;

    setMenuStyle({
      position: "fixed",
      left: `${left}px`,
      top: opensUp ? "auto" : `${rect.bottom + 2}px`,
      bottom: opensUp ? `${viewportHeight - rect.top + 2}px` : "auto",
      maxHeight: "200px",
      overflowY: "auto",
    });
    setOpenMenuRow(row);
  };

  useEffect(() => {
    if (!isOpen) return;
    const closeMenu = () => setOpenMenuRow(null);
    const handleOutsideClick = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target)
      ) {
        closeMenu();
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("resize", closeMenu);
    window.addEventListener("scroll", closeMenu, true);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("resize", closeMenu);
      window.removeEventListener("scroll", closeMenu, true);
    };
  }, [isOpen, setOpenMenuRow]);

  const menuContent = (
    <div
      ref={menuRef}
      style={menuStyle}
      className="z-[9999] bg-white border border-gray-200 rounded shadow-lg flex flex-col p-1 min-w-[130px]"
    >
      {actionButtons.map((btnKey) => {
        const btn = buttonConfig[btnKey];
        if (!btn) return null;

        if (btnKey === "status" && statusOptions.length > 0) {
          return (
            <div key={btnKey} className="border-t border-gray-100 pt-1 mt-1">
              <p className="px-2 py-0.5 text-[10px] font-semibold uppercase text-gray-400">
                {btn.label}
              </p>
              {statusOptions.map((option) => {
                const isCurrent = currentStatus === option.value;
                return (
                  <button
                    key={option.value}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isCurrent) btn.handler(row, option.value);
                      setOpenMenuRow(null);
                    }}
                    className={`block w-full text-left px-2 py-1 text-xs rounded ${
                      isCurrent
                        ? "bg-sky-100 text-sky-700 font-semibold"
                        : "hover:bg-sky-50 text-gray-700"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          );
        }

        return (
          <button
            key={btnKey}
            onClick={(e) => {
              e.stopPropagation();
              btn.handler(row);
              setOpenMenuRow(null);
            }}
            className={`block w-full text-left px-2 py-1 text-xs hover:bg-sky-50 rounded ${btn.color}`}
          >
            {btn.label}
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      <button
        ref={buttonRef}
        onClick={handleClick}
        className={`p-1 rounded hover:bg-sky-100 ${isOpen ? "bg-sky-50" : ""}`}
      >
        <EllipsisVerticalIcon className="w-4 h-4 text-sky-600" />
      </button>

      {isOpen && createPortal(menuContent, document.body)}
    </>
  );
};
