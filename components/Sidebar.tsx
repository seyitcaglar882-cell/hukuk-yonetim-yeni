"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/lib/actions";
import { roleLabels } from "@/lib/labels";

const navItems = [
  { href: "/", label: "Dashboard", icon: "▦" },
  { href: "/dosyalar", label: "Dosyalar", icon: "🗂" },
  { href: "/muvekkiller", label: "Müvekkiller", icon: "👥" },
  { href: "/takvim", label: "Takvim", icon: "📅" },
  { href: "/gorevler", label: "Görevler", icon: "☑" },
  { href: "/belgeler", label: "Belgeler", icon: "📄" },
  { href: "/bildirimler", label: "Bildirimler", icon: "🔔" },
  { href: "/raporlar", label: "Raporlar", icon: "📊", adminOnly: true },
  { href: "/kullanicilar", label: "Kullanıcılar", icon: "⚙" , adminOnly: true },
  { href: "/aktivite", label: "Aktivite Kaydı", icon: "🕘", adminOnly: true },
];

export default function Sidebar({
  user,
  notificationCount = 0,
}: {
  user: { name: string; role: string };
  notificationCount?: number;
}) {
  const pathname = usePathname();

  return (
    <aside className="w-64 shrink-0 bg-navy-900 text-white flex flex-col min-h-screen sticky top-0 max-h-screen">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-navy-800">
        <div className="w-10 h-10 rounded-xl bg-navy-700 flex items-center justify-center text-xl">⚖️</div>
        <div>
          <div className="font-semibold leading-tight">Hukuk Bürosu</div>
          <div className="text-xs text-navy-300">Yönetim Sistemi</div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems
          .filter((item) => !item.adminOnly || user.role === "ADMIN")
          .map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  active
                    ? "bg-navy-700 text-white font-medium"
                    : "text-navy-200 hover:bg-navy-800 hover:text-white"
                }`}
              >
                <span className="w-5 text-center">{item.icon}</span>
                <span className="flex-1">{item.label}</span>
                {item.href === "/bildirimler" && notificationCount > 0 && (
                  <span className="rounded-full bg-red-500 text-white text-[10px] font-semibold px-1.5 py-0.5 min-w-5 text-center">
                    {notificationCount}
                  </span>
                )}
              </Link>
            );
          })}
      </nav>

      <div className="border-t border-navy-800 px-5 py-4">
        <div className="text-sm font-medium">{user.name}</div>
        <div className="text-xs text-navy-300 mb-3">{roleLabels[user.role] ?? user.role}</div>
        <form action={logout}>
          <button
            type="submit"
            className="w-full rounded-lg border border-navy-700 px-3 py-1.5 text-xs text-navy-200 hover:bg-navy-800 transition-colors"
          >
            Çıkış Yap
          </button>
        </form>
      </div>
    </aside>
  );
}
