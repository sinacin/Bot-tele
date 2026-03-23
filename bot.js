const TelegramBot = require("node-telegram-bot-api");
const axios = require("axios");
const { config } = require("./config");

const bot = new TelegramBot(config.botToken, { polling: true });

const api = axios.create({
  baseURL: config.apiUrl,
  headers: {
    "api-key": "ZackGanteng",
    "Content-Type": "application/json"
  }
});

const helpMessage = `
Daftar Perintah Operasional Bot Gateway:

Informasi Sistem:
/start - Inisialisasi layanan
/status - Memeriksa status koneksi saat ini
/info - Informasi detail perangkat
/ping - Uji latensi sistem

Manajemen Koneksi:
/qr - Mendapatkan kode QR otentikasi
/connect [nomor] - Menghubungkan nomor baru
/disconnect - Memutuskan koneksi saat ini
/reconnect - Memulai ulang sesi koneksi
/logout - Keluar dari sesi perangkat

Pengiriman Pesan:
/send [nomor] [pesan] - Mengirim pesan teks
/broadcast [pesan] - Mengirim pesan ke banyak nomor
/sendimage [nomor] [url] [keterangan] - Mengirim gambar via URL
/senddoc [nomor] [url] - Mengirim dokumen via URL
/sendlocation [nomor] [lat] [long] - Mengirim lokasi koordinat

Manajemen Akun & Keamanan:
/profile - Melihat profil WhatsApp yang terhubung
/setname [nama] - Mengubah nama profil
/setbio [teks] - Mengubah deskripsi profil
/block [nomor] - Memblokir nomor tertentu
/unblock [nomor] - Membuka blokir nomor tertentu
/clearchat [nomor] - Menghapus riwayat percakapan

Lain-lain:
/uptime - Melihat durasi aktif bot
/restart - Memuat ulang konfigurasi bot
`;

bot.onText(/\/start/, (msg) => {
  bot.sendMessage(msg.chat.id, helpMessage);
});

bot.onText(/\/status/, async (msg) => {
  try {
    const res = await api.get("/api/status");
    bot.sendMessage(msg.chat.id, "Laporan Status Sistem:\n" + JSON.stringify(res.data, null, 2));
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Kegagalan sistem saat mengambil data status.");
  }
});

bot.onText(/\/qr/, async (msg) => {
  try {
    const res = await api.get("/api/qr");
    let base64 = res.data.qr;
    if (!base64) return bot.sendMessage(msg.chat.id, "Kode QR tidak tersedia dalam basis data.");
    if (base64.startsWith("data:image")) base64 = base64.split(",")[1];
    const buffer = Buffer.from(base64, "base64");
    await bot.sendPhoto(msg.chat.id, buffer, { caption: "Silakan pindai kode QR melalui menu Perangkat Tertaut pada WhatsApp Anda." });
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Kegagalan sistem saat mengunduh kode QR.");
  }
});

bot.onText(/\/connect(?: (.+))?/, async (msg, match) => {
  const phone = match[1];
  if (!phone) return bot.sendMessage(msg.chat.id, "Instruksi tidak lengkap. Gunakan format: /connect [nomor]");
  try {
    const res = await api.post("/api/connect", { phoneNumber: phone });
    bot.sendMessage(msg.chat.id, "Proses koneksi berhasil diinisialisasi: " + res.data.message);
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Kegagalan inisialisasi koneksi nomor tujuan.");
  }
});

bot.onText(/\/send (.+)/, async (msg, match) => {
  const args = match[1].split(" ");
  const to = args.shift();
  const message = args.join(" ");
  if (!to || !message) return bot.sendMessage(msg.chat.id, "Format instruksi salah. Gunakan: /send [nomor] [pesan]");
  try {
    await api.post("/api/send-message", { to, message });
    bot.sendMessage(msg.chat.id, "Pesan teks berhasil dikirimkan ke nomor: " + to);
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Kegagalan pengiriman pesan teks.");
  }
});

bot.onText(/\/broadcast (.+)/, async (msg, match) => {
  const message = match[1];
  try {
    await api.post("/api/broadcast", { message });
    bot.sendMessage(msg.chat.id, "Pesan siaran telah diproses oleh sistem.");
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Gagal menjalankan perintah siaran.");
  }
});

bot.onText(/\/sendimage (.+)/, async (msg, match) => {
  const args = match[1].split(" ");
  const to = args[0];
  const url = args[1];
  const caption = args.slice(2).join(" ");
  try {
    await api.post("/api/send-image", { to, url, caption });
    bot.sendMessage(msg.chat.id, "Pesan gambar berhasil dikirimkan ke nomor: " + to);
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Kegagalan pengiriman pesan gambar.");
  }
});

