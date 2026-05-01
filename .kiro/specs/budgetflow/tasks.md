# Implementation Plan: BudgetFlow

## Overview

Implementasi aplikasi BudgetFlow sebagai tiga file statis (`index.html`, `css/style.css`, `js/script.js`) menggunakan HTML5, CSS murni, dan Vanilla JavaScript. Pendekatan incremental: mulai dari struktur HTML dan CSS dasar, lalu bangun logika JavaScript modul per modul, dan akhiri dengan integrasi penuh serta pengujian.

## Tasks

- [x] 1. Buat struktur file proyek dan markup HTML dasar
  - Buat file `index.html` di root dengan struktur HTML5 semantik lengkap sesuai desain
  - Sertakan tag `<link>` untuk Google Fonts (Inter/Poppins) dan `css/style.css`
  - Sertakan tag `<script>` untuk Chart.js CDN dan `js/script.js`
  - Buat semua elemen HTML: `.header-card`, `.main-grid`, `.form-panel`, `.chart-panel`, `.transaction-section`, `.app-footer`
  - Buat file kosong `css/style.css` dan `js/script.js` sebagai placeholder
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 11.1, 11.2, 11.5, 11.6_

- [x] 2. Implementasi CSS — Variabel, Layout, dan Theming
  - [x] 2.1 Definisikan CSS Variables untuk Light Mode dan Dark Mode
    - Tulis `:root` dengan semua variabel warna, shadow, dan transisi untuk Light Mode
    - Tulis `[data-theme="dark"]` override untuk semua variabel Dark Mode
    - _Requirements: 8.7, 8.8, 8.9_

  - [x] 2.2 Implementasi layout utama dan Header Card
    - Tulis styling `.app-container`, `.header-card` dengan gradient `--header-gradient`
    - Tulis `.balance-section`, `.summary-row`, `.summary-item` untuk tampilan Balance/Income/Expense
    - Tulis `.theme-btn` untuk tombol toggle di pojok kanan atas
    - _Requirements: 3.3, 3.5, 3.6, 10.1_

  - [x] 2.3 Implementasi grid dua kolom dan responsif
    - Tulis `.main-grid` dengan `grid-template-columns: 1fr 1fr` dan `gap`
    - Tulis `@media (max-width: 768px)` untuk mengubah grid menjadi satu kolom
    - _Requirements: 10.2, 10.5_

  - [x] 2.4 Implementasi styling Form Panel dan komponen form
    - Tulis `.card`, `.form-panel`, `.form-group`, `.error-msg` untuk form input
    - Tulis `.toggle-group`, `.type-btn`, `.type-btn.active` untuk type toggle
    - Tulis `.btn-primary`, `.btn-secondary`, `.btn-sm` untuk tombol
    - Tulis `.custom-category-section`, `.hidden` untuk panel kategori kustom
    - _Requirements: 1.1, 7.1, 10.7_

  - [x] 2.5 Implementasi styling Transaction List dan Chart Panel
    - Tulis `.chart-panel`, `#chart-container`, `.empty-msg` untuk panel chart
    - Tulis `.transaction-section`, `.list-header`, `.list-controls` untuk header list
    - Tulis `.transaction-list`, `.transaction-item` (kartu individual dengan ikon, badge, warna income/expense)
    - Tulis `.badge`, `.amount.income`, `.amount.expense` untuk warna dan tanda +/-
    - Tulis `.app-footer` untuk footer
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 10.3, 10.4, 10.7_

  - [x] 2.6 Implementasi transisi animasi tema
    - Tambahkan `transition: background-color var(--transition-speed), color var(--transition-speed)` pada elemen utama
    - _Requirements: 8.3_

- [x] 3. Checkpoint — Verifikasi HTML dan CSS
  - Pastikan halaman dapat dibuka di browser tanpa error console
  - Pastikan layout dua kolom tampil di desktop dan satu kolom di mobile
  - Pastikan semua elemen HTML ada dan terstruktur dengan benar
  - Tanyakan kepada pengguna jika ada pertanyaan sebelum melanjutkan.

