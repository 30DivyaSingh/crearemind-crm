import Link from "next/link";
import Button from "@/components/ui/Button";

const links = [
  { name: "Dashboard", href: "/" },
  { name: "Leads", href: "/leads" },
  { name: "Companies", href: "/companies" },
  { name: "Contacts", href: "/contacts" },
  { name: "Deals", href: "/deals" },
  { name: "Tasks", href: "/tasks" },
  { name: "Reports", href: "/reports" },
];

type SidebarProps = {
  userName: string;
  role: string;
  onLogout: () => void;
};

export default function Sidebar({ userName, role, onLogout }: SidebarProps) {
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
      <div className="mt-4 border-t border-slate-700 pt-4">
        <p className="text-sm font-semibold">{userName}</p>
        <p className="mb-3 text-xs opacity-70">{role.replace("_", " ")}</p>
        <Button onClick={onLogout}>Logout</Button>
      </div>
    </aside>
  );
}