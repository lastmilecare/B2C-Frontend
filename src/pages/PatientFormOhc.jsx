import React, { useEffect, useState, useMemo } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  ArrowPathIcon,
  CheckCircleIcon,
  UserIcon,
  MapPinIcon,
  HeartIcon,
  DocumentCheckIcon,
} from "@heroicons/react/24/outline";
import {
  RELATIONSHIP_OPTIONS,
  TITLES,
  BLOOD_GROUPS,
  RESIDENTAL_STATUS,
  OCCUPATION_OPTIONS,
  IDENTIFICATION_TYPES,
} from "../utils/constants";
import {
  useRegisterPatientsMutation,
  useGetPatientByIdQuery,
  useUpdatePatientMutation,
  useGetDepartmentListQuery,
  useGetDesignationListQuery,
  useGetComboQuery,
} from "../redux/apiSlice";
import DiseaseSelect from "../components/DiseaseSelect";
import { useLocationData } from "../services/locationApi";
import { healthAlerts } from "../utils/healthSwal";
import { useParams, useNavigate } from "react-router-dom";
import { Input, Select, Button, baseInput } from "../components/FormControls";
import { useLazySearchDiseasesQuery } from "../redux/apiSlice";
import GlobalLoader from "../components/common/GlobalLoader";
import { cookie } from "../utils/cookie";
import {
  Referral_Options,
  DEPARTMENT_OPTIONS,
  DESIGNATION_OPTIONS,
} from "../utils/constants";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

const SPECIAL_CATEGORY_OPTIONS = [
  "Pregnant Woman",
  "Child Under 5",
  "Elderly (60+)",
  "Bedridden",
  "Physically Challenged",
];

const YES_NO_OPTIONS = ["Yes", "No"];

const CONFIGURED_TENANT_ID = Number(import.meta.env.VITE_TENANT_ID);

const getStepFields = (isMhcuTenant) => ({
  1: isMhcuTenant
    ? ["title", "name", "contactNumber", "gender"]
    : [
        "title",
        "name",
        "contactNumber",
        "CO",
        "gender",
        "department_id",
        "designation_id",
      ],
  2: isMhcuTenant
    ? ["country", "localAddressState", "fincat", "pin", "villageId"]
    : ["country", "localAddressState", "fincat", "pin"],
  3: ["idProof_name", "idProof_number"],
});

const requiredSelect = (message) =>
  Yup.mixed().test("required", message, (value) => {
    if (value === 0) return true;
    return value !== "" && value !== null && value !== undefined;
  });

const parseYesNoToBoolean = (value) => {
  if (value === "Yes") return true;
  if (value === "No") return false;
  return null;
};

const booleanToYesNo = (value) => {
  if (value === true) return "Yes";
  if (value === false) return "No";
  return "";
};

