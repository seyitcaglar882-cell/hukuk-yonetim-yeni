import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { eventVisibleWhere } from "@/lib/visibility";
import { daysUntil, daysUntilLabel, mtName } from "@/lib/labels";
import { DeadlineBadge, EventTypeBadge } from "@/components/badges";
import { toggleEvent } from "@/lib/actions";

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ gecmis?: string }>;
}) {
  const session = await requireSession();
  const { gecmis } = await searchParams;
  const showPast = gecmis === "1";
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const events = await prisma.event.findMany({
    where: {
      ...(showPast ? { date: { lt: now } } : { date: { gte: now } }),
      AND: eventVisibleWhere(session),
    },
    include: { case: { include: { client: true, lawyer: true } } },
    orderBy: { date: showPast ? "desc" : "asc" },
    take: 100,
  });

  // Tarihe göre grupla
  const groups = new Map<string, typeof events>();
  for (const e of events) {
    const key = new Date(e.date).toLocaleDateString("tr-TR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(e);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-800">Takvim</h1>
        <div className="flex gap-2 text-sm">
          <Link
            href="/takvim"
            className={`rounded-lg px-4 py-2 ${!showPast ? "bg-navy-700 text-white" : "bg-white border border-slate-300 text-slate-600"}`}
          >
            Yaklaşan
          </Link>
          <Link
            href="/takvim?gecmis=1"
            className={`rounded-lg px-4 py-2 ${showPast ? "bg-navy-700 text-white" : "bg-white border border-slate-300 text-slate-600"}`}
          >
            Geçmiş
          </Link>
        </div>
      </div>

      {groups.size === 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 text-sm">
          {showPast ? "Geçmiş etkinlik yok." : "Yaklaşan etkinlik yok. Dosya detayından etkinlik ekleyebilirsiniz."}
        </div>
      )}

      {[...groups.entries()].map(([day, dayEvents]) => (
        <section key={day}>
          <h2 className="text-sm font-semibold text-slate-500 mb-2">{day}</h2>
          <div className="rounded-xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            {dayEvents.map((e) => (
              <div key={e.id} className={`px-5 py-3 flex items-center gap-4 ${e.completed ? "opacity-50" : ""}`}>
                <div className="text-sm font-semibold text-slate-700 w-14">
                  {new Date(e.date).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}
                </div>
                <EventTypeBadge type={e.type} />
                <div className="flex-1 min-w-0">
                  <Link href={`/dosyalar/${e.caseId}`} className="text-sm font-medium text-slate-800 hover:text-navy-600">
                    {e.case.fileNo} — {mtName(e.case.client)}
                  </Link>
                  <div className="text-xs text-slate-500 truncate">
                    {[e.location, e.description, e.case.lawyer.name].filter(Boolean).join(" · ")}
                  </div>
                </div>
                {!showPast && <DeadlineBadge label={daysUntilLabel(e.date)} days={daysUntil(e.date)} />}
                <form action={toggleEvent}>
                  <input type="hidden" name="id" value={e.id} />
                  <button className="text-xs text-slate-400 hover:text-emerald-600" title={e.completed ? "Geri al" : "Tamamlandı"}>
                    {e.completed ? "↩" : "✓"}
                  </button>
                </form>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
