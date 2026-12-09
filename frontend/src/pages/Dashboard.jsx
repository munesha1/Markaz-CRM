
import { useEffect, useState } from "react";
import { apiRequest, getUserRole } from "../utils/api";

const TENANT_QUICK_OVERVIEW_ITEMS = [
  ["Companies", "Manage business companies", "🏢"],
  ["Employees", "Manage team members", "👥"],
  ["Customers", "Manage customer records", "🤝"],
  ["Products", "Manage product catalog", "📦"],
  ["Orders", "Track customer orders", "🛒"],
  ["Invoices", "Manage billing records", "📄"],
  ["Calendar", "View scheduled events", "📅"],
  ["Tasks", "Track work and tasks", "✅"],
];

const PLATFORM_QUICK_OVERVIEW_ITEMS = [
  ["Companies", "Manage business companies", "🏢"],
];

function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const userRole = getUserRole();
  const isSuperAdmin = userRole === "Super Admin";

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const data = await apiRequest("/dashboard");
        setSummary(data.summary);
      } catch (err) {
        setError(err.message || "Unable to connect to server");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const stats = isSuperAdmin
    ? [{ title: "Total Companies", value: summary?.companies, icon: "🏢" }]
    : [
        { title: "Total Companies", value: summary?.companies, icon: "🏢" },
        { title: "Total Employees", value: summary?.employees, icon: "👥" },
        { title: "Total Customers", value: summary?.customers, icon: "🤝" },
        { title: "Total Products", value: summary?.products, icon: "📦" },
        { title: "Total Orders", value: summary?.orders, icon: "🛒" },
        { title: "Total Invoices", value: summary?.invoices, icon: "📄" },
        { title: "Calendar Events", value: summary?.calendarEvents, icon: "📅" },
        { title: "Total Tasks", value: summary?.tasks, icon: "✅" },
      ];

  const quickOverviewItems = isSuperAdmin
    ? PLATFORM_QUICK_OVERVIEW_ITEMS
    : TENANT_QUICK_OVERVIEW_ITEMS;

  return (
    <>
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">
            Dashboard
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {isSuperAdmin
              ? "Welcome back! Here is your platform overview."
              : "Welcome back! Here is your CRM overview."}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
          CRM SaaS Platform
        </div>
      </header>

      {loading && (
        <div className="rounded-xl bg-white p-8 text-center text-slate-500 shadow-sm">
          Loading dashboard data...
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {summary && !loading && (
        <>
          <section className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-500">
                    {item.title}
                  </p>
                  <span className="rounded-xl bg-slate-100 p-3 text-xl">
                    {item.icon}
                  </span>
                </div>

                <h2 className="mt-4 text-3xl font-bold text-slate-800">
                  {item.value}
                </h2>

                <p className="mt-2 text-xs text-slate-400">
                  Current database records
                </p>
              </div>
            ))}
          </section>

          <section
            className={
              isSuperAdmin
                ? "grid grid-cols-1 gap-6"
                : "grid grid-cols-1 gap-6 xl:grid-cols-2"
            }
          >
            {!isSuperAdmin && (
              <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-800">
                  Recent Activity
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Activity feed
                </p>

                <div className="mt-6 space-y-5">
                  {summary.recentCustomers?.length > 0 ? (
                    summary.recentCustomers.map((customer) => (
                      <div
                        key={customer.id}
                        className="flex items-start gap-4 border-b border-slate-100 pb-5"
                      >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xl">
                          👤
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-semibold text-slate-800">
                            New customer added
                          </h3>

                          <p className="mt-1 text-sm text-slate-600">
                            {customer.first_name} {customer.last_name}
                          </p>

                          <p className="mt-1 break-all text-xs text-slate-500">
                            {customer.email}
                          </p>

                          <p className="mt-2 text-xs text-slate-400">
                            {new Date(customer.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                      No recent customer activity found.
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-800">
                Quick Overview
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {isSuperAdmin ? "Your platform workspace" : "Your CRM workspace"}
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {quickOverviewItems.map(([title, description, icon]) => (
                  <div
                    key={title}
                    className="flex items-center gap-3 rounded-xl bg-slate-50 p-4"
                  >
                    <span className="text-2xl">{icon}</span>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-800">
                        {title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </>
  );
}

export default Dashboard;
