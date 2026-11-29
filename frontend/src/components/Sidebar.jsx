import { NavLink } from "react-router";

function Sidebar() {
  const menuItems = [
    { name: "Dashboard", path: "/dashboard" },
    { name: "Companies", path: "/companies" },
    { name: "Employees", path: "/employees" },
    { name: "Customers", path: "/customers" },
    { name: "Products", path: "/products" },
    { name: "Orders", path: "/orders" },
    { name: "Invoices", path: "/invoices" },
    { name: "Calendar", path: "/calendar" },
    { name: "Tasks", path: "/tasks" },
  ];

  return (
    <aside>
      <h2>CRM SaaS</h2>

      <nav>
        {menuItems.map((item) => (
          <NavLink key={item.path} to={item.path}>
            {item.name}
          </NavLink>
        ))}
      </nav>

      <button
        onClick={() => {
          localStorage.removeItem("token");
          window.location.href = "/login";
        }}
      >
        Logout
      </button>
    </aside>
  );
}

export default Sidebar;