const PatientRegistrationOhc = () => {
  const [searchDiseases] = useLazySearchDiseasesQuery();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(100);
  const [filters, setFilters] = useState({});
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const isMhcuTenant =
    Number(cookie.get("tenantId")) === CONFIGURED_TENANT_ID;
  const identificationTypeOptions = useMemo(
    () =>
      isMhcuTenant
        ? IDENTIFICATION_TYPES.filter((t) => t.value !== "N/A")
        : IDENTIFICATION_TYPES,
    [isMhcuTenant],
  );
  const STEP_FIELDS = getStepFields(isMhcuTenant);
  // const { data: patientApiResponse, isLoading: isFetching } = useGetPatientByIdQuery(id, {
  //     skip: !isEdit,
  // });
  const {
    data: patientApiResponse,
    isLoading,
    isFetching,
  } = useGetPatientByIdQuery(id, {
    skip: !isEdit,
  });
  const userId = cookie.get("user_id");
  const [createPatient, { isLoading: isCreating }] =
    useRegisterPatientsMutation();
  const [updatePatient, { isLoading: isUpdating }] = useUpdatePatientMutation();

  const [countryId, setCountryId] = useState("");
  const [stateId, setStateId] = useState("");

  const { countries, states, districts } = useLocationData(countryId, stateId);
  const [activeStep, setActiveStep] = useState(1);
  const isPageLoading = isLoading || isFetching;
  const isSubmitting = isCreating || isUpdating;
  const {
    data = [],
    isLoading: isDepartmentLoading,
    isError,
    error,
    refetch,
  } = useGetDepartmentListQuery(
    {
      page,
      limit,
      ...filters,
    },
    {
      skip: !page || !limit || isMhcuTenant,
    },
  );

  const { data: vendors = [] } = useGetComboQuery("ohc-vendor", {
    skip: isMhcuTenant,
  });
  const { data: villagesRaw = [] } = useGetComboQuery("ohc-village", {
    skip: !isMhcuTenant,
  });
  const villages = useMemo(() => {
    const list = Array.isArray(villagesRaw)
      ? villagesRaw
      : villagesRaw?.data || [];
    return list
      .map((v) => ({
        value: v?.value ?? v?.VILLID ?? v?.villid ?? v?.id,
        label: String(v?.label ?? v?.VillageName ?? v?.name ?? "").trim(),
      }))
      .filter((v) => v.value != null && v.label);
  }, [villagesRaw]);
  const departmentsData = data?.data || [];

  const departments = [...departmentsData].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const {
    data: designationData = [],
    isLoading: isDesignationLoading,
    isError: isDesignationError,
    error: designationError,
    refetch: refetchDesignation,
  } = useGetDesignationListQuery(
    {
      page,
      limit,
      ...filters,
    },
    {
      skip: !page || !limit || isMhcuTenant,
    },
  );
  const designationsData = designationData?.data || [];

  const touchFields = (fields) => {
    formik.setTouched(
      fields.reduce(
        (acc, field) => ({
          ...acc,
          [field]: true,
        }),
        {},
      ),
    );
  };

  const getFirstStepWithErrors = (errors) => {
    const step = Object.entries(STEP_FIELDS).find(([, fields]) =>
      fields.some((field) => errors[field]),
    );
    return step ? Number(step[0]) : null;
  };

  const validateCurrentStep = async (step) => {
    const errors = await formik.validateForm();
    const fields = STEP_FIELDS[step] || [];
    const stepErrors = fields.filter((field) => errors[field]);

    if (stepErrors.length > 0) {
      touchFields(stepErrors);
      return false;
    }

    return true;
  };

  const nextStep = async () => {
    const isValid = await validateCurrentStep(activeStep);
    if (!isValid) return;
    setActiveStep((prev) => prev + 1);
  };

  const handleFinalSubmit = async () => {
    const errors = await formik.validateForm();
    const errorFields = Object.keys(errors);

    if (errorFields.length > 0) {
      const stepWithError = getFirstStepWithErrors(errors);
      if (stepWithError) setActiveStep(stepWithError);
      touchFields(errorFields);
      return;
    }

    formik.handleSubmit();
  };

  const prevStep = () => setActiveStep((prev) => prev - 1);

  const formik = useFormik({
    initialValues: {
      title: "",
      name: "",
      dob: "",
      age: "",
      CO: "",
      relationship: "",
      gender: "",
      contactNumber: "",
      residentialstatus: "",
      fincat: "",
      country: "",
      localAddressState: "",
      localAddressDistrict: "",
      occupation: "",
      healthCardNumber: "",
      localAddress: "",
      pin: "",
      emergencyContactName: "",
      emergencyContactNumber: "",
      blood_group: "",
      diseases: [],
      creditamount: "",
      idProof_number: "",
      idProof_name: "",
      employeeId: "",
      // ReferredBy: "",
      permanentAddress: "",
      department_id: "",
      designation_id: "",
      vendor_id: "",
      ageNumber: "",
      ayushmanCardHolder: "",
      needHomeCare: "",
      specialCategory: "",
      villageId: "",
    },
    enableReinitialize: true,
    validationSchema: Yup.object({
      title: Yup.string().required("Title is required"),
      name: Yup.string().required("Full Name is required"),
      gender: Yup.string().required("Gender is required"),
      contactNumber: Yup.string()
        .matches(/^[0-9]{10}$/, "Must be 10 digits")
        .required("Contact Number is required"),
      fincat: Yup.string().required("Fin Category is required"),
      country: Yup.string().required("Country is required"),
      localAddressState: Yup.string().required("State is required"),
      occupation: Yup.string(),
      CO: isMhcuTenant
        ? Yup.string()
        : Yup.string().required("Co is required"),
      employeeId: Yup.string(),
      pin: Yup.string().matches(/^[0-9]{6}$/, {
        message: "Pin Code must be 6 digits",
        excludeEmptyString: true,
      }),
      // ReferredBy: Yup.string().required("Referred By is required"),
      idProof_name: Yup.string().required("Identification Type is required"),

      idProof_number: isMhcuTenant
        ? Yup.string().required("Identification Number is required")
        : Yup.string().when("idProof_name", {
            is: (val) => val && val !== "N/A",
            then: (schema) =>
              schema.required("Identification Number is required"),
            otherwise: (schema) => schema.notRequired(),
          }),
      department_id: isMhcuTenant
        ? Yup.mixed()
        : requiredSelect("Department is required"),
      designation_id: isMhcuTenant
        ? Yup.mixed()
        : requiredSelect("Designation is required"),
      villageId: isMhcuTenant
        ? requiredSelect("Village is required")
        : Yup.mixed(),
      ayushmanCardHolder: Yup.string(),
      needHomeCare: Yup.string(),
      specialCategory: Yup.string(),
    }),

    onSubmit: async (values) => {
      try {
        const payload = buildPayload(values);
        if (!payload) {
          healthAlerts.error(
            "Patient detail missing please verify before proceeding.",
            "Error",
          );
          return;
        }

        if (isEdit) {
          await updatePatient({ id, body: payload }).unwrap();
          healthAlerts.success(
            "Patient Updated Successfully",
            "Patient Updated",
          );
          navigate("/PatientRegistrationOhc", {
            state: { goToList: true },
          });
        } else {
          const value = await createPatient(payload).unwrap();
          if (value?.status) {
            healthAlerts.success(
              "Patient Data Saved Successfully",
              "Patient Saved",
            );
            handleReset();
            navigate("/PatientRegistrationOhc", {
              state: { goToList: true },
            });
          } else {
            healthAlerts.error(
              value?.message || "Failed to save patient data",
              "Patient",
            );
          }
        }
      } catch (err) {
        error.message("Submit error:", err);
        healthAlerts.error(err?.data?.message || "Operation failed", "Patient");
      }
    },
  });
  const designation = useMemo(() => {
    if (!formik.values.department_id) return [];

    return designationsData
      .filter(
        (item) =>
          Number(item.department_id) === Number(formik.values.department_id),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [designationsData, formik.values.department_id]);
  useEffect(() => {
    if (!id) {
      formik.resetForm();
      setCountryId("");
      setStateId("");
    }
  }, [id]);

  useEffect(() => {
    if (isEdit && patientApiResponse) {
      const p = patientApiResponse.data || patientApiResponse;
      const loadDiseases = async () => {
        let formattedDiseases = [];

        if (p.disease_ids?.length) {
          try {
            const res = await searchDiseases({
              q: "",
              page: 1,
              limit: 1000,
            }).unwrap();

            const diseaseList = res?.data || [];

            formattedDiseases =
              diseaseList
                .filter((d) =>
                  p.disease_ids?.map(Number).includes(Number(d.id)),
                )
                .map((d) => ({
                  id: d.id,
                  name: d.name,
                })) || [];
          } catch (error) {}
        }

        formik.setValues({
          title: p.title || "",
          name: p.name || "",
          dob: p.dateOfBirthOrAge?.split("T")[0] || "",
          age:
            Number(p.age) > 0 ||
            Number(p.iage) > 0 ||
            Number(p.imonth) > 0 ||
            Number(p.idays) > 0
              ? `${p.age || p.iage || 0}y ${p.imonth || 0}m ${p.idays || 0}d`
              : "",
          ageNumber:
            Number(p.age) > 0 || Number(p.iage) > 0
              ? String(p.age || p.iage)
              : "",
          CO: p.co || "",
          relationship: p.relationship || "",
          gender: p.gender || "",
          contactNumber: p.contactNumber || "",
          residentialstatus: p.residentialstatus || "",
          fincat: p.category || "",
          country: String(p.country_id || ""),
          localAddressState: String(p.state_id || ""),
          localAddressDistrict: String(p.district_id || ""),
          occupation: p.occupation || "",
          healthCardNumber: p.healthCardNumber || "",
          localAddress: p.localAddress || "",
          pin: p.pin || "",
          emergencyContactName: p.emergencyContactName || "",
          emergencyContactNumber: p.emergencyContactNumber || "",
          blood_group: p.blood_group || "",
          diseases: formattedDiseases,
          creditamount: p.creditamount || 0,
          idProof_number:
            isMhcuTenant &&
            (p.idProof_name === "N/A" || p.idProof_number === "N/A")
              ? ""
              : p.idProof_number || "",
          idProof_name:
            isMhcuTenant && p.idProof_name === "N/A"
              ? ""
              : p.idProof_name || "",
          employeeId: p.employeeId || "",
          // ReferredBy: p.ReferredBy || "",
          permanentAddress: p.permanentAddress || "",
          department_id:
            p.department_id != null && p.department_id !== ""
              ? String(p.department_id)
              : "",
          designation_id:
            p.designation_id != null && p.designation_id !== ""
              ? String(p.designation_id)
              : "",
          vendor_id:
            p.vendor_id != null && p.vendor_id !== ""
              ? String(p.vendor_id)
              : "",
          ayushmanCardHolder: booleanToYesNo(
            p.ayushmanCardHolder ?? p.Ayushman_Card_Holder,
          ),
          needHomeCare: booleanToYesNo(p.needHomeCare ?? p.Need_Home_Care),
          specialCategory: p.specialCategory || p.Special_Category || "",
          villageId: "",
        });
      };

      loadDiseases();

      setCountryId(p.country_id || "");
      setStateId(p.state_id || "");
    }
  }, [patientApiResponse, isEdit]);

  // Preselect Village from existing localAddress for MHCU (configured tenant) edit
  useEffect(() => {
    if (!isMhcuTenant || !isEdit || !villages.length) return;
    if (formik.values.villageId) return;

    const patient = patientApiResponse?.data || patientApiResponse;
    const address = String(patient?.localAddress || "").trim();
    if (!address) return;

    const match = villages.find(
      (v) => String(v.label).trim().toLowerCase() === address.toLowerCase(),
    );

    if (!match) return;

    formik.setFieldValue("villageId", String(match.value));
    formik.setFieldValue("localAddress", match.label);
    formik.setFieldValue("country", "1");
    setCountryId("1");
    // for prod 23
    formik.setFieldValue("localAddressState", "23");
    setStateId("23");
    // for prod 508
    formik.setFieldValue("localAddressDistrict", "508");
  }, [villages, isEdit, isMhcuTenant, patientApiResponse, formik.values.villageId]);

  const referralOptions = Referral_Options.map((option) => option.value);
  const buildPayload = (values) => {
    if (!values) return null;
    const ageValue = values?.age?.split(" ") ?? [];
    const iage = parseInt(ageValue[0], 10) || 0;
    const imonth = parseInt(ageValue[1], 10) || 0;
    const iday = parseInt(ageValue[2], 10) || 0;

    const disease_ids = values?.diseases.map((d) => d.id) || [];

    const selectedVillage = villages.find(
      (v) => String(v.value) === String(values.villageId),
    );

    const payload = {
      name: values.name,
      healthCardNumber: values.healthCardNumber,
      gender: values.gender,
      localAddress: isMhcuTenant
        ? selectedVillage?.label || values.localAddress || null
        : values.localAddress,
      contactNumber: values.contactNumber,
      emergencyContactName: values.emergencyContactName,
      emergencyContactNumber: values.emergencyContactNumber,
      idProof_number: values.idProof_number,
      dateOfBirthOrAge: values.dob,
      idProof_name: values.idProof_name,
      blood_group: values.blood_group,
      age: iage,
      comingFromWebsite: "B2B",
      pin: values.pin,
      iage: iage,
      idays: iday,
      imonth: imonth,
      disease_ids: disease_ids,
      country_id: Number(values.country),
      state_id: Number(values.localAddressState),
      district_id: Number(values.localAddressDistrict),
      category: values.fincat,
      residentialstatus: values.residentialstatus,
      title: values.title,
      // ReferredBy: values.ReferredBy || "",
    };

    if (isMhcuTenant) {
      // Preserve existing hidden-field DB values: do not send them.
      payload.ayushmanCardHolder = parseYesNoToBoolean(
        values.ayushmanCardHolder,
      );
      payload.needHomeCare = parseYesNoToBoolean(values.needHomeCare);
      payload.specialCategory = values.specialCategory || null;
      // Permanent Address hidden for configured tenant — do not overwrite DB
    } else {
      payload.permanentAddress = values.permanentAddress;
      payload.occupation = values.occupation;
      payload.co = values.CO;
      payload.relationship = values.relationship;
      payload.employeeId = values.employeeId?.trim() || null;
      payload.department_id = values.department_id
        ? String(values.department_id)
        : "";
      payload.designation_id = values.designation_id
        ? String(values.designation_id)
        : "";
      payload.vendor_id = values.vendor_id ? Number(values.vendor_id) : null;
    }

    if (!isEdit) {
      payload.createdBy = userId;
    }

    return payload;
  };

  const handleReset = () => {
    if (activeStep === 1) {
      formik.setValues({
        ...formik.values,
        title: "",
        name: "",
        dob: "",
        age: "",
        ageNumber: "",
        CO: "",
        relationship: "",
        gender: "",
        contactNumber: "",
        employeeId: "",
        occupation: "",
        department_id: "",
        designation_id: "",
        vendor_id: "",
        ayushmanCardHolder: "",
        needHomeCare: "",
        specialCategory: "",
      });
    }

    if (activeStep === 2) {
      formik.setValues({
        ...formik.values,
        residentialstatus: "",
        fincat: "",
        country: "",
        localAddressState: "",
        localAddressDistrict: "",

        healthCardNumber: "",
        localAddress: "",
        pin: "",
        permanentAddress: "",
        villageId: "",
        // ReferredBy: "",
      });

      setCountryId("");
      setStateId("");
    }

    if (activeStep === 3) {
      formik.setValues({
        ...formik.values,
        emergencyContactName: "",
        emergencyContactNumber: "",
        blood_group: "",
        diseases: [],
        idProof_name: "",
        idProof_number: "",
      });
    }

    if (activeStep === 4) {
      formik.setValues(formik.initialValues);
      setCountryId("");
      setStateId("");
      setActiveStep(1);
    }
  };

  const calculateAgeParts = (birth, today = new Date()) => {
    let years = today.getFullYear() - birth.getFullYear();
    let months = today.getMonth() - birth.getMonth();
    let days = today.getDate() - birth.getDate();

    if (days < 0) {
      months -= 1;
      days += new Date(today.getFullYear(), today.getMonth(), 0).getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    return { years, months, days };
  };

  const setAgeFieldsFromDOB = (date) => {
    if (!date) {
      formik.setFieldValue("dob", "");
      formik.setFieldValue("age", "");
      formik.setFieldValue("ageNumber", "");
      return;
    }

    const formattedDate = `${date.getFullYear()}-${String(
      date.getMonth() + 1,
    ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

    const { years, months, days } = calculateAgeParts(date);

    formik.setFieldValue("dob", formattedDate);
    formik.setFieldValue("age", `${years}y ${months}m ${days}d`);
    formik.setFieldValue("ageNumber", String(years));
  };

  const handleAgeNumberChange = (e) => {
    const raw = e.target.value.replace(/[^0-9]/g, "");
    formik.setFieldValue("ageNumber", raw);

    if (!raw) {
      formik.setFieldValue("dob", "");
      formik.setFieldValue("age", "");
      return;
    }

    const years = parseInt(raw, 10) || 0;
    const today = new Date();
    // Configured tenant (MHCU): DOB = 1 Jan of (currentYear - age)
    const derivedDOB = isMhcuTenant
      ? new Date(today.getFullYear() - years, 0, 1)
      : new Date(
          today.getFullYear() - years,
          today.getMonth(),
          today.getDate(),
        );

    const formattedDate = `${derivedDOB.getFullYear()}-${String(
      derivedDOB.getMonth() + 1,
    ).padStart(2, "0")}-${String(derivedDOB.getDate()).padStart(2, "0")}`;

    formik.setFieldValue("dob", formattedDate);
    formik.setFieldValue("age", `${years}y 0m 0d`);
  };

  /** MHCU: village select → India / Madhya Pradesh / Anuppur */
  const applyMhcuLocationFromVillage = (villageValue) => {
    if (!isMhcuTenant) return;
    if (!villageValue) return;
    formik.setFieldValue("country", "1");
    setCountryId("1");
    // for prod 23
    formik.setFieldValue("localAddressState", "23");
    setStateId("23");
    formik.setFieldValue("localAddressDistrict", "508");
  };
  const selectedDepartment = departments.find(
    (item) => String(item.id) === String(formik.values.department_id),
  );

  const selectedDesignation = designation.find(
    (item) => String(item.id) === String(formik.values.designation_id),
  );
  const selectedVendor = vendors.find(
    (item) => String(item.id) === String(formik.values.vendor_id),
  );
  const selectedVillage = villages.find(
    (item) => String(item.value) === String(formik.values.villageId),
  );

  const TITLE_GENDER_MAP = {
    Mr: "Male",
    Mrs: "Female",
    Miss: "Female",
    Master: "Male",
  };

  const formHeading = isMhcuTenant
    ? isEdit
      ? "Edit Registration Form"
      : "Registration Form"
    : isEdit
      ? "Edit Worker Details"
      : "Worker Registration";

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-slate-100 py-10">
      {(isEdit && isPageLoading) || isSubmitting ? <GlobalLoader /> : null}
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-10">
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <span className="bg-blue-100 p-2 rounded-xl">
              <UserIcon className="w-6 text-blue-600" />
            </span>

            {formHeading}
          </h1>

          <div className="flex gap-2">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`h-2 w-12 rounded-full ${
                  activeStep >= s ? "bg-sky-600" : "bg-gray-200"
                }`}
              />
            ))}
          </div>
        </div>
        <div className="bg-white rounded-3xl shadow-xl shadow-blue-100 border border-gray-100 overflow-hidden">
          <div className="flex border-b ">
            {[
              { id: 1, label: "Basic", icon: UserIcon },
              { id: 2, label: "Address", icon: MapPinIcon },
              { id: 3, label: "Emergency", icon: HeartIcon },
              { id: 4, label: "Confirm", icon: DocumentCheckIcon },
            ].map((step) => (
              <button
                key={step.id}
                type="button"
                disabled
                onClick={() => setActiveStep(step.id)}
                className={`flex-1 py-4 flex items-center justify-center gap-2
${activeStep === step.id ? "bg-white text-sky-600 shadow " : "text-gray-400"}`}
              >
                <step.icon className="w-4 h-4" />

                {step.label}
              </button>
            ))}
          </div>

          <div className="p-10 ">
            <form
              onSubmit={(e) => {
                e.preventDefault();
              }}
              className="space-y-5"
            >
              {activeStep === 1 && (
                <section>
                  <h3 className="text-lg font-semibold text-sky-700 mb-3 flex items-center gap-2">
                    <span className="w-1.5 h-6 bg-sky-600 rounded-full"></span>{" "}
                    Basic Details
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <Select
                      {...formik.getFieldProps("title")}
                      label="Title"
                      required
                      error={formik.touched.title && formik.errors.title}
                      onChange={(e) => {
                        const title = e.target.value;

                        formik.setFieldValue("title", title);

                        const mappedGender = TITLE_GENDER_MAP[title];

                        if (mappedGender) {
                          formik.setFieldValue("gender", mappedGender);
                        }
                      }}
                    >
                      <option value="">Select</option>
                      {TITLES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>

                    <Input
                      {...formik.getFieldProps("name")}
                      label="Full Name"
                      required
                      error={formik.touched.name && formik.errors.name}
                    />

                    <Input
                      label="Enter Age (Years)"
                      type="tel"
                      inputMode="numeric"
                      maxLength={3}
                      value={formik.values.ageNumber}
                      onChange={handleAgeNumberChange}
                    />

                    <div className="flex flex-col">
                      <label className="text-sm font-medium text-gray-700 mb-1">
                        Date of Birth
                      </label>

                      <DatePicker
                        selected={
                          formik.values.dob
                            ? new Date(formik.values.dob + "T00:00:00")
                            : null
                        }
                        onChange={(date) => setAgeFieldsFromDOB(date)}
                        dateFormat="dd/MM/yyyy"
                        placeholderText="DD/MM/YYYY"
                        maxDate={new Date()}
                        showMonthDropdown
                        showYearDropdown
                        scrollableYearDropdown
                        yearDropdownItemNumber={100}
                        wrapperClassName="w-full"
                        popperClassName="z-50"
                        className="w-full border border-gray-300 px-3 py-2 rounded-md text-sm outline-none focus:ring-2 focus:ring-sky-400 focus:border-sky-400"
                      />
                    </div>

                    <Input
                      label="Age"
                      value={formik.values.age}
                      readOnly
                      className="bg-sky-50 text-gray-600 cursor-not-allowed"
                    />

                    {!isMhcuTenant && (
                      <Input
                        {...formik.getFieldProps("CO")}
                        label="C/O"
                        required
                        error={formik.touched.CO && formik.errors.CO}
                      />
                    )}

                    {!isMhcuTenant && (
                      <Select
                        {...formik.getFieldProps("relationship")}
                        label="Relationship"
                      >
                        <option value="">Select</option>
                        {RELATIONSHIP_OPTIONS.map((relation) => (
                          <option key={relation}>{relation}</option>
                        ))}
                      </Select>
                    )}

                    <Select
                      {...formik.getFieldProps("gender")}
                      label="Gender"
                      required
                      error={formik.touched.gender && formik.errors.gender}
                    >
                      <option value="">Select</option>
                      <option>Male</option>
                      <option>Female</option>
                      <option>Other</option>
                    </Select>
                    <Input
                      label="Contact Number"
                      required
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={formik.values.contactNumber}
                      onChange={(e) => {
                        const onlyNumbers = e.target.value.replace(
                          /[^0-9]/g,
                          "",
                        );
                        formik.setFieldValue("contactNumber", onlyNumbers);
                      }}
                      error={
                        formik.touched.contactNumber &&
                        formik.errors.contactNumber
                      }
                    />
                    {!isMhcuTenant && (
                      <Input
                        {...formik.getFieldProps("employeeId")}
                        label="Employee Id"
                        error={
                          formik.touched.employeeId && formik.errors.employeeId
                        }
                      />
                    )}
                    {!isMhcuTenant && (
                      <Select
                        {...formik.getFieldProps("vendor_id")}
                        label="Vendor Name"
                      >
                        <option value="">Select Vendor</option>
                        {vendors.map((vendor) => (
                          <option key={vendor.id} value={String(vendor.id)}>
                            {vendor.name}
                          </option>
                        ))}
                      </Select>
                    )}
                    {!isMhcuTenant && (
                      <Select
                        {...formik.getFieldProps("occupation")}
                        label="Occupation"
                        error={
                          formik.touched.occupation && formik.errors.occupation
                        }
                      >
                        <option value="">Select</option>
                        {OCCUPATION_OPTIONS.map((e) => (
                          <option key={e}>{e}</option>
                        ))}
                      </Select>
                    )}
                    {!isMhcuTenant && (
                      <Select
                        {...formik.getFieldProps("department_id")}
                        label="Department"
                        required
                        error={
                          formik.touched.department_id &&
                          formik.errors.department_id
                        }
                        onChange={(e) => {
                          const departmentId = e.target.value;
                          formik.setFieldValue("department_id", departmentId);
                          formik.setFieldValue("designation_id", "");
                          formik.setFieldTouched("department_id", true, false);
                          formik.setFieldTouched("designation_id", false, false);
                        }}
                        onBlur={formik.handleBlur}
                      >
                        <option value="">Select Department</option>

                        {departments.map((item) => (
                          <option key={item.id} value={String(item.id)}>
                            {item.name || `Department #${item.id}`}
                          </option>
                        ))}
                      </Select>
                    )}

                    {!isMhcuTenant && (
                      <Select
                        {...formik.getFieldProps("designation_id")}
                        label="Designation"
                        required
                        disabled={!formik.values.department_id}
                        error={
                          formik.touched.designation_id &&
                          formik.errors.designation_id
                        }
                      >
                        <option value="">
                          {formik.values.department_id
                            ? "Select Designation"
                            : "Select Department First"}
                        </option>

                        {designation.map((item) => (
                          <option key={item.id} value={String(item.id)}>
                            {item.name || `Designation #${item.id}`}
                          </option>
                        ))}
                      </Select>
                    )}

                    {isMhcuTenant && (
                      <Select
                        {...formik.getFieldProps("ayushmanCardHolder")}
                        label="Ayushman Card Holder"
                      >
                        <option value="">Select</option>
                        {YES_NO_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </Select>
                    )}

                    {isMhcuTenant && (
                      <Select
                        {...formik.getFieldProps("needHomeCare")}
                        label="Need Home Care"
                      >
                        <option value="">Select</option>
                        {YES_NO_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </Select>
                    )}

                    {isMhcuTenant && (
                      <Select
                        {...formik.getFieldProps("specialCategory")}
                        label="Special Category"
                      >
                        <option value="">Select</option>
                        {SPECIAL_CATEGORY_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </Select>
                    )}
                  </div>
                </section>
              )}
              {activeStep === 2 && (
                <section>
                  <h3 className="text-lg font-semibold text-sky-700 mb-3 flex items-center gap-2">
                    <span className="w-1.5 h-6 bg-sky-600 rounded-full"></span>{" "}
                    Address Details
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <Select
                      {...formik.getFieldProps("residentialstatus")}
                      label="Residential Status"
                    >
                      <option value="">Select</option>
                      {RESIDENTAL_STATUS.map((e) => (
                        <option key={e}>{e}</option>
                      ))}
                    </Select>

                    <Select
                      {...formik.getFieldProps("fincat")}
                      label="Fin Category"
                      required
                      error={formik.touched.fincat && formik.errors.fincat}
                    >
                      <option value="">Select</option>
                      <option>APL</option>
                      <option>BPL</option>
                    </Select>

                    {isMhcuTenant ? (
                      <Select
                        label="Village"
                        required
                        name="villageId"
                        value={formik.values.villageId}
                        onChange={(e) => {
                          const value = e.target.value;
                          formik.setFieldValue("villageId", value);
                          const match = villages.find(
                            (v) => String(v.value) === String(value),
                          );
                          formik.setFieldValue(
                            "localAddress",
                            match?.label || "",
                          );
                          applyMhcuLocationFromVillage(value);
                        }}
                        onBlur={formik.handleBlur}
                        error={
                          formik.touched.villageId && formik.errors.villageId
                        }
                      >
                        <option value="">Select Village</option>
                        {villages.map((village) => (
                          <option
                            key={village.value}
                            value={String(village.value)}
                          >
                            {village.label}
                          </option>
                        ))}
                      </Select>
                    ) : null}

                    <Select
                      label="Country"
                      required
                      {...formik.getFieldProps("country")}
                      onChange={(e) => {
                        const value = e.target.value;
                        formik.setFieldValue("country", value);
                        setCountryId(value);
                        setStateId("");
                        formik.setFieldValue("localAddressState", "");
                        formik.setFieldValue("localAddressDistrict", "");
                      }}
                      error={formik.touched.country && formik.errors.country}
                    >
                      <option value="">Select Country</option>
                      {countries.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </Select>

                    <Select
                      label="State"
                      required
                      {...formik.getFieldProps("localAddressState")}
                      disabled={!formik.values.country}
                      onChange={(e) => {
                        const value = e.target.value;
                        formik.setFieldValue("localAddressState", value);
                        setStateId(value);
                        formik.setFieldValue("localAddressDistrict", "");
                      }}
                      error={
                        formik.touched.localAddressState &&
                        formik.errors.localAddressState
                      }
                    >
                      <option value="">Select State</option>
                      {states.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </Select>

                    <Select
                      label="District"
                      {...formik.getFieldProps("localAddressDistrict")}
                      disabled={!formik.values.localAddressState}
                      onChange={(e) =>
                        formik.setFieldValue(
                          "localAddressDistrict",
                          e.target.value,
                        )
                      }
                    >
                      <option value="">Select District</option>
                      {districts.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </Select>

                    <Input
                      label="Health Card Number"
                      value={formik.values.healthCardNumber}
                      onChange={formik.handleChange}
                      name="healthCardNumber"
                    />
                    {!isMhcuTenant && (
                      <Input
                        {...formik.getFieldProps("localAddress")}
                        label="Local Address"
                      />
                    )}
                    {!isMhcuTenant && (
                      <Input
                        {...formik.getFieldProps("permanentAddress")}
                        label="Permanent Address"
                      />
                    )}
                    <Input
                      label="Pin Code"
                      type="tel"
                      inputMode="numeric"
                      maxLength={6}
                      value={formik.values.pin}
                      onChange={(e) => {
                        const onlyNumbers = e.target.value.replace(
                          /[^0-9]/g,
                          "",
                        );
                        formik.setFieldValue("pin", onlyNumbers);
                      }}
                      error={formik.touched.pin && formik.errors.pin}
                    />
                    {/* <Select
                      {...formik.getFieldProps("ReferredBy")}
                      label="Referred By"
                      required
                      error={
                        formik.touched.ReferredBy && formik.errors.ReferredBy
                      }
                    >
                      <option value="">Select</option>
                      {referralOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </Select> */}
                  </div>
                </section>
              )}
              {activeStep === 3 && (
                <section>
                  <h3 className="text-lg font-semibold text-sky-700 mb-3 flex items-center gap-2">
                    <span className="w-1.5 h-6 bg-sky-600 rounded-full"></span>{" "}
                    Emergency Details
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <Input
                      {...formik.getFieldProps("emergencyContactName")}
                      label="Emergency Contact Name"
                    />
                    <Input
                      label="Emergency Contact Number"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={formik.values.emergencyContactNumber}
                      onChange={(e) => {
                        const onlyNumbers = e.target.value.replace(
                          /[^0-9]/g,
                          "",
                        );
                        formik.setFieldValue(
                          "emergencyContactNumber",
                          onlyNumbers,
                        );
                      }}
                    />

                    <Select
                      {...formik.getFieldProps("blood_group")}
                      label="Blood Group"
                    >
                      <option value="">Select</option>
                      {BLOOD_GROUPS.map((b) => (
                        <option key={b}>{b}</option>
                      ))}
                    </Select>

                    <DiseaseSelect
                      value={formik.values.diseases}
                      label="Pre-existing Diseases"
                      onChange={(selected) =>
                        formik.setFieldValue("diseases", selected)
                      }
                      required
                    />

                    <Select
                      label="Identification Type"
                      name="idProof_name"
                      value={formik.values.idProof_name}
                      onChange={(e) => {
                        const value = e.target.value;

                        formik.setFieldValue("idProof_name", value);

                        if (!isMhcuTenant) {
                          if (value === "N/A") {
                            formik.setFieldValue("idProof_number", "N/A");
                          } else if (formik.values.idProof_number === "N/A") {
                            formik.setFieldValue("idProof_number", "");
                          }
                        } else if (formik.values.idProof_number === "N/A") {
                          formik.setFieldValue("idProof_number", "");
                        }
                      }}
                      required
                      error={
                        formik.touched.idProof_name &&
                        formik.errors.idProof_name
                      }
                    >
                      <option value="">Select</option>
                      {identificationTypeOptions.map((b) => (
                        <option key={b.value} value={b.value}>
                          {b.label}
                        </option>
                      ))}
                    </Select>

                    {formik.values.idProof_name && (
                      <Input
                        label="Identification Number"
                        required={
                          isMhcuTenant ||
                          formik.values.idProof_name !== "N/A"
                        }
                        value={formik.values.idProof_number}
                        onChange={formik.handleChange}
                        name="idProof_number"
                        readOnly={
                          !isMhcuTenant &&
                          formik.values.idProof_name === "N/A"
                        }
                        error={
                          formik.touched.idProof_number &&
                          formik.errors.idProof_number
                        }
                      />
                    )}
                  </div>
                </section>
              )}
              {activeStep === 4 && (
                <section>
                  <div className="bg-blue-50 p-6 rounded-xl border border-blue-200 space-y-4">
                    <h3 className="text-lg font-semibold text-sky-600">
                      Confirm Patient Registration
                    </h3>

                    <div className="grid md:grid-cols-2 gap-3 text-sm">
                      <p>
                        <b>Title:</b> {formik.values.title || "-"}
                      </p>

                      <p>
                        <b>Full Name:</b> {formik.values.name || "-"}
                      </p>

                      <p>
                        <b>Date of Birth:</b> {formik.values.dob || "-"}
                      </p>

                      <p>
                        <b>Age:</b> {formik.values.age || "-"}
                      </p>

                      <p>
                        <b>Gender:</b> {formik.values.gender || "-"}
                      </p>

                      <p>
                        <b>Contact:</b> {formik.values.contactNumber || "-"}
                      </p>

                      {!isMhcuTenant && (
                        <p>
                          <b>C/O:</b> {formik.values.CO || "-"}
                        </p>
                      )}
                      {/* <p>
                        <b>Local Address:</b> {formik.values.localAddress}
                      </p> */}

                      {!isMhcuTenant && (
                        <p>
                          <b>Relationship:</b>{" "}
                          {formik.values.relationship || "-"}
                        </p>
                      )}

                      {!isMhcuTenant && (
                        <p>
                          <b>Employee ID:</b> {formik.values.employeeId || "-"}
                        </p>
                      )}

                      {!isMhcuTenant && (
                        <p>
                          <b>Vendor Name:</b> {selectedVendor?.name || "-"}
                        </p>
                      )}

                      <p>
                        <b>Category:</b> {formik.values.fincat || "-"}
                      </p>
                      {!isMhcuTenant && (
                        <p>
                          <b>Department:</b> {selectedDepartment?.name || "-"}
                        </p>
                      )}

                      {!isMhcuTenant && (
                        <p>
                          <b>Designation:</b> {selectedDesignation?.name || "-"}
                        </p>
                      )}

                      {isMhcuTenant && (
                        <p>
                          <b>Ayushman Card Holder:</b>{" "}
                          {formik.values.ayushmanCardHolder || "-"}
                        </p>
                      )}

                      {isMhcuTenant && (
                        <p>
                          <b>Need Home Care:</b>{" "}
                          {formik.values.needHomeCare || "-"}
                        </p>
                      )}

                      {isMhcuTenant && (
                        <p>
                          <b>Special Category:</b>{" "}
                          {formik.values.specialCategory || "-"}
                        </p>
                      )}
                    </div>

                    <div className="border-t pt-3 text-sm">
                      <div className="grid md:grid-cols-2 gap-3">
                        <p>
                          <b>Residential Status:</b>{" "}
                          {formik.values.residentialstatus || "-"}
                        </p>

                        {!isMhcuTenant && (
                          <p>
                            <b>Occupation:</b>{" "}
                            {formik.values.occupation || "-"}
                          </p>
                        )}

                        <p>
                          <b>Country:</b>{" "}
                          {countries.find(
                            (c) =>
                              String(c.id) === String(formik.values.country),
                          )?.name || "-"}
                        </p>

                        <p>
                          <b>State:</b>{" "}
                          {states.find(
                            (s) =>
                              String(s.id) ===
                              String(formik.values.localAddressState),
                          )?.name || "-"}
                        </p>

                        <p>
                          <b>District:</b>{" "}
                          {districts.find(
                            (d) =>
                              String(d.id) ===
                              String(formik.values.localAddressDistrict),
                          )?.name || "-"}
                        </p>

                        <p>
                          <b>Pin:</b> {formik.values.pin || "-"}
                        </p>

                        <p>
                          <b>Health Card Number:</b>{" "}
                          {formik.values.healthCardNumber || "-"}
                        </p>

                        {/* <p>
                          <b>Referred By:</b> {formik.values.ReferredBy || "-"}
                        </p> */}
                      </div>

                      <div className="mt-3">
                        {isMhcuTenant ? (
                          <p>
                            <b>Village:</b>{" "}
                            {selectedVillage?.label ||
                              formik.values.localAddress ||
                              "-"}
                          </p>
                        ) : (
                          <p>
                            <b>Address:</b> {formik.values.localAddress || "-"}
                          </p>
                        )}
                        {!isMhcuTenant && (
                          <p>
                            <b>Permanent Address:</b>{" "}
                            {formik.values.permanentAddress || "-"}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="border-t pt-3 text-sm">
                      <div className="grid md:grid-cols-2 gap-3">
                        <p>
                          <b>Emergency Contact:</b>{" "}
                          {formik.values.emergencyContactName || "-"}
                        </p>

                        <p>
                          <b>Emergency Number:</b>{" "}
                          {formik.values.emergencyContactNumber || "-"}
                        </p>

                        <p>
                          <b>Blood Group:</b> {formik.values.blood_group || "-"}
                        </p>

                        <p>
                          <b>Identification Type:</b>{" "}
                          {formik.values.idProof_name || "-"}
                        </p>

                        <p>
                          <b>Identification Number:</b>{" "}
                          {formik.values.idProof_number || "-"}
                        </p>
                      </div>
                    </div>

                    <div className="border-t pt-3 text-sm">
                      <p>
                        <b>Diseases:</b>{" "}
                        {formik.values.diseases
                          ?.map((d) => d.name)
                          .join(", ") || "None"}
                      </p>
                    </div>

                    {/* <div className="border-t pt-3 text-sm">
                      <p>
                        <b>Credit Amount:</b> {formik.values.creditamount || 0}
                      </p>
                    </div> */}
                  </div>
                </section>
              )}

              <div className="flex justify-between pt-6 border-t border-black flex-wrap gap-3">
                <div className="flex gap-2">
                  {activeStep > 1 && (
                    <Button type="button" variant="gray" onClick={prevStep}>
                      Back
                    </Button>
                  )}

                  <Button type="button" variant="gray" onClick={handleReset}>
                    <ArrowPathIcon className="w-5 h-5 inline mr-1" />
                    Reset
                  </Button>
                </div>

                {activeStep < 4 ? (
                  <Button type="button" variant="sky" onClick={nextStep}>
                    Continue
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="sky"
                    onClick={handleFinalSubmit}
                  >
                    {" "}
                    <CheckCircleIcon className="w-5 h-5 inline mr-1" />
                    {isEdit ? "Update" : "Save"}
                  </Button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientRegistrationOhc;
