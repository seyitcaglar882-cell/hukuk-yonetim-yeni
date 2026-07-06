import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { caseVisibleWhere } from "@/lib/visibility";
import { deleteDocument } from "@/lib/actions";
import { formatDateTime, mtName } from "@/lib/labels";
import type { Prisma } from "@prisma/client";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await requireSession();
  const { q } = await searchParams;
  const where: Prisma.DocumentWhereInput = {
    AND: [{ case: caseVisibleWhere(session) }],
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { case: { fileNo: { contains: q, mode: "insensitive" } } },
            { case: { title: { contains: q, mode: "insensitive" } } },
            { case: { client: { name: { contains: q, mode: "insensitive" } } } },
          ],
        }
      : {}),
  };

  const documents = await prisma.document.findMany({
    where,
    include: { case: { include: { client: true } }, uploader: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-800">Belgeler</h1>
        <p className="text-sm text-slate-500 mt-1">
          Belge yüklemek için ilgili dosyanın detay sayfasını kullanın.
        </p>
      </div>

      <form className="flex gap-3 bg-white rounded-xl border border-slate-200 p-4">
        <input
          type="text"
          name="q"
          defaultValue={q ?? ""}
          placeholder="Belge adı, dosya no veya müvekkil ara..."
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500"
        />
        <button className="rounded-lg bg-slate-700 hover:bg-slate-800 text-white px-4 py-2 text-sm">Ara</button>
      </form>

      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="px-4 py-3">Belge</th>
              <th className="px-4 py-3">Dosya</th>
              <th className="px-4 py-3">Müvekkil</th>
              <th className="px-4 py-3">Boyut</th>
              <th className="px-4 py-3">Yükleyen</th>
              <th className="px-4 py-3">Tarih</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {documents.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                  Henüz belge yüklenmemiş.
                </td>
              </tr>
            )}
            {documents.map((d) => (
              <tr key={d.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <a href={`/api/belgeler/${d.id}`} className="font-medium text-navy-700 hover:underline">
                    📄 {d.name}
                  </a>
                </td>
                <td className="px-4 py-3">
                  <Link href={`/dosyalar/${d.caseId}`} className="text-navy-600 hover:underline">
                    {d.case.fileNo}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-600">{mtName(d.case.client)}</td>
                <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{formatSize(d.size)}</td>
                <td className="px-4 py-3 text-slate-600">{d.uploader.name}</td>
                <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{formatDateTime(d.createdAt)}</td>
                <td className="px-4 py-3 text-right">
                  <form action={deleteDocument}>
                    <input type="hidden" name="id" value={d.id} />
                    <button className="text-xs text-slate-400 hover:text-red-600" title="Sil">✕</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
