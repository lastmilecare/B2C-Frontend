import { formatCurrency, formatPercent } from "../lib/util";
import {
  KpiCard,
  KpiGrid,
  DashboardCard,
  DonutChart,
  PieChartPanel,
  BarChartPanel,
  TrendLineChart,
  SegmentationHeatTable,
  DataTableSimple,
  ChartEmpty,
  CHART_PALETTE,
} from "../utils/client-dashboard";
import { MHCU_FEEDBACK_ANSWER_COLORS } from "./mhcu-feedback-colors";
import { cookie } from "../utils/cookie";
const tenantId = cookie.get("tenantId") || "N/A";
function series(names) {
  return names.map((name, index) => ({
    key: name,
    name,
    color: CHART_PALETTE[index % CHART_PALETTE.length],
  }));
}
function KpiRow({ items = [] }) {
  if (!items.length) return null;
  return (
    <KpiGrid columns={Math.min(items.length, 5)}>
      {items.map((item) => (
        <KpiCard key={item.label} {...item} />
      ))}
    </KpiGrid>
  );
}
function RevenuePanel({ view }) {
  const yearColumns = (view.yearColumns ?? ["2024", "2025", "2026"]).map(
    (year) => ({
      name: year,
      selector: (row) => row[`y${year}`] ?? row[`y${year.slice(-2)}`] ?? 0,
      format: (row) => formatCurrency(row[`y${year}`] ?? 0),
      sortable: true,
      right: true,
    }),
  );
  const revenueColumns = [
    {
      name: "Service category",
      selector: (row) => row.serviceCategory,
      sortable: true,
      grow: 2,
    },
    ...yearColumns,
    {
      name: "Total",
      selector: (row) => row.total,
      format: (row) => formatCurrency(row.total),
      sortable: true,
      right: true,
    },
  ];
  const tableData = view.table ?? [];

  const grandTotalRow = {
    serviceCategory: "— Grand Total —",

    ...(view.yearColumns ?? ["2024", "2025", "2026"]).reduce((acc, year) => {
      const key = `y${year}`;
      const shortKey = `y${year.slice(-2)}`;

      acc[key] = tableData.reduce(
        (sum, row) => sum + Number(row[key] ?? row[shortKey] ?? 0),
        0,
      );

      return acc;
    }, {}),

    total: tableData.reduce((sum, row) => sum + Number(row.total ?? 0), 0),
  };

  const tableWithGrandTotal = [...tableData, grandTotalRow];
  const breakdownColumns = [
    { name: "Service", selector: (row) => row.name, sortable: true, grow: 2 },
    {
      name: "Revenue",
      selector: (row) => row.revenue,
      format: (row) => formatCurrency(row.revenue),
      sortable: true,
      right: true,
    },
    {
      name: "Patient count",
      selector: (row) => row.patients ?? "—",
      sortable: true,
      right: true,
    },
  ];
  const patientTypeKeys =
    view.patientType?.[0]?.OPD != null
      ? [
          { key: "OPD", name: "OPD Revenue", color: "#2563eb" },
          { key: "Pharmacy", name: "Pharmacy Revenue", color: "#059669" },
        ]
      : [
          { key: "APL", name: "APL", color: "#2563eb" },
          { key: "BPL", name: "BPL", color: "#d97706" },
        ];
  return (
    <div className="space-y-6">
      <KpiRow
        items={[
          { label: "Total Revenue", value: view.total, format: "currency" },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <DashboardCard title="Revenue by Service Category">
          <DonutChart data={view.slices} valueFormat="currency" height={340} />
        </DashboardCard>
        <DashboardCard title="Revenue Trend">
          <TrendLineChart
            data={view.trend}
            currency
            yLabel="Revenue (₹)"
            xLabel="Month"
            height={340}
          />
        </DashboardCard>
      </div>
      {view.patientType?.length > 0 && (
        <DashboardCard title="Patient Type Revenue Analysis">
          <BarChartPanel
            data={view.patientType}
            xKey="label"
            layout="horizontal"
            valueFormat="currency"
            xLabel="Patient type"
            yLabel="Revenue (₹)"
            height={280}
            dataKeys={patientTypeKeys}
          />
        </DashboardCard>
      )}
      {view.serviceBreakdown?.length > 0 && (
        <DashboardCard title="Service-wise Revenue Breakdown" noPadding>
          <DataTableSimple
            columns={breakdownColumns}
            data={view.serviceBreakdown}
          />
        </DashboardCard>
      )}
      {view.table?.length > 0 && (
        <DashboardCard title="Service category by year" noPadding>
          <DataTableSimple
            columns={revenueColumns}
            data={tableWithGrandTotal}
          />
        </DashboardCard>
      )}
      {view.sutureBifurcation && (
        <div className="space-y-4">
          <DashboardCard title="Suture / First Aid / Procedure — bifurcation">
            <DonutChart
              data={[
                { name: "Dental", value: view.sutureBifurcation.dental },
                { name: "Procedure", value: view.sutureBifurcation.procedure },
                {
                  name: "Physiotherapy",
                  value: view.sutureBifurcation.physiotherapy,
                },
                { name: "Other", value: view.sutureBifurcation.other },
              ].filter((row) => row.value > 0)}
              valueFormat="currency"
              height={300}
            />
          </DashboardCard>
          {view.sutureBifurcation.byPart &&
            [
              [
                "Procedure",
                view.sutureBifurcation.byPart.procedure,
                view.sutureBifurcation.procedure,
              ],
              [
                "Dental",
                view.sutureBifurcation.byPart.dental,
                view.sutureBifurcation.dental,
              ],
              [
                "Physiotherapy",
                view.sutureBifurcation.byPart.physiotherapy,
                view.sutureBifurcation.physiotherapy,
              ],
              [
                "Other",
                view.sutureBifurcation.byPart.other,
                view.sutureBifurcation.other,
              ],
            ]
              .filter(([, lines, total]) => total > 0 && lines?.length > 0)
              .map(([label, lines]) => (
                <DashboardCard
                  key={label}
                  title={`${label} — by service`}
                  noPadding
                >
                  <DataTableSimple
                    columns={[
                      {
                        name: "Service",
                        selector: (row) => row.serviceName,
                        sortable: true,
                        grow: 2,
                      },
                      {
                        name: "Revenue",
                        selector: (row) => row.revenue,
                        format: (row) => formatCurrency(row.revenue),
                        sortable: true,
                        right: true,
                      },
                    ]}
                    data={lines}
                  />
                </DashboardCard>
              ))}
        </div>
      )}

      {view.utilization?.length > 0 && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <DashboardCard title="Service Utilization Summary">
            <BarChartPanel
              data={view.utilization.map((row) => ({
                label: row.service,
                value: row.patients,
              }))}
              layout="vertical"
              categoryWidth={220}
              xLabel="Patients"
              height={Math.max(280, view.utilization.length * 36)}
              dataKeys={[{ key: "value", name: "Patients", color: "#0891b2" }]}
            />
          </DashboardCard>
          <DashboardCard title="Patients by service" noPadding>
            <DataTableSimple
              columns={[
                {
                  name: "Service",
                  selector: (row) => row.service,
                  sortable: true,
                  grow: 2,
                },
                {
                  name: "Total patients",
                  selector: (row) => row.patients,
                  sortable: true,
                  right: true,
                },
              ]}
              data={view.utilization}
            />
          </DashboardCard>
        </div>
      )}
    </div>
  );
}
function CostPanel({ view }) {
  return (
    <div className="space-y-6">
      <KpiRow
        items={[{ label: "Total Cost", value: view.total, format: "currency" }]}
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <DashboardCard title="Cost by Categories">
          <DonutChart data={view.slices} valueFormat="currency" height={360} />
        </DashboardCard>
        <DashboardCard title="Cost Trend">
          <TrendLineChart
            data={view.trend}
            currency
            yLabel="Cost (₹)"
            xLabel="Month"
            height={360}
          />
        </DashboardCard>
      </div>
      {view.salaries && (
        <DashboardCard title="Salaries by Department">
          <BarChartPanel
            data={view.salaries}
            layout="vertical"
            categoryWidth={140}
            valueFormat="currency"
            xLabel="Amount (₹)"
            height={Math.max(320, view.salaries.length * 28)}
            dataKeys={[{ key: "value", name: "Amount", color: "#dc2626" }]}
          />
        </DashboardCard>
      )}
      {view.quarterly && (
        <DashboardCard title="Cost Trend by Quarter and Category">
          <BarChartPanel
            data={view.quarterly}
            dataKeys={series(view.quarterKeys)}
            stacked
            layout="horizontal"
            valueFormat="currency"
            xLabel="Quarter"
            yLabel="Amount (₹)"
            height={360}
          />
        </DashboardCard>
      )}
      {view.fixedVariable && (
        <DashboardCard title="Fixed vs Variable Cost Analysis">
          <BarChartPanel
            data={view.fixedVariable}
            dataKeys={series(view.fixedKeys)}
            stacked
            layout="horizontal"
            valueFormat="currency"
            xLabel="Cost type"
            yLabel="Amount (₹)"
            height={320}
          />
        </DashboardCard>
      )}
    </div>
  );
}
function ThirdPartyPanel({ view }) {
  const columns = [
    {
      name: "Category",
      selector: (row) => row.category,
      sortable: true,
      grow: 2,
    },
    {
      name: "Revenue",
      selector: (row) => row.revenue,
      format: (row) => formatCurrency(row.revenue),
      sortable: true,
      right: true,
    },
    {
      name: "Cost",
      selector: (row) => row.cost,
      format: (row) => formatCurrency(row.cost),
      sortable: true,
      right: true,
    },
    {
      name: "Profit",
      selector: (row) => row.profit,
      format: (row) => formatCurrency(row.profit),
      sortable: true,
      right: true,
    },
    {
      name: "Margin",
      selector: (row) => row.margin,
      format: (row) => formatPercent(row.margin),
      sortable: true,
      right: true,
    },
  ];
  return (
    <div className="space-y-6">
      <KpiRow items={view.kpis} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <DashboardCard title="3rd Party Revenue Trend">
          <TrendLineChart
            data={view.revenueTrend}
            currency
            yLabel="Revenue (₹)"
            xLabel="Month"
          />
        </DashboardCard>
        <DashboardCard title="3rd Party Cost Trend">
          <TrendLineChart
            data={view.costTrend}
            currency
            yLabel="Cost (₹)"
            xLabel="Month"
          />
        </DashboardCard>
      </div>
      <DashboardCard title="Profit Margin by Category" noPadding>
        <DataTableSimple columns={columns} data={view.table} />
      </DashboardCard>
    </div>
  );
}
function ThirdPartyCategoryPanel({ view }) {
  return (
    <div className="space-y-6">
      <DashboardCard title="Revenue Mix by Month and Category">
        <BarChartPanel
          data={view.data}
          dataKeys={series(view.keys)}
          stacked
          normalize
          layout="horizontal"
          valueFormat="currency"
          xLabel="Month"
          yLabel="Share of revenue"
          height={380}
        />
      </DashboardCard>
      <DashboardCard title="3rd Party Revenue by Month and Category">
        <BarChartPanel
          data={view.data}
          dataKeys={series(view.keys)}
          stacked
          layout="horizontal"
          valueFormat="currency"
          xLabel="Month"
          yLabel="Revenue (₹)"
          height={380}
        />
      </DashboardCard>
      <DashboardCard title="Profit Margin by Category">
        <BarChartPanel
          data={view.margins}
          layout="vertical"
          valueFormat="percent"
          xLabel="Profit margin (%)"
          categoryWidth={140}
          height={280}
          dataKeys={[{ key: "value", name: "Profit margin", color: "#059669" }]}
          showShare={false}
        />
      </DashboardCard>
    </div>
  );
}
function PatientsPanel({ view }) {
  return (
    <div className="space-y-6">
      <KpiRow items={view.kpis} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <DashboardCard title="Unique Patients by Gender">
          <PieChartPanel data={view.gender} />
        </DashboardCard>
        <DashboardCard title="Unique Patients by Category">
          <PieChartPanel data={view.category} />
        </DashboardCard>
        <DashboardCard title="Unique Patients by Age Group">
          <PieChartPanel data={view.age} />
        </DashboardCard>
      </div>
      {view.segmentation.rows.length > 0 && (
        <DashboardCard title="Age and Gender-wise Patient Segmentation — APL vs BPL">
          <SegmentationHeatTable
            columns={view.segmentation.columns}
            rows={view.segmentation.rows}
          />
        </DashboardCard>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {view.maleAge.length > 0 && (
          <DashboardCard title="Unique Male Patients by Age Group">
            <BarChartPanel
              data={view.maleAge.map((item) => ({
                label: item.name,
                value: item.value,
              }))}
              layout="vertical"
              xLabel="Patients"
              yLabel="Age group"
              height={260}
              dataKeys={[{ key: "value", name: "Patients", color: "#2563eb" }]}
            />
          </DashboardCard>
        )}
        {view.femaleAge.length > 0 && (
          <DashboardCard title="Unique Female Patients by Age Group">
            <BarChartPanel
              data={view.femaleAge.map((item) => ({
                label: item.name,
                value: item.value,
              }))}
              layout="vertical"
              xLabel="Patients"
              height={260}
              dataKeys={[{ key: "value", name: "Patients", color: "#db2777" }]}
            />
          </DashboardCard>
        )}
      </div>
      {view.newReturningByCategory?.length > 0 && (
        <DashboardCard title="New vs Returning Patients by Category (APL / BPL)">
          <BarChartPanel
            data={view.newReturningByCategory.map((row) => ({
              label: row.category,
              new: row.new,
              returning: row.returning,
            }))}
            layout="horizontal"
            stacked
            xLabel="Category"
            yLabel="Unique patients"
            height={280}
            dataKeys={[
              { key: "new", name: "New", color: "#2563eb" },
              { key: "returning", name: "Returning", color: "#d97706" },
            ]}
          />
        </DashboardCard>
      )}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <DashboardCard title="Patients Geographic Distribution (Top 10 Areas)">
          <BarChartPanel
            data={view.geo.map((row) => ({
              label: row.area,
              value: row.patients,
            }))}
            layout="vertical"
            categoryWidth={180}
            xLabel="Patients"
            height={Math.max(300, view.geo.length * 32)}
            dataKeys={[{ key: "value", name: "Patients", color: "#059669" }]}
          />
        </DashboardCard>
        <DashboardCard title="Area breakdown" noPadding>
          <DataTableSimple
            columns={[
              {
                name: "Area",
                selector: (row) => row.area,
                sortable: true,
                grow: 2,
              },
              {
                name: "Patients",
                selector: (row) => row.patients,
                sortable: true,
                right: true,
              },
            ]}
            data={view.geo}
          />
        </DashboardCard>
      </div>
    </div>
  );
}
function FootfallPanel({ view }) {
  const kpis = Array.isArray(view?.kpis) ? view.kpis : [];

  const filterKPI = kpis.filter(
    (kpi) =>
      kpi &&
      !(String(tenantId) === "1" && kpi.label === "New Patient Registrations"),
  );
  return (
    <div className="space-y-6">
      <KpiRow items={filterKPI} />
      <DashboardCard title="Total Patients Footfall">
        <TrendLineChart
          data={view.totalTrend}
          yLabel="Patients"
          xLabel="Month"
        />
      </DashboardCard>
      <DashboardCard title="Unique Patients Footfall (IN OPD)">
        <TrendLineChart
          data={view.uniqueTrend}
          yLabel="Unique patients"
          xLabel="Month"
        />
      </DashboardCard>
      {view.registrationTrend?.length > 0 && (
        <DashboardCard title="New Patient Registration">
          <TrendLineChart
            data={view.registrationTrend}
            yLabel="Registrations"
            xLabel="Month"
            height={360}
          />
        </DashboardCard>
      )}
    </div>
  );
}
function DiseasePanel({ view }) {
  return (
    <div className="space-y-6">
      <KpiRow items={view.kpis} />
      {view.trendKeys.length > 0 && (
        <DashboardCard title="Disease Trend (Top 5)">
          <TrendLineChart
            data={view.trend}
            series={series(view.trendKeys)}
            yLabel="Patient visits"
            xLabel="Month"
            height={360}
          />
        </DashboardCard>
      )}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <DashboardCard title="Top 10 Diseases">
          <BarChartPanel
            data={view.diseases.map((item) => ({
              label: item.name,
              value: item.visits,
            }))}
            layout="vertical"
            categoryWidth={170}
            xLabel="Patient visits"
            height={Math.max(300, view.diseases.length * 34)}
            dataKeys={[
              { key: "value", name: "Patient visits", color: "#7c3aed" },
            ]}
          />
        </DashboardCard>
        <DashboardCard
          title={view.specialtiesChartTitle ?? "Specialty-wise Patient Visits"}
        >
          <BarChartPanel
            data={view.specialties.map((item) => ({
              label: item.name,
              value: item.value,
            }))}
            layout="vertical"
            categoryWidth={150}
            xLabel="Patient visits"
            height={Math.max(300, view.specialties.length * 34)}
            dataKeys={[
              { key: "value", name: "Patient visits", color: "#0891b2" },
            ]}
          />
        </DashboardCard>
      </div>
      {view.byVillage?.length > 0 && (
        <DashboardCard title="Top diagnoses by village" noPadding>
          <DataTableSimple
            columns={[
              {
                name: "Village",
                selector: (row) => row.village,
                sortable: true,
                grow: 2,
              },
              {
                name: "Diagnosis",
                selector: (row) => row.diagnosis,
                sortable: true,
                grow: 2,
              },
              {
                name: "Cases",
                selector: (row) => row.patients,
                sortable: true,
                right: true,
              },
            ]}
            data={view.byVillage}
          />
        </DashboardCard>
      )}
    </div>
  );
}
function ComplaintsPanel({ view }) {
  const complaintsTitle = view.complaintsChartTitle ?? "Complaints by Patients";
  const ageBucketKeys = view.byAge?.map((row) => row.label) ?? [];
  return (
    <div className="space-y-6">
      <KpiRow items={view.kpis} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <DashboardCard title={complaintsTitle}>
          <BarChartPanel
            data={view.complaints}
            layout="vertical"
            categoryWidth={160}
            xLabel="Patients"
            height={Math.max(260, view.complaints.length * 40)}
            dataKeys={[{ key: "value", name: "Patients", color: "#7c3aed" }]}
          />
        </DashboardCard>
        {view.gender && (
          <DashboardCard title="Gender wise Distribution">
            <PieChartPanel data={view.gender} />
          </DashboardCard>
        )}
      </div>
      <DashboardCard title="Complaints by Age Group">
        <BarChartPanel
          data={view.byAge}
          dataKeys={series(view.names)}
          stacked
          layout="horizontal"
          xLabel="Age group"
          yLabel="Patients"
          height={340}
        />
      </DashboardCard>
      {view.byComplaint?.length > 0 && ageBucketKeys.length > 0 && (
        <DashboardCard title="Age Group by Complaint">
          <BarChartPanel
            data={view.byComplaint}
            dataKeys={series(ageBucketKeys)}
            stacked
            layout="vertical"
            categoryWidth={160}
            xLabel="Patients"
            height={Math.max(300, view.byComplaint.length * 40)}
          />
        </DashboardCard>
      )}
      {view.revenueByComplaint && (
        <DashboardCard title="Revenue by Complaints">
          <BarChartPanel
            data={view.revenueByComplaint}
            layout="vertical"
            categoryWidth={170}
            valueFormat="currency"
            xLabel="Revenue (₹)"
            height={Math.max(260, view.revenueByComplaint.length * 40)}
            dataKeys={[{ key: "value", name: "Revenue", color: "#d97706" }]}
          />
        </DashboardCard>
      )}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <DashboardCard title="Area-wise Health Complaint Distribution">
          <BarChartPanel
            data={view.areas.map((row) => ({
              label: row.area,
              value: row.patients,
            }))}
            layout="vertical"
            categoryWidth={160}
            xLabel="Patients"
            height={Math.max(260, view.areas.length * 36)}
            dataKeys={[{ key: "value", name: "Patients", color: "#059669" }]}
          />
        </DashboardCard>
        <DashboardCard title="Areas" noPadding>
          <DataTableSimple
            columns={[
              {
                name: "Area",
                selector: (row) => row.area,
                sortable: true,
                grow: 2,
              },
              {
                name: "Patients",
                selector: (row) => row.patients,
                sortable: true,
                right: true,
              },
            ]}
            data={view.areas}
          />
        </DashboardCard>
      </div>
    </div>
  );
}

// function FeedbackPanel({ view }) {
//   return (
//     <div className="space-y-6">
//       <KpiRow items={view.kpis} />
//       <DashboardCard title="Feedback by Patients">
//         <PieChartPanel data={view.slices} height={360} />
//       </DashboardCard>
//     </div>
//   );
// }

import {
  MhcuAwarenessPanel,
  MhcuConcernPanel,
  MhcuHomeCarePanel,
  MhcuInventoryPanel,
  MhcuMedicinesPanel,
  MhcuOverviewPanel,
  MhcuRiskPanel,
  MhcuSchemesPanel,
  MhcuTablePanel,
  MhcuVillageScorecardPanel,
} from "./mhcu-panels";
function MhcuOverviewWrap({ view }) {
  return <MhcuOverviewPanel view={view} KpiRow={KpiRow} />;
}
function MhcuRiskWrap({ view }) {
  return <MhcuRiskPanel view={view} KpiRow={KpiRow} />;
}
function MhcuScorecardWrap({ view }) {
  return <MhcuVillageScorecardPanel view={view} />;
}
function MhcuMedicinesWrap({ view }) {
  return <MhcuMedicinesPanel view={view} KpiRow={KpiRow} />;
}
function MhcuInventoryWrap({ view }) {
  return <MhcuInventoryPanel view={view} KpiRow={KpiRow} />;
}
function MhcuHomeCareWrap({ view }) {
  return <MhcuHomeCarePanel view={view} KpiRow={KpiRow} />;
}
function MhcuReferralsWrap({ view }) {
  return <MhcuTablePanel view={view} KpiRow={KpiRow} title="Referrals" />;
}
function MhcuSchemesWrap({ view }) {
  return <MhcuSchemesPanel view={view} KpiRow={KpiRow} />;
}
function MhcuAwarenessWrap({ view }) {
  return <MhcuAwarenessPanel view={view} KpiRow={KpiRow} />;
}
function MhcuConcernWrap({ view }) {
  return <MhcuConcernPanel view={view} KpiRow={KpiRow} />;
}

function FeedbackPanel({ view }) {
  if (view.questions?.length) {
    return (
      <div className="space-y-6">
        <KpiRow items={view.kpis} />
        <p className="text-sm text-muted">
          Each card shows how patients answered one survey question (Yes / No or
          scale).
        </p>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {view.questions.map((block) => (
            <DashboardCard
              key={block.key}
              title={block.question}
              subtitle={`${block.total} responses`}
            >
              <PieChartPanel
                data={block.slices.map((item) => ({
                  name: item.name,
                  value: item.value,
                }))}
                paletteByName={MHCU_FEEDBACK_ANSWER_COLORS}
                height={260}
              />
            </DashboardCard>
          ))}
        </div>
      </div>
    );
  }
}
const PANELS = {
  revenue: RevenuePanel,
  cost: CostPanel,
  "third-party": ThirdPartyPanel,
  "third-party-category": ThirdPartyCategoryPanel,
  patients: PatientsPanel,
  footfall: FootfallPanel,
  disease: DiseasePanel,
  complaints: ComplaintsPanel,
  feedback: FeedbackPanel,
  "mhcu-overview": MhcuOverviewWrap,
  "mhcu-risk": MhcuRiskWrap,
  "mhcu-village-scorecard": MhcuScorecardWrap,
  "mhcu-medicines": MhcuMedicinesWrap,
  "mhcu-inventory": MhcuInventoryWrap,
  "mhcu-home-care": MhcuHomeCareWrap,
  "mhcu-referrals": MhcuReferralsWrap,
  "mhcu-schemes": MhcuSchemesWrap,
  "mhcu-awareness": MhcuAwarenessWrap,
  "mhcu-concern": MhcuConcernWrap,
};

export function DashboardPanel({ view }) {
  if (!view || view.empty) {
    return <ChartEmpty message="No records for the selected filters." />;
  }
  const Panel = PANELS[view.panel];
  if (!Panel) return <ChartEmpty message="This tab is not available." />;
  return <Panel view={view} />;
}
