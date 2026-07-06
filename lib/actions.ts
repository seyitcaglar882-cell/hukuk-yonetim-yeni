"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { createSession, destroySession, requireSession } from "./auth";
import { logActivity } from "./activity";
import { canSeeCase } from "./visibility";
import type { CaseStatus, CaseType, ClientType, EventType, TaskPriority, TaskStatus, Role } from "@prisma/client";

// ---------- Auth ----------

export async function login(_prev: { error?: string } | undefined, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.active || !(await bcrypt.compare(password, user.password))) {
    return { error: "E-posta veya şifre hatalı." };
  }

  await createSession({ id: user.id, name: user.name, email: user.email, role: user.role });
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

// ---------- Müvekkil ----------

export async function saveClient(formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id") ?? "");
  // Müdürün oluşturduğu müvekkil her zaman MT işaretlidir (aksi halde kendisi göremez)
  const mtFlag = session.role === "ADMIN" ? true : formData.get("mtFlag") === "on";
  const data = {
    name: String(formData.get("name") ?? "").trim(),
    type: String(formData.get("type") ?? "INDIVIDUAL") as ClientType,
    phone: String(formData.get("phone") ?? "").trim() || null,
    email: String(formData.get("email") ?? "").trim() || null,
    address: String(formData.get("address") ?? "").trim() || null,
    identNo: String(formData.get("identNo") ?? "").trim() || null,
    notes: String(formData.get("notes") ?? "").trim() || null,
    mtFlag,
  };
  if (!data.name) return;

  if (id) {
    await prisma.client.update({ where: { id }, data });
    await logActivity(session.id, `Müvekkil güncellendi: ${data.name}`, "müvekkil", id, mtFlag);
  } else {
    const client = await prisma.client.create({ data: { ...data, createdById: session.id } });
    await logActivity(session.id, `Yeni müvekkil eklendi: ${data.name}`, "müvekkil", client.id, mtFlag);
  }
  revalidatePath("/muvekkiller");
  redirect("/muvekkiller");
}

// ---------- Dosya ----------

async function nextFileNo(): Promise<string> {
  const year = new Date().getFullYear();
  const last = await prisma.case.findFirst({
    where: { fileNo: { startsWith: `${year}/` } },
    orderBy: { fileNo: "desc" },
  });
  const seq = last ? parseInt(last.fileNo.split("/")[1], 10) + 1 : 1;
  return `${year}/${String(seq).padStart(4, "0")}`;
}

export async function saveCase(formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "OPEN") as CaseStatus;
  const data = {
    title: String(formData.get("title") ?? "").trim(),
    type: String(formData.get("type") ?? "HUKUK") as CaseType,
    status,
    court: String(formData.get("court") ?? "").trim() || null,
    courtCaseNo: String(formData.get("courtCaseNo") ?? "").trim() || null,
    uyapNo: String(formData.get("uyapNo") ?? "").trim() || null,
    description: String(formData.get("description") ?? "").trim() || null,
    clientId: String(formData.get("clientId") ?? ""),
    lawyerId: String(formData.get("lawyerId") ?? ""),
    closedAt: status === "CLOSED" ? new Date() : null,
  };
  if (!data.title || !data.clientId || !data.lawyerId) return;

  const client = await prisma.client.findUnique({ where: { id: data.clientId } });
  if (!client) return;
  // Müdür yalnızca MT müvekkillere dosya açabilir; avukat göremediği müvekkile dosya açamaz
  if (session.role === "ADMIN" && !client.mtFlag) return;
  if (session.role !== "ADMIN" && !client.mtFlag && client.createdById !== session.id) return;

  let caseId = id;
  if (id) {
    await prisma.case.update({ where: { id }, data });
    await logActivity(session.id, `Dosya güncellendi: ${data.title}`, "dosya", id, client.mtFlag);
  } else {
    const created = await prisma.case.create({ data: { ...data, fileNo: await nextFileNo() } });
    caseId = created.id;
    await logActivity(session.id, `Yeni dosya açıldı: ${created.fileNo} — ${data.title}`, "dosya", created.id, client.mtFlag);
  }
  revalidatePath("/dosyalar");
  redirect(`/dosyalar/${caseId}`);
}

