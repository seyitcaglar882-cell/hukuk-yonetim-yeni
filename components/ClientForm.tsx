import { saveClient } from "@/lib/actions";
import { clientTypeLabels } from "@/lib/labels";

export default function ClientForm({
  initial,
  isAdmin = false,
}: {
  initial?: {
    id: string;
    name: string;
    type: string;
    phone: string | null;
    email: string | null;
    address: string | null;
    identNo: string | null;
    notes: string | null;
    mtFlag: boolean;
  };
  isAdmin?: boolean;
}) {
  const input =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-500 bg-white";
  const label = "block text-sm font-medium text-slate-700 mb-1";

  return (
    <form action={saveClient} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 max-w-3xl">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className={label}>Ad Soyad / Ünvan *</label>
          <input name="name" required defaultValue={initial?.name} className={input} />
        </div>
        <div>
          <label className={label}>Tür</label>
          <select name="type" defaultValue={initial?.type ?? "INDIVIDUAL"} className={input}>
            {Object.entries(clientTypeLabels).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>Telefon</label>
          <input name="phone" defaultValue={initial?.phone ?? ""} className={input} />
        </div>
        <div>
          <label className={label}>E-posta</label>
          <input type="email" name="email" defaultValue={initial?.email ?? ""} className={input} />
        </div>
        <div>
          <label className={label}>TC Kimlik / Vergi No</label>
          <input name="identNo" defaultValue={initial?.identNo ?? ""} className={input} />
        </div>
        <div>
          <label className={label}>Adres</label>
          <input name="address" defaultValue={initial?.address ?? ""} className={input} />
        </div>
      </div>
      <div>
        <label className={label}>Notlar</label>
        <textarea name="notes" rows={3} defaultValue={initial?.notes ?? ""} className={input} />
      </div>

      <label className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 cursor-pointer">
        <input
          type="checkbox"
          name="mtFlag"
          defaultChecked={isAdmin || initial?.mtFlag}
          disabled={isAdmin}
          className="mt-0.5 h-4 w-4 accent-navy-700"
        />
        <span className="text-sm">
          <span className="font-medium text-slate-800">MT * — Büro Müdürüne (Mustafa Tetik) ait</span>
          <span className="block text-xs text-slate-500 mt-0.5">
            İşaretlenirse müvekkilin ve tüm dosyalarının başında &quot;MT *&quot; kodu görünür ve büro müdürü
            tarafından görülebilir. İşaretlenmezse müvekkili yalnızca oluşturan avukat görür.
          </span>
        </span>
      </label>
      {isAdmin && <input type="hidden" name="mtFlag" value="on" />}
      <button type="submit" className="rounded-lg bg-navy-700 hover:bg-navy-800 text-white px-5 py-2 text-sm font-medium">
        {initial ? "Güncelle" : "Kaydet"}
      </button>
    </form>
  );
}
