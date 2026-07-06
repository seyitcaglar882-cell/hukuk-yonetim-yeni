import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { caseVisibleWhere, clientVisibleWhere } from "@/lib/visibility";
import { mtName } from "@/lib/labels";
import CaseForm from "@/components/CaseForm";

export default async function EditCasePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const [c, rawClients, lawyers] = await Promise.all([
    prisma.case.findFirst({ where: { id, AND: caseVisibleWhere(session) } }),
    prisma.client.findMany({ where: clientVisibleWhere(session), orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);
  if (!c) notFound();
  const clients = rawClients.map((cl) => ({ id: cl.id, name: mtName(cl) }));

  return (
    <div className="space-y-5">
      <div>
        <Link href={`/dosyalar/${c.id}`} className="text-sm text-slate-500 hover:text-navy-600">
          ← {c.fileNo}
        </Link>
        <h1 className="text-2xl font-semibold text-slate-800 mt-1">Dosyayı Düzenle</h1>
      </div>
      <CaseForm clients={clients} lawyers={lawyers} initial={c} />
    </div>
  );
}
