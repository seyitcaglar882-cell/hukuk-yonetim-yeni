// Railway Postgres'te yeni_hukuk veritabanını oluşturur, şemayı ve seed verisini yükler.
// `railway run -s Postgres -- node prisma/railway-setup.mjs` ile çalıştırılır;
// bağlantı bilgisi ortam değişkeninden okunur, hiçbir yere yazdırılmaz.
import { execFileSync, execSync } from "child_process";

const publicUrl = process.env.DATABASE_PUBLIC_URL;
if (!publicUrl) {
  console.error("DATABASE_PUBLIC_URL bulunamadı. Bu betik 'railway run -s Postgres' ile çalıştırılmalı.");
  process.exit(1);
}

const PSQL = "C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe";

try {
  execFileSync(PSQL, [publicUrl, "-c", "CREATE DATABASE yeni_hukuk;"], { stdio: ["ignore", "inherit", "pipe"] });
  console.log("Veritabanı oluşturuldu: yeni_hukuk");
} catch (err) {
  const msg = err.stderr ? err.stderr.toString() : "";
  if (msg.includes("already exists") || msg.includes("zaten mevcut")) {
    console.log("Veritabanı zaten mevcut, devam ediliyor.");
  } else {
    console.error("CREATE DATABASE başarısız (mesaj gizlendi, kimlik bilgisi içerebilir).");
    process.exit(1);
  }
}

const url = new URL(publicUrl);
url.pathname = "/yeni_hukuk";
const env = { ...process.env, DATABASE_URL: url.toString() };

console.log("Şema uygulanıyor (prisma db push)...");
execSync("npx prisma db push --skip-generate", { stdio: ["ignore", "inherit", "inherit"], env });

console.log("Seed verisi yükleniyor...");
execSync("npx tsx prisma/seed.ts", { stdio: ["ignore", "inherit", "inherit"], env });

console.log("Railway veritabanı hazır.");
