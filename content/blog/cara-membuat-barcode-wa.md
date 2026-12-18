---
title: "Cara Membuat Barcode WA untuk Jualan: Langsung Chat dengan Pesan Otomatis (2026)"
seoTitle: "Cara Membuat Barcode WA untuk Jualan (2026)"
description: "Buat barcode WA (QR code WhatsApp) yang langsung membuka chat ke nomor toko kamu, lengkap dengan pesan otomatis. Cara bikin link wa.me, mengubahnya jadi barcode, dan mencetaknya di kemasan atau meja kasir."
date: "2026-12-21"
tags: ["whatsapp", "qr code", "umkm", "bahasa indonesia", "guide"]
lang: "id"
published: true
---

Barcode WA adalah QR code yang begitu di-scan langsung membuka chat WhatsApp ke nomor toko kamu. Kalau dibuat dengan benar, kolom chat pembeli sudah terisi pesan seperti "Halo kak, saya mau pesan". Pembeli tinggal tekan kirim. Barcode seperti ini biasa ditempel di kemasan, stiker etalase, kartu ucapan di dalam paket, banner, atau meja kasir.

Membuatnya gratis dan tidak perlu aplikasi tambahan. Caranya: bikin link `wa.me` dulu, baru ubah link itu jadi QR code. Panduan ini menjelaskan dua langkah itu, ditambah hal yang jarang dibahas tutorial lain: apa yang terjadi kalau nomor atau promo kamu berubah setelah stiker sudah dicetak, dan cara memasang barcode WA di dekat QRIS tanpa membuat pembeli bingung.

Kami yang membuat iShortn, jadi di bagian akhir ada contoh memakai iShortn. Langkah 1 dan 2 bisa kamu kerjakan dengan alat apa pun.

## Barcode WA bawaan vs barcode wa.me

Di aplikasi WhatsApp sudah ada QR code bawaan: buka **Setelan**, lalu ketuk ikon QR di sebelah nama kamu. Masalahnya, QR itu untuk **menambah kontak**. Pembeli yang scan harus menyimpan nomor kamu dulu, dan tidak ada pesan yang terisi otomatis. QR itu juga cuma bisa dibaca kamera WhatsApp, padahal banyak orang scan pakai kamera HP biasa.

Barcode wa.me berbeda. Isinya link `wa.me/62812...`, jadi bisa dibaca kamera HP apa pun, langsung membuka chat, dan bisa membawa pesan otomatis. Untuk jualan, pakai yang ini.

| | QR bawaan WhatsApp | Barcode dari link wa.me |
|---|---|---|
| Yang terjadi saat di-scan | Menambah kontak | Langsung membuka chat |
| Pesan otomatis | Tidak ada | Bisa |
| Bisa di-scan kamera HP biasa | Tidak selalu | Bisa |
| Pesan beda untuk tiap tempat | Tidak | Bisa, satu link per tempat |

## Langkah 1: Bikin link wa.me

