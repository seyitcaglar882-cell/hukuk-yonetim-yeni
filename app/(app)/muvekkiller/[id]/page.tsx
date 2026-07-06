import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { clientVisibleWhere } from "@/lib/visibility";
import ClientForm from "@/components/ClientForm";
import { caseTypeLabels, formatDate, mtName, mtTitle } from "@/lib/labels";
import { CaseStatusBadge } from "@/components/badges";

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const client = await prisma.client.findFirst({
    where: { id, AND: clientVisibleWhere(session) },
    include: {
      cases: { include: { lawyer: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!client) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Link href="/muvekkiller" className="text-sm text-slate-500 hover:text-navy-600">← Müvekkiller</Link>
        <h1 className="text-2xl font-semibold text-slate-800 mt-1">{mtName(client)}</h1>
      </div>

      <section className="space-y-3">
        <h2 className="font-semibold text-sm text-slate-700">Dosyaları ({client.cases.length})</h2>
        <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Dosya No</th>
                <th className="px-4 py-3">Başlık</th>
                <th className="px-4 py-3">Tür</th>
                <th className="px-4 py-3">Avukat</th>
                <th className="px-4 py-3">Açılış</th>
                <th className="px-4 py-3">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {client.cases.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-400">Dosya yok.</td>
                </tr>
              )}
              {client.cases.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link href={`/dosyalar/${c.id}`} className="font-medium text-navy-700 hover:underline">
                      {c.fileNo}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{mtTitle(c.title, client.mtFlag)}</td>
                  <td className="px-4 py-3 text-slate-600">{caseTypeLabels[c.type]}</td>
                  <td className="px-4 py-3 text-slate-600">{c.lawyer.name}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(c.openedAt)}</td>
                  <td className="px-4 py-3"><CaseStatusBadge status={c.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold text-sm text-slate-700">Bilgileri Düzenle</h2>
        <ClientForm initial={client} isAdmin={session.role === "ADMIN"} />
      </section>
    </div>
  );
}
