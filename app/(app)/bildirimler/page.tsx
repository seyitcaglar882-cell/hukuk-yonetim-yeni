import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { daysUntil, daysUntilLabel, formatDate, formatDateTime, mtName } from "@/lib/labels";
import { DeadlineBadge, EventTypeBadge, PriorityBadge } from "@/components/badges";
import { eventVisibleWhere, taskVisibleWhere } from "@/lib/visibility";
import ReminderButton from "@/components/ReminderButton";

export default async function NotificationsPage() {
  const session = await requireSession();
  const now = new Date();
  const in7days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const eventW = eventVisibleWhere(session);
  const taskW = taskVisibleWhere(session);

  const [overdueTasks, missedEvents, upcomingEvents, upcomingTasks] = await Promise.all([
    prisma.task.findMany({
      where: { status: { not: "DONE" }, dueDate: { lt: now }, AND: taskW },
      include: { case: true, assignee: true },
      orderBy: { dueDate: "asc" },
    }),
    prisma.event.findMany({
      where: { completed: false, date: { lt: now }, AND: eventW },
      include: { case: { include: { client: true, lawyer: true } } },
      orderBy: { date: "desc" },
      take: 20,
    }),
    prisma.event.findMany({
      where: { completed: false, date: { gte: now, lte: in7days }, AND: eventW },
      include: { case: { include: { client: true, lawyer: true } } },
      orderBy: { date: "asc" },
    }),
    prisma.task.findMany({
      where: { status: { not: "DONE" }, dueDate: { gte: now, lte: in7days }, AND: taskW },
      include: { case: true, assignee: true },
      orderBy: { dueDate: "asc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-800">Bildirimler</h1>
          <p className="text-sm text-slate-500 mt-1">
            Gecikmiş işler ve önümüzdeki 7 günün duruşma, etkinlik ve görevleri.
          </p>
        </div>
        {session.role === "ADMIN" && <ReminderButton />}
      </div>

      {/* Gecikenler */}
      {(overdueTasks.length > 0 || missedEvents.length > 0) && (
        <section className="rounded-xl bg-white border border-red-200 overflow-hidden">
          <header className="bg-red-600 text-white px-5 py-3">
            <h2 className="font-semibold text-sm">
              ⚠ Gecikenler ({overdueTasks.length + missedEvents.length})
            </h2>
          </header>
          <ul className="divide-y divide-slate-100">
            {missedEvents.map((e) => (
              <li key={e.id} className="px-5 py-3 flex items-center gap-3">
                <EventTypeBadge type={e.type} />
                <div className="flex-1 min-w-0">
                  <Link href={`/dosyalar/${e.caseId}`} className="text-sm font-medium text-slate-800 hover:text-navy-600">
                    {e.case.fileNo} — {mtName(e.case.client)}
                  </Link>
                  <div className="text-xs text-slate-500">
                    {formatDateTime(e.date)} · {e.case.lawyer.name} · tamamlandı olarak işaretlenmemiş
                  </div>
                </div>
                <DeadlineBadge label={daysUntilLabel(e.date)} days={daysUntil(e.date)} />
              </li>
            ))}
            {overdueTasks.map((t) => (
              <li key={t.id} className="px-5 py-3 flex items-center gap-3">
                <PriorityBadge priority={t.priority} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-800">{t.title}</div>
                  <div className="text-xs text-slate-500">
                    {t.case ? `${t.case.fileNo} · ` : ""}{t.assignee.name} · son gün {formatDate(t.dueDate)}
                  </div>
                </div>
                <DeadlineBadge label={daysUntilLabel(t.dueDate!)} days={daysUntil(t.dueDate!)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Yaklaşan etkinlikler */}
      <section className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <header className="bg-navy-800 text-white px-5 py-3">
          <h2 className="font-semibold text-sm">Önümüzdeki 7 Gün — Duruşma ve Etkinlikler ({upcomingEvents.length})</h2>
        </header>
        <ul className="divide-y divide-slate-100">
          {upcomingEvents.length === 0 && (
            <li className="px-5 py-5 text-sm text-slate-400 text-center">Yaklaşan etkinlik yok.</li>
          )}
          {upcomingEvents.map((e) => (
            <li key={e.id} className="px-5 py-3 flex items-center gap-3">
              <EventTypeBadge type={e.type} />
              <div className="flex-1 min-w-0">
                <Link href={`/dosyalar/${e.caseId}`} className="text-sm font-medium text-slate-800 hover:text-navy-600">
                  {e.case.fileNo} — {mtName(e.case.client)}
                </Link>
                <div className="text-xs text-slate-500">
                  {formatDateTime(e.date)}{e.location ? ` · ${e.location}` : ""} · {e.case.lawyer.name}
                </div>
              </div>
              <DeadlineBadge label={daysUntilLabel(e.date)} days={daysUntil(e.date)} />
            </li>
          ))}
        </ul>
      </section>

      {/* Yaklaşan görevler */}
      <section className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <header className="bg-navy-800 text-white px-5 py-3">
          <h2 className="font-semibold text-sm">Önümüzdeki 7 Gün — Görevler ({upcomingTasks.length})</h2>
        </header>
        <ul className="divide-y divide-slate-100">
          {upcomingTasks.length === 0 && (
            <li className="px-5 py-5 text-sm text-slate-400 text-center">Son günü yaklaşan görev yok.</li>
          )}
          {upcomingTasks.map((t) => (
            <li key={t.id} className="px-5 py-3 flex items-center gap-3">
              <PriorityBadge priority={t.priority} />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-800">{t.title}</div>
                <div className="text-xs text-slate-500">
                  {t.case ? `${t.case.fileNo} · ` : ""}{t.assignee.name} · son gün {formatDate(t.dueDate)}
                </div>
              </div>
              <DeadlineBadge label={daysUntilLabel(t.dueDate!)} days={daysUntil(t.dueDate!)} />
            </li>
          ))}
        </ul>
      </section>

      {session.role === "ADMIN" && (
        <p className="text-xs text-slate-400">
          E-posta hatırlatması, önümüzdeki 3 gün içindeki etkinlik ve görevleri ilgili avukatlara gönderir.
          SMTP ayarları <code>.env</code> dosyasından yapılır.
        </p>
      )}
    </div>
  );
}