// ---------- Duruşma / Etkinlik ----------

export async function addEvent(formData: FormData) {
  const session = await requireSession();
  const caseId = String(formData.get("caseId") ?? "");
  const date = String(formData.get("date") ?? "");
  if (!caseId || !date) return;

  const kase = await prisma.case.findUnique({ where: { id: caseId }, include: { client: true } });
  if (!kase || !canSeeCase(session, kase)) return;

  const event = await prisma.event.create({
    data: {
      caseId,
      type: String(formData.get("type") ?? "DURUSMA") as EventType,
      date: new Date(date),
      location: String(formData.get("location") ?? "").trim() || null,
      description: String(formData.get("description") ?? "").trim() || null,
    },
  });
  await logActivity(session.id, `Etkinlik eklendi (${kase.fileNo})`, "etkinlik", event.id, kase.client.mtFlag);
  revalidatePath(`/dosyalar/${caseId}`);
  revalidatePath("/takvim");
}

export async function toggleEvent(formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id") ?? "");
  const event = await prisma.event.findUnique({
    where: { id },
    include: { case: { include: { client: true } } },
  });
  if (!event || !canSeeCase(session, event.case)) return;
  await prisma.event.update({ where: { id }, data: { completed: !event.completed } });
  revalidatePath(`/dosyalar/${event.caseId}`);
  revalidatePath("/takvim");
}

export async function deleteEvent(formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id") ?? "");
  const event = await prisma.event.findUnique({
    where: { id },
    include: { case: { include: { client: true } } },
  });
  if (!event || !canSeeCase(session, event.case)) return;
  await prisma.event.delete({ where: { id } });
  await logActivity(session.id, `Etkinlik silindi (${event.case.fileNo})`, "etkinlik", id, event.case.client.mtFlag);
  revalidatePath(`/dosyalar/${event.caseId}`);
  revalidatePath("/takvim");
}

// ---------- Görev ----------

export async function addTask(formData: FormData) {
  const session = await requireSession();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const caseId = String(formData.get("caseId") ?? "") || null;
  const dueDate = String(formData.get("dueDate") ?? "");

  let adminVisible = true;
  if (caseId) {
    const kase = await prisma.case.findUnique({ where: { id: caseId }, include: { client: true } });
    if (!kase || !canSeeCase(session, kase)) return;
    adminVisible = kase.client.mtFlag;
  }

  const task = await prisma.task.create({
    data: {
      title,
      description: String(formData.get("description") ?? "").trim() || null,
      dueDate: dueDate ? new Date(dueDate) : null,
      priority: String(formData.get("priority") ?? "MEDIUM") as TaskPriority,
      caseId,
      assigneeId: String(formData.get("assigneeId") ?? "") || session.id,
    },
  });
  await logActivity(session.id, `Görev oluşturuldu: ${title}`, "görev", task.id, adminVisible);
  revalidatePath("/gorevler");
  if (caseId) revalidatePath(`/dosyalar/${caseId}`);
}

function canTouchTask(
  session: { id: string; role: "ADMIN" | "LAWYER" },
  task: { assigneeId: string; case: { lawyerId: string; client: { mtFlag: boolean; createdById: string | null } } | null }
): boolean {
  if (task.assigneeId === session.id) return true;
  return task.case ? canSeeCase(session as Parameters<typeof canSeeCase>[0], task.case) : false;
}

export async function setTaskStatus(formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "PENDING") as TaskStatus;
  const existing = await prisma.task.findUnique({
    where: { id },
    include: { case: { include: { client: true } } },
  });
  if (!existing || !canTouchTask(session, existing)) return;
  const task = await prisma.task.update({ where: { id }, data: { status } });
  if (status === "DONE") {
    await logActivity(session.id, `Görev tamamlandı: ${task.title}`, "görev", id, existing.case?.client.mtFlag ?? true);
  }
  revalidatePath("/gorevler");
  if (task.caseId) revalidatePath(`/dosyalar/${task.caseId}`);
}

