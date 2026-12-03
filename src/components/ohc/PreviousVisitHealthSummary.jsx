import React, { useMemo } from "react";
import {
  collectModerateHighHealthConcerns,
  getConcernMeta,
  CONCERN_LEVELS,
} from "../../utils/healthFlags";
import { formatDate, formatVisitTimeHM } from "../../utils/helper";
import { getTenantFeatures } from "../../config/tenantFeatures";
import { cookie } from "../../utils/cookie";

const StatusBadge = ({ level }) => {
  const meta = getConcernMeta(level) || getConcernMeta(CONCERN_LEVELS.NA);
  return (
    <span
      className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold border ${meta.className}`}
    >
      {meta.label}
    </span>
  );
};

const formatReading = (display, unit) => {
  if (display == null || display === "") return "—";
  return `${display}${unit ? ` ${unit}` : ""}`;
};

const visitWhenLabel = (visitDate) => {
  if (!visitDate) return "—";
  const datePart = formatDate(visitDate);
  const timePart = formatVisitTimeHM(visitDate);
  if (datePart === "-" && timePart === "—") return "—";
  if (timePart === "—") return datePart;
  return `${datePart} ${timePart}`;
};

/**
 * Visit history table + moderate/high health concerns (configured tenant OHC).
 */
const PreviousVisitHealthSummary = ({
  visitHistory = [],
  draftVitals = null,
  draftVisitDate = null,
  isLoading,
}) => {
  const tenantFeatures = getTenantFeatures(cookie.get("tenantId"));

  const sortedVisits = useMemo(() => {
    const list = Array.isArray(visitHistory) ? [...visitHistory] : [];
    list.sort((a, b) => {
      const ta = a?.visitDate ? new Date(a.visitDate).getTime() : 0;
      const tb = b?.visitDate ? new Date(b.visitDate).getTime() : 0;
      return tb - ta;
    });
    return list;
  }, [visitHistory]);

  const concernRows = useMemo(
    () =>
      collectModerateHighHealthConcerns(sortedVisits, {
        useRbsLabel: tenantFeatures.enableRbsVitalLabel,
        draftVitals,
        draftVisitDate,
      }),
    [
      sortedVisits,
      draftVitals,
      draftVisitDate,
      tenantFeatures.enableRbsVitalLabel,
    ],
  );

  if (isLoading) {
    return (
      <section className="mt-6">
        <div className="rounded-2xl border border-sky-100 bg-sky-50/50 p-5 text-sm text-slate-600">
          Loading Visit Health Summary…
        </div>
      </section>
    );
  }

  return (
    <section className="mt-6 space-y-4">
      <div className="rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 via-white to-slate-50 p-5 shadow-sm">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-sky-800">
            Visit Health Summary
          </h3>
          <p className="text-sm text-slate-600 mt-1">
            Complete visit history for this patient (latest first).
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-sky-100 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-sky-100 text-slate-700">
              <tr>
                <th className="px-3 py-2 text-left font-semibold w-14">
                  Sl. No.
                </th>
                <th className="px-3 py-2 text-left font-semibold">
                  Visit Date
                </th>
                <th className="px-3 py-2 text-left font-semibold">
                  Visit Time
                </th>
                <th className="px-3 py-2 text-left font-semibold">
                  Camp Visit Name / Location
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedVisits.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-3 py-4 text-slate-500 text-center"
                  >
                    No prior visits recorded for this UHID.
                  </td>
                </tr>
              ) : (
                sortedVisits.map((visit, index) => (
                  <tr
                    key={
                      visit.id ??
                      `${visit.billNo || "b"}-${visit.visitDate || index}`
                    }
                    className="border-t border-sky-50"
                  >
                    <td className="px-3 py-2 text-slate-700">{index + 1}</td>
                    <td className="px-3 py-2 text-slate-800">
                      {formatDate(visit.visitDate)}
                    </td>
                    <td className="px-3 py-2 text-slate-800">
                      {formatVisitTimeHM(visit.visitDate)}
                    </td>
                    <td className="px-3 py-2 text-slate-700">
                      {visit.visitLocation?.trim() || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {concernRows.length > 0 && (
          <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-4">
            <h4 className="text-sm font-semibold text-orange-900 mb-3">
              Health Concerns
            </h4>
            <p className="text-xs text-orange-800 mb-2">
              Moderate and high concern only — BP, RBS, Haemoglobin, and Pulse
              (all visits).
            </p>
            <div className="overflow-x-auto rounded-xl border border-orange-200 bg-white">
              <table className="min-w-full text-sm">
                <thead className="bg-orange-100 text-orange-900">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold">
                      Parameter
                    </th>
                    <th className="px-3 py-2 text-left font-semibold">
                      Visit Date &amp; Time
                    </th>
                    <th className="px-3 py-2 text-left font-semibold">
                      Location
                    </th>
                    <th className="px-3 py-2 text-left font-semibold">
                      Reading
                    </th>
                    <th className="px-3 py-2 text-left font-semibold">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {concernRows.map((row) => (
                    <tr
                      key={row.key}
                      className="border-t border-orange-100 bg-amber-50/40"
                    >
                      <td className="px-3 py-2 font-medium text-slate-800">
                        {row.parameter}
                        {row.isDraft ? (
                          <span className="ml-1 text-xs text-sky-700">
                            (current entry)
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2 text-slate-700">
                        {visitWhenLabel(row.visitDate)}
                      </td>
                      <td className="px-3 py-2 text-slate-700">
                        {row.visitLocation?.trim() || "—"}
                      </td>
                      <td className="px-3 py-2 text-slate-700">
                        {formatReading(row.display, row.unit)}
                      </td>
                      <td className="px-3 py-2">
                        <StatusBadge level={row.level} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default PreviousVisitHealthSummary;