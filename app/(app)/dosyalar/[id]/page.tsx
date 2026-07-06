import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { addEvent, addNote, addTask, deleteDocument, deleteEvent, deleteTask, setTaskStatus, toggleEvent, uploadDocument } from "@/lib/actions";
import {
  caseTypeLabels,
  clientTypeLabels,
  eventTypeLabels,
  formatDate,
  formatDateTime,
  mtName,
  mtTitle,
  taskPriorityLabels,
} from "@/lib/labels";
import { caseVisibleWhere } from "@/lib/visibility";
import { CaseStatusBadge, EventTypeBadge, PriorityBadge, TaskStatusBadge } from "@/components/badges";

const input =
  "rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500 bg-white";

export default async function CaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireSession();

  const c = await prisma.case.findFirst({
    where: { id, AND: caseVisibleWhere(session) },
    include: {
      client: true,
      lawyer: true,
      events: { orderBy: { date: "asc" } },
      tasks: { include: { assignee: true }, orderBy: { createdAt: "desc" } },
      caseNotes: { include: { user: true }, orderBy: { createdAt: "desc" } },
      documents: { include: { uploader: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!c) notFound();

  const lawyers = await prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" } });

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link href="/dosyalar" className="text-sm text-slate-500 hover:text-navy-600">← Dosyalar</Link>
          <div className="flex items-center gap-3 mt-1">
            <h1 className="text-2xl font-semibold text-slate-800">{c.fileNo} — {mtTitle(c.title, c.client.mtFlag)}</h1>
            <CaseStatusBadge status={c.status} />
          </div>
        </div>
        <Link
          href={`/dosyalar/${c.id}/duzenle`}
          className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700"
        >
          Düzenle
        </Link>
      </div>

      {/* Bilgi kartı */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 bg-white rounded-xl border border-slate-200 p-5 text-sm">
        <div>
          <div className="text-xs text-slate-400 uppercase">Müvekkil</div>
          <Link href={`/muvekkiller/${c.clientId}`} className="font-medium text-navy-700 hover:underline">
            {mtName(c.client)}
          </Link>
          <div className="text-xs text-slate-500">{clientTypeLabels[c.client.type]}</div>
        </div>
        <div>
          <div className="text-xs text-slate-400 uppercase">Sorumlu Avukat</div>
          <div className="font-medium text-slate-700">{c.lawyer.name}</div>
        </div>
        <div>
          <div className="text-xs text-slate-400 uppercase">Tür</div>
          <div className="font-medium text-slate-700">{caseTypeLabels[c.type]}</div>
        </div>
        <div>
          <div className="text-xs text-slate-400 uppercase">Açılış Tarihi</div>
          <div className="font-medium text-slate-700">{formatDate(c.openedAt)}</div>
        </div>
        <div>
          <div className="text-xs text-slate-400 uppercase">Mahkeme</div>
          <div className="font-medium text-slate-700">{c.court ?? "—"}</div>
        </div>
        <div>
          <div className="text-xs text-slate-400 uppercase">Esas No</div>
          <div className="font-medium text-slate-700">{c.courtCaseNo ?? "—"}</div>
        </div>
        <div>
          <div className="text-xs text-slate-400 uppercase">UYAP No</div>
          <div className="font-medium text-slate-700">{c.uyapNo ?? "—"}</div>
        </div>
        {c.closedAt && (
          <div>
            <div className="text-xs text-slate-400 uppercase">Kapanış</div>
            <div className="font-medium text-slate-700">{formatDate(c.closedAt)}</div>
          </div>
        )}
        {c.description && (
          <div className="sm:col-span-2 lg:col-span-4">
            <div className="text-xs text-slate-400 uppercase">Açıklama</div>
            <p className="text-slate-600 mt-0.5">{c.description}</p>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Duruşmalar / Etkinlikler */}
        <section className="rounded-xl bg-white border border-slate-200 overflow-hidden">
          <header className="bg-navy-800 text-white px-5 py-3">
            <h2 className="font-semibold text-sm">Duruşmalar ve Etkinlikler</h2>
          </header>
          <ul className="divide-y divide-slate-100">
            {c.events.length === 0 && (
              <li className="px-5 py-5 text-sm text-slate-400 text-center">Kayıtlı etkinlik yok.</li>
            )}
            {c.events.map((e) => (
              <li key={e.id} className={`px-5 py-3 flex items-center gap-3 ${e.completed ? "opacity-50" : ""}`}>
                <EventTypeBadge type={e.type} />
                <div className="flex-1 min-w-0">
                  <div className={`text-sm font-medium text-slate-800 ${e.completed ? "line-through" : ""}`}>
                    {formatDateTime(e.date)}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {[e.location, e.description].filter(Boolean).join(" · ") || "—"}
                  </div>
                </div>
                <form action={toggleEvent}>
                  <input type="hidden" name="id" value={e.id} />
                  <button className="text-xs text-slate-500 hover:text-emerald-600" title={e.completed ? "Geri al" : "Tamamlandı işaretle"}>
                    {e.completed ? "↩" : "✓"}
                  </button>
                </form>
                <form action={deleteEvent}>
                  <input type="hidden" name="id" value={e.id} />
                  <button className="text-xs text-slate-400 hover:text-red-600" title="Sil">✕</button>
                </form>
              </li>
            ))}
          </ul>
          <form action={addEvent} className="border-t border-slate-100 p-4 grid grid-cols-2 gap-2">
            <input type="hidden" name="caseId" value={c.id} />
            <select name="type" className={input}>
              {Object.entries(eventTypeLabels).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <input type="datetime-local" name="date" required className={input} />
            <input name="location" placeholder="Yer (opsiyonel)" className={input} />
            <input name="description" placeholder="Açıklama (opsiyonel)" className={input} />
            <button className="col-span-2 rounded-lg bg-navy-700 hover:bg-navy-800 text-white py-2 text-sm font-medium">
              + Etkinlik Ekle
            </button>
          </form>
        </section>

        {/* Görevler */}
        <section className="rounded-xl bg-white border border-slate-200 overflow-hidden">
          <header className="bg-navy-800 text-white px-5 py-3">
            <h2 className="font-semibold text-sm">Görevler</h2>
          </header>
          <ul className="divide-y divide-slate-100">
            {c.tasks.length === 0 && (
              <li className="px-5 py-5 text-sm text-slate-400 text-center">Kayıtlı görev yok.</li>
            )}
            {c.tasks.map((t) => (
              <li key={t.id} className="px-5 py-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className={`text-sm font-medium text-slate-800 ${t.status === "DONE" ? "line-through opacity-50" : ""}`}>
                    {t.title}
                  </div>
                  <div className="text-xs text-slate-500">
                    {t.assignee.name}
                    {t.dueDate ? ` · Son gün: ${formatDate(t.dueDate)}` : ""}
                  </div>
                </div>
                <PriorityBadge priority={t.priority} />
                <form action={setTaskStatus}>
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="status" value={t.status === "DONE" ? "PENDING" : "DONE"} />
                  <button className="text-xs text-slate-500 hover:text-emerald-600" title={t.status === "DONE" ? "Geri al" : "Tamamla"}>
                    {t.status === "DONE" ? "↩" : "✓"}
                  </button>
                </form>
                <form action={deleteTask}>
                  <input type="hidden" name="id" value={t.id} />
                  <button className="text-xs text-slate-400 hover:text-red-600" title="Sil">✕</button>
                </form>
              </li>
            ))}
          </ul>
          <form action={addTask} className="border-t border-slate-100 p-4 grid grid-cols-2 gap-2">
            <input type="hidden" name="caseId" value={c.id} />
            <input name="title" required placeholder="Görev başlığı" className={`${input} col-span-2`} />
            <input type="date" name="dueDate" className={input} />
            <select name="priority" defaultValue="MEDIUM" className={input}>
              {Object.entries(taskPriorityLabels).map(([k, v]) => (
                <option key={k} value={k}>{v} Öncelik</option>
              ))}
            </select>
            <select name="assigneeId" className={`${input} col-span-2`}>
              {lawyers.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
            <button className="col-span-2 rounded-lg bg-navy-700 hover:bg-navy-800 text-white py-2 text-sm font-medium">
              + Görev Ekle
            </button>
          </form>
        </section>
      </div>

      {/* Belgeler */}
      <section className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <header className="px-5 py-3 border-b border-slate-100">
          <h2 className="font-semibold text-sm text-slate-700">Belgeler ({c.documents.length})</h2>
        </header>
        <form action={uploadDocument} className="p-4 flex gap-2 border-b border-slate-100 items-center">
          <input type="hidden" name="caseId" value={c.id} />
          <input
            type="file"
            name="file"
            required
            className="flex-1 text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-navy-50 file:text-navy-700 file:px-4 file:py-2 file:text-sm file:font-medium hover:file:bg-navy-100"
          />
          <button className="rounded-lg bg-navy-700 hover:bg-navy-800 text-white px-4 py-2 text-sm font-medium">
            Yükle
          </button>
        </form>
        <ul className="divide-y divide-slate-100">
          {c.documents.length === 0 && (
            <li className="px-5 py-5 text-sm text-slate-400 text-center">
              Henüz belge yüklenmemiş. (Dilekçe, karar, tebligat vb. — en fazla 25 MB)
            </li>
          )}
          {c.documents.map((d) => (
            <li key={d.id} className="px-5 py-3 flex items-center gap-3">
              <a href={`/api/belgeler/${d.id}`} className="flex-1 min-w-0 text-sm font-medium text-navy-700 hover:underline truncate">
                📄 {d.name}
              </a>
              <span className="text-xs text-slate-400 whitespace-nowrap">
                {d.uploader.name} · {formatDateTime(d.createdAt)}
              </span>
              <form action={deleteDocument}>
                <input type="hidden" name="id" value={d.id} />
                <button className="text-xs text-slate-400 hover:text-red-600" title="Sil">✕</button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      {/* Notlar */}
      <section className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <header className="px-5 py-3 border-b border-slate-100">
          <h2 className="font-semibold text-sm text-slate-700">Dosya Notları</h2>
        </header>
        <form action={addNote} className="p-4 flex gap-2 border-b border-slate-100">
          <input type="hidden" name="caseId" value={c.id} />
          <input name="content" required placeholder="Not ekle... (gelişme, hatırlatma, karar özeti)" className={`${input} flex-1`} />
          <button className="rounded-lg bg-navy-700 hover:bg-navy-800 text-white px-4 py-2 text-sm font-medium">Ekle</button>
        </form>
        <ul className="divide-y divide-slate-100">
          {c.caseNotes.length === 0 && (
            <li className="px-5 py-5 text-sm text-slate-400 text-center">Henüz not yok.</li>
          )}
          {c.caseNotes.map((n) => (
            <li key={n.id} className="px-5 py-3">
              <p className="text-sm text-slate-700">{n.content}</p>
              <div className="text-xs text-slate-400 mt-1">
                {n.user.name} · {formatDateTime(n.createdAt)}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
