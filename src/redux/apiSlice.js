import { createApi } from "@reduxjs/toolkit/query/react";
import axiosClient from "../api/axiosClient";
import { expenseMockHandlers } from "../mocks/expenseMockApi";
import {
  transformExpenseSheetResponse,
  transformExpenseSummaryResponse,
} from "./../pages/expenses/expenseApiNormalize";
const axiosBaseQuery =
  ({ baseUrl } = { baseUrl: "" }) =>
  async ({ url, method, data, params, responseType }) => {
    try {
      const isAbsoluteUrl = url.startsWith("http");
      const result = await axiosClient({
        url: isAbsoluteUrl ? url : baseUrl + url,
        method,
        data,
        params,
        responseType: responseType || "json",
      });

      return { data: result.data };
    } catch (error) {
      return {
        error: {
          status: error.response?.status,
          data: error.response?.data || error.message,
        },
      };
    }
  };
const VITE_AUTH_URL = import.meta.env.VITE_AUTH_URL;
const runMock = (handler, api, extra = {}) => {
  try {
    const data = handler({ getState: api.getState, ...extra });
    return { data };
  } catch (e) {
    return {
      error: {
        status: e.status || 500,
        data: { message: e.data?.message || e.message },
      },
    };
  }
};
export const api = createApi({
  reducerPath: "api",
  baseQuery: axiosBaseQuery({ baseUrl: "/api" }),
  tagTypes: [
    "Bill",
    "Inventory",
    "Patient",
    "Prescription",
    "PackageManagement",
    "Ambulances",
    "AmbulanceServices",
    "Feedback",
  ],
  endpoints: (build) => ({
    login: build.mutation({
      query: (body) => ({
        url: `${VITE_AUTH_URL}auth/login`,
        method: "post",
        data: body,
      }),
    }),
    signup: build.mutation({
      query: (body) => ({ url: "/auth/signup", method: "post", data: body }),
    }),
    getPatients: build.query({
      query: ({
        page = 1,
        limit = 10,
        name,
        contactNumber,
        gender,
        category,
        startDate,
        endDate,
        external_id,
        idProof_number,
        localAddress,
      } = {}) => ({
        url: "/patient",
        method: "get",
        params: {
          page,
          limit,
          name,
          contactNumber,
          gender,
          category,
          startDate,
          endDate,
          external_id,
          idProof_number,
          localAddress,
        },
      }),
      providesTags: ["Patient"],
    }),

    searchDiseases: build.query({
      query: ({ q, page = 1, limit = 20 }) => ({
        url: "/diseases/search",
        method: "get",
        params: { q, page, limit },
      }),
    }),
    getCountries: build.query({
      query: () => ({ url: "/location/countries", method: "get" }),
    }),

    getStatesByCountry: build.query({
      query: (countryId) => ({
        url: `/location/states/${countryId}`,
        method: "get",
      }),
    }),

    getDistrictsByState: build.query({
      query: (stateId) => ({
        url: `/location/districts/${stateId}`,
        method: "get",
      }),
    }),

    getOpdBilling: build.query({
      query: ({
        page = 1,
        limit = 10,
        name,
        contactNumber,
        gender,
        category,
        startDate,
        endDate,
        external_id,
        idProof_number,
        bill_no,
        department,
        doctor,
        payment_mode,
        added_by,
      } = {}) => ({
        url: "/opd-billing/view",
        method: "get",
        params: {
          page,
          limit,
          name,
          contactNumber,
          gender,
          category,
          startDate,
          endDate,
          external_id,
          idProof_number,
          bill_no,
          department,
          doctor,
          payment_mode,
          added_by,
        },
      }),
      providesTags: ["Bill"],
    }),
    getCombo: build.query({
      query: (type) => ({
        url: `/combo/${type}`,
        method: "get",
      }),
    }),
    getPrescriptions: build.query({
      query: ({
        page = 1,
        limit = 10,
        name,
        contactNumber,
        billNumber,
        category,
        startDate,
        endDate,
      } = {}) => ({
        url: "/prescriptions/view",
        method: "get",
        params: {
          page,
          limit,
          name,
          contactNumber,
          billNumber,
          category,
          startDate,
          endDate,
        },
      }),
      transformResponse: (response) => ({
        data: response.data || [],
        pagination: response.pagination || {},
      }),
    }),
    exportPrescriptionsExcel: build.query({
      query: (filters = {}) => ({
        url: "/picasoid-prescription/export/excel",
        method: "GET",
        params: filters,
        responseType: "blob",
      }),
      // transformResponse: (response) => response,
      keepUnusedDataFor: 0,
    }),
    getPatientsByUhid: build.query({
      query: ({ uhid } = {}) => ({
        url: "/patient/by-uhid",
        method: "GET",
        params: {
          uhid,
        },
      }),
    }),
    searchUHID: build.query({
      query: (query) => ({
        url: `/patient/search-uhid`,
        params: { query },
      }),
    }),
    getServiceMasters: build.query({
      query: ({ serviceName, patientType }) => ({
        url: "/opd-service/service-master",
        method: "GET",
        params: {
          ServiceName: serviceName || "",
          PatientType: patientType,
        },
      }),
    }),
    getOpdBillById: build.query({
      query: (id) => ({
        url: `/opd-billing/${id}`,
        method: "GET",
      }),
      providesTags: ["Bill"],
    }),

    createBill: build.mutation({
      query: (billData) => ({
        url: "/opd-billing",
        method: "POST",
        data: billData,
      }),
      invalidatesTags: ["Bill"],
    }),
    updateBill: build.mutation({
      query: ({ id, data }) => ({
        url: `/opd-billing/${id}`,
        method: "PUT",
        data: data,
      }),
      invalidatesTags: ["Bill"],
    }),
    deleteOpdBill: build.mutation({
      query: (id) => ({
        url: `/opd-billing/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Bill"],
    }),

    registerPatients: build.mutation({
      query: (pData) => ({
        url: "/patient/register",
        method: "POST",
        data: pData,
      }),
    }),
    getMedicineSales: build.query({
      query: ({
        patientName,
        medicineName,
        startDate,
        endDate,
        issuedBy,
      } = {}) => ({
        url: "/medicine-sales/view",
        method: "GET",
        params: {
          patientName,
          medicineName,
          startDate,
          endDate,
          issuedBy,
        },
      }),
    }),

    getInventory: build.query({
      query: (params) => ({
        url: "/inventory/view",
        method: "GET",
        params: params,
      }),
      providesTags: ["Inventory"],
    }),

    createInventoryItem: build.mutation({
      query: (body) => ({
        url: "/inventory/add",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Inventory"],
    }),

    updateInventoryItem: build.mutation({
      query: ({ id, body }) => ({
        url: `/inventory/update/${id}`,
        method: "PUT",
        data: body,
      }),
      invalidatesTags: ["Inventory"],
    }),

    deleteInventoryItem: build.mutation({
      query: (id) => ({
        url: `/inventory/delete/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Inventory"],
    }),

    searchOpdBillNo: build.query({
      query: (bill_no) => ({
        url: "/opd-billing",
        method: "GET",
        params: { bill_no },
      }),
    }),

    getBillingByBillNo: build.query({
      query: (bill_no) => ({
        url: "/billing/by-bill-no",
        method: "GET",
        params: { bill_no },
      }),
    }),

    getPatientById: build.query({
      query: (id) => ({
        url: "/patient/by-id",
        method: "GET",
        params: {
          patientId: id,
        },
      }),

      providesTags: ["Patient"],
    }),

    updatePatient: build.mutation({
      query: ({ id, body }) => ({
        url: `/patient/update-patient/${id}`,
        method: "PUT",
        data: body,
      }),

      invalidatesTags: ["Patient"],
    }),

    getMediceneList: build.query({
      query: ({
        searchTerm,
        search,
        code,
        itemtypeid,
        page = 1,
        limit = 20,
        isActive = true,
        sortBy = "descriptions",
        sortOrder = "ASC",
      } = {}) => ({
        url: "/medicine-inventory",
        method: "GET",
        params: {
          search: searchTerm ?? search,
          code,
          itemTypeId: itemtypeid,
          page,
          limit,
          isActive,
          sortBy,
          sortOrder,
        },
      }),
    }),

    getPrescriptionsList: build.query({
      query: ({
        page = 1,
        limit = 10,
        Name_,
        mobileno,
        date_from,
        date_to,
        bill_no,
        status,
        ID,
      } = {}) => ({
        url: "/picasoid-prescription",
        method: "GET",
        params: {
          page,
          limit,
          Name_,
          mobileno,
          date_from,
          date_to,
          bill_no,
          status,
          ID,
        },
      }),
      transformResponse: (response) => ({
        data: response.data || [],
        pagination: response.pagination || {},
      }),
      providesTags: ["Prescription"],
    }),
    getVisitVitals: build.query({
      query: ({ picasoId, excludeBillNo } = {}) => ({
        url: "/picasoid-prescription/visit-vitals",
        method: "GET",
        params: {
          picasoId,
          ...(excludeBillNo ? { excludeBillNo } : {}),
        },
      }),
      transformResponse: (response) => {
        // Support both raw and { data: {...} } envelopes
        const payload = response?.data?.previous !== undefined || response?.data?.current !== undefined
          ? response.data
          : response;
        return {
          previous: payload?.previous ?? null,
          current: payload?.current ?? null,
          isFirstVisit: payload?.isFirstVisit ?? false,
          sameDayRevisit: payload?.sameDayRevisit ?? false,
          visitHistory: Array.isArray(payload?.visitHistory)
            ? payload.visitHistory
            : [],
        };
      },
      providesTags: ["Prescription"],
    }),
    getAdminAnalysis: build.query({
      query: (params = {}) => ({
        url: "/picasoid-prescription/admin-analysis",
        method: "GET",
        params,
      }),
      providesTags: ["Prescription"],
    }),
    exportAdminAnalysisExcel: build.query({
      query: (params = {}) => ({
        url: "/picasoid-prescription/admin-analysis/export",
        method: "GET",
        params,
        responseType: "blob",
      }),
      keepUnusedDataFor: 0,
    }),
    createPrescription: build.mutation({
      query: (PrescriptionData) => ({
        url: "/picasoid-prescription/create",
        method: "POST",
        data: PrescriptionData,
      }),
      invalidatesTags: ["Prescription"],
    }),
    updatePrescription: build.mutation({
      query: ({ id, ...body }) => ({
        url: `/picasoid-prescription/${id}`,
        method: "PUT",
        data: body,
      }),
      invalidatesTags: ["Prescription"],
    }),
    getHindiPrescriptionPrint: build.mutation({
      query: (prescriptionId) => ({
        url: `/picasoid-prescription/${prescriptionId}/hindi-print`,
        method: "GET",
      }),
    }),
    bookTeleConsultation: build.mutation({
      query: (body) => ({
        url: "/picasoid-prescription/book-tele-consultation",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Prescription"],
    }),
    generateDailyToken: build.mutation({
      query: (body) => ({
        url: "/daily-video/generate-token",
        method: "POST",
        data: body,
      }),
    }),
    togglePrescriptionStatus: build.mutation({
      query: (id) => ({
        url: `/picasoid-prescription/${id}/toggle-status`,
        method: "PATCH",
        data: {},
      }),
      invalidatesTags: ["Prescription"],
    }),
    exportOpdExcel: build.query({
      query: (filters = {}) => ({
        url: "/opd-billing/opd-billing-export",
        method: "GET",
        params: filters,
        responseType: "blob",
      }),
      // transformResponse: (response) => response,
      keepUnusedDataFor: 0,
    }),
    createMedicineStock: build.mutation({
      query: (body = {}) => ({
        url: "/medicine-inventory/stock",
        method: "POST",
        data: body,
      }),
    }),
    getStockDetails: build.query({
      query: ({
        page = 1,
        limit = 10,
        RecieptNo,
        ItemTypeID,
        descriptions,
        startDate,
        endDate,
        SupplierID,
        StockID,
        ItemID,
      } = {}) => ({
        url: "/medicine-inventory/stock/view",
        method: "get",
        params: {
          page,
          limit,
          RecieptNo,
          ItemTypeID,
          descriptions,
          startDate,
          endDate,
          SupplierID,
          StockID,
          ItemID,
        },
      }),
      providesTags: ["Inventory"],
    }),
    getExpireStockDetails: build.query({
      query: ({ page = 1, limit = 10 } = {}) => ({
        url: "/medicine-inventory/stock/view/expiry",
        method: "get",
        params: {
          page,
          limit,
        },
      }),
    }),
    getSalesStockDetails: build.query({
      query: ({
        page = 1,
        limit = 10,
        descriptions,
        startDate,
        endDate,
        AddedBy,
        CustommerName,
        BillNo,
      } = {}) => ({
        url: "/medicine-inventory/stock/view/sales",
        method: "get",
        params: {
          page,
          limit,
          descriptions,
          startDate,
          endDate,
          AddedBy,
          CustommerName,
          BillNo,
        },
      }),
    }),
    getPatientNameFromSales: build.query({
      query: (searchTerm) => ({
        url: "/medicine-inventory/stock/view/sales/patient-name",
        method: "GET",
        params: {
          search: searchTerm,
        },
      }),
    }),
    updateStockDetails: build.mutation({
      query: ({ id, body }) => ({
        url: `/medicine-inventory/stock/${id}`,
        method: "PUT",
        data: body,
      }),
      invalidatesTags: ["Inventory"],
    }),

    createItem: build.mutation({
      query: (body) => ({
        url: "/medicine-inventory/items",
        method: "POST",
        data: body,
      }),
    }),

    updateItem: build.mutation({
      query: ({ id, body }) => ({
        url: `/medicine-inventory/items/${id}`,
        method: "PUT",
        data: body,
      }),
    }),
    activateItem: build.mutation({
      query: (id) => ({
        url: `/medicine-inventory/items/${id}/active`,
        method: "PATCH",
      }),
    }),

    inactivateItem: build.mutation({
      query: (id) => ({
        url: `/medicine-inventory/items/${id}/inactive`,
        method: "PATCH",
      }),
    }),
    deleteitem: build.mutation({
      query: (id) => ({
        url: `/medicine-inventory/stock/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Inventory"],
    }),
    createMedicineBill: build.mutation({
      query: (data) => ({
        url: "/medicine-inventory/bill",
        method: "POST",
        data,
      }),
      invalidatesTags: ["Bill", "Inventory"],
    }),
    getMedicineBillById: build.query({
      query: (id) => ({
        url: `/medicine-inventory/bill/${id}`,
        method: "GET",
      }),
    }),
    updateMedicineBill: build.mutation({
      query: ({ id, data }) => ({
        url: `/medicine-inventory/bill/${id}`,
        method: "PUT",
        data,
      }),
      invalidatesTags: ["Bill", "Inventory"],
    }),
    checkIn: build.mutation({
      query: () => ({
        url: `/attendance/check-in`,
        method: "POST",
      }),
      invalidatesTags: ["Attendance", "Dashboard"],
    }),
    checkOut: build.mutation({
      query: () => ({
        url: `/attendance/check-out`,
        method: "POST",
      }),
      invalidatesTags: ["Attendance", "Dashboard"],
    }),
    getAttendance: build.query({
      query: (params) => ({
        url: `/attendance`,
        method: "GET",
        params,
      }),
      providesTags: ["Attendance"],

      keepUnusedDataFor: 0,
    }),
    getMonthlyStats: build.query({
      query: ({ userId, month, year }) => ({
        url: `/attendance/stats`,
        method: "GET",
        params: { userId, month, year },
      }),
      providesTags: ["Attendance"],
    }),
    getAdminDashboard: build.query({
      query: () => ({
        url: `/attendance/admin/dashboard`,
        method: "GET",
      }),
      providesTags: ["Dashboard"],
      keepUnusedDataFor: 0,
    }),
    getCalendarData: build.query({
      query: ({ userId, month, year }) => ({
        url: `/attendance/calendar`,
        method: "GET",
        params: { userId, month, year },
      }),
    }),
    getAttendanceExport: build.query({
      query: (params) => ({
        url: `/attendance/export`,
        method: "GET",
        params,
        responseType: "blob",
      }),
      keepUnusedDataFor: 0,
    }),
    viewStockBills: build.query({
      query: (params) => ({
        url: "/medicine-inventory/stock/view",
        method: "GET",
        params,
      }),
    }),
    getTenants: build.query({
      query: ({
        page = 1,
        limit = 20,
        name,
        status,
        startDate,
        endDate,
      } = {}) => ({
        url: `${VITE_AUTH_URL}tenants`,
        method: "get",
        params: {
          page,
          limit,
          name,
          status,
          startDate,
          endDate,
        },
      }),
      providesTags: ["Tenant"],
    }),

    getTenantById: build.query({
      query: (id) => ({ url: `${VITE_AUTH_URL}tenants/${id}`, method: "get" }),
      providesTags: (_result, _error, id) => [{ type: "Tenant", id }],
    }),

    createTenant: build.mutation({
      query: (body) => ({
        url: `${VITE_AUTH_URL}tenants`,
        method: "post",
        data: body,
      }),
      invalidatesTags: ["Tenant"],
    }),

    updateTenant: build.mutation({
      query: ({ id, ...body }) => ({
        url: `${VITE_AUTH_URL}tenants/${id}`,
        method: "patch",
        data: body,
      }),
      invalidatesTags: ["Tenant"],
    }),

    toggleTenantStatus: build.mutation({
      query: (id) => ({
        url: `${VITE_AUTH_URL}tenants/${id}/toggle-status`,
        method: "patch",
      }),
      invalidatesTags: ["Tenant"],
    }),

    deleteTenant: build.mutation({
      query: (id) => ({
        url: `${VITE_AUTH_URL}tenants/${id}`,
        method: "delete",
      }),
      invalidatesTags: ["Tenant"],
    }),
    getPermissions: build.query({
      query: (params = {}) => ({
        url: `${VITE_AUTH_URL}permissions`,
        method: "get",
        params: {
          page: params.page || 1,
          limit: params.limit || 10,
          action: params.action || undefined,
          resource: params.resource || undefined,
          startDate: params.startDate || undefined,
          endDate: params.endDate || undefined,
        },
      }),
      providesTags: ["Permission"],
    }),

    getPermissionsGrouped: build.query({
      query: () => ({
        url: `${VITE_AUTH_URL}permissions/grouped`,
        method: "get",
      }),
      providesTags: ["Permission"],
    }),

    getPermissionsByRole: build.query({
      query: (roleId) => ({
        url: `${VITE_AUTH_URL}permissions/by-role/${roleId}`,
        method: "get",
      }),
      providesTags: (_result, _error, roleId) => [
        { type: "Permission", id: roleId },
      ],
    }),

    getPermissionById: build.query({
      query: (id) => ({
        url: `${VITE_AUTH_URL}permissions/${id}`,
        method: "get",
      }),
      providesTags: (_result, _error, id) => [{ type: "Permission", id }],
    }),

    createPermission: build.mutation({
      query: (body) => ({
        url: `${VITE_AUTH_URL}permissions`,
        method: "post",
        data: body,
      }),
      invalidatesTags: ["Permission"],
    }),

    updatePermission: build.mutation({
      query: ({ id, ...body }) => ({
        url: `${VITE_AUTH_URL}permissions/${id}`,
        method: "patch",
        data: body,
      }),
      invalidatesTags: ["Permission"],
    }),

    deletePermission: build.mutation({
      query: (id) => ({
        url: `${VITE_AUTH_URL}permissions/${id}`,
        method: "delete",
      }),
      invalidatesTags: ["Permission"],
    }),

    createRole: build.mutation({
      query: (body) => ({
        url: `${VITE_AUTH_URL}roles`,
        method: "post",
        data: body,
      }),
      invalidatesTags: ["Role"],
    }),

    getRoles: build.query({
      query: (params) => ({
        url: `${VITE_AUTH_URL}roles`,
        method: "get",
        params,
      }),
      providesTags: ["Role"],
    }),

    getRoleById: build.query({
      query: (id) => ({
        url: `${VITE_AUTH_URL}roles/${id}`,
        method: "get",
      }),
      providesTags: ["Role"],
    }),

    updateRole: build.mutation({
      query: ({ id, ...body }) => ({
        url: `${VITE_AUTH_URL}roles/${id}`,
        method: "patch",
        data: body,
      }),
      invalidatesTags: ["Role"],
    }),

    toggleRoleStatus: build.mutation({
      query: (id) => ({
        url: `${VITE_AUTH_URL}roles/${id}/toggle-status`,
        method: "patch",
      }),
      invalidatesTags: ["Role"],
    }),

    assignPermissions: build.mutation({
      query: ({ id, permissionIds }) => ({
        url: `${VITE_AUTH_URL}roles/${id}/permissions`,
        method: "post",
        data: { permissionIds },
      }),
      invalidatesTags: ["Role"],
    }),

    syncPermissions: build.mutation({
      query: ({ id, permissionIds }) => ({
        url: `${VITE_AUTH_URL}roles/${id}/permissions/sync`,
        method: "patch",
        data: { permissionIds },
      }),
      invalidatesTags: ["Role"],
    }),

    removePermission: build.mutation({
      query: ({ id, permissionId }) => ({
        url: `${VITE_AUTH_URL}roles/${id}/permissions/${permissionId}`,
        method: "delete",
      }),
      invalidatesTags: ["Role"],
    }),

    deleteRole: build.mutation({
      query: (id) => ({
        url: `${VITE_AUTH_URL}roles/${id}`,
        method: "delete",
      }),
      invalidatesTags: ["Role"],
    }),

    getAllTenants: build.query({
      query: () => ({ url: `${VITE_AUTH_URL}tenants/all`, method: "get" }),
      providesTags: ["Tenant"],
    }),

    getUsers: build.query({
      query: (params) => ({
        url: `${VITE_AUTH_URL}users`,
        method: "get",
        params, // { tenantId? }
      }),
      providesTags: ["Users"],
    }),

    createUser: build.mutation({
      query: (body) => ({
        url: `${VITE_AUTH_URL}users`,
        method: "post",
        data: body,
      }),
      invalidatesTags: ["Users"],
    }),

    updateUser: build.mutation({
      query: ({ id, ...body }) => ({
        url: `${VITE_AUTH_URL}users/${id}`,
        method: "patch",
        data: body,
      }),
      invalidatesTags: ["Users"],
    }),

    deleteUser: build.mutation({
      query: (id) => ({
        url: `${VITE_AUTH_URL}users/${id}`,
        method: "delete",
      }),
      invalidatesTags: ["Users"],
    }),
    getAllPermissionsCombo: build.query({
      query: () => ({
        url: `${VITE_AUTH_URL}permissions/combo`,
        method: "get",
      }),
      providesTags: ["PermissionCombo"],
    }),
    getAllRoleCombo: build.query({
      query: () => ({
        url: `${VITE_AUTH_URL}roles/combo`,
        method: "GET",
      }),
    }),
    toggleUserStatus: build.mutation({
      query: (id) => ({
        url: `${VITE_AUTH_URL}users/${id}/toggle-status`,
        method: "patch",
      }),
      invalidatesTags: ["Users"],
    }),
    getAllResourceCombo: build.query({
      query: () => ({
        url: `${VITE_AUTH_URL}permissions/resource-combo`,
        method: "GET",
      }),
    }),
    createResource: build.mutation({
      query: (body) => ({
        url: `${VITE_AUTH_URL}permissions/resource`,
        method: "post",
        data: body,
      }),
    }),

    getAppointments: build.query({
      query: () => ({
        url: "/ohc-appointments",
        method: "GET",
      }),
      providesTags: ["Appointment"],
    }),

    getAppointmentById: build.query({
      query: (id) => ({
        url: `/ohc-appointments/${id}`,
        method: "GET",
      }),
      providesTags: ["Appointment"],
    }),

    createAppointment: build.mutation({
      query: (body) => ({
        url: "/ohc-appointments",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Appointment"],
    }),

    updateAppointment: build.mutation({
      query: ({ id, body }) => ({
        url: `/ohc-appointments/${id}`,
        method: "PUT",
        data: body,
      }),
      invalidatesTags: ["Appointment"],
    }),

    deleteAppointment: build.mutation({
      query: (id) => ({
        url: `/ohc-appointments/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Appointment"],
    }),
    getPatientByEmployeeId: build.query({
      query: (employeeId) => ({
        url: "/patient/by-employee-id",
        method: "GET",
        params: { employeeId },
      }),
    }),

    searchEmployee: build.query({
      query: (query) => ({
        url: "/patient/search-employee",
        method: "GET",
        params: { query },
      }),
    }),
    getVitals: build.query({
      query: () => ({
        url: "/ohc-vitals",
        method: "GET",
      }),
      providesTags: ["Vitals"],
    }),

    getVitalsById: build.query({
      query: (id) => ({
        url: `/ohc-vitals/${id}`,
        method: "GET",
      }),
      providesTags: ["Vitals"],
    }),

    createVitals: build.mutation({
      query: (body) => ({
        url: "/ohc-vitals",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Vitals"],
    }),

    updateVitals: build.mutation({
      query: ({ id, body }) => ({
        url: `/ohc-vitals/${id}`,
        method: "PUT",
        data: body,
      }),
      invalidatesTags: ["Vitals"],
    }),

    deleteVitals: build.mutation({
      query: (id) => ({
        url: `/ohc-vitals/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Vitals"],
    }),
    getMedicalHistory: build.query({
      query: () => ({
        url: "/ohc-medical-history",
        method: "GET",
      }),
    }),

    getMedicalHistoryById: build.query({
      query: (id) => ({
        url: `/ohc-medical-history/edit/${id}`,
        method: "GET",
      }),
    }),

    createMedicalHistory: build.mutation({
      query: (body) => ({
        url: "/ohc-medical-history",
        method: "POST",
        data: body,
      }),
    }),

    updateMedicalHistory: build.mutation({
      query: ({ id, body }) => ({
        url: `/ohc-medical-history/${id}`,
        method: "PUT",
        data: body,
      }),
    }),

    deleteMedicalHistory: build.mutation({
      query: (id) => ({
        url: `/ohc-medical-history/${id}`,
        method: "DELETE",
      }),
    }),
    searchName: build.query({
      query: (query) => ({
        url: "/patient/search-name",
        method: "GET",
        params: { query },
      }),
    }),

    searchNameFull: build.query({
      query: (query) => ({
        url: "/patient/search-name-full",
        method: "GET",
        params: { query },
      }),
    }),

    getClinicalExam: build.query({
      query: () => ({
        url: "/ohc-clinical-examination",
        method: "GET",
      }),
    }),

    getClinicalExamById: build.query({
      query: (id) => ({
        url: `/ohc-clinical-examination/${id}`,
        method: "GET",
      }),
    }),

    createClinicalExam: build.mutation({
      query: (body) => ({
        url: "/ohc-clinical-examination",
        method: "POST",
        data: body,
      }),
    }),

    updateClinicalExam: build.mutation({
      query: ({ id, body }) => ({
        url: `/ohc-clinical-examination/${id}`,
        method: "PUT",
        data: body,
      }),
    }),

    deleteClinicalExam: build.mutation({
      query: (id) => ({
        url: `/ohc-clinical-examination/${id}`,
        method: "DELETE",
      }),
    }),

    getLabInvestigations: build.query({
      query: () => ({
        url: "/ohc-labs",
        method: "GET",
      }),
    }),

    getLabById: build.query({
      query: (id) => ({
        url: `/ohc-labs/${id}`,
        method: "GET",
      }),
    }),

    createLab: build.mutation({
      query: (body) => ({
        url: "/ohc-labs",
        method: "POST",
        data: body,
      }),
    }),

    updateLab: build.mutation({
      query: ({ id, body }) => ({
        url: `/ohc-labs/${id}`,
        method: "PUT",
        data: body,
      }),
    }),

    deleteLab: build.mutation({
      query: (id) => ({
        url: `/ohc-labs/${id}`,
        method: "DELETE",
      }),
    }),
    uploadLabFile: build.mutation({
      query: (formData) => ({
        url: "/ohc-labs/upload",
        method: "POST",
        data: formData,
      }),
    }),

    getRadiology: build.query({
      query: () => ({
        url: "/ohc-radiology",
        method: "GET",
      }),
      providesTags: ["Radiology"],
    }),

    getRadiologyById: build.query({
      query: (id) => ({
        url: `/ohc-radiology/${id}`,
        method: "GET",
      }),
    }),

    createRadiology: build.mutation({
      query: (body) => ({
        url: "/ohc-radiology",
        method: "POST",
        data: body,
      }),
    }),

    updateRadiology: build.mutation({
      query: ({ id, body }) => ({
        url: `/ohc-radiology/${id}`,
        method: "PUT",
        data: body,
      }),
    }),

    deleteRadiology: build.mutation({
      query: (id) => ({
        url: `/ohc-radiology/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Radiology"],
    }),

    uploadRadiologyFile: build.mutation({
      query: (formData) => ({
        url: "/ohc-radiology/upload",
        method: "POST",
        data: formData,
      }),
    }),

    getDoctorAssessment: build.query({
      query: () => ({
        url: "/ohc-doctor-assessment",
        method: "GET",
      }),
      providesTags: ["DoctorAssessment"],
    }),

    getDoctorAssessmentById: build.query({
      query: (id) => ({
        url: `/ohc-doctor-assessment/${id}`,
        method: "GET",
      }),
    }),

    createDoctorAssessment: build.mutation({
      query: (body) => ({
        url: "/ohc-doctor-assessment",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["DoctorAssessment"],
    }),

    updateDoctorAssessment: build.mutation({
      query: ({ id, body }) => ({
        url: `/ohc-doctor-assessment/${id}`,
        method: "PUT",
        data: body,
      }),
      invalidatesTags: ["DoctorAssessment"],
    }),

    deleteDoctorAssessment: build.mutation({
      query: (id) => ({
        url: `/ohc-doctor-assessment/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["DoctorAssessment"],
    }),

    getFitnessCertificates: build.query({
      query: () => ({
        url: "/ohc-fitness",
        method: "GET",
      }),
      providesTags: ["Fitness"],
    }),

    getFitnessById: build.query({
      query: (id) => ({
        url: `/ohc-fitness/${id}`,
        method: "GET",
      }),
    }),

    createFitness: build.mutation({
      query: (body) => ({
        url: "/ohc-fitness",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Fitness"],
    }),

    updateFitness: build.mutation({
      query: ({ id, body }) => ({
        url: `/ohc-fitness/${id}`,
        method: "PUT",
        data: body,
      }),
      invalidatesTags: ["Fitness"],
    }),

    deleteFitness: build.mutation({
      query: (id) => ({
        url: `/ohc-fitness/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Fitness"],
    }),
    createTemplate: build.mutation({
      query: (body) => ({
        url: "/ohc-fitness/templates",
        method: "POST",
        data: body,
      }),
    }),

    getTemplatesByTenant: build.query({
      query: (tenantId) => ({
        url: `/ohc-fitness/templates/${tenantId}`,
        method: "GET",
      }),
    }),
    getAllTemplates: build.query({
      query: () => ({
        url: `/ohc-fitness/templates`,
        method: "GET",
      }),
    }),
    deletePatient: build.mutation({
      query: (id) => ({
        url: `/patient/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Patient"],
    }),
    previewTemplate: build.mutation({
      query: (body) => ({
        url: "/ohc-fitness/preview-template",
        method: "POST",
        data: body,
      }),
      responseHandler: async (response) => response.text(),
    }),
    previewFitnessCertificate: build.mutation({
      query: (body) => ({
        url: "/ohc-fitness/preview-certificate",
        method: "POST",
        data: body,
      }),
      responseHandler: async (response) => response.text(),
    }),
    previewFitnessCertificatePdf: build.mutation({
      query: (body) => ({
        url: "/ohc-fitness/preview-certificate-pdf",
        method: "POST",
        data: body,
        responseType: "blob",
      }),
    }),
    downloadFitnessCertificatePdf: build.mutation({
      query: (id) => ({
        url: `/ohc-fitness/${id}/pdf`,
        method: "GET",
        responseType: "blob",
      }),
    }),

    getLowStockItems: build.query({
      query: () => ({
        url: "/medicine-inventory/stock/view/low-stock",
        method: "GET",
      }),
    }),

    getPatientDue: build.query({
      query: (uhid) => ({
        url: `/patient/due/${uhid}`,
        method: "GET",
      }),
    }),

    updateTemplate: build.mutation({
      query: ({ id, body }) => ({
        url: `/ohc-fitness/templates/${id}`,
        method: "PUT",
        data: body,
      }),
    }),
    fetchResource: build.mutation({
      query: (body) => ({
        url: `${VITE_AUTH_URL}permissions/resource/view`,
        method: "POST",
        data: body,
      }),
    }),
    deleteResource: build.mutation({
      query: (id) => ({
        url: `${VITE_AUTH_URL}permissions/resource/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Resource"],
    }),
    createCenter: build.mutation({
      query: (body) => ({
        url: `${VITE_AUTH_URL}tenants/centers`,
        method: "POST",
        data: body,
      }),

      invalidatesTags: ["Centers"],
    }),
    getCenters: build.query({
      query: ({
        page = 1,
        limit = 10,
        name,
        status,
        startDate,
        endDate,
      } = {}) => ({
        url: `${VITE_AUTH_URL}tenants/centers`,
        method: "GET",
        params: {
          page,
          limit,
          name,
          status,
          startDate,
          endDate,
        },
      }),
      providesTags: ["Center"],
    }),

    getCenterById: build.query({
      query: (id) => ({
        url: `${VITE_AUTH_URL}tenants/centers/detail/${id}`,
        method: "GET",
      }),
    }),

    updateCenter: build.mutation({
      query: ({ id, ...body }) => ({
        url: `${VITE_AUTH_URL}tenants/centers/update/${id}`,
        method: "PUT",
        data: body,
      }),

      invalidatesTags: ["Centers"],
    }),

    deleteCenter: build.mutation({
      query: (id) => ({
        url: `${VITE_AUTH_URL}tenants/centers/delete/${id}`,
        method: "DELETE",
      }),

      invalidatesTags: ["Centers"],
    }),
    toggleCenterStatus: build.mutation({
      query: (id) => ({
        url: `${VITE_AUTH_URL}tenants/centers/${id}/toggle-status`,
        method: "patch",
      }),
      invalidatesTags: ["Center"],
    }),
    centerComboList: build.query({
      query: () => ({
        url: `${VITE_AUTH_URL}tenants/centers/combo`,
        method: "GET",
      }),
    }),

    saveOhcCombined: build.mutation({
      query: (body) => ({
        url: "/picasoid-prescription/save-ohc-combined",
        method: "POST",
        data: body,
      }),
    }),

    getOhcCombinedList: build.query({
      query: () => ({
        url: "/picasoid-prescription/ohc-combined",

        method: "GET",
      }),

      providesTags: ["OHCCombined"],
    }),

    getOhcCombinedById: build.query({
      query: (id) => ({
        url: `/picasoid-prescription/ohc-combined/${id}`,

        method: "GET",
      }),

      providesTags: ["OHCCombined"],
    }),
    uploadLabReport: build.mutation({
      query: (body) => ({
        url: "/picasoid-prescription/upload/lab-report",

        method: "POST",

        data: body,
      }),
    }),

    uploadRadiologyReport: build.mutation({
      query: (body) => ({
        url: "/picasoid-prescription/upload/radiology-report",

        method: "POST",

        data: body,
      }),
    }),

    updateOhcCombined: build.mutation({
      query: ({ id, body }) => ({
        url: `/picasoid-prescription/ohc-combined/${id}`,
        method: "PUT",
        data: body,
      }),
    }),
    deleteOhcCombined: build.mutation({
      query: (id) => ({
        url: `/picasoid-prescription/ohc-combined/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["OHCCombined"],
    }),
    createDisease: build.mutation({
      query: (body) => ({
        url: "/diseases",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Disease"],
    }),
    getOrgProfiles: build.query({
      query: ({
        page = 1,
        limit = 10,
        tenant_id,
        center_id,
        display_name,
        address,
      } = {}) => ({
        url: "/organization-profile",
        method: "GET",
        params: {
          page,
          limit,
          tenant_id,
          center_id,
          display_name,
          address,
        },
      }),
      providesTags: ["OrgProfile"],
    }),
    createOrgProfile: build.mutation({
      query: (body) => ({
        url: "/organization-profile",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["OrgProfile"],
    }),
    // updateOrgProfile: build.mutation({
    //   query: ({ id, ...body }) => ({
    //     url: `/organization-profile/${id}`,
    //     method: "PUT",
    //     data: body,
    //   }),
    //   invalidatesTags: ["OrgProfile"],
    // }),
    updateOrgProfile: build.mutation({
      query: ({ id, body }) => ({
        url: `/organization-profile/${id}`,
        method: "PUT",
        data: body,
      }),
      invalidatesTags: ["OrgProfile"],
    }),
    deleteOrgProfile: build.mutation({
      query: (id) => ({
        url: `/organization-profile/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["OrgProfile"],
    }),
    toggleOrgProfileStatus: build.mutation({
      query: (id) => ({
        url: `/organization-profile/toggle/${id}`,
        method: "PATCH",
      }),
      invalidatesTags: ["OrgProfile"],
    }),
    getOrgProfileById: build.query({
      query: (id) => ({
        url: `/organization-profile/${id}`,
        method: "GET",
      }),
    }),
    getAttendanceStaff: build.query({
      query: (params) => ({
        url: `/attendance/users`,
        method: "GET",
        params,
      }),
      providesTags: ["Attendances"],
      keepUnusedDataFor: 0,
    }),
    getcampOpdBilling: build.query({
      query: ({
        page = 1,
        limit = 10,
        name,
        contactNumber,
        gender,
        category,
        startDate,
        endDate,
        external_id,
        idProof_number,
        bill_no,
        department,
        doctor,
        payment_mode,
        added_by,
      } = {}) => ({
        url: "/camp-opd-billing/view",
        method: "get",
        params: {
          page,
          limit,
          name,
          contactNumber,
          gender,
          category,
          startDate,
          endDate,
          external_id,
          idProof_number,
          bill_no,
          department,
          doctor,
          payment_mode,
          added_by,
        },
      }),
      providesTags: ["Bill"],
    }),

    getcampOpdBillById: build.query({
      query: (id) => ({
        url: `/camp-opd-billing/${id}`,
        method: "GET",
      }),
      providesTags: ["Bill"],
    }),

    createcampBill: build.mutation({
      query: (billData) => ({
        url: "/camp-opd-billing",
        method: "POST",
        data: billData,
      }),
      invalidatesTags: ["Bill"],
    }),
    updatecampBill: build.mutation({
      query: ({ id, data }) => ({
        url: `/camp-opd-billing/${id}`,
        method: "PUT",
        data: data,
      }),
      invalidatesTags: ["Bill"],
    }),
    deletecampOpdBill: build.mutation({
      query: (id) => ({
        url: `/camp-opd-billing/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Bill"],
    }),
    searchcampOpdBillNo: build.query({
      query: (bill_no) => ({
        url: "/camp-opd-billing",
        method: "GET",
        params: { bill_no },
      }),
    }),
    exportcampOpdExcel: build.query({
      query: (filters = {}) => ({
        url: "/camp-opd-billing/opd-billing-export",
        method: "GET",
        params: filters,
        responseType: "blob",
      }),
      // transformResponse: (response) => response,
      keepUnusedDataFor: 0,
    }),
    createMedicinecampBill: build.mutation({
      query: (data) => ({
        url: "/medicine-inventory/camp/bill",
        method: "POST",
        data,
      }),
      invalidatesTags: ["Bill", "Inventory"],
    }),
    getMedicinecampBillById: build.query({
      query: (id) => ({
        url: `/medicine-inventory/camp/bill/${id}`,
        method: "GET",
      }),
    }),
    updateMedicinecampBill: build.mutation({
      query: ({ id, data }) => ({
        url: `/medicine-inventory/camp/bill/${id}`,
        method: "PUT",
        data,
      }),
      invalidatesTags: ["Bill", "Inventory"],
    }),
    getSalesStockDetailscamp: build.query({
      query: ({
        page = 1,
        limit = 10,
        descriptions,
        startDate,
        endDate,
        AddedBy,
        CustommerName,
        BillNo,
      } = {}) => ({
        url: "/medicine-inventory/stock/camp/view/sales",
        method: "get",
        params: {
          page,
          limit,
          descriptions,
          startDate,
          endDate,
          AddedBy,
          CustommerName,
          BillNo,
        },
      }),
    }),
    getPatientNameFromSalescamp: build.query({
      query: (searchTerm) => ({
        url: "/medicine-inventory/stock/view/sales/camp/patient-name",
        method: "GET",
        params: {
          search: searchTerm,
        },
      }),
    }),
    softDeleteMedicineBill: build.mutation({
      query: (id) => ({
        url: `/medicine-inventory/bill/${id}/delete`,
        method: "PATCH",
      }),
      invalidatesTags: ["Bill", "Inventory"],
    }),
    getCollectedBy: build.query({
      query: () => ({
        url: "/opd-billing/collected-by",
        method: "GET",
      }),
    }),
    getaddedBy: build.query({
      query: () => ({
        url: "/medicine-inventory/added-by",
        method: "GET",
      }),
    }),
    softDeleteMedicinecampBill: build.mutation({
      query: (id) => ({
        url: `/medicine-inventory/camp/bill/${id}/delete`,
        method: "PATCH",
      }),
      invalidatesTags: ["Bill", "Inventory"],
    }),
    getcampaddedBy: build.query({
      query: () => ({
        url: "/medicine-inventory/camp/added-by",
        method: "GET",
      }),
    }),
    getCollectedcampBy: build.query({
      query: () => ({
        url: "/camp-opd-billing/camp/collected-by",
        method: "GET",
      }),
    }),
    getAllSalesStockDetails: build.query({
      query: ({
        page = 1,
        limit = 10,
        descriptions,
        startDate,
        endDate,
        AddedBy,
        CustommerName,
        BillNo,
      } = {}) => ({
        url: "/medicine-inventory/stock/view/all-sales",
        method: "get",
        params: {
          page,
          limit,
          descriptions,
          startDate,
          endDate,
          AddedBy,
          CustommerName,
          BillNo,
        },
      }),
    }),
    getSalesAddedBy: build.query({
      query: () => ({
        url: "/medicine-inventory/sales/added-by",
        method: "GET",
      }),
    }),
    getPharmacyRevenue: build.query({
      query: ({ page = 1, limit = 10, startDate, endDate } = {}) => ({
        url: "/pharmacy-revenue/view",
        method: "GET",
        params: {
          page,
          limit,
          startDate,
          endDate,
        },
      }),
    }),

    createPharmacyRevenue: build.mutation({
      query: (body) => ({
        url: "/pharmacy-revenue",
        method: "POST",
        data: body,
      }),
    }),

    updatePharmacyRevenue: build.mutation({
      query: ({ id, body }) => ({
        url: `/pharmacy-revenue/${id}`,
        method: "PUT",
        data: body,
      }),
    }),

    deletePharmacyRevenue: build.mutation({
      query: (id) => ({
        url: `/pharmacy-revenue/${id}`,
        method: "DELETE",
      }),
    }),

    exportPharmacyRevenue: build.query({
      query: (filters = {}) => ({
        url: "/pharmacy-revenue/export",
        method: "GET",
        params: filters,
        responseType: "blob",
      }),
      keepUnusedDataFor: 0,
    }),
    getSpectacleRevenue: build.query({
      query: ({ page = 1, limit = 10, startDate, endDate } = {}) => ({
        url: "/spectacle-revenue/view",
        method: "GET",
        params: {
          page,
          limit,
          startDate,
          endDate,
        },
      }),
    }),

    createSpectacleRevenue: build.mutation({
      query: (body) => ({
        url: "/spectacle-revenue",
        method: "POST",
        data: body,
      }),
    }),

    updateSpectacleRevenue: build.mutation({
      query: ({ id, body }) => ({
        url: `/spectacle-revenue/${id}`,
        method: "PUT",
        data: body,
      }),
    }),

    deleteSpectacleRevenue: build.mutation({
      query: (id) => ({
        url: `/spectacle-revenue/${id}`,
        method: "DELETE",
      }),
    }),

    exportSpectacleRevenue: build.query({
      query: (filters = {}) => ({
        url: "/spectacle-revenue/export",
        method: "GET",
        params: filters,
        responseType: "blob",
      }),
      keepUnusedDataFor: 0,
    }),

    // createPackage: build.mutation({
    //   query: (body) => ({
    //     url: "/package-management/add",
    //     method: "POST",
    //     body,
    //   }),
    //   invalidatesTags: ["PackageManagement"],
    // }),
    createPackage: build.mutation({
      query: (data) => ({
        url: "/package-management",
        method: "POST",
        data,
      }),
      invalidatesTags: ["PackageManagement"],
    }),

    getPackageList: build.query({
      query: (params) => ({
        url: "/package-management",
        method: "GET",
        params,
      }),
      providesTags: ["PackageManagement"],
    }),

    getPackageDetails: build.query({
      query: ({ id, ...params }) => ({
        url: `/package-management/${id}`,
        method: "GET",
        params,
      }),
    }),

    updatePackage: build.mutation({
      query: ({ id, ...data }) => ({
        url: `/package-management/${id}`,
        method: "PUT",
        data,
      }),
      invalidatesTags: ["PackageManagement"],
    }),

    deletePackage: build.mutation({
      query: ({ id, ...data }) => ({
        url: `/package-management/${id}`,
        method: "DELETE",
        data,
      }),
      invalidatesTags: ["PackageManagement"],
    }),
    getCentersByTenant: build.query({
      query: (tenantId) => ({
        url: `${VITE_AUTH_URL}tenants/centers/by-tenant`,
        method: "GET",
        params: {
          tenantId,
        },
      }),
    }),
    getPatientsTrend: build.query({
      query: () => ({
        url: "/patient/trend",
        method: "get",
      }),
      providesTags: ["PatientTrend"],
    }),
    getCampPrescriptionsList: build.query({
      query: ({
        page = 1,
        limit = 10,
        Name_,
        mobileno,
        date_from,
        date_to,
        bill_no,
        status,
        ID,
      } = {}) => ({
        url: "/picasoid-prescription-camp",
        method: "GET",
        params: {
          page,
          limit,
          Name_,
          mobileno,
          date_from,
          date_to,
          bill_no,
          status,
          ID,
        },
      }),

      transformResponse: (response) => ({
        data: response.data || [],
        pagination: response.pagination || {},
      }),

      providesTags: ["Prescription"],
    }),

    createCampPrescription: build.mutation({
      query: (prescriptionData) => ({
        url: "/picasoid-prescription-camp/create",
        method: "POST",
        data: prescriptionData,
      }),

      invalidatesTags: ["Prescription"],
    }),

    updateCampPrescription: build.mutation({
      query: ({ id, ...body }) => ({
        url: `/picasoid-prescription-camp/${id}`,
        method: "PUT",
        data: body,
      }),

      invalidatesTags: ["Prescription"],
    }),

    toggleCampPrescriptionStatus: build.mutation({
      query: (id) => ({
        url: `/picasoid-prescription-camp/${id}/toggle-status`,
        method: "PATCH",
        data: {},
      }),

      invalidatesTags: ["Prescription"],
    }),

    exportCampPrescriptionsExcel: build.query({
      query: (filters = {}) => ({
        url: "/picasoid-prescription-camp/export/excel",
        method: "GET",
        params: filters,
        responseType: "blob",
      }),

      keepUnusedDataFor: 0,
    }),
    getFeedbackList: build.query({
      query: ({
        page = 1,
        limit = 10,
        name,
        contactNumber,
        gender,
        category,
        startDate,
        endDate,
        external_id,
        idProof_number,
        bill_no,
        department,
        doctor,
        payment_mode,
        added_by,
        feedback_status,
        center_ids,
        driver_id,
        calling_from,
        calling_to,
      } = {}) => ({
        url: "/feedback/list",
        method: "get",
        params: {
          page,
          limit,
          name,
          contactNumber,
          gender,
          category,
          startDate,
          endDate,
          external_id,
          idProof_number,
          bill_no,
          department,
          doctor,
          payment_mode,
          added_by,
          feedback_status,
          center_ids,
          driver_id,
          calling_from,
          calling_to,
        },
      }),
      providesTags: ["Feedback"],
    }),
    getFeedbackVisit: build.query({
      query: (visitKey) => ({
        url: `/feedback/visit/${encodeURIComponent(visitKey)}`,
        method: "get",
      }),
      providesTags: ["Feedback"],
    }),
    getFeedbackPatientHistory: build.query({
      query: (arg) => {
        if (arg && typeof arg === "object") {
          const { patient_id, driver_id, source } = arg;
          return {
            url: "/feedback/patient-history",
            method: "get",
            params: {
              patient_id,
              driver_id,
              source,
            },
          };
        }
        return {
          url: "/feedback/patient-history",
          method: "get",
          params: { patient_id: arg },
        };
      },
    }),
    saveFeedback: build.mutation({
      query: (body) => ({
        url: "/feedback",
        method: "post",
        data: body,
      }),
      invalidatesTags: ["Feedback"],
    }),
    exportFeedbackExcel: build.query({
      query: (filters = {}) => ({
        url: "/feedback/export",
        method: "GET",
        params: filters,
        responseType: "blob",
      }),
      keepUnusedDataFor: 0,
    }),
    getPatientDetails: build.query({
      query: ({
        page = 1,
        limit = 10,
        name,
        contactNumber,
        gender,
        category,
        startDate,
        endDate,
        external_id,
        idProof_number,
        bill_no,
        department,
        doctor,
        payment_mode,
        added_by,
      } = {}) => ({
        url: "/opd-billing/view-patient-details",
        method: "get",
        params: {
          page,
          limit,
          name,
          contactNumber,
          gender,
          category,
          startDate,
          endDate,
          external_id,
          idProof_number,
          bill_no,
          department,
          doctor,
          payment_mode,
          added_by,
        },
      }),
      providesTags: ["Bill"],
    }),
    getCampPatientDetails: build.query({
      query: ({
        page = 1,
        limit = 10,
        name,
        contactNumber,
        gender,
        category,
        startDate,
        endDate,
        external_id,
        idProof_number,
        bill_no,
        department,
        doctor,
        payment_mode,
        added_by,
      } = {}) => ({
        url: "/opd-billing/view-camp-patient-details",
        method: "get",
        params: {
          page,
          limit,
          name,
          contactNumber,
          gender,
          category,
          startDate,
          endDate,
          external_id,
          idProof_number,
          bill_no,
          department,
          doctor,
          payment_mode,
          added_by,
        },
      }),
      providesTags: ["Bill"],
    }),
    createDepartment: build.mutation({
      query: (departmentData) => ({
        url: "/departments",
        method: "POST",
        data: departmentData,
      }),

      invalidatesTags: ["Department"],
    }),

    updateDepartment: build.mutation({
      query: ({ id, ...body }) => ({
        url: `/departments/${id}`,
        method: "PATCH",
        data: body,
      }),

      invalidatesTags: ["Department"],
    }),

    toggleDepartmentStatus: build.mutation({
      query: (id) => ({
        url: `/departments/${id}/toggle-status`,
        method: "PATCH",
        data: {},
      }),

      invalidatesTags: ["Department"],
    }),

    deleteDepartment: build.mutation({
      query: (id) => ({
        url: `/departments/${id}`,
        method: "DELETE",
      }),

      invalidatesTags: ["Department"],
    }),

    getDepartmentList: build.query({
      query: ({
        page = 1,
        limit = 10,
        name,
        code,
        center_id,
        startDate,
        endDate,
      } = {}) => ({
        url: "/departments",
        method: "GET",
        params: {
          page,
          limit,
          name,
          code,
          center_id,
          startDate,
          endDate,
        },
      }),

      transformResponse: (response) => ({
        data: response?.data?.data || [],
        pagination: response?.data?.pagination || {},
      }),

      providesTags: ["Department"],
    }),

    createDesignation: build.mutation({
      query: (designationData) => ({
        url: "/designation",
        method: "POST",
        data: designationData,
      }),

      invalidatesTags: ["Designation"],
    }),

    updateDesignation: build.mutation({
      query: ({ id, ...body }) => ({
        url: `/designation/${id}`,
        method: "PATCH",
        data: body,
      }),

      invalidatesTags: ["Designation"],
    }),

    toggleDesignationStatus: build.mutation({
      query: (id) => ({
        url: `/designation/${id}/toggle-status`,
        method: "PATCH",
        data: {},
      }),

      invalidatesTags: ["Designation"],
    }),

    deleteDesignation: build.mutation({
      query: (id) => ({
        url: `/designation/${id}`,
        method: "DELETE",
      }),

      invalidatesTags: ["Designation"],
    }),

    getDesignationList: build.query({
      query: ({
        page = 1,
        limit = 10,
        name,
        code,
        center_id,
        startDate,
        endDate,
      } = {}) => ({
        url: "/designation",
        method: "GET",
        params: {
          page,
          limit,
          name,
          code,
          center_id,
          startDate,
          endDate,
        },
      }),

      transformResponse: (response) => ({
        data: response?.data?.data || [],
        pagination: response?.data?.pagination || {},
      }),

      providesTags: ["Designation"],
    }),
    downloadBulkTemplate: build.mutation({
      query: () => ({
        url: "/patients/bulk-upload/template",
        method: "GET",
        responseType: "blob",
        cache: "no-cache",
      }),
    }),

    bulkUploadPatients: build.mutation({
      query: (file) => {
        const formData = new FormData();
        formData.append("file", file);
        return {
          url: "/patients/bulk-upload",
          method: "POST",
          data: formData,
        };
      },
      invalidatesTags: ["Patients"],
    }),
    getAmbulances: build.query({
      query: (params) => ({
        url: "/ambulances",
        params,
      }),
      providesTags: ["Ambulances"],
    }),
    searchAmbulance: build.query({
      query: (q) => `/ambulances/search?q=${encodeURIComponent(q)}`,
    }),
    getAmbulance: build.query({
      query: (id) => `/ambulances/${id}`,
      providesTags: (_r, _e, id) => [{ type: "Ambulances", id }],
    }),
    createAmbulance: build.mutation({
      query: (body) => ({
        url: "/ambulances",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["Ambulances"],
    }),
    updateAmbulance: build.mutation({
      query: ({ id, ...body }) => ({
        url: `/ambulances/${id}`,
        method: "PATCH",
        data: body,
      }),
      invalidatesTags: ["Ambulances", "AmbulanceServices"],
    }),
    deleteAmbulance: build.mutation({
      query: (id) => ({
        url: `/ambulances/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Ambulances", "AmbulanceServices"],
    }),
    getAmbulanceServices: build.query({
      query: (params) => ({
        url: "/ambulance-services",
        params,
      }),
      providesTags: ["AmbulanceServices"],
    }),
    getAmbulanceService: build.query({
      query: (id) => `/ambulance-services/${id}`,
      providesTags: (_r, _e, id) => [{ type: "AmbulanceServices", id }],
    }),
    createAmbulanceService: build.mutation({
      query: (body) => ({
        url: "/ambulance-services",
        method: "POST",
        data: body,
      }),
      invalidatesTags: ["AmbulanceServices", "Ambulances"],
    }),
    updateAmbulanceService: build.mutation({
      query: ({ id, ...body }) => ({
        url: `/ambulance-services/${id}`,
        method: "PATCH",
        data: body,
      }),
      invalidatesTags: ["AmbulanceServices", "Ambulances"],
    }),
    deleteAmbulanceService: build.mutation({
      query: (id) => ({
        url: `/ambulance-services/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["AmbulanceServices", "Ambulances"],
    }),
    getOpdBillingCount: build.query({
      query: () => ({
        url: "/opd-billing/view/count",
        method: "get",
      }),
      providesTags: ["Bill"],
    }),
    getFitnessCertificatesCount: build.query({
      query: () => ({
        url: "/ohc-fitness/count",
        method: "GET",
      }),
      providesTags: ["Fitness"],
    }),
    getExpenseReports: build.query({
      queryFn: (params, api) =>
        runMock(expenseMockHandlers.listReports, api, params),
      providesTags: (result) =>
        result?.data?.length
          ? [
              ...result.data.map(({ id }) => ({ type: "ExpenseReport", id })),
              { type: "ExpenseReport", id: "LIST" },
            ]
          : [{ type: "ExpenseReport", id: "LIST" }],
    }),

    getExpenseReport: build.query({
      queryFn: (id, api) => runMock(expenseMockHandlers.getReport, api, { id }),
      providesTags: (_, __, id) => [{ type: "ExpenseReport", id }],
    }),

    searchExpenseReports: build.query({
      queryFn: (q, api) =>
        runMock(expenseMockHandlers.searchReports, api, { q }),
    }),

    createExpenseReport: build.mutation({
      queryFn: (body, api) =>
        runMock(expenseMockHandlers.createReport, api, { data: body }),
      invalidatesTags: [{ type: "ExpenseReport", id: "LIST" }],
    }),

    updateExpenseReport: build.mutation({
      queryFn: ({ id, ...body }, api) =>
        runMock(expenseMockHandlers.updateReport, api, { id, data: body }),
      invalidatesTags: (_, __, { id }) => [
        { type: "ExpenseReport", id },
        { type: "ExpenseReport", id: "LIST" },
      ],
    }),

    deleteExpenseReport: build.mutation({
      queryFn: (id, api) =>
        runMock(expenseMockHandlers.deleteReport, api, { id }),
      invalidatesTags: [{ type: "ExpenseReport", id: "LIST" }],
    }),
    getExpenseSheet: build.query({
      query: (reportType) => ({
        url: `/expense-sheets/${reportType}`,
      }),
      transformResponse: transformExpenseSheetResponse,
      providesTags: (_, __, reportType) => [
        { type: "ExpenseSheet", id: reportType },
      ],
    }),

    getExpenseSheetSummary: build.query({
      query: (reportType) => `/expense-sheets/${reportType}/summary`,
      transformResponse: transformExpenseSummaryResponse,
      providesTags: (_, __, reportType) => [
        { type: "ExpenseSheet", id: `${reportType}-summary` },
      ],
    }),

    saveExpenseSheet: build.mutation({
      query: (body) => ({
        url: `/expense-sheets/${body.report_type}`,
        method: "PUT",
        data: body,
      }),
      invalidatesTags: (_, __, body) => [
        { type: "ExpenseSheet", id: "INDEX" },
        { type: "ExpenseSheet", id: body.report_type },
        { type: "ExpenseSheet", id: `${body.report_type}-summary` },
        { type: "ExpenseSheet", id: "total_exp_summary" },
      ],
    }),
    getExpenseSheetIndex: build.query({
      query: () => "/expense-sheets",
      providesTags: [{ type: "ExpenseSheet", id: "INDEX" }],
    }),
    getPatientProfile: build.query({
      query: ({ gender = "all", patientType = "all", from, to } = {}) => ({
        url: "/dashboard/patient-profile",
        method: "GET",
        params: {
          gender,
          patientType,
          from,
          to,
        },
      }),
      providesTags: ["DashboardPatientProfile"],
    }),

    getCampPatientProfile: build.query({
      query: ({ gender = "all", patientType = "all", from, to } = {}) => ({
        url: "/dashboard/camp-patient-profile",
        method: "GET",
        params: {
          gender,
          patientType,
          from,
          to,
        },
      }),
      providesTags: ["DashboardCampPatientProfile"],
    }),
    getPatientComplaints: build.query({
      query: ({
        complaint = "all",
        area = "all",
        gender = "all",
        from,
        to,
      } = {}) => ({
        url: "/dashboard/patient-complaints",
        method: "GET",
        params: {
          complaint,
          area,
          gender,
          from,
          to,
        },
      }),
      providesTags: ["DashboardPatientComplaints"],
    }),
    getPatientFootfall: build.query({
      query: ({ gender = "all", patientType = "all", from, to } = {}) => ({
        url: "/dashboard/patient-footfall",
        method: "GET",
        params: { gender, patientType, from, to },
      }),
      providesTags: ["DashboardPatientFootfall"],
    }),
    getRevenue: build.query({
      query: ({ service = "all", from, to, patientType = "all" } = {}) => ({
        url: "/dashboard/revenue",
        method: "GET",
        params: { service, from, to, patientType },
      }),
      providesTags: ["DashboardRevenue"],
    }),
    getCost: build.query({
      query: ({ category = "all", from, to } = {}) => ({
        url: "/dashboard/cost",
        method: "GET",
        params: { category, from, to },
      }),
      providesTags: ["DashboardCost"],
    }),
    getThirdParty: build.query({
      query: ({ category = "all", from, to } = {}) => ({
        url: "/dashboard/third-party",
        method: "GET",
        params: { category, from, to },
      }),
      providesTags: ["DashboardThirdParty"],
    }),
    getThirdPartyCategory: build.query({
      query: ({ category = "all", from, to } = {}) => ({
        url: "/dashboard/third-party-category",
        method: "GET",
        params: { category, from, to },
      }),
      providesTags: ["DashboardThirdPartyCategory"],
    }),
    getPatientFeedback: build.query({
      query: ({ feedback = "all", from, to } = {}) => ({
        url: "/dashboard/patient-feedback",
        method: "GET",
        params: { feedback, from, to },
      }),
      providesTags: ["DashboardPatientFeedback"],
    }),
    exportPatientExcel: build.query({
      query: (filters = {}) => ({
        url: "/patient/patient-export",
        method: "GET",
        params: filters,
        responseType: "blob",
      }),
      // transformResponse: (response) => response,
      keepUnusedDataFor: 0,
    }),
    getMhcuProgramOverview: build.query({
      query: ({
        village = "all",
        patientType = "all",
        gender = "all",
        from,
        to,
      } = {}) => ({
        url: "/dashboard/mhcu/program-overview",
        method: "GET",
        params: { village, patientType, gender, from, to },
      }),
      providesTags: ["DashboardMhcuProgramOverview"],
    }),
    getMhcuPatientsScreening: build.query({
      query: ({
        village = "all",
        patientType = "all",
        gender = "all",
        from,
        to,
      } = {}) => ({
        url: "/dashboard/mhcu/patients-screening",
        method: "GET",
        params: { village, patientType, gender, from, to },
      }),
      providesTags: ["DashboardMhcuPatientsScreening"],
    }),
    getMhcuRiskZones: build.query({
      query: ({
        village = "all",
        patientType = "all",
        gender = "all",
        from,
        to,
      } = {}) => ({
        url: "/dashboard/mhcu/risk-zones",
        method: "GET",
        params: { village, patientType, gender, from, to },
      }),
      providesTags: ["DashboardMhcuRiskZones"],
    }),
    getMhcuDiseaseChronic: build.query({
      query: ({
        village = "all",
        patientType = "all",
        gender = "all",
        diagnosis = "all",
        from,
        to,
      } = {}) => ({
        url: "/dashboard/mhcu/disease-chronic",
        method: "GET",
        params: { village, patientType, gender, diagnosis, from, to },
      }),
      providesTags: ["DashboardMhcuDiseaseChronic"],
    }),
    getMhcuHomeCare: build.query({
      query: ({
        village = "all",
        patientType = "all",
        gender = "all",
        from,
        to,
      } = {}) => ({
        url: "/dashboard/mhcu/home-care",
        method: "GET",
        params: { village, patientType, gender, from, to },
      }),
      providesTags: ["DashboardMhcuHomeCare"],
    }),
    getMhcuVillageScorecard: build.query({
      query: ({
        village = "all",
        patientType = "all",
        gender = "all",
        from,
        to,
      } = {}) => ({
        url: "/dashboard/mhcu/village-scorecard",
        method: "GET",
        params: { village, patientType, gender, from, to },
      }),
      providesTags: ["DashboardMhcuVillageScorecard"],
    }),
    getMhcuPatientFeedback: build.query({
      query: ({
        village = "all",
        patientType = "all",
        gender = "all",
        from,
        to,
      } = {}) => ({
        url: "/dashboard/mhcu/patient-feedback",
        method: "GET",
        params: { village, patientType, gender, from, to },
      }),
      providesTags: ["DashboardMhcuPatientFeedback"],
    }),
    getMhcuConcernCases: build.query({
      query: ({
        village = "all",
        patientType = "all",
        gender = "all",
        concernLevel = "all",
        from,
        to,
      } = {}) => ({
        url: "/dashboard/mhcu/concern-cases",
        method: "GET",
        params: { village, patientType, gender, concernLevel, from, to },
      }),
      providesTags: ["DashboardMhcuConcernCases"],
    }),
  }),
});

export const {
  useLoginMutation,
  useSignupMutation,
  useGetPatientsQuery,
  useSearchDiseasesQuery,
  useGetCountriesQuery,
  useGetStatesByCountryQuery,
  useGetDistrictsByStateQuery,
  useGetOpdBillingQuery,
  useGetComboQuery,
  useGetPrescriptionsQuery,
  useLazyExportPrescriptionsExcelQuery,
  useGetPatientsByUhidQuery,
  useSearchUHIDQuery,
  useGetServiceMastersQuery,
  useCreateBillMutation,
  useRegisterPatientsMutation,
  useGetPatientByIdQuery,
  useUpdatePatientMutation,
  useUpdateBillMutation,
  useDeleteOpdBillMutation,
  useGetOpdBillByIdQuery,
  useGetInventoryQuery,
  useCreateInventoryItemMutation,
  useUpdateInventoryItemMutation,
  useDeleteInventoryItemMutation,
  useLazyGetMedicineSalesQuery,
  useSearchOpdBillNoQuery,
  useGetBillingByBillNoQuery,
  useCreateMedicineBillMutation,
  useLazyGetBillingByBillNoQuery,
  useGetMedicineSalesQuery,
  useGetMediceneListQuery,
  useGetPrescriptionsListQuery,
  useGetVisitVitalsQuery,
  useGetAdminAnalysisQuery,
  useLazyExportAdminAnalysisExcelQuery,
  useCreatePrescriptionMutation,
  useUpdatePrescriptionMutation,
  useGetHindiPrescriptionPrintMutation,
  useBookTeleConsultationMutation,
  useGenerateDailyTokenMutation,
  useTogglePrescriptionStatusMutation,
  useLazyExportOpdExcelQuery,
  useCreateMedicineStockMutation,
  useGetStockDetailsQuery,
  useGetExpireStockDetailsQuery,
  useGetSalesStockDetailsQuery,
  useGetPatientNameFromSalesQuery,
  useLazySearchDiseasesQuery,
  useUpdateStockDetailsMutation,
  useCreateItemMutation,
  useUpdateItemMutation,
  useLazyGetMediceneListQuery,
  useActivateItemMutation,
  useInactivateItemMutation,
  useDeleteitemMutation,
  useGetMedicineBillByIdQuery,
  useUpdateMedicineBillMutation,
  useCheckInMutation,
  useCheckOutMutation,
  useGetAttendanceQuery,
  useGetMonthlyStatsQuery,
  useGetAdminDashboardQuery,
  useGetCalendarDataQuery,
  useLazyGetAttendanceExportQuery,
  useViewStockBillsQuery,
  useGetTenantsQuery,
  useGetTenantByIdQuery,
  useCreateTenantMutation,
  useUpdateTenantMutation,
  useToggleTenantStatusMutation,
  useDeleteTenantMutation,
  useGetPermissionsQuery,
  useGetPermissionsGroupedQuery,
  useGetPermissionsByRoleQuery,
  useGetPermissionByIdQuery,
  useCreatePermissionMutation,
  useUpdatePermissionMutation,
  useDeletePermissionMutation,
  useCreateRoleMutation,
  useGetRolesQuery,
  useGetRoleByIdQuery,
  useUpdateRoleMutation,
  useToggleRoleStatusMutation,
  useAssignPermissionsMutation,
  useSyncPermissionsMutation,
  useRemovePermissionMutation,
  useDeleteRoleMutation,
  useGetAllTenantsQuery,
  useGetAllPermissionsComboQuery,
  useGetUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
  useGetAllRoleComboQuery,
  useToggleUserStatusMutation,
  useGetAllResourceComboQuery,
  useCreateResourceMutation,
  useGetAppointmentsQuery,
  useGetAppointmentByIdQuery,
  useCreateAppointmentMutation,
  useUpdateAppointmentMutation,
  useDeleteAppointmentMutation,
  useGetPatientByEmployeeIdQuery,
  useSearchEmployeeQuery,
  useGetVitalsQuery,
  useGetVitalsByIdQuery,
  useCreateVitalsMutation,
  useUpdateVitalsMutation,
  useDeleteVitalsMutation,
  useGetMedicalHistoryQuery,
  useGetMedicalHistoryByIdQuery,
  useCreateMedicalHistoryMutation,
  useUpdateMedicalHistoryMutation,
  useDeleteMedicalHistoryMutation,
  useSearchNameFullQuery,
  useSearchNameQuery,
  useGetClinicalExamQuery,
  useGetClinicalExamByIdQuery,
  useCreateClinicalExamMutation,
  useUpdateClinicalExamMutation,
  useDeleteClinicalExamMutation,
  useGetLabByIdQuery,
  useGetLabInvestigationsQuery,
  useCreateLabMutation,
  useUpdateLabMutation,
  useDeleteLabMutation,
  useUploadLabFileMutation,
  useGetRadiologyQuery,
  useGetRadiologyByIdQuery,
  useCreateRadiologyMutation,
  useUpdateRadiologyMutation,
  useDeleteRadiologyMutation,
  useUploadRadiologyFileMutation,
  useGetDoctorAssessmentQuery,
  useGetDoctorAssessmentByIdQuery,
  useCreateDoctorAssessmentMutation,
  useUpdateDoctorAssessmentMutation,
  useDeleteDoctorAssessmentMutation,
  useGetFitnessCertificatesQuery,
  useGetFitnessByIdQuery,
  useCreateFitnessMutation,
  useUpdateFitnessMutation,
  useDeleteFitnessMutation,
  useCreateTemplateMutation,
  useGetTemplatesByTenantQuery,
  useDeletePatientMutation,
  useGetAllTemplatesQuery,
  usePreviewTemplateMutation,
  usePreviewFitnessCertificateMutation,
  usePreviewFitnessCertificatePdfMutation,
  useDownloadFitnessCertificatePdfMutation,
  useGetLowStockItemsQuery,
  useGetPatientDueQuery,
  useUpdateTemplateMutation,
  useFetchResourceMutation,
  useDeleteResourceMutation,
  useCreateCenterMutation,
  useGetCentersQuery,
  useGetCenterByIdQuery,
  useUpdateCenterMutation,
  useDeleteCenterMutation,
  useToggleCenterStatusMutation,
  useCenterComboListQuery,
  useSaveOhcCombinedMutation,
  useGetOhcCombinedByIdQuery,
  useUploadLabReportMutation,
  useUploadRadiologyReportMutation,
  useGetOhcCombinedListQuery,
  useUpdateOhcCombinedMutation,
  useDeleteOhcCombinedMutation,
  useCreateDiseaseMutation,
  useGetOrgProfilesQuery,
  useCreateOrgProfileMutation,
  useUpdateOrgProfileMutation,
  useDeleteOrgProfileMutation,
  useToggleOrgProfileStatusMutation,
  useGetOrgProfileByIdQuery,
  useGetAttendanceStaffQuery,
  useGetcampOpdBillingQuery,
  useCreatecampBillMutation,
  useDeletecampOpdBillMutation,
  useExportcampOpdExcelQuery,
  useSearchcampOpdBillNoQuery,
  useUpdatecampBillMutation,
  useGetcampOpdBillByIdQuery,
  useLazyExportcampOpdExcelQuery,
  useCreateMedicinecampBillMutation,
  useUpdateMedicinecampBillMutation,
  useGetMedicinecampBillByIdQuery,
  useGetPatientNameFromSalescampQuery,
  useGetSalesStockDetailscampQuery,
  useSoftDeleteMedicineBillMutation,
  useGetCollectedByQuery,
  useGetaddedByQuery,
  useSoftDeleteMedicinecampBillMutation,
  useGetcampaddedByQuery,
  useGetCollectedcampByQuery,
  useGetAllSalesStockDetailsQuery,
  useGetSalesAddedByQuery,
  useGetPharmacyRevenueQuery,
  useCreatePharmacyRevenueMutation,
  useUpdatePharmacyRevenueMutation,
  useDeletePharmacyRevenueMutation,
  useLazyExportPharmacyRevenueQuery,
  useGetSpectacleRevenueQuery,
  useCreateSpectacleRevenueMutation,
  useUpdateSpectacleRevenueMutation,
  useDeleteSpectacleRevenueMutation,
  useLazyExportSpectacleRevenueQuery,
  useCreatePackageMutation,
  useGetPackageListQuery,
  useGetPackageDetailsMutation,
  useUpdatePackageMutation,
  useDeletePackageMutation,
  useGetCentersByTenantQuery,
  useGetPatientsTrendQuery,
  useGetCampPrescriptionsListQuery,
  useCreateCampPrescriptionMutation,
  useUpdateCampPrescriptionMutation,
  useToggleCampPrescriptionStatusMutation,
  useGetPatientDetailsQuery,
  useGetCampPatientDetailsQuery,
  useLazyExportCampPrescriptionsExcelQuery,
  useCreateDepartmentMutation,
  useUpdateDepartmentMutation,
  useDeleteDepartmentMutation,
  useToggleDepartmentStatusMutation,
  useGetDepartmentListQuery,
  useCreateDesignationMutation,
  useUpdateDesignationMutation,
  useDeleteDesignationMutation,
  useToggleDesignationStatusMutation,
  useGetDesignationListQuery,
  useDownloadBulkTemplateMutation,
  useBulkUploadPatientsMutation,
  useGetAmbulancesQuery,
  useSearchAmbulanceQuery,
  useGetAmbulanceQuery,
  useCreateAmbulanceMutation,
  useUpdateAmbulanceMutation,
  useDeleteAmbulanceMutation,
  useGetAmbulanceServicesQuery,
  useGetAmbulanceServiceQuery,
  useCreateAmbulanceServiceMutation,
  useUpdateAmbulanceServiceMutation,
  useDeleteAmbulanceServiceMutation,
  useGetOpdBillingCountQuery,
  useGetFitnessCertificatesCountQuery,
  useGetExpenseTemplatesQuery,
  useGetExpenseReportsQuery,
  useGetExpenseReportQuery,
  useSearchExpenseReportsQuery,
  useCreateExpenseReportMutation,
  useUpdateExpenseReportMutation,
  useDeleteExpenseReportMutation,
  useGetExpenseSheetQuery,
  useGetExpenseSheetSummaryQuery,
  useSaveExpenseSheetMutation,
  useGetExpenseSheetIndexQuery,
  useGetFeedbackListQuery,
  useLazyExportFeedbackExcelQuery,
  useGetFeedbackVisitQuery,
  useGetFeedbackPatientHistoryQuery,
  useSaveFeedbackMutation,
  useGetPatientProfileQuery,
  useGetCampPatientProfileQuery,
  useGetPatientComplaintsQuery,
  useGetPatientFootfallQuery,
  useGetRevenueQuery,
  useGetCostQuery,
  useGetThirdPartyQuery,
  useGetThirdPartyCategoryQuery,
  useGetPatientFeedbackQuery,
  useLazyExportPatientExcelQuery,
  useGetMhcuProgramOverviewQuery,
  useGetMhcuPatientsScreeningQuery,
  useGetMhcuRiskZonesQuery,
  useGetMhcuDiseaseChronicQuery,
  useGetMhcuHomeCareQuery,
  useGetMhcuVillageScorecardQuery,
  useGetMhcuPatientFeedbackQuery,
  useGetMhcuConcernCasesQuery,
} = api;
