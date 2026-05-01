# Requirements Document

## Introduction

BudgetFlow adalah aplikasi web pelacak anggaran dan pengeluaran yang responsif, minimalis, dan fungsional. Aplikasi ini memungkinkan pengguna mencatat transaksi keuangan (pemasukan dan pengeluaran), memvisualisasikan pengeluaran per kategori melalui pie chart, serta mengelola kategori secara kustom. Semua data disimpan secara lokal menggunakan LocalStorage API tanpa memerlukan backend. Aplikasi dibangun dengan HTML5, CSS murni, dan Vanilla JavaScript — tanpa framework apapun.

---

## Glossary

- **App**: Aplikasi BudgetFlow secara keseluruhan.
- **Transaction**: Satu entri keuangan yang memiliki nama item, jumlah, tipe (income/expense), kategori, dan tanggal.
- **Income**: Transaksi dengan tipe pemasukan yang menambah saldo total.
- **Expense**: Transaksi dengan tipe pengeluaran yang mengurangi saldo total.
- **Balance**: Selisih antara total Income dan total Expense.
- **Category**: Label pengelompokan transaksi (contoh: Makanan, Transportasi).
- **Custom_Category**: Kategori yang dibuat sendiri oleh pengguna di luar kategori default.
- **Transaction_List**: Daftar seluruh transaksi yang ditampilkan di antarmuka.
- **Chart**: Visualisasi pie chart pengeluaran per kategori menggunakan Chart.js.
- **Theme**: Tampilan visual aplikasi, terdiri dari Light Mode dan Dark Mode.
- **LocalStorage**: Web API browser untuk menyimpan data secara persisten di sisi klien.
- **Form**: Formulir input untuk menambahkan transaksi baru.
- **Search_Bar**: Komponen input untuk memfilter transaksi berdasarkan kata kunci.
- **Sort_Control**: Kontrol untuk mengurutkan transaksi berdasarkan waktu.
- **Header_Card**: Kartu ringkasan keuangan di bagian atas halaman yang menampilkan Balance, Income, dan Expense.
- **Toggle_Button**: Tombol untuk beralih antara Dark Mode dan Light Mode.
- **Delete_Button**: Tombol untuk menghapus satu transaksi dari daftar.

---

## Requirements

### Requirement 1: Manajemen Transaksi — Tambah Transaksi

**User Story:** Sebagai pengguna, saya ingin menambahkan transaksi baru melalui formulir, sehingga saya dapat mencatat pemasukan dan pengeluaran saya.

#### Acceptance Criteria

1. THE App SHALL menyediakan Form dengan field: Item Name (teks), Amount (angka dalam Rupiah), Type (toggle Expense/Income), dan Category (dropdown).
2. WHEN pengguna mengklik tombol "Add Transaction", THE Form SHALL memvalidasi bahwa semua field telah diisi sebelum menyimpan transaksi.
3. IF field Item Name kosong saat tombol "Add Transaction" diklik, THEN THE Form SHALL menampilkan pesan kesalahan "Item name is required".
4. IF field Amount kosong atau bernilai bukan angka positif saat tombol "Add Transaction" diklik, THEN THE Form SHALL menampilkan pesan kesalahan "Amount must be a positive number".
5. IF field Category tidak dipilih saat tombol "Add Transaction" diklik, THEN THE Form SHALL menampilkan pesan kesalahan "Please select a category".
6. WHEN semua field valid dan tombol "Add Transaction" diklik, THE App SHALL menyimpan transaksi baru ke LocalStorage.
7. WHEN transaksi baru berhasil disimpan, THE App SHALL menambahkan transaksi tersebut ke Transaction_List tanpa memuat ulang halaman.
8. WHEN transaksi baru berhasil disimpan, THE Form SHALL mengosongkan semua field input.
9. THE Form SHALL menetapkan tanggal transaksi secara otomatis berdasarkan tanggal dan waktu saat transaksi ditambahkan.