bot.onText(/\/senddoc (.+)/, async (msg, match) => {
  const args = match[1].split(" ");
  const to = args[0];
  const url = args[1];
  try {
    await api.post("/api/send-doc", { to, url });
    bot.sendMessage(msg.chat.id, "Dokumen berhasil dikirimkan ke nomor: " + to);
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Kegagalan pengiriman dokumen.");
  }
});

bot.onText(/\/sendlocation (.+)/, async (msg, match) => {
  const args = match[1].split(" ");
  const to = args[0];
  const latitude = args[1];
  const longitude = args[2];
  try {
    await api.post("/api/send-location", { to, latitude, longitude });
    bot.sendMessage(msg.chat.id, "Koordinat lokasi berhasil dikirimkan ke nomor: " + to);
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Kegagalan pengiriman lokasi.");
  }
});

bot.onText(/\/info/, async (msg) => {
  try {
    const res = await api.get("/api/info");
    bot.sendMessage(msg.chat.id, "Informasi Perangkat:\n" + JSON.stringify(res.data, null, 2));
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Data informasi perangkat tidak ditemukan.");
  }
});

bot.onText(/\/profile/, async (msg) => {
  try {
    const res = await api.get("/api/profile");
    bot.sendMessage(msg.chat.id, "Profil Akun:\n" + JSON.stringify(res.data, null, 2));
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Gagal mengambil data profil.");
  }
});

bot.onText(/\/ping/, (msg) => {
  const start = Date.now();
  bot.sendMessage(msg.chat.id, "Memeriksa latensi...").then((sentMsg) => {
    const end = Date.now();
    bot.editMessageText(`Respon sistem: ${end - start} ms`, { chat_id: msg.chat.id, message_id: sentMsg.message_id });
  });
});

bot.onText(/\/reconnect/, async (msg) => {
  try {
    await api.post("/api/reconnect");
    bot.sendMessage(msg.chat.id, "Sistem sedang mencoba memulihkan koneksi.");
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Gagal melakukan proses pemulihan koneksi.");
  }
});

bot.onText(/\/logout/, async (msg) => {
  try {
    await api.post("/api/logout");
    bot.sendMessage(msg.chat.id, "Sesi telah diakhiri dan keluar dari perangkat.");
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Gagal melakukan proses keluar sesi.");
  }
});

bot.onText(/\/disconnect/, async (msg) => {
  try {
    await api.post("/api/disconnect");
    bot.sendMessage(msg.chat.id, "Koneksi WhatsApp telah diputuskan secara permanen.");
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Gagal memutuskan koneksi sistem.");
  }
});

bot.onText(/\/block (.+)/, async (msg, match) => {
  const phone = match[1];
  try {
    await api.post("/api/block", { phoneNumber: phone });
    bot.sendMessage(msg.chat.id, "Nomor " + phone + " telah berhasil diblokir.");
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Gagal melakukan pemblokiran nomor.");
  }
});

bot.onText(/\/unblock (.+)/, async (msg, match) => {
  const phone = match[1];
  try {
    await api.post("/api/unblock", { phoneNumber: phone });
    bot.sendMessage(msg.chat.id, "Blokir pada nomor " + phone + " telah dibuka.");
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Gagal membuka blokir nomor.");
  }
});

bot.onText(/\/setname (.+)/, async (msg, match) => {
  const name = match[1];
  try {
    await api.post("/api/set-name", { name });
    bot.sendMessage(msg.chat.id, "Nama profil berhasil diubah menjadi: " + name);
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Gagal mengubah nama profil.");
  }
});

bot.onText(/\/setbio (.+)/, async (msg, match) => {
  const bio = match[1];
  try {
    await api.post("/api/set-bio", { bio });
    bot.sendMessage(msg.chat.id, "Deskripsi profil berhasil diperbarui.");
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Gagal mengubah deskripsi profil.");
  }
});

bot.onText(/\/clearchat (.+)/, async (msg, match) => {
  const phone = match[1];
  try {
    await api.post("/api/clear-chat", { phoneNumber: phone });
    bot.sendMessage(msg.chat.id, "Riwayat percakapan dengan " + phone + " telah dibersihkan.");
  } catch (err) {
    bot.sendMessage(msg.chat.id, "Gagal membersihkan riwayat percakapan.");
  }
});

bot.onText(/\/uptime/, (msg) => {
  const uptime = process.uptime();
  const hours = Math.floor(uptime / 3600);
  const minutes = Math.floor((uptime % 3600) / 60);
  const seconds = Math.floor(uptime % 60);
  bot.sendMessage(msg.chat.id, `Durasi aktif sistem: ${hours} jam, ${minutes} menit, ${seconds} detik.`);
});

bot.onText(/\/restart/, (msg) => {
  bot.sendMessage(msg.chat.id, "Sistem akan dimuat ulang dalam beberapa saat.").then(() => {
    process.exit();
  });
});

console.log("Sistem Bot Telegram operasional dan berjalan.");