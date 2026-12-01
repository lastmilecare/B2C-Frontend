import React, { useState, useEffect } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { healthAlerts } from "../utils/healthSwal";
import {
  useCreateItemMutation,
  useUpdateItemMutation,
  useGetComboQuery,
  useLazyGetMediceneListQuery,
  useActivateItemMutation,
  useInactivateItemMutation,
} from "../redux/apiSlice";
import { cookie } from "../utils/cookie";
import CommonList from "../components/CommonList";
import {
  formatDate,
  formatTime,
  getApiErrorMessage,
} from "../utils/helper";
const ItemMaster = () => {
  const [activateItem] = useActivateItemMutation();
  const [inactivateItem] = useInactivateItemMutation();
  const [editId, setEditId] = useState(null);
  const [createItem] = useCreateItemMutation();
  const [updateItem] = useUpdateItemMutation();
  const [searchClicked, setSearchClicked] = useState(false);
  const [searchResult, setSearchResult] = useState([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalRows, setTotalRows] = useState(0);
  const [listLoading, setListLoading] = useState(false);
  const getCookieUserId = () => {
    const id = Number(cookie.get("user_id")) || 0;
    return id;
  };
  const formik = useFormik({
    initialValues: {
      itemCode: "",
      itemid: "",
      description: "",
      itemtypeid: "",
      userloginid: 0,
      addedby: 0,
      subgroupid: "",
       storetype: "",
    },
    validationSchema: Yup.object({
      itemCode: Yup.string().required("Item Code is required"),
      description: Yup.string().required("Description is required"),
      itemtypeid: Yup.string().required("Item Type is required"),
    }),
    onSubmit: async (values, { resetForm }) => {
      const currentUserId = getCookieUserId();
      try {
        const payload = {
          code: values.itemCode,
          descriptions: values.description,
          itemtypeid: Number(values.itemtypeid),
          userloginid: currentUserId,
          addedby: currentUserId,
          subgroupid: 0,
          storetype: 0,
        };
        if (editId) {
          await updateItem({ id: editId, body: payload }).unwrap();
          healthAlerts.success("Item Updated Successfully");
          setEditId(null);
        } else {
          await createItem(payload).unwrap();
          healthAlerts.success("Item Added Successfully");
        }
        resetForm();
        formik.setFieldValue("userloginid", currentUserId);
        formik.setFieldValue("addedby", currentUserId);

      } catch (error) {
        healthAlerts.error(
          getApiErrorMessage(error, "Something went wrong"),
          "Item Master",
        );
      }
    },
  });
  useEffect(() => {
    const id = getCookieUserId();
    if (id > 0) {
      formik.setFieldValue("userloginid", id);
      formik.setFieldValue("addedby", id);
    }
  }, []);
  const { data: medicineTypes = [] } = useGetComboQuery("medicine-type");
  const [fetchItems] = useLazyGetMediceneListQuery();

  const loadItems = async (pageNum = page, limitNum = limit) => {
    try {
      setListLoading(true);
      const result = await fetchItems({
        searchTerm: formik.values.description,
        code: formik.values.itemCode,
        itemtypeid: formik.values.itemtypeid || undefined,
        page: pageNum,
        limit: limitNum,
        isActive: "all",
        sortBy: "addeddate",
        sortOrder: "DESC",
      }).unwrap();

      setSearchResult(result.data || []);
      setTotalRows(result.pagination?.totalRecords ?? 0);
      setPage(pageNum);
      setLimit(limitNum);
      setSearchClicked(true);
    } catch (err) {
      healthAlerts.error("Search Failed");
    } finally {
      setListLoading(false);
    }
  };

  const handleSearch = () => loadItems(1, limit);
  return (
    <div className="max-w-6xl mx-auto mt-8 bg-white p-6 rounded-2xl shadow border">
      <h2 className="text-2xl font-bold text-sky-700 mb-6">
        🧾 Add New Item
      </h2>
      <form onSubmit={formik.handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="text-sm text-gray-600">
              Item Code <span className="text-red-500">*</span>
            </label>
            <input
              name="itemCode"
              value={formik.values.itemCode}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className={`border rounded-lg px-3 py-2 w-full outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-500 ${
  formik.touched.itemCode && formik.errors.itemCode
    ? "border-red-500"
    : "border-slate-300"
}`}
            />
            {formik.touched.itemCode && formik.errors.itemCode && (
              <p className="text-xs text-red-500">
                {formik.errors.itemCode}
              </p>
            )}
          </div>
          <div>
            <label className="text-sm text-gray-600">
              Description <span className="text-red-500">*</span>
            </label>
            <input
              name="description"
              value={formik.values.description}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className={`border rounded-lg px-3 py-2 w-full outline-none focus:ring-2 focus:ring-sky-200 focus:border-sky-500 ${
  formik.touched.itemCode && formik.errors.itemCode
    ? "border-red-500"
    : "border-slate-300"
}`}
            />
            {formik.touched.description &&
              formik.errors.description && (
                <p className="text-xs text-red-500">
                  {formik.errors.description}
                </p>
              )}
          </div>
         <div>
  <label className="text-sm text-gray-600">
    Item Type <span className="text-red-500">*</span>
  </label>

  <select
    name="itemtypeid"
    value={formik.values.itemtypeid}
    onChange={formik.handleChange}
    onBlur={formik.handleBlur}
    className={`border rounded-lg px-3 py-2 w-full outline-none 
    focus:ring-2 focus:ring-sky-200 focus:border-sky-500 ${
      formik.touched.itemtypeid &&
      formik.errors.itemtypeid
        ? "border-red-500"
        : "border-slate-300"
    }`}
  >
    <option value="">-- Select --</option>

    {medicineTypes?.map((type) => (
      <option key={type.ID} value={type.ID}>
        {type.Descriptions}
      </option>
    ))}
  </select>

  {formik.touched.itemtypeid &&
    formik.errors.itemtypeid && (
      <p className="text-xs text-red-500 mt-1">
        {formik.errors.itemtypeid}
      </p>
  )}
</div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="bg-sky-600 text-white px-4 py-2 rounded-lg"
            >
              Save
            </button>
            <button
              type="button"
              onClick={handleSearch}
              className="bg-green-600 text-white px-4 py-2 rounded-lg"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => {
                formik.resetForm();
                setSearchClicked(false);
                setSearchResult([]);
                setPage(1);
                setTotalRows(0);
              }}
              className="bg-gray-100 px-4 py-2 rounded-lg"
            >
              Cancel
            </button>
          </div>
        </div>
      </form>
      {searchClicked && (
        <div className="mt-6 overflow-x-auto">
          {searchClicked && (
            <CommonList
              title="Item Master List"
              columns={[
                {
                  name: "S.No",
                  selector: (row, index) => (page - 1) * limit + index + 1,
                  width: "80px",
                },
                {
                  name: "Item Code",
                  selector: (row) => row.code,
                },
                {
                  name: "Description",
                  selector: (row) => row.descriptions,
                },
                {
                  name: "Item Type",
                  selector: (row) => row.itemType?.Descriptions,
                },
               
                {
                    name: "Added Date",
                    cell: (row) => (
                      <div className="flex flex-col text-xs">
                        <span className="font-medium text-slate-800">
                          {formatDate(row.addeddate)}
                        </span>
                
                        <span className="text-slate-400">
                          {formatTime(row.addeddate)}
                        </span>
                      </div>
                    ),
                  },
                {
                  name: "Status",
                  selector: (row) =>
                    row.isactive ? (
                      <span className="text-green-600 font-semibold">Active</span>
                    ) : (
                      <span className="text-red-500 font-semibold">Inactive</span>
                    ),
                },
              ]}
              data={searchResult}
              totalRows={totalRows}
              currentPage={page}
              perPage={limit}
              onPageChange={(newPage) => loadItems(newPage, limit)}
              onPerPageChange={(newLimit) => loadItems(1, newLimit)}
              isLoading={listLoading}
              enableActions
              actionButtons={["edit", "status"]}
              onEdit={(row) => {
                formik.setValues({
                  itemCode: row.code,
                  description: row.descriptions,
                  itemtypeid: row.itemtypeid,
                  userloginid: formik.values.userloginid,
                  addedby: formik.values.addedby,
                });
                setEditId(row.id);
              }}
              onStatus={async (row) => {
                try {
                  if (row.isactive) {
                    await inactivateItem(row.id).unwrap();
                    healthAlerts.success("Item Inactivated Successfully");
                  } else {
                    await activateItem(row.id).unwrap();
                    healthAlerts.success("Item Activated Successfully");
                  }

                  loadItems(page, limit);
                } catch (error) {
                  
                  healthAlerts.error("Operation Failed");
                }
              }}
            />
          )}
        </div>
      )}
    </div>
  );
};
export default ItemMaster;