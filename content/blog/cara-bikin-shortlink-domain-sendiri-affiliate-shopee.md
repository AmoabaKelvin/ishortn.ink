---
title: "Cara Bikin Shortlink Domain Sendiri untuk Affiliate Shopee (Panduan 2026)"
seoTitle: "Cara Bikin Shortlink Domain Sendiri untuk Shopee"
description: "Langkah demi langkah membuat link affiliate Shopee yang pendek dengan domain kamu sendiri, misalnya link.namakamu.my.id/sepatu, lengkap dengan jumlah klik tiap link. Tanpa coding dan tanpa hosting."
date: "2026-12-16"
tags: ["shopee", "affiliate", "custom domain", "bahasa indonesia", "guide"]
lang: "id"
published: true
---

Link affiliate Shopee biasanya berbentuk `s.shopee.co.id/9V3AXQixXu`. Link seperti itu jalan, tapi susah diingat, susah dibacakan di video, dan tidak kelihatan milik siapa. Kalau kamu punya domain sendiri, link yang sama bisa jadi `link.namakamu.my.id/sepatu`. Isinya tetap link affiliate kamu, komisinya tetap tercatat di Shopee, dan kamu bisa lihat berapa orang yang mengeklik tiap link.

Kebanyakan tutorial "shortlink domain sendiri" yang muncul di Google dan YouTube dibuat sekitar tahun 2021. Sebagian menyuruh pasang script PHP di hosting sendiri, sebagian lagi memakai Firebase Dynamic Links (alamat `page.link`) yang sudah dimatikan Google pada Agustus 2025. Panduan ini ditulis Desember 2026 dan tidak butuh hosting atau coding.

Kami yang membuat iShortn, jadi contoh di bawah memakai iShortn. Langkah DNS-nya kurang lebih sama di layanan pemendek link lain, dan kami juga jelaskan batas paket gratis kami supaya kamu tidak bayar untuk sesuatu yang belum kamu butuhkan.

## Apakah Shopee membolehkan link affiliate dipendekkan?

