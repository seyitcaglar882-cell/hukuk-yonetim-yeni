import { saveCase } from "@/lib/actions";
import { caseTypeLabels, caseStatusLabels } from "@/lib/labels";

type Option = { id: string; name: string };

export default function CaseForm({
  clients,
  lawyers,
  initial,
}: {
  clients: Option[];
  lawyers: Option[];
  initial?: {
    id: string;
    title: string;
    type: string;
    status: string;
    court: string | null;
    courtCaseNo: string | null;
    uyapNo: string | null;
    description: string | null;
    clientId: string;
    lawyerId: string;
  };
}) {
  const input =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500 bg-white";
  const label = "block text-sm font-medium text-slate-700 mb-1";

  return (
    <form action={saveCase} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 max-w-3xl">
      {initial && <input type="hidden" name="id" value={initial.id} />}

      <div>
        <label className={label}>Dosya Başlığı *</label>
        <input name="title" required defaultValue={initial?.title} className={input} placeholder="Örn: Kaya - Alacak Davası" />
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className={label}>Müvekkil *</label>
          <select name="clientId" required defaultValue={initial?.clientId ?? ""} className={input}>
            <option value="" disabled>Seçiniz</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>Sorumlu Avukat *</label>
          <select name="lawyerId" required defaultValue={initial?.lawyerId ?? ""} className={input}>
            <option value="" disabled>Seçiniz</option>
            {lawyers.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>Dosya Türü</label>
          <select name="type" defaultValue={initial?.type ?? "HUKUK"} className={input}>
            {Object.entries(caseTypeLabels).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>Durum</label>
          <select name="status" defaultValue={initial?.status ?? "OPEN"} className={input}>
            {Object.entries(caseStatusLabels).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>Mahkeme / Kurum</label>
          <input name="court" defaultValue={initial?.court ?? ""} className={input} placeholder="Örn: İstanbul 3. Asliye Hukuk Mahkemesi" />
        </div>
        <div>
          <label className={label}>Mahkeme Esas No</label>
          <input name="courtCaseNo" defaultValue={initial?.courtCaseNo ?? ""} className={input} placeholder="Örn: 2026/1234" />
        </div>
        <div>
          <label className={label}>UYAP Dosya No</label>
          <input name="uyapNo" defaultValue={initial?.uyapNo ?? ""} className={input} placeholder="UYAP'taki dosya numarası" />
        </div>
      </div>

      <div>
        <label className={label}>Açıklama</label>
        <textarea name="description" rows={4} defaultValue={initial?.description ?? ""} className={input} placeholder="Dosya hakkında kısa açıklama..." />
      </div>

      <div className="flex gap-3 pt-2">
        <button type="submit" className="rounded-lg bg-navy-700 hover:bg-navy-800 text-white px-5 py-2 text-sm font-medium">
          {initial ? "Güncelle" : "Dosya Aç"}
        </button>
      </div>
    </form>
  );
}