export async function deleteTask(formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id") ?? "");
  const existing = await prisma.task.findUnique({
    where: { id },
    include: { case: { include: { client: true } } },
  });
  if (!existing || !canTouchTask(session, existing)) return;
  await prisma.task.delete({ where: { id } });
  await logActivity(session.id, `Görev silindi: ${existing.title}`, "görev", id, existing.case?.client.mtFlag ?? true);
  revalidatePath("/gorevler");
  if (existing.caseId) revalidatePath(`/dosyalar/${existing.caseId}`);
}

// ---------- Dosya Notu ----------

export async function addNote(formData: FormData) {
  const session = await requireSession();
  const caseId = String(formData.get("caseId") ?? "");
  const content = String(formData.get("content") ?? "").trim();
  if (!caseId || !content) return;
  const kase = await prisma.case.findUnique({ where: { id: caseId }, include: { client: true } });
  if (!kase || !canSeeCase(session, kase)) return;
  await prisma.caseNote.create({ data: { caseId, content, userId: session.id } });
  await logActivity(session.id, "Dosyaya not eklendi", "not", caseId, kase.client.mtFlag);
  revalidatePath(`/dosyalar/${caseId}`);
}

// ---------- Belgeler ----------

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB

export async function uploadDocument(formData: FormData) {
  const session = await requireSession();
  const caseId = String(formData.get("caseId") ?? "");
  const file = formData.get("file") as File | null;
  if (!caseId || !file || file.size === 0 || file.size > MAX_FILE_SIZE) return;

  const kase = await prisma.case.findUnique({ where: { id: caseId }, include: { client: true } });
  if (!kase || !canSeeCase(session, kase)) return;

  const path = await import("path");
  const fs = await import("fs/promises");
  const crypto = await import("crypto");

  const uploadDir = path.join(process.cwd(), "uploads");
  await fs.mkdir(uploadDir, { recursive: true });

  const ext = path.extname(file.name).slice(0, 10);
  const storedName = `${crypto.randomBytes(16).toString("hex")}${ext}`;
  await fs.writeFile(path.join(uploadDir, storedName), Buffer.from(await file.arrayBuffer()));

  const doc = await prisma.document.create({
    data: {
      name: file.name,
      storedName,
      size: file.size,
      mimeType: file.type || "application/octet-stream",
      caseId,
      uploaderId: session.id,
    },
  });
  await logActivity(session.id, `Belge yüklendi: ${file.name} (${kase.fileNo})`, "belge", doc.id, kase.client.mtFlag);
  revalidatePath(`/dosyalar/${caseId}`);
  revalidatePath("/belgeler");
}

export async function deleteDocument(formData: FormData) {
  const session = await requireSession();
  const id = String(formData.get("id") ?? "");
  const doc = await prisma.document.findUnique({
    where: { id },
    include: { case: { include: { client: true } } },
  });
  if (!doc || !canSeeCase(session, doc.case)) return;

  await prisma.document.delete({ where: { id } });
  const path = await import("path");
  const fs = await import("fs/promises");
  await fs.unlink(path.join(process.cwd(), "uploads", doc.storedName)).catch(() => {});

  await logActivity(session.id, `Belge silindi: ${doc.name} (${doc.case.fileNo})`, "belge", id, doc.case.client.mtFlag);
  revalidatePath(`/dosyalar/${doc.caseId}`);
  revalidatePath("/belgeler");
}

// ---------- E-posta Hatırlatması ----------

