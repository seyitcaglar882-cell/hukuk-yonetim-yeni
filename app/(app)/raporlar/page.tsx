import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { caseStatusLabels, caseTypeLabels } from "@/lib/labels";

function BarRow({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = max > 0 ? Math.max((value / max) * 100, 2) : 2;
  return (
    <div className="flex items-center gap-3 text-sm">
      <div className="w-40 shrink-0 text-slate-600 truncate">{label}</div>
      <div className="flex-1 bg-slate-100 rounded-full h-5 overflow-hidden">
        <div className="h-full bg-navy-600 rounded-full" style={{ width: `${pct}%` }} />
      </div>
      <div className="w-8 text-right font-medium text-slate-700">{value}</div>
    </div>
  );
}

export default async function ReportsPage() {
  const session = await requireSession();
  if (session.role !== "ADMIN") redirect("/");

  // Raporlar müdürün görebildiği (MT) dosyalarla sınırlıdır
  const mtCase = { client: { mtFlag: true } };
  const [byStatus, byType, byLawyer, lawyers, openTasksByUser, monthlyOpened] = await Promise.all([
    prisma.case.groupBy({ by: ["status"], _count: true, where: mtCase }),
    prisma.case.groupBy({ by: ["type"], _count: true, where: mtCase, orderBy: { _count: { type: "desc" } } }),
    prisma.case.groupBy({ by: ["lawyerId"], _count: true, where: { status: "OPEN", ...mtCase } }),
    prisma.user.findMany(),
    prisma.task.groupBy({
      by: ["assigneeId"],
      _count: true,
      where: { status: { not: "DONE" }, case: mtCase },
    }),
    prisma.case.findMany({
      where: { openedAt: { gte: new Date(new Date().getFullYear(), 0, 1) }, ...mtCase },
      select: { openedAt: true },
    }),
  ]);

  const lawyerName = (id: string) => lawyers.find((l) => l.id === id)?.name ?? "?";

  const months = Array.from({ length: 12 }, (_, i) =>
    new Date(2000, i, 1).toLocaleDateString("tr-TR", { month: "long" })
  );
  const openedPerMonth = Array(12).fill(0);
  for (const c of monthlyOpened) openedPerMonth[new Date(c.openedAt).getMonth()]++;
  const currentMonth = new Date().getMonth();

  const maxStatus = Math.max(...byStatus.map((s) => s._count), 1);
  const maxType = Math.max(...byType.map((t) => t._count), 1);
  const maxLawyer = Math.max(...byLawyer.map((l) => l._count), 1);
  const maxTask = Math.max(...openTasksByUser.map((t) => t._count), 1);
  const maxMonth = Math.max(...openedPerMonth, 1);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-800">Raporlar</h1>

      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-semibold text-sm text-slate-700 mb-4">Dosya Durumları</h2>
          {byStatus.map((s) => (
            <BarRow key={s.status} label={caseStatusLabels[s.status]} value={s._count} max={maxStatus} />
          ))}
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-semibold text-sm text-slate-700 mb-4">Dosya Türleri</h2>
          {byType.map((t) => (
            <BarRow key={t.type} label={caseTypeLabels[t.type]} value={t._count} max={maxType} />
          ))}
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-semibold text-sm text-slate-700 mb-4">Avukat Başına Açık Dosya</h2>
          {byLawyer.length === 0 && <p className="text-sm text-slate-400">Açık dosya yok.</p>}
          {byLawyer.map((l) => (
            <BarRow key={l.lawyerId} label={lawyerName(l.lawyerId)} value={l._count} max={maxLawyer} />
          ))}
        </section>

        <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-semibold text-sm text-slate-700 mb-4">Kişi Başına Bekleyen Görev</h2>
          {openTasksByUser.length === 0 && <p className="text-sm text-slate-400">Bekleyen görev yok.</p>}
          {openTasksByUser.map((t) => (
            <BarRow key={t.assigneeId} label={lawyerName(t.assigneeId)} value={t._count} max={maxTask} />
          ))}
        </section>
      </div>

      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-semibold text-sm text-slate-700 mb-4">
          {new Date().getFullYear()} Yılında Açılan Dosyalar (Aylık)
        </h2>
        {openedPerMonth.slice(0, currentMonth + 1).map((count, i) => (
          <BarRow key={i} label={months[i]} value={count} max={maxMonth} />
        ))}
      </section>
    </div>
  );
}
