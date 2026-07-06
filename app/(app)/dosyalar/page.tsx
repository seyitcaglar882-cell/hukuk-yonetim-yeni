import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { caseVisibleWhere } from "@/lib/visibility";
import { caseTypeLabels, caseStatusLabels, formatDate, mtName, mtTitle } from "@/lib/labels";
import { CaseStatusBadge } from "@/components/badges";
import type { CaseStatus, CaseType, Prisma } from "@prisma/client";

export default async function CasesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; type?: string; lawyer?: string }>;
}) {
  const session = await requireSession();
  const { q, status, type, lawyer } = await searchParams;

  const where: Prisma.CaseWhereInput = { AND: [caseVisibleWhere(session)] };
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { fileNo: { contains: q, mode: "insensitive" } },
      { courtCaseNo: { contains: q, mode: "insensitive" } },
      { court: { contains: q, mode: "insensitive" } },
      { client: { name: { contains: q, mode: "insensitive" } } },
    ];
  }
  if (status) where.status = status as CaseStatus;
  if (type) where.type = type as CaseType;
  if (lawyer) where.lawyerId = lawyer;

  const [cases, lawyers] = await Promise.all([
    prisma.case.findMany({
      where,
      include: { client: true, lawyer: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-800">Dosyalar</h1>
        <Link
          href="/dosyalar/yeni"
          className="rounded-lg bg-navy-700 hover:bg-navy-800 text-white px-4 py-2 text-sm font-medium transition-colors"
        >
          + Yeni Dosya
        </Link>
      </div>

      {/* Filtreler */}
      <form className="flex flex-wrap gap-3 bg-white rounded-xl border border-slate-200 p-4">
        <input
          type="text"
          name="q"
          defaultValue={q ?? ""}
          placeholder="Dosya no, başlık, müvekkil, mahkeme ara..."
          className="flex-1 min-w-52 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
        />
        <select name="status" defaultValue={status ?? ""} className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
          <option value="">Tüm Durumlar</option>
          {Object.entries(caseStatusLabels).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <select name="type" defaultValue={type ?? ""} className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
          <option value="">Tüm Türler</option>
          {Object.entries(caseTypeLabels).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <select name="lawyer" defaultValue={lawyer ?? ""} className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
          <option value="">Tüm Avukatlar</option>
          {lawyers.map((l) => (
            <option key={l.id} value={l.id}>{l.name}</option>
          ))}
        </select>
        <button type="submit" className="rounded-lg bg-slate-700 hover:bg-slate-800 text-white px-4 py-2 text-sm">
          Filtrele
        </button>
      </form>

      {/* Tablo */}
      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="px-4 py-3">Dosya No</th>
              <th className="px-4 py-3">Başlık</th>
              <th className="px-4 py-3">Müvekkil</th>
              <th className="px-4 py-3">Tür</th>
              <th className="px-4 py-3">Avukat</th>
              <th className="px-4 py-3">Mahkeme</th>
              <th className="px-4 py-3">Açılış</th>
              <th className="px-4 py-3">Durum</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cases.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                  Kayıt bulunamadı.
                </td>
              </tr>
            )}
            {cases.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-navy-700 whitespace-nowrap">
                  <Link href={`/dosyalar/${c.id}`} className="hover:underline">
                    {c.fileNo}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <Link href={`/dosyalar/${c.id}`} className="text-slate-800 hover:text-navy-600">
                    {mtTitle(c.title, c.client.mtFlag)}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-600">{mtName(c.client)}</td>
                <td className="px-4 py-3 text-slate-600">{caseTypeLabels[c.type]}</td>
                <td className="px-4 py-3 text-slate-600">{c.lawyer.name}</td>
                <td className="px-4 py-3 text-slate-600">{c.court ?? "—"}</td>
                <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{formatDate(c.openedAt)}</td>
                <td className="px-4 py-3"><CaseStatusBadge status={c.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-400">{cases.length} kayıt gösteriliyor</p>
    </div>
  );
}
