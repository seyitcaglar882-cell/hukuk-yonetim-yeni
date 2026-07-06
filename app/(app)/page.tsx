import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { formatDateTime, daysUntil, daysUntilLabel, eventTypeLabels, mtName } from "@/lib/labels";
import { DeadlineBadge, PriorityBadge } from "@/components/badges";
import { caseVisibleWhere, clientVisibleWhere, eventVisibleWhere, taskVisibleWhere } from "@/lib/visibility";

export default async function DashboardPage() {
  const session = await requireSession();
  const now = new Date();

  const caseW = caseVisibleWhere(session);
  const eventW = eventVisibleWhere(session);
  const taskW = taskVisibleWhere(session);

  const [openCases, totalCases, clientCount, upcomingEvents, pendingTasks, recentActivities] =
    await Promise.all([
      prisma.case.count({ where: { status: "OPEN", AND: caseW } }),
      prisma.case.count({ where: caseW }),
      prisma.client.count({ where: clientVisibleWhere(session) }),
      prisma.event.findMany({
        where: { date: { gte: now }, completed: false, AND: eventW },
        include: { case: { include: { client: true, lawyer: true } } },
        orderBy: { date: "asc" },
        take: 8,
      }),
      prisma.task.findMany({
        where: { status: { not: "DONE" }, AND: taskW },
        include: { case: true, assignee: true },
        orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }],
        take: 8,
      }),
      prisma.activity.findMany({
        // Müdür özel dosyalara ait hareketleri görmez; avukat yalnızca kendi hareketlerini görür
        where: session.role === "ADMIN" ? { adminVisible: true } : { userId: session.id },
        include: { user: true },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
    ]);

  const pendingTaskCount = await prisma.task.count({
    where: { status: { not: "DONE" }, AND: taskW },
  });
  const upcomingEventCount = await prisma.event.count({
    where: { date: { gte: now }, completed: false, AND: eventW },
  });

  const stats = [
    { label: `Açık dosya · Toplam ${totalCases}`, value: openCases, href: "/dosyalar" },
    { label: "Kayıtlı müvekkil", value: clientCount, href: "/muvekkiller" },
    { label: "Yaklaşan etkinlik", value: upcomingEventCount, href: "/takvim" },
    { label: "Bekleyen görev", value: pendingTaskCount, href: "/gorevler" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-800">
          Hoş geldiniz, {session.name}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          {now.toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </p>
      </div>

      {/* İstatistik kartları */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="rounded-xl bg-gradient-to-br from-navy-700 to-navy-800 text-white p-5 hover:from-navy-600 hover:to-navy-700 transition-colors"
          >
            <div className="text-3xl font-bold">{s.value}</div>
            <div className="text-sm text-navy-200 mt-1">{s.label}</div>
          </Link>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Yaklaşan etkinlikler */}
        <section className="rounded-xl bg-white shadow-sm border border-slate-200 overflow-hidden">
          <header className="flex items-center justify-between bg-navy-800 text-white px-5 py-3.5">
            <h2 className="font-semibold text-sm">⚖️ Yaklaşan Duruşmalar ve Etkinlikler</h2>
            <Link href="/takvim" className="text-xs text-navy-200 hover:text-white">
              Tümünü gör →
            </Link>
          </header>
          <ul className="divide-y divide-slate-100">
            {upcomingEvents.length === 0 && (
              <li className="px-5 py-6 text-sm text-slate-400 text-center">Yaklaşan etkinlik yok.</li>
            )}
            {upcomingEvents.map((e) => (
              <li key={e.id} className="px-5 py-3 flex items-center gap-4">
                <div className="w-12 shrink-0 rounded-lg bg-slate-100 text-center py-1.5">
                  <div className="text-[10px] uppercase text-slate-500">
                    {new Date(e.date).toLocaleDateString("tr-TR", { month: "short" })}
                  </div>
                  <div className="text-lg font-bold text-slate-800 leading-tight">
                    {new Date(e.date).getDate()}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/dosyalar/${e.caseId}`}
                    className="font-medium text-sm text-slate-800 hover:text-navy-600 truncate block"
                  >
                    {mtName(e.case.client)}
                  </Link>
                  <div className="text-xs text-slate-500 truncate">
                    {eventTypeLabels[e.type]} · {e.case.fileNo}
                    {e.location ? ` · ${e.location}` : ""} · {e.case.lawyer.name}
                  </div>
                </div>
                <DeadlineBadge label={daysUntilLabel(e.date)} days={daysUntil(e.date)} />
              </li>
            ))}
          </ul>
        </section>

        {/* Bekleyen görevler */}
        <section className="rounded-xl bg-white shadow-sm border border-slate-200 overflow-hidden">
          <header className="flex items-center justify-between bg-navy-800 text-white px-5 py-3.5">
            <h2 className="font-semibold text-sm">☑ Bekleyen Görevler</h2>
            <Link href="/gorevler" className="text-xs text-navy-200 hover:text-white">
              Tümünü gör →
            </Link>
          </header>
          <ul className="divide-y divide-slate-100">
            {pendingTasks.length === 0 && (
              <li className="px-5 py-6 text-sm text-slate-400 text-center">Bekleyen görev yok.</li>
            )}
            {pendingTasks.map((t) => (
              <li key={t.id} className="px-5 py-3 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm text-slate-800 truncate">{t.title}</div>
                  <div className="text-xs text-slate-500 truncate">
                    {t.case ? `${t.case.fileNo} · ` : ""}
                    {t.assignee.name}
                  </div>
                </div>
                <PriorityBadge priority={t.priority} />
                {t.dueDate && (
                  <DeadlineBadge label={daysUntilLabel(t.dueDate)} days={daysUntil(t.dueDate)} />
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Son aktiviteler */}
      <section className="rounded-xl bg-white shadow-sm border border-slate-200 overflow-hidden">
        <header className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <h2 className="font-semibold text-sm text-slate-700">🕘 Son Hareketler</h2>
          {session.role === "ADMIN" && (
            <Link href="/aktivite" className="text-xs text-slate-500 hover:text-navy-600">
              Tümünü gör →
            </Link>
          )}
        </header>
        <ul className="divide-y divide-slate-100">
          {recentActivities.map((a) => (
            <li key={a.id} className="px-5 py-2.5 flex items-center justify-between gap-4 text-sm">
              <span className="text-slate-700 truncate">
                <span className="font-medium">{a.user.name}</span> — {a.action}
              </span>
              <span className="text-xs text-slate-400 whitespace-nowrap">
                {formatDateTime(a.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
