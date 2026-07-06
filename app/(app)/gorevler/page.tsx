import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { addTask, deleteTask, setTaskStatus } from "@/lib/actions";
import { daysUntil, daysUntilLabel, taskPriorityLabels } from "@/lib/labels";
import { DeadlineBadge, PriorityBadge, TaskStatusBadge } from "@/components/badges";
import { caseVisibleWhere, taskVisibleWhere } from "@/lib/visibility";
import type { Prisma, TaskStatus } from "@prisma/client";

const input =
  "rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500 bg-white";

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ durum?: string; kisi?: string }>;
}) {
  const session = await requireSession();
  const { durum, kisi } = await searchParams;

  const where: Prisma.TaskWhereInput = { AND: [taskVisibleWhere(session)] };
  if (durum === "acik") where.status = { not: "DONE" };
  else if (durum) where.status = durum as TaskStatus;
  if (kisi) where.assigneeId = kisi;

  const [tasks, users, cases] = await Promise.all([
    prisma.task.findMany({
      where,
      include: { case: true, assignee: true },
      orderBy: [{ status: "asc" }, { dueDate: { sort: "asc", nulls: "last" } }],
    }),
    prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.case.findMany({
      where: { status: "OPEN", AND: caseVisibleWhere(session) },
      orderBy: { fileNo: "desc" },
    }),
  ]);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold text-slate-800">Görevler</h1>

      {/* Yeni görev */}
      <form action={addTask} className="bg-white rounded-xl border border-slate-200 p-4 grid sm:grid-cols-6 gap-2">
        <input name="title" required placeholder="Yeni görev başlığı..." className={`${input} sm:col-span-2`} />
        <select name="caseId" className={input} defaultValue="">
          <option value="">Dosya yok</option>
          {cases.map((c) => (
            <option key={c.id} value={c.id}>{c.fileNo}</option>
          ))}
        </select>
        <select name="assigneeId" defaultValue={session.id} className={input}>
          {users.map((u) => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
        <input type="date" name="dueDate" className={input} />
        <div className="flex gap-2">
          <select name="priority" defaultValue="MEDIUM" className={`${input} flex-1`}>
            {Object.entries(taskPriorityLabels).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
          <button className="rounded-lg bg-navy-700 hover:bg-navy-800 text-white px-4 text-sm font-medium">+</button>
        </div>
      </form>

      {/* Filtre */}
      <div className="flex flex-wrap gap-2 text-sm">
        {[
          { href: "/gorevler", label: "Tümü", active: !durum },
          { href: "/gorevler?durum=acik", label: "Açık", active: durum === "acik" },
          { href: "/gorevler?durum=DONE", label: "Tamamlanan", active: durum === "DONE" },
        ].map((f) => (
          <Link
            key={f.href}
            href={f.href}
            className={`rounded-lg px-4 py-1.5 ${f.active ? "bg-navy-700 text-white" : "bg-white border border-slate-300 text-slate-600"}`}
          >
            {f.label}
          </Link>
        ))}
        <div className="ml-auto">
          <form>
            {durum && <input type="hidden" name="durum" value={durum} />}
            <select
              name="kisi"
              defaultValue={kisi ?? ""}
              className={input}
            >
              <option value="">Tüm kişiler</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
            <button className="ml-2 rounded-lg bg-slate-700 text-white px-3 py-2 text-sm">Uygula</button>
          </form>
        </div>
      </div>

      {/* Liste */}
      <div className="rounded-xl bg-white border border-slate-200 divide-y divide-slate-100 overflow-hidden">
        {tasks.length === 0 && (
          <div className="px-5 py-8 text-center text-slate-400 text-sm">Görev bulunamadı.</div>
        )}
        {tasks.map((t) => (
          <div key={t.id} className="px-5 py-3 flex items-center gap-3">
            <form action={setTaskStatus}>
              <input type="hidden" name="id" value={t.id} />
              <input type="hidden" name="status" value={t.status === "DONE" ? "PENDING" : "DONE"} />
              <button
                className={`w-5 h-5 rounded border text-xs leading-none ${
                  t.status === "DONE"
                    ? "bg-emerald-500 border-emerald-500 text-white"
                    : "border-slate-300 hover:border-emerald-500 text-transparent hover:text-emerald-500"
                }`}
                title={t.status === "DONE" ? "Geri al" : "Tamamla"}
              >
                ✓
              </button>
            </form>
            <div className="flex-1 min-w-0">
              <div className={`text-sm font-medium text-slate-800 ${t.status === "DONE" ? "line-through opacity-50" : ""}`}>
                {t.title}
              </div>
              <div className="text-xs text-slate-500 truncate">
                {t.case && (
                  <Link href={`/dosyalar/${t.case.id}`} className="text-navy-600 hover:underline">
                    {t.case.fileNo}
                  </Link>
                )}
                {t.case ? " · " : ""}
                {t.assignee.name}
                {t.description ? ` · ${t.description}` : ""}
              </div>
            </div>
            <TaskStatusBadge status={t.status} />
            <PriorityBadge priority={t.priority} />
            {t.dueDate && t.status !== "DONE" && (
              <DeadlineBadge label={daysUntilLabel(t.dueDate)} days={daysUntil(t.dueDate)} />
            )}
            {t.status !== "DONE" && t.status !== "IN_PROGRESS" && (
              <form action={setTaskStatus}>
                <input type="hidden" name="id" value={t.id} />
                <input type="hidden" name="status" value="IN_PROGRESS" />
                <button className="text-xs text-slate-400 hover:text-blue-600" title="Devam ediyor olarak işaretle">▶</button>
              </form>
            )}
            <form action={deleteTask}>
              <input type="hidden" name="id" value={t.id} />
              <button className="text-xs text-slate-400 hover:text-red-600" title="Sil">✕</button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
