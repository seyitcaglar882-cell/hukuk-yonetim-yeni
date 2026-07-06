import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { clientVisibleWhere } from "@/lib/visibility";
import { clientTypeLabels, formatDate, mtName } from "@/lib/labels";
import type { Prisma } from "@prisma/client";

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await requireSession();
  const { q } = await searchParams;
  const where: Prisma.ClientWhereInput = {
    AND: [clientVisibleWhere(session)],
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { phone: { contains: q } },
            { email: { contains: q, mode: "insensitive" } },
            { identNo: { contains: q } },
          ],
        }
      : {}),
  };

  const clients = await prisma.client.findMany({
    where,
    include: { _count: { select: { cases: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-slate-800">Müvekkiller</h1>
        <Link
          href="/muvekkiller/yeni"
          className="rounded-lg bg-navy-700 hover:bg-navy-800 text-white px-4 py-2 text-sm font-medium"
        >
          + Yeni Müvekkil
        </Link>
      </div>

      <form className="flex gap-3 bg-white rounded-xl border border-slate-200 p-4">
        <input
          type="text"
          name="q"
          defaultValue={q ?? ""}
          placeholder="Ad, telefon, e-posta veya kimlik/vergi no ara..."
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
        />
        <button className="rounded-lg bg-slate-700 hover:bg-slate-800 text-white px-4 py-2 text-sm">Ara</button>
      </form>

      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="px-4 py-3">Ad / Ünvan</th>
              <th className="px-4 py-3">Tür</th>
              <th className="px-4 py-3">Telefon</th>
              <th className="px-4 py-3">E-posta</th>
              <th className="px-4 py-3">Dosya Sayısı</th>
              <th className="px-4 py-3">Kayıt Tarihi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {clients.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">Kayıt bulunamadı.</td>
              </tr>
            )}
            {clients.map((cl) => (
              <tr key={cl.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link href={`/muvekkiller/${cl.id}`} className="font-medium text-navy-700 hover:underline">
                    {mtName(cl)}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-600">{clientTypeLabels[cl.type]}</td>
                <td className="px-4 py-3 text-slate-600">{cl.phone ?? "—"}</td>
                <td className="px-4 py-3 text-slate-600">{cl.email ?? "—"}</td>
                <td className="px-4 py-3 text-slate-600">{cl._count.cases}</td>
                <td className="px-4 py-3 text-slate-600">{formatDate(cl.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
