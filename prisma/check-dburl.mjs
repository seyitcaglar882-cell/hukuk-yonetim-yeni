// DATABASE_URL'in Railway referanslarının çözümlendiğini gizli bilgi yazdırmadan doğrular.
const u = process.env.DATABASE_URL || "";
if (u.includes("${{") || u === "") {
  console.log("HATA: referans çözümlenmemiş veya boş");
  process.exit(1);
}
try {
  const p = new URL(u);
  console.log(
    `Çözümlendi. host=${p.hostname} db=${p.pathname} kullanıcı_var=${p.username.length > 0} şifre_var=${p.password.length > 0}`
  );
} catch {
  console.log("HATA: geçersiz URL");
  process.exit(1);
}
