import { useState } from "react";
import { Link } from "react-router";

const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "Features", href: "#features" },
  { label: "Pricing", href: "#pricing" },
  { label: "Contact", href: "#contact" },
];

const PREVIEW_TABS = {
  overview: {
    label: "Overview",
    metrics: [
      { title: "Customers", value: "1,284", delta: "+14.2%" },
      { title: "Active Orders", value: "342", delta: "+9.8%" },
      { title: "Invoices Paid", value: "$84,920", delta: "+18.4%" },
      { title: "Open Tasks", value: "27", delta: "94% on time" },
    ],
    rows: [
      { id: "INV-2048", client: "Al-Noor Trading Co.", amount: "$4,850", status: "Paid" },
      { id: "ORD-1934", client: "Crescent Logistics", amount: "$2,390", status: "Processing" },
      { id: "INV-2047", client: "Horizon Retail Group", amount: "$6,120", status: "Paid" },
    ],
  },
  orders: {
    label: "Orders & Invoices",
    metrics: [
      { title: "Monthly Orders", value: "418", delta: "+12.1%" },
      { title: "Avg. Order Value", value: "$1,420", delta: "+5.4%" },
      { title: "Pending Billing", value: "$11,240", delta: "8 due soon" },
      { title: "Fulfillment Rate", value: "98.2%", delta: "+1.3%" },
    ],
    rows: [
      { id: "ORD-1939", client: "Atlas Supplies Ltd.", amount: "$3,210", status: "Completed" },
      { id: "INV-2051", client: "Metro Distributors", amount: "$5,640", status: "Pending" },
      { id: "ORD-1937", client: "Pioneer Ventures", amount: "$1,890", status: "Paid" },
    ],
  },
  team: {
    label: "Team & Tasks",
    metrics: [
      { title: "Active Employees", value: "46", delta: "4 departments" },
      { title: "Assigned Tasks", value: "112", delta: "85 completed" },
      { title: "Calendar Events", value: "19", delta: "This week" },
      { title: "Role Security", value: "100%", delta: "Tenant isolated" },
    ],
    rows: [
      { id: "TSK-408", client: "Q4 Enterprise Onboarding", amount: "High Priority", status: "In Progress" },
      { id: "TSK-407", client: "Invoice Reconciliation", amount: "Finance Team", status: "Paid" },
      { id: "TSK-406", client: "Catalog Price Update", amount: "Operations", status: "Completed" },
    ],
  },
};

const FEATURES = [
  {
    title: "Employees",
    description:
      "Organize teams with role-based permissions for Admins, Managers, and Employees, complete with instant access revocation.",
    badge: "Team & RBAC",
    iconPath:
      "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z",
  },
  {
    title: "Customers",
    description:
      "Maintain a unified client directory with assigned account owners, contact history, and tenant-isolated data security.",
    badge: "CRM Directory",
    iconPath:
      "M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z",
  },
  {
    title: "Products",
    description:
      "Manage your product and service catalog with structured pricing, types, and clean SKU organization across orders.",
    badge: "Catalog Control",
    iconPath:
      "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
  },
  {
    title: "Orders",
    description:
      "Track every customer order from creation to completion with multi-line items, automated totals, and live status updates.",
    badge: "Order Pipeline",
    iconPath:
      "M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z",
  },
  {
    title: "Invoices",
    description:
      "Generate accurate billing records linked directly to customer orders with due dates, invoice numbers, and payment statuses.",
    badge: "Billing Sync",
    iconPath:
      "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  },
  {
    title: "Analytics",
    description:
      "Monitor real-time company KPIs, customer activity, order volume, and revenue performance from one executive view.",
    badge: "Live Insights",
    iconPath:
      "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
  },
];

const PRICING_PLANS = [
  {
    name: "Starter",
    description: "Essential CRM tools for growing small teams.",
    monthlyPrice: 29,
    annualPrice: 23,
    popular: false,
    cta: "Start with Starter",
    highlights: [
      "Up to 10 team members",
      "Customers, Products & Tasks",
      "Order & Invoice tracking",
      "Role-based access control",
      "Standard email support",
    ],
  },
  {
    name: "Growth",
    description: "Full operational suite for scaling businesses.",
    monthlyPrice: 79,
    annualPrice: 63,
    popular: true,
    cta: "Register Your Company",
    highlights: [
      "Up to 50 team members",
      "All CRM & Billing modules",
      "Calendar scheduling & analytics",
      "Private S3 document storage",
      "Priority onboarding support",
    ],
  },
  {
    name: "Enterprise",
    description: "Dedicated governance for multi-department orgs.",
    monthlyPrice: 199,
    annualPrice: 159,
    popular: false,
    cta: "Contact Sales",
    highlights: [
      "Unlimited team members",
      "Isolated tenant architecture",
      "Audit-ready JWT session security",
      "Custom onboarding & SLA",
      "Dedicated account manager",
    ],
  },
];

function MarkazLogo({ lightText = false }) {
  return (
    <a href="#home" className="flex items-center gap-2.5 focus:outline-none">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#17365D] to-[#7256C7] shadow-sm">
        <svg
          className="h-5 w-5 text-white"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 18V6l8 6 8-6v12" />
          <path d="M4 18h16" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`text-lg font-extrabold tracking-tight ${
            lightText ? "text-white" : "text-[#17365D]"
          }`}
        >
          MARKAZ
        </span>
        <span
          className={`text-[10px] font-medium tracking-wider uppercase ${
            lightText ? "text-slate-300" : "text-[#7256C7]"
          }`}
        >
          Business OS
        </span>
      </span>
    </a>
  );
}

