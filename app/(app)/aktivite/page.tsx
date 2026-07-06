import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { formatDateTime } from "@/lib/labels";

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ sayfa?: string }>;
}) {
  const session = await requireSession();
  if (session.role !== "ADMIN") redirect("/");

  const { sayfa } = await searchParams;
  const page = Math.max(parseInt(sayfa ?? "1", 10) || 1, 1);
  const pageSize = 30;

  // Özel (MT olmayan) müvekkillere ait hareketler müdüre gösterilmez
  const [activities, total] = await Promise.all([
    prisma.activity.findMany({
      where: { adminVisible: true },
      include: { user: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.activity.count({ where: { adminVisible: true } }),
  ]);
  const totalPages = Math.max(Math.ceil(total / pageSize), 1);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold text-slate-800">Aktivite Kaydı</h1>
      <p className="text-sm text-slate-500 -mt-3">
        Sistemdeki tüm işlemler burada listelenir. Toplam {total} kayıt.
      </p>

      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="px-4 py-3">Tarih</th>
              <th className="px-4 py-3">Kullanıcı</th>
              <th className="px-4 py-3">İşlem</th>
              <th className="px-4 py-3">Kategori</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {activities.map((a) => (
              <tr key={a.id} className="hover:bg-slate-50">
                <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{formatDateTime(a.createdAt)}</td>
                <td className="px-4 py-2.5 font-medium text-slate-700 whitespace-nowrap">{a.user.name}</td>
                <td className="px-4 py-2.5 text-slate-700">{a.action}</td>
                <td className="px-4 py-2.5">
                  <span className="inline-block rounded-full bg-slate-100 text-slate-600 px-2.5 py-0.5 text-xs">
                    {a.entity}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex gap-2 text-sm">
          {page > 1 && (
            <a href={`/aktivite?sayfa=${page - 1}`} className="rounded-lg bg-white border border-slate-300 px-4 py-2 text-slate-600">
              ← Önceki
            </a>
          )}
          <span className="px-4 py-2 text-slate-500">Sayfa {page} / {totalPages}</span>
          {page < totalPages && (
            <a href={`/aktivite?sayfa=${page + 1}`} className="rounded-lg bg-white border border-slate-300 px-4 py-2 text-slate-600">
              Sonraki →
            </a>
          )}
        </div>
      )}
    </div>
  );
}