- [x] 4. Implementasi JavaScript — Constants, State, dan Utilities
  - [x] 4.1 Tulis Constants & Config di `js/script.js`
    - Definisikan `DEFAULT_CATEGORIES`, `CHART_COLORS`, dan `STORAGE_KEYS`
    - _Requirements: 7.7, 11.4_

  - [x] 4.2 Implementasi `appState` dan fungsi State Management
    - Definisikan objek `appState` dengan semua properti awal
    - Implementasikan `loadState()` dengan `try/catch` untuk setiap key LocalStorage
    - Implementasikan `saveState()` untuk menulis semua state ke LocalStorage
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

  - [x] 4.3 Implementasi Utility Functions
    - Implementasikan `generateId()` untuk menghasilkan ID unik
    - Implementasikan `formatRupiah(n)` untuk format angka ke "Rp X.XXX.XXX"
    - Implementasikan `formatDate(iso)` untuk format ISO ke "15 Jan 2026, 10:30"
    - Implementasikan `getAllCategories()` untuk menggabungkan default + custom categories
    - _Requirements: 3.3, 4.1_

  - [ ]* 4.4 Tulis unit tests untuk Utility Functions
    - Test `formatRupiah(35000)` → `"Rp 35.000"`
    - Test `formatRupiah(5000000)` → `"Rp 5.000.000"`
    - Test `formatRupiah(0)` → `"Rp 0"`
    - Test `getAllCategories()` mengembalikan default + custom tanpa duplikat
    - Test `generateId()` menghasilkan string non-empty yang unik
    - _Requirements: 3.3, 7.7_

  - [ ]* 4.5 Tulis property test untuk `formatRupiah`
    - **Property 1: Format Rupiah selalu menghasilkan string yang diawali "Rp " untuk semua bilangan bulat positif**
    - **Validates: Requirements 3.3**
    - Gunakan `fc.integer({ min: 1, max: 1_000_000_000 })` sebagai arbitrary
    - Tag: `// Feature: budgetflow, Property 1: formatRupiah prefix invariant`

  - [ ]* 4.6 Tulis property test untuk `getAllCategories`
    - **Property 2: `getAllCategories()` selalu mengandung semua DEFAULT_CATEGORIES untuk sembarang array customCategories**
    - **Validates: Requirements 7.7**
    - Gunakan `fc.array(fc.string({ minLength: 1 }))` sebagai arbitrary untuk customCategories
    - Tag: `// Feature: budgetflow, Property 2: getAllCategories contains defaults`

- [x] 5. Implementasi JavaScript — Validasi Form
  - [x] 5.1 Implementasikan fungsi `validateForm()`
    - Validasi `name` tidak kosong → error `"Item name is required"`
    - Validasi `amount` adalah angka positif → error `"Amount must be a positive number"`
    - Validasi `category` dipilih → error `"Please select a category"`
    - Return `null` jika semua valid, return object errors jika ada yang gagal
    - _Requirements: 1.2, 1.3, 1.4, 1.5_

  - [ ]* 5.2 Tulis unit tests untuk `validateForm`
    - Test: name kosong → error name muncul
    - Test: amount = 0 → error amount muncul
    - Test: amount negatif → error amount muncul
    - Test: amount bukan angka → error amount muncul
    - Test: category kosong → error category muncul
    - Test: semua field valid → return null
    - _Requirements: 1.3, 1.4, 1.5_

  - [ ]* 5.3 Tulis property test untuk `validateForm`
    - **Property 3: `validateForm` selalu return `null` (valid) untuk sembarang name non-empty, amount positif, dan category non-empty**
    - **Validates: Requirements 1.2**
    - Gunakan `fc.string({ minLength: 1 })`, `fc.integer({ min: 1 })`, `fc.string({ minLength: 1 })` sebagai arbitrary
    - Tag: `// Feature: budgetflow, Property 3: validateForm valid inputs`

