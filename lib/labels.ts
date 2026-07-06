export const caseTypeLabels: Record<string, string> = {
  HUKUK: "Hukuk",
  CEZA: "Ceza",
  ICRA: "İcra",
  IDARE: "İdare",
  IS: "İş",
  AILE: "Aile",
  TICARET: "Ticaret",
  DANISMANLIK: "Danışmanlık",
  DIGER: "Diğer",
};

export const caseStatusLabels: Record<string, string> = {
  OPEN: "Açık",
  CLOSED: "Kapalı",
  SUSPENDED: "Beklemede",
};

export const eventTypeLabels: Record<string, string> = {
  DURUSMA: "Duruşma",
  KESIF: "Keşif",
  TOPLANTI: "Toplantı",
  SURE: "Süre",
  DIGER: "Diğer",
};

export const taskStatusLabels: Record<string, string> = {
  PENDING: "Bekliyor",
  IN_PROGRESS: "Devam Ediyor",
  DONE: "Tamamlandı",
};

export const taskPriorityLabels: Record<string, string> = {
  LOW: "Düşük",
  MEDIUM: "Orta",
  HIGH: "Yüksek",
};

export const clientTypeLabels: Record<string, string> = {
  INDIVIDUAL: "Gerçek Kişi",
  COMPANY: "Tüzel Kişi",
};

export const roleLabels: Record<string, string> = {
  ADMIN: "Büro Müdürü",
  LAWYER: "Avukat",
};

// MT * öneki: müvekkil büro müdürüne (Mustafa Tetik) aitse adının/dosyanın başına eklenir
export function mtName(client: { name: string; mtFlag: boolean }): string {
  return client.mtFlag ? `MT * ${client.name}` : client.name;
}

export function mtTitle(title: string, mtFlag: boolean): string {
  return mtFlag ? `MT * ${title}` : title;
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function daysUntil(date: Date | string): number {
  const target = new Date(date);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function daysUntilLabel(date: Date | string): string {
  const d = daysUntil(date);
  if (d < 0) return `${-d} gün geçti`;
  if (d === 0) return "Bugün";
  if (d === 1) return "Yarın";
  return `${d} gün`;
}
