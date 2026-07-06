import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { clientVisibleWhere } from "@/lib/visibility";
import { mtName } from "@/lib/labels";
import CaseForm from "@/components/CaseForm";

export default async function NewCasePage() {
  const session = await requireSession();
  const [rawClients, lawyers] = await Promise.all([
    prisma.client.findMany({ where: clientVisibleWhere(session), orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);
  const clients = rawClients.map((c) => ({ id: c.id, name: mtName(c) }));

  return (
    <div className="space-y-5">
      <div>
        <Link href="/dosyalar" className="text-sm text-slate-500 hover:text-navy-600">← Dosyalar</Link>
        <h1 className="text-2xl font-semibold text-slate-800 mt-1">Yeni Dosya Aç</h1>
        <p className="text-sm text-slate-500 mt-1">Dosya numarası otomatik verilir.</p>
      </div>
      {clients.length === 0 ? (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-5 text-sm max-w-3xl">
          Dosya açabilmek için önce bir müvekkil kaydı gerekli.{" "}
          <Link href="/muvekkiller/yeni" className="font-medium underline">Müvekkil ekle →</Link>
        </div>
      ) : (
        <CaseForm clients={clients} lawyers={lawyers} />
      )}
    </div>
  );
}