- [x] 6. Implementasi JavaScript — State Mutators
  - [x] 6.1 Implementasikan `addTransaction(data)`
    - Buat objek Transaction baru dengan `generateId()` dan `new Date().toISOString()` sebagai date
    - Push ke `appState.transactions`
    - Panggil `saveState()` lalu `render()`
    - _Requirements: 1.6, 1.7, 1.9, 9.1_

  - [x] 6.2 Implementasikan `deleteTransaction(id)`
    - Filter `appState.transactions` untuk menghapus transaksi dengan id yang cocok
    - Panggil `saveState()` lalu `render()`
    - _Requirements: 2.2, 2.3, 9.1_

  - [x] 6.3 Implementasikan `addCategory(name)`
    - Validasi nama tidak kosong dan belum ada di `getAllCategories()`
    - Push ke `appState.customCategories`
    - Panggil `saveState()` lalu `render()`
    - _Requirements: 7.2, 7.4, 7.5, 9.2_

  - [x] 6.4 Implementasikan `setTheme(theme)`
    - Update `appState.theme`
    - Terapkan `document.documentElement.setAttribute("data-theme", theme)`
    - Update ikon Toggle_Button (🌙 untuk light, ☀️ untuk dark)
    - Panggil `saveState()`
    - _Requirements: 8.2, 8.3, 8.4_

  - [ ]* 6.5 Tulis unit tests untuk State Mutators
    - Test `addTransaction` menambah item ke `appState.transactions`
    - Test `deleteTransaction` menghapus item yang benar dari array
    - Test `deleteTransaction` dengan id yang tidak ada tidak mengubah array
    - Test `addCategory` menambah kategori baru ke `customCategories`
    - Test `addCategory` dengan nama duplikat tidak menambah dan return error
    - _Requirements: 1.6, 2.2, 7.2, 7.5_

  - [ ]* 6.6 Tulis property test untuk `deleteTransaction`
    - **Property 4: Setelah `deleteTransaction(id)`, transaksi dengan id tersebut tidak ada di `appState.transactions` untuk sembarang array transaksi valid**
    - **Validates: Requirements 2.2**
    - Gunakan `fc.array(fc.record({ id: fc.uuid(), name: fc.string({ minLength: 1 }), amount: fc.integer({ min: 1 }), type: fc.constantFrom("income", "expense"), category: fc.string({ minLength: 1 }), date: fc.date().map(d => d.toISOString()) }))` sebagai arbitrary
    - Tag: `// Feature: budgetflow, Property 4: deleteTransaction removes target`

