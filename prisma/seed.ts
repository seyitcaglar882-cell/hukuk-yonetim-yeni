import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminPass = await bcrypt.hash("admin123", 10);
  const lawyerPass = await bcrypt.hash("avukat123", 10);

  const admin = await prisma.user.upsert({
    where: { email: "mudur@buro.com" },
    update: {},
    create: {
      name: "Mustafa Tetik",
      email: "mudur@buro.com",
      password: adminPass,
      role: "ADMIN",
    },
  });

  const lawyer1 = await prisma.user.upsert({
    where: { email: "ayse@buro.com" },
    update: {},
    create: {
      name: "Av. Ayşe Yılmaz",
      email: "ayse@buro.com",
      password: lawyerPass,
      role: "LAWYER",
    },
  });

  const lawyer2 = await prisma.user.upsert({
    where: { email: "mehmet@buro.com" },
    update: {},
    create: {
      name: "Av. Mehmet Demir",
      email: "mehmet@buro.com",
      password: lawyerPass,
      role: "LAWYER",
    },
  });

  // Örnek müvekkiller
  const client1 = await prisma.client.create({
    data: {
      name: "Mehmet Kaya",
      type: "INDIVIDUAL",
      phone: "0532 111 22 33",
      email: "mehmet.kaya@example.com",
      identNo: "12345678901",
      mtFlag: true,
      createdById: lawyer1.id,
    },
  });

  const client2 = await prisma.client.create({
    data: {
      name: "Demirci İnşaat A.Ş.",
      type: "COMPANY",
      phone: "0212 444 55 66",
      email: "info@demirci.com",
      identNo: "1234567890",
      address: "Maslak, İstanbul",
      mtFlag: true,
      createdById: lawyer2.id,
    },
  });

  const now = new Date();
  const days = (n: number) => new Date(now.getTime() + n * 24 * 60 * 60 * 1000);

  // Örnek dosyalar
  const case1 = await prisma.case.create({
    data: {
      fileNo: "2026/0001",
      title: "Kaya - Alacak Davası",
      type: "HUKUK",
      status: "OPEN",
      court: "İstanbul 3. Asliye Hukuk Mahkemesi",
      courtCaseNo: "2026/1001",
      clientId: client1.id,
      lawyerId: lawyer1.id,
      description: "Sözleşmeden kaynaklı alacak davası.",
    },
  });

  const case2 = await prisma.case.create({
    data: {
      fileNo: "2026/0002",
      title: "Demirci İnşaat - İcra Takibi",
      type: "ICRA",
      status: "OPEN",
      court: "İstanbul 7. İcra Hukuk Mahkemesi",
      courtCaseNo: "2026/1452",
      clientId: client2.id,
      lawyerId: lawyer2.id,
      description: "Kambiyo senedine dayalı icra takibi.",
    },
  });

  await prisma.event.createMany({
    data: [
      { caseId: case1.id, type: "DURUSMA", date: days(3), location: "İstanbul 3. Asliye Hukuk Mahkemesi", description: "2. celse" },
      { caseId: case2.id, type: "TOPLANTI", date: days(5), location: "Büro", description: "Müvekkil ile durum değerlendirmesi" },
      { caseId: case2.id, type: "DURUSMA", date: days(10), location: "İstanbul 7. İcra Hukuk Mahkemesi" },
    ],
  });

  await prisma.task.createMany({
    data: [
      { title: "İtiraz dilekçesi sun", dueDate: days(7), priority: "HIGH", caseId: case2.id, assigneeId: lawyer2.id },
      { title: "Tanık listesi hazırla", dueDate: days(4), priority: "MEDIUM", caseId: case1.id, assigneeId: lawyer1.id },
      { title: "Delil dosyasını tara ve arşivle", dueDate: days(13), priority: "LOW", caseId: case1.id, assigneeId: lawyer1.id },
    ],
  });

  await prisma.activity.create({
    data: { action: "Sistem kuruldu, örnek veriler yüklendi", entity: "sistem", userId: admin.id },
  });

  console.log("Seed tamamlandı.");
  console.log("Giriş bilgileri:");
  console.log("  Büro Müdürü: mudur@buro.com / admin123");
  console.log("  Avukat:      ayse@buro.com / avukat123");
  console.log("  Avukat:      mehmet@buro.com / avukat123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
