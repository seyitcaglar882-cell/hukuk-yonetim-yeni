import Link from "next/link";
import ClientForm from "@/components/ClientForm";
import { requireSession } from "@/lib/auth";

export default async function NewClientPage() {
  const session = await requireSession();
  return (
    <div className="space-y-5">
      <div>
        <Link href="/muvekkiller" className="text-sm text-slate-500 hover:text-navy-600">← Müvekkiller</Link>
        <h1 className="text-2xl font-semibold text-slate-800 mt-1">Yeni Müvekkil</h1>
      </div>
      <ClientForm isAdmin={session.role === "ADMIN"} />
    </div>
  );
}