export async function sendReminders(): Promise<{ ok: boolean; message: string }> {
  const session = await requireSession();
  if (session.role !== "ADMIN") return { ok: false, message: "Yetkiniz yok." };

  const { smtpConfigured, getTransport, fromAddress } = await import("./mail");
  if (!smtpConfigured()) {
    return {
      ok: false,
      message: "SMTP ayarları yapılmamış. .env dosyasındaki SMTP_HOST, SMTP_USER ve SMTP_PASS alanlarını doldurun.",
    };
  }

  const now = new Date();
  const in3days = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

  const [events, tasks] = await Promise.all([
    prisma.event.findMany({
      where: { completed: false, date: { gte: now, lte: in3days } },
      include: { case: { include: { client: true, lawyer: true } } },
      orderBy: { date: "asc" },
    }),
    prisma.task.findMany({
      where: { status: { not: "DONE" }, dueDate: { lte: in3days } },
      include: { case: true, assignee: true },
      orderBy: { dueDate: "asc" },
    }),
  ]);

  // Avukat bazında grupla
  const perLawyer = new Map<string, { email: string; name: string; lines: string[] }>();
  const add = (id: string, email: string, name: string, line: string) => {
    if (!perLawyer.has(id)) perLawyer.set(id, { email, name, lines: [] });
    perLawyer.get(id)!.lines.push(line);
  };

  const fmt = (d: Date) =>
    d.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

  for (const e of events) {
    add(
      e.case.lawyerId,
      e.case.lawyer.email,
      e.case.lawyer.name,
      `• ${fmt(e.date)} — ${e.case.fileNo} ${e.case.client.name}${e.location ? ` (${e.location})` : ""}`
    );
  }
  for (const t of tasks) {
    const overdue = t.dueDate && t.dueDate < now ? " [GECİKMİŞ]" : "";
    add(
      t.assigneeId,
      t.assignee.email,
      t.assignee.name,
      `• Görev: ${t.title}${t.case ? ` (${t.case.fileNo})` : ""} — son gün ${t.dueDate ? fmt(t.dueDate) : "-"}${overdue}`
    );
  }

  if (perLawyer.size === 0) {
    return { ok: true, message: "Önümüzdeki 3 gün içinde hatırlatılacak etkinlik veya görev yok." };
  }

  const transport = getTransport();
  let sent = 0;
  const errors: string[] = [];
  for (const { email, name, lines } of perLawyer.values()) {
    try {
      await transport.sendMail({
        from: fromAddress(),
        to: email,
        subject: "Hukuk Bürosu — Yaklaşan duruşma ve görev hatırlatması",
        text: `Sayın ${name},\n\nÖnümüzdeki 3 gün içindeki duruşma, etkinlik ve görevleriniz:\n\n${lines.join("\n")}\n\nHukuk Bürosu Yönetim Sistemi`,
      });
      sent++;
    } catch (err) {
      errors.push(`${email}: ${err instanceof Error ? err.message : "gönderilemedi"}`);
    }
  }

  await logActivity(session.id, `E-posta hatırlatması gönderildi (${sent} kişi)`, "bildirim");
  return errors.length
    ? { ok: sent > 0, message: `${sent} e-posta gönderildi, ${errors.length} hata: ${errors.join("; ")}` }
    : { ok: true, message: `${sent} kişiye hatırlatma e-postası gönderildi.` };
}

// ---------- Kullanıcı (yalnızca Büro Müdürü) ----------

export async function saveUser(formData: FormData) {
  const session = await requireSession();
  if (session.role !== "ADMIN") return;

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "LAWYER") as Role;
  if (!name || !email) return;

  if (id) {
    const data: { name: string; email: string; role: Role; password?: string } = { name, email, role };
    if (password) data.password = await bcrypt.hash(password, 10);
    await prisma.user.update({ where: { id }, data });
    await logActivity(session.id, `Kullanıcı güncellendi: ${name}`, "kullanıcı", id);
  } else {
    if (!password) return;
    const user = await prisma.user.create({
      data: { name, email, role, password: await bcrypt.hash(password, 10) },
    });
    await logActivity(session.id, `Yeni kullanıcı eklendi: ${name}`, "kullanıcı", user.id);
  }
  revalidatePath("/kullanicilar");
  redirect("/kullanicilar");
}

export async function toggleUserActive(formData: FormData) {
  const session = await requireSession();
  if (session.role !== "ADMIN") return;
  const id = String(formData.get("id") ?? "");
  if (id === session.id) return; // kendini pasife alamaz
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return;
  await prisma.user.update({ where: { id }, data: { active: !user.active } });
  await logActivity(
    session.id,
    `Kullanıcı ${user.active ? "pasife alındı" : "aktifleştirildi"}: ${user.name}`,
    "kullanıcı",
    id
  );
  revalidatePath("/kullanicilar");
}
