import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { saveUser, toggleUserActive } from "@/lib/actions";
import { formatDate, roleLabels } from "@/lib/labels";

const input =
  "rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500 bg-white";

export default async function UsersPage() {
  const session = await requireSession();
  if (session.role !== "ADMIN") redirect("/");

  const users = await prisma.user.findMany({
    include: { _count: { select: { cases: true, tasks: { where: { status: { not: "DONE" } } } } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold text-slate-800">Kullanıcılar</h1>

      {/* Yeni kullanıcı */}
      <form action={saveUser} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-2 items-end">
        <div className="flex-1 min-w-40">
          <label className="block text-xs text-slate-500 mb-1">Ad Soyad</label>
          <input name="name" required className={`${input} w-full`} placeholder="Av. Ad Soyad" />
        </div>
        <div className="flex-1 min-w-48">
          <label className="block text-xs text-slate-500 mb-1">E-posta</label>
          <input type="email" name="email" required className={`${input} w-full`} placeholder="ornek@buro.com" />
        </div>
        <div className="flex-1 min-w-36">
          <label className="block text-xs text-slate-500 mb-1">Şifre</label>
          <input type="password" name="password" required className={`${input} w-full`} />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Rol</label>
          <select name="role" defaultValue="LAWYER" className={input}>
            {Object.entries(roleLabels).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <button className="rounded-lg bg-navy-700 hover:bg-navy-800 text-white px-4 py-2 text-sm font-medium">
          + Ekle
        </button>
      </form>

      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="px-4 py-3">Ad Soyad</th>
              <th className="px-4 py-3">E-posta</th>
              <th className="px-4 py-3">Rol</th>
              <th className="px-4 py-3">Dosya</th>
              <th className="px-4 py-3">Açık Görev</th>
              <th className="px-4 py-3">Kayıt</th>
              <th className="px-4 py-3">Durum</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id} className={`hover:bg-slate-50 ${!u.active ? "opacity-50" : ""}`}>
                <td className="px-4 py-3 font-medium text-slate-800">{u.name}</td>
                <td className="px-4 py-3 text-slate-600">{u.email}</td>
                <td className="px-4 py-3 text-slate-600">{roleLabels[u.role]}</td>
                <td className="px-4 py-3 text-slate-600">{u._count.cases}</td>
                <td className="px-4 py-3 text-slate-600">{u._count.tasks}</td>
                <td className="px-4 py-3 text-slate-600">{formatDate(u.createdAt)}</td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      u.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {u.active ? "Aktif" : "Pasif"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {u.id !== session.id && (
                    <form action={toggleUserActive}>
                      <input type="hidden" name="id" value={u.id} />
                      <button className="text-xs text-slate-500 hover:text-navy-600 underline">
                        {u.active ? "Pasife al" : "Aktifleştir"}
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-400">
        Not: Pasife alınan kullanıcı giriş yapamaz; dosyaları sistemde kalır.
      </p>
    </div>
  );
}
