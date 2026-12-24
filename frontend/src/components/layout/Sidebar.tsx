import Link from "next/link";

const links = [
  { name: "Dashboard", href: "/" },
  { name: "Leads", href: "/leads" },
  { name: "Deals", href: "/deals" },
  { name: "Tasks", href: "/tasks" },
  { name: "Reports", href: "/reports" },
];

export default function Sidebar() {
  return (
    <aside className="w-full bg-slate-900 p-4 text-white md:w-56">
      <h2 className="mb-4 text-xl font-bold">CREAREMIND</h2>
      <nav className="flex flex-wrap gap-2 md:flex-col">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="rounded p-2 hover:bg-slate-700">
            {link.name}
          </Link>
        ))}
      </nav>
    </aside>
  );
}