- [x] 7. Implementasi JavaScript — Filter, Sort, dan Render Functions
  - [x] 7.1 Implementasikan `getFilteredAndSortedTransactions()`
    - Filter berdasarkan `appState.searchQuery` (case-insensitive, match pada `name`)
    - Sort berdasarkan `appState.sortOrder` ("latest" = descending date, "oldest" = ascending date)
    - Return array hasil filter + sort tanpa mengubah `appState.transactions`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7_

  - [ ]* 7.2 Tulis unit tests untuk filter dan sort
    - Test: query "makan" memfilter hanya transaksi dengan "makan" di nama (case-insensitive)
    - Test: query kosong mengembalikan semua transaksi
    - Test: sort "latest" mengurutkan dari tanggal terbaru ke terlama
    - Test: sort "oldest" mengurutkan dari tanggal terlama ke terbaru
    - Test: filter + sort diterapkan bersamaan
    - _Requirements: 5.2, 5.3, 5.5, 5.6, 5.7_

  - [ ]* 7.3 Tulis property test untuk filter
    - **Property 5: Setiap transaksi dalam hasil filter selalu mengandung `searchQuery` di `name` (case-insensitive) untuk sembarang query non-empty dan array transaksi**
    - **Validates: Requirements 5.2**
    - Gunakan `fc.string({ minLength: 1 })` untuk query dan `fc.array(...)` untuk transaksi
    - Tag: `// Feature: budgetflow, Property 5: filter result contains query`

  - [ ]* 7.4 Tulis property test untuk sort
    - **Property 6: Hasil sort "latest" selalu terurut descending berdasarkan date untuk sembarang array transaksi**
    - **Validates: Requirements 5.5**
    - Gunakan `fc.array(fc.record({ ..., date: fc.date().map(d => d.toISOString()) }), { minLength: 2 })` sebagai arbitrary
    - Tag: `// Feature: budgetflow, Property 6: sort latest is descending`

  - [x] 7.5 Implementasikan `renderHeader()`
    - Hitung total income (sum semua transaksi type "income")
    - Hitung total expense (sum semua transaksi type "expense")
    - Hitung balance = income - expense
    - Update `#total-balance`, `#total-income`, `#total-expense` dengan `formatRupiah()`
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [ ]* 7.6 Tulis property test untuk kalkulasi balance
    - **Property 7: Balance selalu sama dengan (sum income) - (sum expense) untuk sembarang array transaksi valid**
    - **Validates: Requirements 3.2**
    - Gunakan `fc.array(fc.record({ amount: fc.integer({ min: 1, max: 10_000_000 }), type: fc.constantFrom("income", "expense") }))` sebagai arbitrary
    - Tag: `// Feature: budgetflow, Property 7: balance = income - expense`

  - [x] 7.7 Implementasikan `renderCategoryDropdown()`
    - Kosongkan `<select id="category">` dan tambahkan option placeholder
    - Isi dengan semua kategori dari `getAllCategories()`
    - _Requirements: 7.3, 7.6_

  - [x] 7.8 Implementasikan `renderTransactionList()`
    - Panggil `getFilteredAndSortedTransactions()` untuk mendapatkan data
    - Render setiap transaksi sebagai `<li>` dengan ikon kategori, nama, tanggal, badge, dan jumlah
    - Tampilkan jumlah income dengan warna hijau dan tanda "+", expense dengan merah dan tanda "-"
    - Sertakan `data-id` attribute dan tombol delete di setiap item
    - Tampilkan/sembunyikan `#no-transactions-msg` berdasarkan jumlah transaksi
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [x] 7.9 Implementasikan `renderChart()`
    - Filter transaksi untuk hanya type "expense"
    - Jika tidak ada expense, tampilkan `#no-expense-msg` dan sembunyikan canvas
    - Agregasi total per kategori menggunakan `reduce()`
    - Destroy `chartInstance` lama jika ada, buat Chart.js pie chart baru
    - Assign warna dari `CHART_COLORS` dengan modulo untuk kategori lebih dari 8
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

  - [x] 7.10 Implementasikan fungsi `render()` sebagai orchestrator
    - Panggil `renderHeader()`, `renderTransactionList()`, `renderChart()`, `renderCategoryDropdown()` secara berurutan
    - _Requirements: 2.3, 2.4, 2.5_

- [x] 8. Checkpoint — Verifikasi Render Pipeline
  - Pastikan semua fungsi render dapat dipanggil tanpa error
  - Pastikan data dummy dapat ditampilkan di header, list, dan chart
  - Tanyakan kepada pengguna jika ada pertanyaan sebelum melanjutkan.