Boleh. Pusat Bantuan Shopee punya [pedoman pembuatan link pendek affiliate](https://help.shopee.co.id/10/article/184879-%5BShopee-Affiliate-Program%5D-Pedoman-Pembuatan-Link-Pendek-Affiliate). Setelah link affiliate jadi, Shopee menulis bahwa kamu "bisa langsung menggunakan link di atas atau mempersingkatnya menggunakan fitur penyingkat link". Versi Filipina dari artikel yang sama bahkan berjudul [How to create Short links for 3rd party link shorteners](https://help.shopee.ph/portal/10/article/172142-How-to-create-Short-links-for-3rd-party-link-shorteners).

Yang dilarang adalah penyamaran link (masking), yaitu menyembunyikan halaman Shopee di balik halaman lain atau mengubah link affiliate. Shortlink yang benar cuma mengalihkan pengunjung. Orang mengeklik `link.namakamu.my.id/sepatu`, browser langsung pindah ke link Shopee kamu, dan alamat Shopee yang asli terlihat di browser. Link di iShortn bekerja seperti itu.

Satu catatan: jangan pakai fitur apa pun yang membuka halaman Shopee di dalam bingkai atau menampilkan halaman perantara. Untuk link Shopee, cukup pengalihan biasa.

## Yang kamu butuhkan

- **Akun Shopee Affiliate** yang sudah aktif.
- **Domain.** Bisa domain yang sudah kamu punya, misalnya `namatoko.com`, atau domain baru. Untuk perorangan, domain `.my.id` biasanya yang paling murah di registrar Indonesia. Kamu tidak perlu hosting.
- **Akses ke pengaturan DNS domain itu.** Biasanya ada di panel tempat kamu membeli domain.
- **Akun iShortn.** Daftar gratis. Untuk domain sendiri kamu perlu paket Pro, $8 per bulan (sekitar Rp133 ribu). Detail paketnya ada di bawah.

Saran kami, pakai **subdomain** seperti `link.namatoko.com` atau `go.namakamu.my.id`, bukan domain utama. Website kamu tetap jalan di domain utama, dan subdomain bisa diatur di semua penyedia DNS.

## Langkah 1: Salin link affiliate dari Shopee

Buka dashboard Shopee Affiliate (affiliate.shopee.co.id) atau menu Shopee Affiliate di aplikasi, pilih produknya, lalu salin link affiliate-nya. Kalau kamu punya link produk biasa, ubah dulu lewat menu **Custom Link** di dashboard. Hasilnya biasanya berbentuk `https://s.shopee.co.id/xxxxxxxxxx`.

Hati-hati, jangan memendekkan link produk biasa (yang diawali `shopee.co.id/...`) lalu menganggapnya sudah jadi link affiliate. Link itu tidak membawa ID affiliate kamu, jadi komisinya tidak tercatat. Yang kamu pendekkan harus link affiliate-nya.

## Langkah 2: Daftar iShortn dan upgrade ke Pro

[Buat akun gratis](https://ishortn.ink/auth/sign-up?utm_source=blog&utm_medium=content&utm_campaign=cara-bikin-shortlink-domain-sendiri-affiliate-shopee) dalam satu menit. Tidak perlu kartu kredit untuk paket Gratis.

Domain sendiri ada di paket Pro dan Ultra. Kamu bisa upgrade dari [halaman harga](/pricing). Pembayaran pakai kartu kredit atau debit, Google Pay atau PayPal, dan tagihannya dalam dolar AS. QRIS dan dompet digital seperti GoPay, OVO atau DANA belum tersedia. Kartu debit berlogo Visa atau Mastercard juga bisa, asalkan bank kamu mengizinkan transaksi online ke luar negeri.

Belum yakin? Mulai saja di paket Gratis dengan alamat `ishortn.ink/...`. Semua langkah selain urusan domain bisa kamu coba dulu.

## Langkah 3: Tambahkan domain kamu di iShortn

Di dashboard, buka menu **Domains**, klik **Add Domain**, lalu ketik domainnya tanpa `https://`, misalnya `link.namatoko.com`. Domain akan muncul dengan status **Pending**, bersama record DNS yang harus kamu buat.

## Langkah 4: Atur DNS di panel domain

Masuk ke panel tempat kamu membeli domain (atau Cloudflare, kalau DNS kamu ada di sana), buka pengaturan DNS, lalu buat record yang tertera di kartu domain iShortn. Bentuknya seperti ini:

| Tipe | Nama (host) | Nilai |
|---|---|---|
| `CNAME` | Bagian subdomain saja, misalnya `link` | `cname.ishortn.ink` |
| `TXT` (jika muncul) | `_cf-custom-hostname.link` | Nilai yang tertera di kartu domain |

Tiga kesalahan yang paling sering terjadi:

1. **Menulis domain lengkap di kolom nama.** Kebanyakan panel menambahkan nama domain secara otomatis. Kalau kamu menulis `link.namatoko.com`, hasilnya jadi `link.namatoko.com.namatoko.com`. Tulis `link` saja.
2. **Proxy Cloudflare menyala.** Kalau DNS kamu di Cloudflare, ubah record CNAME menjadi **DNS only** (awan abu-abu), lalu atur SSL/TLS ke **Full**.
3. **Salah ketik nilai TXT.** Selalu salin nilainya langsung dari kartu domain, karena nilainya dibuat khusus untuk domain kamu.

Mau pakai domain utama tanpa subdomain, misalnya `namakamu.my.id`? Bisa, asalkan domain itu tidak dipakai untuk website lain dan penyedia DNS-nya mendukung record ALIAS, ANAME atau CNAME flattening. Kalau tidak yakin, pakai subdomain saja. Panduan lengkapnya ada di [dokumentasi custom domain](/docs/custom-domains) (dalam bahasa Inggris).

## Langkah 5: Tunggu status Active

iShortn memeriksa record DNS setiap 30 detik selama halaman Domains terbuka, dan kamu bisa klik **Check Now** kapan saja. Sertifikat SSL (gembok https) dibuat otomatis. Biasanya domain sudah aktif dalam beberapa menit, tapi perubahan DNS bisa butuh sampai 48 jam.

Setelah statusnya **Active**, jadikan domain itu default supaya semua link baru otomatis memakainya.

## Langkah 6: Buat shortlink untuk link affiliate kamu

Klik buat link baru, tempel link `s.shopee.co.id/...` dari langkah 1, pilih domain kamu, lalu isi akhiran yang mudah dibaca, misalnya `sepatu-lari` atau `promo-1212`. Hasilnya: `link.namatoko.com/sepatu-lari`.

Sebelum dibagikan, klik link itu sendiri dari HP. Pastikan halaman produk Shopee terbuka dengan benar, lalu cek apakah klik tercatat di laporan Shopee Affiliate.

Beberapa kebiasaan yang membantu:

- **Satu link untuk satu tempat.** Buat `/sepatu-tiktok`, `/sepatu-ig` dan `/sepatu-wa` untuk produk yang sama. Dari statistik kamu langsung tahu konten mana yang paling banyak mendatangkan klik.
- **Akhiran yang bisa diucapkan.** Di video, "link dot namatoko dot com garis miring sepatu" jauh lebih gampang diingat daripada kode acak.
- **Link lama tetap bisa diganti tujuannya.** Kalau produk habis, ubah tujuan link ke produk pengganti. Link yang sudah tersebar di video lama tetap jalan.

## Langkah 7: Pantau klik, pasang QR code dan bio page

Setiap link punya statistik sendiri: jumlah klik per hari, negara, perangkat, browser dan sumber klik. Jumlah klik di iShortn tidak sama dengan pesanan atau komisi. Komisi tetap kamu lihat di dashboard Shopee Affiliate. Statistik iShortn menunjukkan dari mana orang datang sebelum sampai di Shopee.

Kamu juga bisa membuat QR code untuk link mana pun, untuk dicetak di kemasan, stiker etalase atau brosur. QR code dinamis tidak kedaluwarsa, dan tujuannya bisa diganti kapan saja tanpa cetak ulang.

Untuk barcode yang langsung membuka chat WhatsApp toko kamu, lihat [cara membuat barcode WA untuk jualan](/blog/cara-membuat-barcode-wa).

Kalau kamu butuh satu halaman berisi banyak link untuk bio TikTok atau Instagram, buat bio page. Di paket Pro, bio page bisa tampil langsung di alamat domain kamu, misalnya `link.namatoko.com`, sementara shortlink produk ada di alamat seperti `link.namatoko.com/sepatu-lari`. Syarat dan langkah memasang link di profil TikTok ada di panduan [cara menambahkan link di bio TikTok](/blog/cara-menambahkan-link-di-bio-tiktok).

## Gratis atau Pro?

| | Gratis | Pro |
|---|---|---|
| Harga | Rp0 | $8/bulan (sekitar Rp133 ribu), atau $80/tahun |
| Link baru per bulan | 30 | 1.000 |
| Klik tercatat per bulan | 1.000 | 10.000 |
| Riwayat statistik | 7 hari terakhir | 1 tahun terakhir |
| QR code dinamis | 5 | Tanpa batas |
| Bio page | 1, dengan 3 blok link | 3 |
| Domain sendiri | Tidak | Hingga 3 |

Harga dalam rupiah hanya perkiraan. Tagihan dalam dolar AS, dan bank kamu yang mengonversinya.

Kalau kamu baru mulai dan membagikan beberapa produk saja, paket Gratis sudah cukup untuk mencoba. Akhiran link di paket Gratis minimal 6 karakter, jadi `sepatu` bisa, `tas` belum. Naik ke Pro kalau kamu ingin link dengan domain sendiri, atau kalau link kamu sudah lewat 30 link baru atau 1.000 klik sebulan.

Kalau klik bulanan di paket Gratis habis, link kamu tetap jalan dan pengunjung tetap diarahkan ke Shopee. Hingga 10.000 klik tambahan per bulan masih dicatat tapi disembunyikan selama 30 hari, lalu muncul di statistik kalau kamu upgrade.

Kalau suatu saat kamu berhenti berlangganan Pro, link dan QR code yang sudah ada di domain kamu tetap mengarahkan pengunjung. Kamu hanya tidak bisa membuat link baru di domain itu sampai upgrade lagi. Domainnya tetap milik kamu.

Info lengkap dalam bahasa Indonesia ada di halaman [pemendek link iShortn](/pemendek-link).

## FAQ

### Apakah komisi affiliate tetap tercatat kalau link-nya dipendekkan?

Tetap, selama yang kamu pendekkan adalah link affiliate dari Shopee (`s.shopee.co.id/...`), bukan link produk biasa. Shortlink hanya mengalihkan pengunjung ke link affiliate kamu, dan Shopee yang mencatat komisinya. Uji satu link dulu sebelum dipakai di banyak konten.

### Apakah shortlink domain sendiri melanggar aturan Shopee Affiliate?

Shopee sendiri menyebut link affiliate boleh dipersingkat dengan penyingkat link. Yang dilarang adalah menyamarkan atau mengubah link affiliate. Shortlink iShortn adalah pengalihan biasa, jadi pengunjung tetap sampai di halaman Shopee dengan alamat aslinya. Tetap baca syarat program affiliate kamu, karena Shopee bisa mengubahnya.

### Apakah bisa gratis pakai domain sendiri?

Di iShortn, domain sendiri butuh paket Pro. Paket Gratis memakai alamat `ishortn.ink/...` dan tetap mencatat klik. Biaya domain itu sendiri terpisah dan dibayar ke registrar.

### Apakah bisa bayar pakai QRIS, GoPay atau DANA?

Belum. Saat ini pembayaran memakai kartu kredit atau debit, Google Pay atau PayPal, dengan tagihan dalam dolar AS.

### Bisa dipakai untuk link TikTok Shop, Tokopedia atau WhatsApp?

Bisa. Caranya sama: tempel link tujuan, pilih domain, isi akhiran. Untuk WhatsApp, kamu bisa memendekkan link chat `wa.me` supaya mudah dibagikan di bio atau kemasan.

### Berapa lama sampai domain aktif?

Biasanya beberapa menit setelah record DNS dibuat. Paling lama 48 jam. Kalau lebih dari satu jam masih Pending, cocokkan lagi setiap record dengan kartu domain, terutama kolom nama.

### Apakah dashboard iShortn berbahasa Indonesia?

Belum. Dashboard masih dalam bahasa Inggris, tapi menu yang dipakai di panduan ini cuma beberapa: Domains, Add Domain, Check Now dan tombol buat link.

## Coba sekarang

[Buat akun iShortn gratis](https://ishortn.ink/auth/sign-up?utm_source=blog&utm_medium=content&utm_campaign=cara-bikin-shortlink-domain-sendiri-affiliate-shopee) dan pendekkan satu link affiliate dulu. Kalau sudah cocok, lihat [paket Pro](/pricing) untuk memakai domain kamu sendiri.