---

### Requirement 2: Manajemen Transaksi — Hapus Transaksi

**User Story:** Sebagai pengguna, saya ingin menghapus transaksi yang salah, sehingga data keuangan saya tetap akurat.

#### Acceptance Criteria

1. THE Transaction_List SHALL menampilkan Delete_Button pada setiap item transaksi.
2. WHEN pengguna mengklik Delete_Button pada sebuah transaksi, THE App SHALL menghapus transaksi tersebut dari LocalStorage.
3. WHEN sebuah transaksi dihapus, THE Transaction_List SHALL memperbarui tampilan secara langsung tanpa memuat ulang halaman.
4. WHEN sebuah transaksi dihapus, THE Header_Card SHALL memperbarui nilai Balance, Income, dan Expense secara langsung.
5. WHEN sebuah transaksi dihapus, THE Chart SHALL memperbarui visualisasi pie chart secara langsung.

---

### Requirement 3: Tampilan Ringkasan Keuangan (Header Card)

**User Story:** Sebagai pengguna, saya ingin melihat ringkasan keuangan saya secara sekilas, sehingga saya dapat memahami kondisi keuangan saya dengan cepat.

#### Acceptance Criteria

1. THE Header_Card SHALL menampilkan nilai Total Balance, total Income, dan total Expense secara bersamaan.
2. THE Header_Card SHALL menghitung Total Balance sebagai selisih antara total semua Income dan total semua Expense.
3. THE Header_Card SHALL menampilkan nilai dalam format mata uang Rupiah (contoh: Rp 1.500.000).
4. WHEN nilai Income atau Expense berubah akibat penambahan atau penghapusan transaksi, THE Header_Card SHALL memperbarui semua nilai yang ditampilkan secara langsung.
5. THE Header_Card SHALL menggunakan latar belakang gradient linear dari warna ungu (#6366f1) ke biru sebagai identitas visual utama.
6. THE Header_Card SHALL menampilkan ikon yang relevan di samping label Income dan Expense.

---

### Requirement 4: Daftar Transaksi

**User Story:** Sebagai pengguna, saya ingin melihat semua transaksi saya dalam daftar yang terorganisir, sehingga saya dapat meninjau riwayat keuangan saya.

#### Acceptance Criteria

1. THE Transaction_List SHALL menampilkan setiap transaksi sebagai kartu individual yang memuat: ikon kategori, nama item, tanggal, jumlah, dan badge kategori.
2. THE Transaction_List SHALL menampilkan jumlah transaksi Income dengan warna hijau (#10b981) dan tanda positif (+).
3. THE Transaction_List SHALL menampilkan jumlah transaksi Expense dengan warna merah (#ef4444) dan tanda negatif (-).
4. THE Transaction_List SHALL menampilkan badge kategori berwarna di bawah nama item setiap transaksi.
5. WHEN tidak ada transaksi yang tersimpan, THE Transaction_List SHALL menampilkan pesan "No transactions yet".
6. WHEN halaman dimuat, THE App SHALL memuat semua transaksi dari LocalStorage dan menampilkannya di Transaction_List.

---

### Requirement 5: Filter dan Pengurutan Transaksi

**User Story:** Sebagai pengguna, saya ingin mencari dan mengurutkan transaksi, sehingga saya dapat menemukan transaksi tertentu dengan mudah.

#### Acceptance Criteria

1. THE Transaction_List SHALL menyediakan Search_Bar untuk memfilter transaksi berdasarkan nama item.
2. WHEN pengguna mengetik teks di Search_Bar, THE Transaction_List SHALL menampilkan hanya transaksi yang nama itemnya mengandung teks tersebut (case-insensitive) secara real-time.
3. WHEN Search_Bar dikosongkan, THE Transaction_List SHALL menampilkan kembali semua transaksi.
4. THE Transaction_List SHALL menyediakan Sort_Control dengan dua pilihan: "Latest First" dan "Oldest First".
5. WHEN pengguna memilih "Latest First" pada Sort_Control, THE Transaction_List SHALL menampilkan transaksi dari yang paling baru ke yang paling lama.
6. WHEN pengguna memilih "Oldest First" pada Sort_Control, THE Transaction_List SHALL menampilkan transaksi dari yang paling lama ke yang paling baru.
7. THE Transaction_List SHALL menerapkan filter pencarian dan pengurutan secara bersamaan.

---

### Requirement 6: Visualisasi Pengeluaran per Kategori (Chart)

**User Story:** Sebagai pengguna, saya ingin melihat distribusi pengeluaran saya per kategori dalam bentuk grafik, sehingga saya dapat memahami pola pengeluaran saya.

#### Acceptance Criteria

1. THE Chart SHALL menampilkan pie chart yang merepresentasikan proporsi pengeluaran (Expense) per kategori menggunakan library Chart.js.
2. THE Chart SHALL menggunakan warna slice yang berbeda untuk setiap kategori.
3. THE Chart SHALL menampilkan legend di bawah chart yang memuat nama kategori dan warna slice yang sesuai.
4. WHEN tidak ada transaksi Expense yang tersimpan, THE Chart SHALL menampilkan pesan "No expense data to display".
5. WHEN transaksi Expense ditambahkan atau dihapus, THE Chart SHALL memperbarui visualisasi secara langsung.
6. THE Chart SHALL hanya memperhitungkan transaksi bertipe Expense, bukan Income.

---

### Requirement 7: Manajemen Kategori Kustom

**User Story:** Sebagai pengguna, saya ingin menambahkan kategori transaksi sendiri, sehingga saya dapat menyesuaikan pencatatan keuangan dengan kebutuhan saya.

#### Acceptance Criteria

1. THE App SHALL menyediakan tombol "+ Add Custom Category" yang menampilkan input nama kategori dan tombol konfirmasi.
2. WHEN pengguna memasukkan nama kategori dan mengklik tombol konfirmasi, THE App SHALL menyimpan Custom_Category baru ke LocalStorage.
3. WHEN Custom_Category baru disimpan, THE Form SHALL menambahkan kategori tersebut ke dropdown Category secara langsung.
4. IF nama Custom_Category yang dimasukkan kosong, THEN THE App SHALL menampilkan pesan kesalahan "Category name cannot be empty".
5. IF nama Custom_Category yang dimasukkan sudah ada dalam daftar kategori, THEN THE App SHALL menampilkan pesan kesalahan "Category already exists".
6. WHEN halaman dimuat, THE App SHALL memuat semua Custom_Category dari LocalStorage dan menambahkannya ke dropdown Category.
7. THE App SHALL menyediakan kategori default berikut tanpa perlu ditambahkan oleh pengguna: Makanan 🍔, Transportasi 🚗, Kebutuhan Sekolah 📚, Pendapatan 💰.

---

### Requirement 8: Dark Mode dan Light Mode

**User Story:** Sebagai pengguna, saya ingin beralih antara tampilan gelap dan terang, sehingga saya dapat menggunakan aplikasi dengan nyaman di berbagai kondisi pencahayaan.

#### Acceptance Criteria

1. THE App SHALL menyediakan Toggle_Button di pojok kanan atas Header_Card untuk beralih antara Dark Mode dan Light Mode.
2. THE Toggle_Button SHALL menampilkan ikon bulan (🌙) saat aplikasi dalam Light Mode dan ikon matahari (☀️) saat aplikasi dalam Dark Mode.
3. WHEN pengguna mengklik Toggle_Button, THE App SHALL beralih antara Dark Mode dan Light Mode dengan transisi animasi yang halus.
4. WHEN pengguna mengklik Toggle_Button, THE App SHALL menyimpan preferensi tema yang dipilih ke LocalStorage.
5. WHEN halaman dimuat, THE App SHALL membaca preferensi tema dari LocalStorage dan menerapkan tema tersebut.
6. IF tidak ada preferensi tema yang tersimpan di LocalStorage, THEN THE App SHALL menerapkan Light Mode sebagai tema default.
7. WHILE dalam Light Mode, THE App SHALL menggunakan warna latar belakang #f1f5f9 dan warna kartu putih dengan shadow lembut.
8. WHILE dalam Dark Mode, THE App SHALL menggunakan warna latar belakang #0f172a dan warna kartu #1e293b.
9. THE App SHALL mengimplementasikan sistem tema menggunakan CSS Variables sehingga seluruh elemen menyesuaikan tema secara konsisten.

---

### Requirement 9: Persistensi Data

**User Story:** Sebagai pengguna, saya ingin data transaksi dan pengaturan saya tetap tersimpan setelah menutup browser, sehingga saya tidak perlu memasukkan ulang data setiap kali membuka aplikasi.

#### Acceptance Criteria

1. THE App SHALL menyimpan seluruh data transaksi ke LocalStorage setiap kali transaksi ditambahkan atau dihapus.
2. THE App SHALL menyimpan seluruh Custom_Category ke LocalStorage setiap kali kategori baru ditambahkan.
3. THE App SHALL menyimpan preferensi tema (Dark/Light Mode) ke LocalStorage setiap kali tema diubah.
4. WHEN halaman dimuat, THE App SHALL memuat dan menerapkan semua data yang tersimpan di LocalStorage (transaksi, kategori kustom, dan preferensi tema).
5. IF data di LocalStorage tidak dapat dibaca atau formatnya tidak valid, THEN THE App SHALL mengabaikan data tersebut dan memulai dengan state kosong tanpa menampilkan error kepada pengguna.

---

### Requirement 10: Layout dan Struktur Halaman

**User Story:** Sebagai pengguna, saya ingin antarmuka yang terorganisir dan responsif, sehingga saya dapat menggunakan aplikasi dengan nyaman di berbagai ukuran layar.

#### Acceptance Criteria

1. THE App SHALL menampilkan Header_Card sebagai elemen full-width di bagian paling atas halaman.
2. THE App SHALL menampilkan Form dan Chart dalam layout dua kolom (Form di kiri, Chart di kanan) di bawah Header_Card pada layar lebar.
3. THE App SHALL menampilkan Transaction_List sebagai elemen full-width di bawah area dua kolom.
4. THE App SHALL menampilkan footer dengan teks "BudgetFlow © 2026 — All data stored locally in your browser." di bagian paling bawah halaman.
5. WHEN lebar layar kurang dari 768px, THE App SHALL mengubah layout dua kolom menjadi satu kolom (Form di atas, Chart di bawah).
6. THE App SHALL menggunakan font Inter atau Poppins dari Google Fonts sebagai tipografi utama.
7. THE App SHALL mengimplementasikan rounded corners dan soft shadows pada semua elemen kartu untuk tampilan modern.

---

### Requirement 11: Struktur File dan Teknologi

**User Story:** Sebagai developer, saya ingin kode yang terorganisir dalam struktur file yang jelas, sehingga aplikasi mudah dipelihara dan dikembangkan.

#### Acceptance Criteria

1. THE App SHALL diimplementasikan menggunakan tepat tiga file: `index.html` di root, `css/style.css`, dan `js/script.js`.
2. THE App SHALL menggunakan HTML5 sebagai markup language.
3. THE App SHALL menggunakan CSS murni dengan Flexbox dan/atau Grid untuk layout, tanpa framework CSS apapun.
4. THE App SHALL menggunakan Vanilla JavaScript tanpa framework atau library JavaScript apapun kecuali Chart.js.
5. THE App SHALL memuat library Chart.js melalui CDN di dalam `index.html`.
6. THE App SHALL memuat Google Fonts (Inter atau Poppins) melalui tag `<link>` di dalam `index.html`.
