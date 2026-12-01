import React, { useState, useEffect } from "react";
import PatientRegistrationOhc from "./PatientFormOhc";
import PatientListohc from "./PatientListohc";
import { useLocation, useParams } from "react-router-dom";

import {
  ClipboardDocumentIcon,
  CreditCardIcon,
} from "@heroicons/react/24/outline";
import { cookie } from "../utils/cookie";

const CONFIGURED_TENANT_ID = Number(import.meta.env.VITE_TENANT_ID);

const PatientPage = () => {
  const location = useLocation();
  const { id } = useParams();
  const isMhcuTenant =
    Number(cookie.get("tenantId")) === CONFIGURED_TENANT_ID;

  const [activeTab, setActiveTab] = useState("form");

  useEffect(() => {
    if (location.state?.goToList) {
      setActiveTab("list");
    } else if (location.state?.goToForm || id) {
      setActiveTab("form");
    }
  }, [id, location.state]);

  return (
    <div className="max-w-[1400px] mx-auto mt-4">

      
      <div className="flex justify-center -mt-4 mb-6">
        <div className="flex bg-white shadow-md border border-gray-200 rounded-2xl overflow-hidden">

        
          <button
            onClick={() => setActiveTab("form")}
            className={`px-8 py-2.5 text-sm font-semibold flex items-center gap-2 transition-all
            ${
              activeTab === "form"
                ? "bg-emerald-500 text-white shadow-md"
                : "text-gray-600 hover:bg-gray-50"
            }`}
          >
            <ClipboardDocumentIcon className="w-4 h-4" />
            {isMhcuTenant ? "Registration Form" : "Worker Form"}
          </button>

         
          <button
            onClick={() => setActiveTab("list")}
            className={`px-8 py-2.5 text-sm font-semibold flex items-center gap-2 transition-all
            ${
              activeTab === "list"
                ? "bg-emerald-500 text-white shadow-md"
                : "text-gray-600 hover:bg-gray-50"
            }`}
          >
            <CreditCardIcon className="w-4 h-4" />
            {isMhcuTenant ? "Registration List" : "Worker List"}
          </button>

        </div>
      </div>

     
      {activeTab === "form" ? (
        <PatientRegistrationOhc />
      ) : (
        <PatientListohc />
      )}

    </div>
  );
};

export default PatientPage;