- [x] 9. Implementasi JavaScript — Event Handlers dan Inisialisasi
  - [x] 9.1 Implementasikan `handleFormSubmit(e)`
    - Panggil `e.preventDefault()`
    - Bersihkan semua pesan error sebelumnya
    - Panggil `validateForm()` dan tampilkan error inline jika ada
    - Jika valid, panggil `addTransaction(data)` dan reset form fields
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8_

  - [x] 9.2 Implementasikan `handleDeleteClick(e)` dengan event delegation
    - Pasang listener di `#transaction-list` (bukan di setiap tombol)
    - Cek apakah target adalah tombol delete dengan `data-id`
    - Panggil `deleteTransaction(id)` dengan id dari `data-id`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [x] 9.3 Implementasikan `handleTypeToggle(e)`
    - Update `appState.currentType` berdasarkan `data-type` tombol yang diklik
    - Toggle class `active` antara tombol Expense dan Income
    - _Requirements: 1.1_

  - [x] 9.4 Implementasikan `handleThemeToggle()`
    - Toggle antara "light" dan "dark"
    - Panggil `setTheme()` dengan nilai baru
    - _Requirements: 8.1, 8.2, 8.3, 8.4_

  - [x] 9.5 Implementasikan `handleSearch(e)` dan `handleSort(e)`
    - `handleSearch`: update `appState.searchQuery` dari `e.target.value`, panggil `renderTransactionList()`
    - `handleSort`: update `appState.sortOrder` dari `e.target.value`, panggil `renderTransactionList()`
    - _Requirements: 5.2, 5.3, 5.5, 5.6_

  - [x] 9.6 Implementasikan `handleShowAddCategory()` dan `handleAddCategory()`
    - `handleShowAddCategory`: toggle visibility `#add-category-form`
    - `handleAddCategory`: baca nilai input, validasi, panggil `addCategory()`, bersihkan input dan error
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [x] 9.7 Implementasikan fungsi `init()`
    - Panggil `loadState()` untuk memuat data dari LocalStorage
    - Terapkan tema awal dengan `setTheme(appState.theme)`
    - Panggil `render()` untuk render awal
    - Pasang semua event listener: form submit, delete (delegation), type toggle, theme toggle, search, sort, show-add-category, confirm-add-category
    - Panggil `init()` di akhir file
    - _Requirements: 4.6, 7.6, 8.5, 8.6, 9.4_

  - [ ]* 9.8 Tulis integration tests untuk alur utama
    - Test: menambah transaksi valid → item muncul di `#transaction-list`
    - Test: menghapus transaksi → item hilang dari `#transaction-list`
    - Test: toggle tema → `document.documentElement` memiliki `data-theme` yang benar
    - Test: search query → hanya transaksi yang cocok yang ditampilkan
    - _Requirements: 1.7, 2.3, 8.3, 5.2_

- [x] 10. Implementasi Persistensi Data dan Error Handling
  - [x] 10.1 Verifikasi `loadState()` menangani data korup dengan benar
    - Pastikan `try/catch` ada di setiap operasi `JSON.parse` LocalStorage
    - Pastikan state di-reset ke nilai default jika parsing gagal
    - _Requirements: 9.5_

  - [ ]* 10.2 Tulis unit tests untuk LocalStorage error handling
    - Test: `loadState()` dengan data JSON tidak valid → `transactions` menjadi `[]`
    - Test: `loadState()` dengan data JSON tidak valid → `customCategories` menjadi `[]`
    - Test: `loadState()` tanpa data tersimpan → semua state menggunakan nilai default
    - _Requirements: 9.5_

  - [ ]* 10.3 Tulis property test untuk persistensi round-trip
    - **Property 8: Data yang disimpan via `saveState()` selalu dapat dibaca kembali via `loadState()` tanpa kehilangan data untuk sembarang array transaksi valid**
    - **Validates: Requirements 9.1, 9.4**
    - Gunakan `fc.array(fc.record({ id: fc.uuid(), name: fc.string({ minLength: 1 }), amount: fc.integer({ min: 1 }), type: fc.constantFrom("income", "expense"), category: fc.string({ minLength: 1 }), date: fc.date().map(d => d.toISOString()) }))` sebagai arbitrary
    - Tag: `// Feature: budgetflow, Property 8: saveState/loadState round-trip`

- [x] 11. Final Checkpoint — Verifikasi Aplikasi Lengkap
  - Pastikan semua fitur berfungsi end-to-end: tambah transaksi, hapus, filter, sort, chart, tema, kategori kustom
  - Pastikan data persisten setelah simulasi reload (clear state dan panggil `loadState()`)
  - Pastikan tidak ada error console saat menggunakan aplikasi
  - Pastikan semua unit tests dan property tests lulus
  - Tanyakan kepada pengguna jika ada pertanyaan sebelum menyelesaikan implementasi.

## Notes

- Tasks bertanda `*` bersifat opsional dan dapat dilewati untuk implementasi MVP yang lebih cepat
- Setiap task mereferensikan requirements spesifik untuk traceability
- Property tests menggunakan library **fast-check** — install dengan `npm install fast-check` di environment pengujian
- Property tests dikonfigurasi minimum **100 iterasi** per property
- Unit tests dan property tests bersifat komplementer, bukan pengganti satu sama lain
- Checkpoint memastikan validasi incremental sebelum melanjutkan ke fase berikutnya
- Seluruh implementasi hanya menggunakan 3 file: `index.html`, `css/style.css`, `js/script.js`