function StatusPill({ status }) {
  const styles =
    status === "Paid" || status === "Completed"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : status === "Processing" || status === "In Progress"
        ? "bg-[#7256C7]/10 text-[#7256C7] border-[#7256C7]/20"
        : "bg-amber-50 text-amber-700 border-amber-200";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${styles}`}
    >
      {status}
    </span>
  );
}

function Landing() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [annualBilling, setAnnualBilling] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState("Growth");
  const [contactForm, setContactForm] = useState({
    companyName: "",
    email: "",
    teamSize: "11-50",
    message: "",
  });
  const [contactError, setContactError] = useState("");
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const currentPreview = PREVIEW_TABS[activeTab];

  const handlePlanSelect = (planName) => {
    setSelectedPlan(planName);
    setContactSubmitted(false);
    const section = document.getElementById("contact");
    if (section) {
      section.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    setContactError("");

    const company = contactForm.companyName.trim();
    const email = contactForm.email.trim();
    if (!company) {
      setContactError("Please enter your company name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setContactError("Please enter a valid work email address.");
      return;
    }

    setContactSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-white text-slate-800 antialiased">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <MarkazLogo />

          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-8 md:flex"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-slate-600 transition-colors hover:text-[#17365D]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              to="/login"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-[#17365D] transition-colors hover:bg-[#F5F7FB]"
            >
              Login
            </Link>
            <a
              href="#contact"
              onClick={() => setSelectedPlan("Growth")}
              className="rounded-xl bg-[#7256C7] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#7256C7]/25 transition-all hover:-translate-y-0.5 hover:bg-[#6045b5]"
            >
              Register Your Company
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-[#17365D] transition hover:bg-[#F5F7FB] md:hidden"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              {mobileMenuOpen ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col space-y-2">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-[#F5F7FB] hover:text-[#17365D]"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl border border-[#17365D]/20 px-4 py-2.5 text-center text-sm font-semibold text-[#17365D] hover:bg-[#F5F7FB]"
                >
                  Login
                </Link>
                <a
                  href="#contact"
                  onClick={() => {
                    setSelectedPlan("Growth");
                    setMobileMenuOpen(false);
                  }}
                  className="rounded-xl bg-[#7256C7] px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-[#6045b5]"
                >
                  Register Your Company
                </a>
              </div>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* Hero Section */}
        <section
          id="home"
          className="relative overflow-hidden bg-gradient-to-b from-[#F5F7FB] via-white to-white pt-14 pb-20 sm:pt-20 sm:pb-24"
        >
          {/* Ambient Decorative Glows */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#7256C7]/15 via-[#17365D]/10 to-[#7256C7]/15 blur-3xl"
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl text-center animate-fade-up">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#7256C7]/25 bg-white px-4 py-1.5 text-xs font-semibold text-[#7256C7] shadow-sm">
                <span className="h-2 w-2 rounded-full bg-[#7256C7]" />
                MARKAZ – Your Business. One Place.
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-[#17365D] sm:text-5xl lg:text-6xl">
                Run Your Entire Business{" "}
                <span className="bg-gradient-to-r from-[#17365D] via-[#7256C7] to-[#7256C7] bg-clip-text text-transparent">
                  From One Unified CRM
                </span>
              </h1>

              <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Manage employees, customers, products, orders, invoices, and
                real-time analytics in one fast, tenant-isolated platform built
                for modern teams.
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
                <a
                  href="#pricing"
                  className="w-full rounded-xl bg-[#17365D] px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#17365D]/20 transition-all hover:-translate-y-0.5 hover:bg-[#112947] sm:w-auto"
                >
                  Get Started
                </a>
                <Link
                  to="/login"
                  className="w-full rounded-xl border border-slate-300 bg-white px-7 py-3.5 text-sm font-semibold text-[#17365D] shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#7256C7] hover:text-[#7256C7] sm:w-auto"
                >
                  Login to Workspace
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Multi-Tenant Isolation
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#7256C7]" />
                  Role-Based Access Control
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#17365D]" />
                  Real-Time CRM Analytics
                </span>
              </div>
            </div>

            {/* Attractive CRM Dashboard Preview */}
            <div className="mx-auto mt-14 max-w-6xl animate-fade-up-delay">
              <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-2xl shadow-[#17365D]/12">
                {/* Mock Browser Chrome */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#F5F7FB] px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full bg-rose-400" />
                    <span className="h-3 w-3 rounded-full bg-amber-400" />
                    <span className="h-3 w-3 rounded-full bg-emerald-400" />
                    <span className="ml-3 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-500">
                      app.markaz.crm / dashboard
                    </span>
                  </div>

                  {/* Interactive Preview Snapshot Tabs */}
                  <div className="flex items-center gap-1 rounded-xl bg-white p-1 shadow-xs border border-slate-200">
                    {Object.entries(PREVIEW_TABS).map(([key, tab]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActiveTab(key)}
                        className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                          activeTab === key
                            ? "bg-[#7256C7] text-white shadow-xs"
                            : "text-slate-600 hover:text-[#17365D]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* App Shell Preview */}
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  {/* Mini Sidebar */}
                  <aside className="hidden bg-[#17365D] p-5 text-white lg:col-span-3 lg:flex lg:flex-col lg:justify-between">
                    <div>
                      <div className="mb-6 flex items-center gap-2.5 border-b border-white/10 pb-4">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#7256C7] text-xs font-bold">
                          M
                        </span>
                        <div>
                          <p className="text-sm font-bold leading-tight">
                            MARKAZ CRM
                          </p>
                          <p className="text-[11px] text-slate-300">
                            Company Workspace
                          </p>
                        </div>
                      </div>
                      <ul className="space-y-1.5 text-xs font-medium">
                        {[
                          { name: "Dashboard", active: true },
                          { name: "Employees", active: false },
                          { name: "Customers", active: false },
                          { name: "Products", active: false },
                          { name: "Orders", active: false },
                          { name: "Invoices", active: false },
                          { name: "Analytics", active: false },
                        ].map((item) => (
                          <li
                            key={item.name}
                            className={`flex items-center justify-between rounded-lg px-3 py-2 ${
                              item.active
                                ? "bg-[#7256C7] text-white shadow-sm"
                                : "text-slate-300"
                            }`}
                          >
                            <span>{item.name}</span>
                            {item.active && (
                              <span className="h-1.5 w-1.5 rounded-full bg-white" />
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-8 rounded-xl bg-white/10 p-3.5">
                      <p className="text-[11px] font-semibold text-white">
                        Tenant Isolation Active
                      </p>
                      <p className="mt-1 text-[11px] text-slate-300">
                        JWT + HS256 &amp; Private S3 Vault
                      </p>
                    </div>
                  </aside>

                  {/* Main Preview Canvas */}
                  <div className="bg-[#F5F7FB]/70 p-5 sm:p-7 lg:col-span-9">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-bold text-[#17365D]">
                          Executive Workspace — {currentPreview.label}
                        </h2>
                        <p className="text-xs text-slate-500">
                          Real-time company metrics synced across departments
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Live Preview
                      </span>
                    </div>

                    {/* KPI Cards */}
                    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                      {currentPreview.metrics.map((metric) => (
                        <div
                          key={metric.title}
                          className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
                        >
                          <p className="text-xs font-medium text-slate-500">
                            {metric.title}
                          </p>
                          <p className="mt-2 text-xl font-extrabold text-[#17365D] sm:text-2xl">
                            {metric.value}
                          </p>
                          <p className="mt-1.5 text-[11px] font-semibold text-[#7256C7]">
                            {metric.delta}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Chart + Recent Records */}
                    <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12">
                      {/* Revenue & Orders Bar Chart */}
                      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs md:col-span-6">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-[#17365D]">
                            Monthly Order Volume
                          </p>
                          <span className="text-[11px] font-semibold text-[#7256C7]">
                            +24.6% QoQ
                          </span>
                        </div>
                        <div className="mt-4 flex h-32 items-end justify-between gap-2 pt-2">
                          {[
                            { month: "Jul", h: "h-12", accent: false },
                            { month: "Aug", h: "h-16", accent: false },
                            { month: "Sep", h: "h-20", accent: false },
                            { month: "Oct", h: "h-18", accent: false },
                            { month: "Nov", h: "h-24", accent: true },
                            { month: "Dec", h: "h-28", accent: true },
                          ].map((bar) => (
                            <div
                              key={bar.month}
                              className="flex flex-1 flex-col items-center gap-1.5"
                            >
                              <div className="flex h-28 w-full items-end rounded-lg bg-[#F5F7FB] p-1">
                                <div
                                  className={`w-full rounded-md transition-all ${bar.h} ${
                                    bar.accent
                                      ? "bg-gradient-to-t from-[#17365D] to-[#7256C7]"
                                      : "bg-[#17365D]/30"
                                  }`}
                                />
                              </div>
                              <span className="text-[10px] font-medium text-slate-500">
                                {bar.month}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Recent Activity Table */}
                      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs md:col-span-6">
                        <div className="mb-3 flex items-center justify-between">
                          <p className="text-xs font-bold text-[#17365D]">
                            Recent Activity
                          </p>
                          <span className="text-[11px] text-slate-400">
                            Updated just now
                          </span>
                        </div>
                        <div className="space-y-2.5">
                          {currentPreview.rows.map((row) => (
                            <div
                              key={row.id}
                              className="flex items-center justify-between rounded-xl bg-[#F5F7FB] px-3 py-2.5"
                            >
                              <div className="min-w-0 pr-2">
                                <p className="truncate text-xs font-semibold text-[#17365D]">
                                  {row.client}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {row.id} · {row.amount}
                                </p>
                              </div>
                              <StatusPill status={row.status} />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="bg-[#F5F7FB] py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-[#7256C7]">
                Core Platform Modules
              </span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#17365D] sm:text-4xl">
                Everything Your Team Needs to Scale
              </h2>
              <p className="mt-4 text-base text-slate-600">
                Six tightly integrated modules engineered to replace scattered
                spreadsheets and disconnected tools.
              </p>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className="group rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-[#7256C7]/40 hover:shadow-xl hover:shadow-[#17365D]/8"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#17365D] text-white transition-colors group-hover:bg-[#7256C7]">
                      <svg
                        className="h-6 w-6"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d={feature.iconPath}
                        />
                      </svg>
                    </span>
                    <span className="rounded-full bg-[#F5F7FB] px-3 py-1 text-[11px] font-semibold text-[#7256C7]">
                      {feature.badge}
                    </span>
                  </div>

                  <h3 className="mt-6 text-xl font-bold text-[#17365D]">
                    {feature.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-[#7256C7]">
                Transparent Pricing
              </span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#17365D] sm:text-4xl">
                Simple Plans Built for Every Stage
              </h2>
              <p className="mt-4 text-base text-slate-600">
                Start with a dedicated company workspace and scale seamlessly as
                your team grows.
              </p>

              {/* Billing Toggle */}
              <div className="mt-8 inline-flex items-center gap-3 rounded-2xl border border-slate-200 bg-[#F5F7FB] p-1.5">
                <button
                  type="button"
                  onClick={() => setAnnualBilling(false)}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    !annualBilling
                      ? "bg-white text-[#17365D] shadow-xs"
                      : "text-slate-600 hover:text-[#17365D]"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setAnnualBilling(true)}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    annualBilling
                      ? "bg-[#17365D] text-white shadow-xs"
                      : "text-slate-600 hover:text-[#17365D]"
                  }`}
                >
                  <span>Annual</span>
                  <span className="rounded-full bg-[#7256C7] px-2 py-0.5 text-[10px] font-bold text-white">
                    Save 20%
                  </span>
                </button>
              </div>
            </div>

            <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-3">
              {PRICING_PLANS.map((plan) => {
                const price = annualBilling
                  ? plan.annualPrice
                  : plan.monthlyPrice;

                return (
                  <div
                    key={plan.name}
                    className={`relative flex flex-col justify-between rounded-3xl p-8 transition-all duration-200 ${
                      plan.popular
                        ? "border-2 border-[#7256C7] bg-[#17365D] text-white shadow-2xl shadow-[#17365D]/20 lg:-translate-y-2"
                        : "border border-slate-200 bg-white text-slate-800 shadow-sm hover:-translate-y-1 hover:shadow-lg"
                    }`}
                  >
                    <div>
                      {plan.popular && (
                        <span className="absolute -top-3.5 left-8 rounded-full bg-[#7256C7] px-3.5 py-1 text-xs font-bold text-white shadow-md">
                          Most Popular
                        </span>
                      )}

                      <h3
                        className={`text-xl font-bold ${
                          plan.popular ? "text-white" : "text-[#17365D]"
                        }`}
                      >
                        {plan.name}
                      </h3>
                      <p
                        className={`mt-2 text-sm ${
                          plan.popular ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {plan.description}
                      </p>

                      <div className="mt-6 flex items-baseline gap-1.5">
                        <span
                          className={`text-4xl font-extrabold ${
                            plan.popular ? "text-white" : "text-[#17365D]"
                          }`}
                        >
                          ${price}
                        </span>
                        <span
                          className={`text-sm ${
                            plan.popular ? "text-slate-300" : "text-slate-500"
                          }`}
                        >
                          / month
                        </span>
                      </div>

                      <ul className="mt-7 space-y-3.5 text-sm">
                        {plan.highlights.map((item) => (
                          <li key={item} className="flex items-start gap-2.5">
                            <svg
                              className={`mt-0.5 h-4 w-4 shrink-0 ${
                                plan.popular
                                  ? "text-[#a996e8]"
                                  : "text-[#7256C7]"
                              }`}
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              aria-hidden="true"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                            <span
                              className={
                                plan.popular
                                  ? "text-slate-100"
                                  : "text-slate-600"
                              }
                            >
                              {item}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePlanSelect(plan.name)}
                      className={`mt-8 w-full rounded-xl px-5 py-3 text-sm font-semibold transition-all ${
                        plan.popular
                          ? "bg-[#7256C7] text-white shadow-md shadow-[#7256C7]/30 hover:bg-[#8268d4]"
                          : "bg-[#F5F7FB] text-[#17365D] hover:bg-[#17365D] hover:text-white"
                      }`}
                    >
                      {plan.cta}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Contact & Register Company Section */}
        <section id="contact" className="bg-[#F5F7FB] py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5">
                <span className="text-xs font-bold uppercase tracking-widest text-[#7256C7]">
                  Company Onboarding
                </span>
                <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#17365D] sm:text-4xl">
                  Register Your Company with MARKAZ
                </h2>
                <p className="mt-4 text-base leading-relaxed text-slate-600">
                  Request a dedicated multi-tenant workspace for your
                  organization. Our platform team provisions your company
                  environment and primary Admin account securely.
                </p>

                <div className="mt-8 space-y-4">
                  {[
                    {
                      label: "Sales & Onboarding",
                      value: "onboarding@markazcrm.com",
                    },
                    {
                      label: "Support Hours",
                      value: "Monday – Friday, 9:00 AM – 6:00 PM",
                    },
                    {
                      label: "Existing Member?",
                      value: "Sign in directly to your company workspace",
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#7256C7]">
                        {item.label}
                      </p>
                      <p className="mt-1 text-sm font-medium text-[#17365D]">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="rounded-3xl border border-slate-200/90 bg-white p-7 shadow-xl shadow-[#17365D]/6 sm:p-9">
                  {contactSubmitted ? (
                    <div className="py-8 text-center">
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                        <svg
                          className="h-7 w-7"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="2.2"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      </div>
                      <h3 className="mt-5 text-xl font-bold text-[#17365D]">
                        Onboarding Request Received
                      </h3>
                      <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                        Thank you for registering{" "}
                        <span className="font-semibold text-[#17365D]">
                          {contactForm.companyName}
                        </span>{" "}
                        interest for the{" "}
                        <span className="font-semibold text-[#7256C7]">
                          {selectedPlan}
                        </span>{" "}
                        plan. Our team will reach out to{" "}
                        <span className="font-semibold">{contactForm.email}</span>.
                      </p>
                      <div className="mt-6 flex flex-wrap justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setContactSubmitted(false);
                            setContactForm({
                              companyName: "",
                              email: "",
                              teamSize: "11-50",
                              message: "",
                            });
                          }}
                          className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-[#17365D] hover:bg-[#F5F7FB]"
                        >
                          Submit Another Request
                        </button>
                        <Link
                          to="/login"
                          className="rounded-xl bg-[#7256C7] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6045b5]"
                        >
                          Go to Login
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} className="space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-lg font-bold text-[#17365D]">
                          Request Workspace Setup
                        </h3>
                        <span className="rounded-full bg-[#7256C7]/10 px-3 py-1 text-xs font-semibold text-[#7256C7]">
                          Plan: {selectedPlan}
                        </span>
                      </div>

                      {contactError && (
                        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                          {contactError}
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="companyName"
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Company Name
                          </label>
                          <input
                            id="companyName"
                            type="text"
                            value={contactForm.companyName}
                            onChange={(e) =>
                              setContactForm((prev) => ({
                                ...prev,
                                companyName: e.target.value,
                              }))
                            }
                            placeholder="Acme Enterprises"
                            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F5F7FB]/60 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-[#7256C7] focus:bg-white"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="workEmail"
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Work Email
                          </label>
                          <input
                            id="workEmail"
                            type="email"
                            value={contactForm.email}
                            onChange={(e) =>
                              setContactForm((prev) => ({
                                ...prev,
                                email: e.target.value,
                              }))
                            }
                            placeholder="admin@company.com"
                            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F5F7FB]/60 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-[#7256C7] focus:bg-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="teamSize"
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Team Size
                          </label>
                          <select
                            id="teamSize"
                            value={contactForm.teamSize}
                            onChange={(e) =>
                              setContactForm((prev) => ({
                                ...prev,
                                teamSize: e.target.value,
                              }))
                            }
                            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F5F7FB]/60 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-[#7256C7] focus:bg-white"
                          >
                            <option value="1-10">1 – 10 employees</option>
                            <option value="11-50">11 – 50 employees</option>
                            <option value="51-200">51 – 200 employees</option>
                            <option value="200+">200+ employees</option>
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="planSelect"
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Selected Plan
                          </label>
                          <select
                            id="planSelect"
                            value={selectedPlan}
                            onChange={(e) => setSelectedPlan(e.target.value)}
                            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F5F7FB]/60 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-[#7256C7] focus:bg-white"
                          >
                            {PRICING_PLANS.map((p) => (
                              <option key={p.name} value={p.name}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="message"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Notes (Optional)
                        </label>
                        <textarea
                          id="message"
                          rows={3}
                          value={contactForm.message}
                          onChange={(e) =>
                            setContactForm((prev) => ({
                              ...prev,
                              message: e.target.value,
                            }))
                          }
                          placeholder="Tell us about your CRM workflow and onboarding timeline..."
                          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F5F7FB]/60 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-[#7256C7] focus:bg-white"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full rounded-xl bg-[#7256C7] px-6 py-3 text-sm font-semibold text-white shadow-md shadow-[#7256C7]/25 transition-all hover:-translate-y-0.5 hover:bg-[#6045b5]"
                      >
                        Register Your Company
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#17365D] text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
            <div className="md:col-span-1">
              <MarkazLogo lightText />
              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                MARKAZ – Your Business. One Place. Multi-tenant CRM built for
                speed, clarity, and enterprise security.
              </p>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                Navigation
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="transition-colors hover:text-white"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
                <li>
                  <Link
                    to="/login"
                    className="transition-colors hover:text-white"
                  >
                    Login
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                Modules
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                {FEATURES.map((f) => (
                  <li key={f.title}>
                    <a
                      href="#features"
                      className="transition-colors hover:text-white"
                    >
                      {f.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                Contact
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>onboarding@markazcrm.com</li>
                <li>support@markazcrm.com</li>
                <li>Mon – Fri · 9:00 AM – 6:00 PM</li>
                <li className="pt-2">
                  <Link
                    to="/login"
                    className="inline-flex items-center rounded-xl bg-[#7256C7] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#8268d4]"
                  >
                    Workspace Login →
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
            <p>© {new Date().getFullYear()} MARKAZ. All rights reserved.</p>
            <p>MARKAZ – Your Business. One Place.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Landing;