Formatnya `https://wa.me/` lalu nomor WhatsApp kamu dalam format internasional. Aturannya, sesuai [Pusat Bantuan WhatsApp](https://faq.whatsapp.com/5913398998672934):

- Ganti angka 0 di depan dengan kode negara 62. Jadi `0812-3456-7890` ditulis `6281234567890`.
- Jangan pakai tanda `+`, spasi, tanda hubung atau kurung.

Contoh: `https://wa.me/6281234567890`

Untuk pesan otomatis, tambahkan `?text=` lalu pesannya. Spasi ditulis `%20`, dan baris baru ditulis `%0A`:

`https://wa.me/6281234567890?text=Halo%20kak%2C%20saya%20mau%20pesan`

Menulis `%20` satu per satu memang merepotkan. Lebih gampang pakai [generator link WhatsApp](/whatsapp-link-generator) kami (tampilannya dalam bahasa Inggris): isi nomor dan pesan, lalu link dan QR code-nya langsung jadi. Gratis, tanpa daftar.

Sebelum lanjut, buka link itu sendiri di HP. Pastikan chat ke nomor yang benar yang terbuka dan pesannya muncul utuh. Pesan otomatis cuma mengisi kolom chat. Pembeli tetap harus menekan kirim, dan mereka bisa mengubah pesannya dulu.

Tiga kesalahan yang paling sering terjadi:

1. **Nomor masih diawali 0 atau +62.** Link tidak akan membuka chat yang benar. Tulis `62` tanpa plus.
2. **Pesan terlalu panjang.** Semakin panjang pesannya, semakin panjang link-nya, dan QR code-nya jadi semakin rapat. Satu kalimat sudah cukup.
3. **Memakai nomor pribadi yang nanti diganti.** Kalau nomor toko pindah, semua barcode yang sudah dicetak ikut mati. Solusinya ada di langkah 3.

### Kalau kamu pakai WhatsApp Business

Aplikasi WhatsApp Business punya fitur **Tautan pendek** (short link) di menu alat bisnis. Fitur ini membuat link berbentuk `wa.me/message/...` dengan satu pesan default, plus QR code-nya. Letak menunya bisa sedikit berbeda tergantung versi aplikasi. Fitur ini praktis kalau kamu cuma butuh satu pesan. Kalau kamu ingin pesan berbeda untuk kemasan, banner dan bio Instagram, pakai link wa.me biasa seperti di atas.

## Langkah 2: Ubah link jadi barcode

Tempel link wa.me ke pembuat QR code mana pun. Kamu bisa pakai [pembuat QR code](/qr-code-generator) iShortn, Canva, atau generator lain. Unduh hasilnya dalam format PNG untuk dibagikan di HP, atau SVG untuk dicetak. SVG tetap tajam di ukuran berapa pun, dari stiker kecil sampai spanduk.

QR code yang langsung berisi link wa.me disebut QR statis. Gratis, dan tidak bergantung pada layanan mana pun. Kekurangannya, isinya terkunci. Begitu dicetak, nomor dan pesannya tidak bisa diubah lagi, dan kamu tidak tahu berapa orang yang sudah scan.

## Langkah 3: Pakai barcode yang bisa diubah setelah dicetak

Masalahnya biasanya baru terasa setelah ratusan kemasan selesai dicetak: nomor admin ganti, promo di pesan otomatis sudah lewat, atau toko pindah ke nomor WhatsApp Business. Barcode statis tidak bisa diperbaiki. Pilihannya cuma cetak ulang atau tempel stiker baru di atasnya.

Barcode dinamis menghindari masalah itu. QR code tidak langsung berisi link wa.me, tapi berisi link pendek, misalnya `ishortn.ink/tokokamu-wa`. Link pendek itu yang mengarahkan ke wa.me. Kalau nomor atau pesannya berubah, kamu cukup mengganti tujuan link di dashboard. Barcode yang sudah tercetak tetap sama dan langsung membuka chat yang baru.

Ada dua keuntungan lain:

- **Barcode lebih renggang.** Link pendek berisi lebih sedikit karakter daripada link wa.me dengan pesan panjang. QR-nya jadi lebih sederhana dan lebih mudah dibaca kamera HP murah atau dari jarak jauh.
- **Kamu bisa menghitung scan.** Setiap scan tercatat, lengkap dengan tanggal, kota atau negara, dan jenis HP. Buat satu barcode untuk tiap tempat, misalnya `/wa-kemasan`, `/wa-kasir` dan `/wa-banner`. Dari situ kamu tahu tempat mana yang paling banyak mendatangkan chat.

Satu hal yang perlu kamu tahu: barcode dinamis bergantung pada layanan yang kamu pakai. Kalau link pendeknya dihapus, atau layanannya tutup, barcode itu berhenti bekerja. Pilih layanan yang tidak menghapus link secara otomatis, dan simpan akses akunnya baik-baik.

## Langkah 4: Cetak dan pasang

- **Ukuran.** Untuk kemasan atau kartu yang dipegang, minimal sekitar 2 cm. Untuk stiker meja kasir, 4 sampai 5 cm. Untuk banner yang dilihat dari jauh, lebih besar lagi. Patokannya, tambah 1 cm lebar QR untuk setiap 10 cm jarak scan. Detailnya ada di panduan [ukuran QR code untuk cetak](/blog/qr-code-size-for-print) (dalam bahasa Inggris).
- **Sisakan pinggiran putih** di sekeliling QR. Jangan tempel QR mepet ke gambar atau tulisan.
- **Kontras.** Hitam di atas putih paling aman. Kalau mau pakai warna merek, pastikan warna QR jauh lebih gelap dari latarnya.
- **Tulis ajakannya.** "Scan untuk chat & pesan via WhatsApp" jauh lebih jelas daripada QR polos. Kalau ada ruang, tulis juga nomor WA-nya untuk pembeli yang tidak mau scan.
- **Tes dulu.** Cetak satu, scan pakai dua atau tiga HP berbeda, baru cetak banyak.

### Memasang barcode WA di dekat QRIS

Di banyak warung dan toko, barcode WA ditempel di meja kasir, tepat di sebelah QRIS. Tahun ini banyak berita penipuan stiker QRIS palsu yang ditempel di atas QRIS asli, dan [BRI](https://journalarta.com/news/2026/12/03/waspada-marak-modus-qris-palsu-bri-cek-nama-penerima/) serta polisi sudah mengimbau pembeli untuk lebih waspada. Pembeli yang sudah waspada bisa curiga kalau melihat dua QR yang mirip.

Supaya tidak membingungkan:

- **Jangan pernah menempel barcode WA di atas atau menempel pada standee QRIS.**
- **Bedakan tampilannya.** Pakai warna atau bingkai yang berbeda dari QRIS, dan tulis jelas "Scan untuk chat WA, bukan untuk bayar".
- **Tempatkan di tempat yang terlihat kasir**, supaya tidak ada yang bisa menimpanya dengan stiker lain.
- **Pakai domain toko sendiri kalau bisa.** Tulisan kecil `link.tokokamu.com/wa` di bawah QR membuat pembeli tahu QR itu milik siapa.

## Contoh dengan iShortn

1. [Daftar gratis](https://ishortn.ink/auth/sign-up?utm_source=blog&utm_medium=content&utm_campaign=cara-membuat-barcode-wa). Tidak perlu kartu kredit. Dashboard masih dalam bahasa Inggris.
2. Buat link baru, tempel link wa.me dari langkah 1, lalu isi akhiran yang mudah dibaca. Di paket Gratis, akhiran minimal 6 karakter, misalnya `tokokamu-wa`.
3. Buka menu **QR Codes**, buat QR code untuk link itu, atur warna atau logo kalau perlu, lalu unduh PNG atau SVG.
4. Kalau nomor atau pesannya berubah, ganti tujuan link-nya. Barcode yang sudah dicetak tidak perlu diganti.

Paket Gratis sudah cukup untuk kebanyakan toko kecil: 5 QR code dinamis, 30 link baru dan 1.000 klik tercatat per bulan. Kalau klik bulan itu sudah habis, link dan barcode tetap jalan dan pembeli tetap sampai ke chat. Hingga 10.000 klik tambahan masih dicatat tapi disembunyikan selama 30 hari, lalu muncul kalau kamu upgrade.

Paket Pro ($8 per bulan, sekitar Rp133 ribu) menambah QR code tanpa batas, 1.000 link per bulan, dan domain sendiri, jadi barcode kamu bisa berisi `link.tokokamu.com/wa`. Pembayaran pakai kartu kredit atau debit, Google Pay atau PayPal, dengan tagihan dalam dolar AS. QRIS dan dompet digital belum tersedia. Cara memasang domain sendiri ada di panduan [shortlink domain sendiri untuk affiliate Shopee](/blog/cara-bikin-shortlink-domain-sendiri-affiliate-shopee), dan langkah DNS-nya sama untuk link WA. Ringkasan paketnya ada di halaman [pemendek link iShortn](/pemendek-link).

Kalau suatu saat kamu berhenti berlangganan Pro, QR code yang sudah ada tetap mengarahkan pembeli ke tujuannya.

## FAQ

### Apakah membuat barcode WA bisa gratis?

Bisa. Link wa.me gratis, dan QR code statis bisa dibuat gratis di banyak generator. Barcode dinamis yang bisa diubah setelah dicetak juga ada di paket Gratis iShortn, sampai 5 QR code.

### Kenapa barcode WA saya tidak bisa di-scan dari aplikasi WhatsApp?

Pemindai di dalam WhatsApp hanya membaca QR code buatan WhatsApp sendiri. Barcode dari link wa.me di-scan pakai kamera HP atau aplikasi pemindai QR, dan hasilnya langsung membuka WhatsApp.

### Bisa bikin barcode WA tanpa aplikasi?

Bisa. Semua langkah di atas jalan di browser HP. Kamu tidak perlu memasang aplikasi pembuat barcode dari Play Store.

### Bisa buat barcode untuk grup WA?

Bisa. Salin link undangan grup dari info grup (**Undang lewat tautan**), lalu ubah jadi QR code dengan cara yang sama. Ingat, kalau admin mereset link undangan, barcode statis ikut mati. Barcode dinamis cukup diarahkan ke link undangan yang baru.

### Apakah pesan otomatis langsung terkirim?

Tidak. Pesan hanya muncul di kolom chat. Pembeli yang menekan kirim, jadi kamu tidak akan menerima pesan dari orang yang cuma iseng scan.

### Bisa pakai nomor WhatsApp Business?

Bisa. Link wa.me bekerja untuk WhatsApp biasa maupun WhatsApp Business.

### Kalau barcode-nya dicetak di kemasan, sampai kapan bisa dipakai?

Barcode statis berisi wa.me bisa dipakai selama nomornya aktif. Barcode dinamis bisa dipakai selama link pendeknya ada. Di iShortn, link tidak kedaluwarsa kecuali kamu menghapusnya atau memasang tanggal kedaluwarsa sendiri.

## Coba sekarang

[Buat akun iShortn gratis](https://ishortn.ink/auth/sign-up?utm_source=blog&utm_medium=content&utm_campaign=cara-membuat-barcode-wa), buat satu link WA, lalu cetak barcode-nya. Kalau link-nya juga mau dipasang di bio TikTok, baca panduan [menambahkan link di bio TikTok](/blog/cara-menambahkan-link-di-bio-tiktok).
