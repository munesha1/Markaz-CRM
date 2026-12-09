
import { NavLink } from "react-router";
import { getUserRole, removeToken } from "../utils/api";

const TENANT_CRM_ROLES = ["Admin", "Manager", "Employee"];
const ALL_AUTHENTICATED_ROLES = ["Super Admin", "Admin", "Manager", "Employee"];

function Sidebar() {
  const userRole = getUserRole();

  const menuItems = [
    { name: "Dashboard", path: "/dashboard", icon: "▦", allowedRoles: ALL_AUTHENTICATED_ROLES },
    { name: "Companies", path: "/companies", icon: "🏢", allowedRoles: ["Super Admin"] },
    { name: "Employees", path: "/employees", icon: "👥", allowedRoles: TENANT_CRM_ROLES },
    { name: "Customers", path: "/customers", icon: "🤝", allowedRoles: TENANT_CRM_ROLES },
    { name: "Products", path: "/products", icon: "📦", allowedRoles: TENANT_CRM_ROLES },
    { name: "Orders", path: "/orders", icon: "🛒", allowedRoles: TENANT_CRM_ROLES },
    { name: "Invoices", path: "/invoices", icon: "📄", allowedRoles: TENANT_CRM_ROLES },
    { name: "Calendar", path: "/calendar", icon: "📅", allowedRoles: TENANT_CRM_ROLES },
    { name: "Tasks", path: "/tasks", icon: "✓", allowedRoles: TENANT_CRM_ROLES },
    { name: "Files", path: "/files", icon: "📁", allowedRoles: TENANT_CRM_ROLES },
  ];

  const visibleMenuItems = menuItems.filter(
    (item) => userRole && item.allowedRoles.includes(userRole)
  );

  return (
    <aside className="fixed left-0 top-0 flex h-screen w-64 flex-col bg-slate-900 px-5 py-6 text-white">
      <div className="mb-10 shrink-0 border-b border-slate-700 pb-6">
        <h2 className="text-2xl font-bold tracking-wide">
          CRM <span className="text-blue-400">SaaS</span>
        </h2>
        <p className="mt-2 text-xs text-slate-400">
          Customer Management
        </p>
      </div>

      <p className="mb-3 shrink-0 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
        Main Menu
      </p>

      <nav className="flex-1 min-h-0 overflow-y-auto space-y-2">
        {visibleMenuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                isActive
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-900/30"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`
            }
          >
            <span className="w-6 text-center text-lg">{item.icon}</span>
            {item.name}
          </NavLink>
        ))}
      </nav>

      <button
        onClick={() => {
          removeToken();
          window.location.href = "/login";
        }}
        className="mt-6 shrink-0 rounded-xl border border-slate-700 px-4 py-3 text-left text-sm font-medium text-slate-300 transition hover:bg-red-500 hover:text-white"
      >
        ↪ Logout
      </button>
    </aside>
  );
}

export default Sidebar;
