# Design Document — BudgetFlow

## Overview

BudgetFlow adalah aplikasi web pelacak anggaran berbasis klien yang dibangun dengan HTML5, CSS murni, dan Vanilla JavaScript. Tidak ada backend, tidak ada framework — semua data disimpan di LocalStorage browser pengguna.

Tujuan desain utama:
- **Minimalis dan fungsional**: UI bersih dengan informasi yang langsung terlihat.
- **Responsif**: Layout dua kolom di desktop, satu kolom di mobile (< 768px).
- **Theming**: Dark/Light Mode menggunakan CSS Variables, preferensi disimpan di LocalStorage.
- **Visualisasi**: Pie chart pengeluaran per kategori via Chart.js CDN.
- **Zero-dependency**: Hanya Chart.js sebagai library eksternal.

### Struktur File

```
budgetflow/
├── index.html          # Entry point, markup utama
├── css/
│   └── style.css       # Semua styling, CSS Variables, responsive
└── js/
    └── script.js       # State management, DOM manipulation, LocalStorage
```

---

## Architecture

### Alur Data (Data Flow)

```mermaid
flowchart TD
    User([Pengguna]) -->|Input Form| FormHandler
    User -->|Klik Delete| DeleteHandler
    User -->|Toggle Theme| ThemeHandler
    User -->|Search/Sort| FilterHandler
    User -->|Add Category| CategoryHandler

    FormHandler -->|validate + create| AppState
    DeleteHandler -->|remove| AppState
    ThemeHandler -->|toggle| AppState
    FilterHandler -->|filter + sort| RenderEngine
    CategoryHandler -->|add| AppState

    AppState -->|persist| LocalStorage[(LocalStorage)]
    AppState -->|trigger render| RenderEngine

    LocalStorage -->|load on init| AppState

    RenderEngine -->|update DOM| HeaderCard[Header Card]
    RenderEngine -->|update DOM| TransactionList[Transaction List]
    RenderEngine -->|update DOM| ChartView[Pie Chart]
    RenderEngine -->|update DOM| CategoryDropdown[Category Dropdown]
```

### Prinsip Arsitektur

1. **Single Source of Truth**: State aplikasi (`appState`) adalah satu-satunya sumber kebenaran. DOM selalu di-render ulang dari state.
2. **Immutable State Updates**: Setiap perubahan state menghasilkan state baru, lalu memanggil `render()`.
3. **Separation of Concerns**:
   - `index.html` — struktur semantik saja
   - `style.css` — semua presentasi dan theming
   - `script.js` — logika, state, dan DOM manipulation
4. **Event Delegation**: Event listener dipasang di container, bukan di setiap item.

---

## Components and Interfaces

### Struktur HTML (`index.html`)

```html
<!DOCTYPE html>
<html lang="id" data-theme="light">
<head>
  <!-- meta, Google Fonts, Chart.js CDN, style.css -->
</head>
<body>
  <div class="app-container">

    <!-- 1. HEADER CARD -->
    <header class="header-card">
      <div class="header-top">
        <h1 class="app-title">BudgetFlow</h1>
        <button id="theme-toggle" class="theme-btn" aria-label="Toggle theme">🌙</button>
      </div>
      <div class="balance-section">
        <p class="balance-label">Total Balance</p>
        <h2 id="total-balance" class="balance-amount">Rp 0</h2>
      </div>
      <div class="summary-row">
        <div class="summary-item income">
          <span class="summary-icon">↑</span>
          <div>
            <p class="summary-label">Income</p>
            <p id="total-income" class="summary-amount">Rp 0</p>
          </div>
        </div>
        <div class="summary-item expense">
          <span class="summary-icon">↓</span>
          <div>
            <p class="summary-label">Expense</p>
            <p id="total-expense" class="summary-amount">Rp 0</p>
          </div>
        </div>
      </div>
    </header>

    <!-- 2. MAIN CONTENT (2-column grid) -->
    <main class="main-grid">

      <!-- 2a. FORM PANEL (kiri) -->
      <section class="card form-panel">
        <h3 class="panel-title">Add Transaction</h3>
        <form id="transaction-form" novalidate>
          <div class="form-group">
            <label for="item-name">Item Name</label>
            <input type="text" id="item-name" placeholder="e.g. Lunch" />
            <span class="error-msg" id="error-name"></span>
          </div>
          <div class="form-group">
            <label for="amount">Amount (Rp)</label>
            <input type="number" id="amount" placeholder="e.g. 50000" min="1" />
            <span class="error-msg" id="error-amount"></span>
          </div>
          <div class="form-group type-toggle">
            <label>Type</label>
            <div class="toggle-group" role="group" aria-label="Transaction type">
              <button type="button" id="btn-expense" class="type-btn active" data-type="expense">Expense</button>
              <button type="button" id="btn-income" class="type-btn" data-type="income">Income</button>
            </div>
          </div>
          <div class="form-group">
            <label for="category">Category</label>
            <select id="category">
              <option value="">-- Select Category --</option>
            </select>
            <span class="error-msg" id="error-category"></span>
          </div>
          <button type="submit" class="btn-primary">Add Transaction</button>
        </form>

        <!-- Custom Category -->
        <div class="custom-category-section">
          <button id="show-add-category" class="btn-secondary">+ Add Custom Category</button>
          <div id="add-category-form" class="hidden">
            <input type="text" id="new-category-name" placeholder="Category name" />
            <button id="confirm-add-category" class="btn-primary btn-sm">Add</button>
            <span class="error-msg" id="error-category-name"></span>
          </div>
        </div>
      </section>

      <!-- 2b. CHART PANEL (kanan) -->
      <section class="card chart-panel">
        <h3 class="panel-title">Expense by Category</h3>
        <div id="chart-container">
          <canvas id="expense-chart"></canvas>
          <p id="no-expense-msg" class="empty-msg hidden">No expense data to display</p>
        </div>
      </section>

    </main>

    <!-- 3. TRANSACTION LIST (full-width) -->
    <section class="card transaction-section">
      <div class="list-header">
        <h3 class="panel-title">Transaction History</h3>
        <div class="list-controls">
          <input type="search" id="search-bar" placeholder="Search transactions..." aria-label="Search transactions" />
          <select id="sort-control" aria-label="Sort transactions">
            <option value="latest">Latest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>
      <ul id="transaction-list" class="transaction-list" role="list">
        <!-- Diisi oleh JavaScript -->
      </ul>
      <p id="no-transactions-msg" class="empty-msg hidden">No transactions yet</p>
    </section>

    <!-- 4. FOOTER -->
    <footer class="app-footer">
      <p>BudgetFlow © 2026 — All data stored locally in your browser.</p>
    </footer>

  </div>

  <script src="js/script.js"></script>
</body>
</html>
```

### Komponen UI

| Komponen | ID/Class | Deskripsi |
|---|---|---|
| Header Card | `.header-card` | Gradient ungu-biru, menampilkan Balance/Income/Expense |
| Theme Toggle | `#theme-toggle` | Tombol ikon di pojok kanan atas header |
| Transaction Form | `#transaction-form` | Form input dengan validasi inline |
| Type Toggle | `.toggle-group` | Dua tombol Expense/Income, satu aktif sekaligus |
| Category Dropdown | `#category` | `<select>` diisi dari state (default + custom) |
| Custom Category | `#add-category-form` | Input tersembunyi, muncul saat tombol diklik |
| Chart Panel | `.chart-panel` | Canvas Chart.js + pesan kosong |
| Transaction List | `#transaction-list` | `<ul>` dengan item kartu individual |
| Search Bar | `#search-bar` | Input pencarian real-time |
| Sort Control | `#sort-control` | Dropdown Latest/Oldest |

---

## Data Models

### LocalStorage Keys

| Key | Tipe | Deskripsi |
|---|---|---|
| `budgetflow_transactions` | `Transaction[]` (JSON) | Array semua transaksi |
| `budgetflow_categories` | `string[]` (JSON) | Array nama kategori kustom |
| `budgetflow_theme` | `"light" \| "dark"` | Preferensi tema |

### Transaction Object

```typescript
interface Transaction {
  id: string;          // UUID v4 — unik per transaksi, contoh: "a1b2c3d4-..."
  name: string;        // Nama item, non-empty string
  amount: number;      // Nilai positif dalam Rupiah (integer)
  type: "income" | "expense";
  category: string;    // Nama kategori (dari default atau custom)
  date: string;        // ISO 8601 string, contoh: "2026-01-15T10:30:00.000Z"
}
```

**Contoh data:**
```json
[
  {
    "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "name": "Makan Siang",
    "amount": 35000,
    "type": "expense",
    "category": "Makanan 🍔",
    "date": "2026-01-15T10:30:00.000Z"
  },
  {
    "id": "b2c3d4e5-f6a7-8901-bcde-f12345678901",
    "name": "Gaji Bulanan",
    "amount": 5000000,
    "type": "income",
    "category": "Pendapatan 💰",
    "date": "2026-01-01T08:00:00.000Z"
  }
]
```

### Category

Kategori default (hardcoded, tidak disimpan di LocalStorage):
```javascript
const DEFAULT_CATEGORIES = [
  "Makanan 🍔",
  "Transportasi 🚗",
  "Kebutuhan Sekolah 📚",
  "Pendapatan 💰"
];
```

Kategori kustom disimpan sebagai array string:
```json
["Hiburan 🎮", "Kesehatan 💊"]
```

### App State

```javascript
const appState = {
  transactions: [],      // Transaction[]
  customCategories: [],  // string[]
  theme: "light",        // "light" | "dark"
  currentType: "expense",// tipe aktif di form toggle
  searchQuery: "",       // string pencarian aktif
  sortOrder: "latest"    // "latest" | "oldest"
};
```

---

## CSS Architecture

### CSS Variables (Theming)

```css
:root {
  /* Colors — Light Mode (default) */
  --bg-primary: #f1f5f9;
  --bg-card: #ffffff;
  --text-primary: #1e293b;
  --text-secondary: #64748b;
  --border-color: #e2e8f0;
  --shadow: 0 2px 8px rgba(0, 0, 0, 0.08);

  /* Accent */
  --color-income: #10b981;
  --color-expense: #ef4444;
  --color-primary: #6366f1;

  /* Header gradient */
  --header-gradient: linear-gradient(135deg, #6366f1 0%, #3b82f6 100%);

  /* Transitions */
  --transition-speed: 0.3s;
}

[data-theme="dark"] {
  --bg-primary: #0f172a;
  --bg-card: #1e293b;
  --text-primary: #f1f5f9;
  --text-secondary: #94a3b8;
  --border-color: #334155;
  --shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
}
```

Tema diterapkan dengan mengubah atribut `data-theme` pada elemen `<html>`:
```javascript
document.documentElement.setAttribute("data-theme", theme);
```

### Layout Grid

```css
/* Desktop: 2 kolom */
.main-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
}

/* Mobile: 1 kolom */
@media (max-width: 768px) {
  .main-grid {
    grid-template-columns: 1fr;
  }
}
```

### Kategori Warna Chart

Setiap kategori mendapat warna dari palet yang telah ditentukan:
```javascript
const CHART_COLORS = [
  "#6366f1", "#10b981", "#f59e0b", "#ef4444",
  "#3b82f6", "#8b5cf6", "#ec4899", "#14b8a6"
];
```

---

## JavaScript Architecture

### Modul Fungsi (`js/script.js`)

```
script.js
├── Constants & Config
│   ├── DEFAULT_CATEGORIES
│   ├── CHART_COLORS
│   └── STORAGE_KEYS
│
├── State Management
│   ├── appState (object)
│   ├── loadState()          — baca dari LocalStorage
│   └── saveState()          — tulis ke LocalStorage
│
├── Utility Functions
│   ├── generateId()         — UUID sederhana
│   ├── formatRupiah(n)      — format angka ke "Rp X.XXX.XXX"
│   ├── formatDate(iso)      — format ISO ke "15 Jan 2026, 10:30"
│   └── getAllCategories()   — gabung default + custom
│
├── Validation
│   └── validateForm()       — validasi semua field, return errors object
│
├── State Mutators
│   ├── addTransaction(data) — tambah ke state + save + render
│   ├── deleteTransaction(id)— hapus dari state + save + render
│   ├── addCategory(name)    — tambah ke customCategories + save + render
│   └── setTheme(theme)      — ubah tema + save + apply
│
├── Render Functions
│   ├── render()             — orchestrator, panggil semua sub-render
│   ├── renderHeader()       — update Balance/Income/Expense
│   ├── renderTransactionList() — render filtered+sorted list
│   ├── renderChart()        — update/create Chart.js instance
│   └── renderCategoryDropdown() — populate <select> options
│
├── Chart Management
│   ├── chartInstance (variable) — referensi Chart.js instance
│   ├── buildChartData()     — hitung data dari expenses
│   └── renderChart()        — destroy + recreate chart
│
├── Event Handlers
│   ├── handleFormSubmit(e)
│   ├── handleDeleteClick(e) — event delegation di #transaction-list
│   ├── handleTypeToggle(e)
│   ├── handleThemeToggle()
│   ├── handleSearch(e)
│   ├── handleSort(e)
│   ├── handleShowAddCategory()
│   └── handleAddCategory()
│
└── Initialization
    └── init()               — loadState + render + attachEventListeners
```

### Alur Penambahan Transaksi

```mermaid
sequenceDiagram
    participant U as User
    participant F as Form
    participant V as Validator
    participant S as State
    participant LS as LocalStorage
    participant R as Renderer

    U->>F: Isi form + klik "Add Transaction"
    F->>V: validateForm(formData)
    alt Ada error
        V-->>F: errors object
        F->>F: tampilkan pesan error inline
    else Valid
        V-->>F: null
        F->>S: addTransaction(data)
        S->>S: push ke transactions[]
        S->>LS: saveState()
        S->>R: render()
        R->>R: renderHeader()
        R->>R: renderTransactionList()
        R->>R: renderChart()
        F->>F: reset form fields
    end
```

### Filter dan Sort Logic

```javascript
function getFilteredAndSortedTransactions() {
  let result = [...appState.transactions];

  // 1. Filter by search query (case-insensitive)
  if (appState.searchQuery.trim()) {
    const q = appState.searchQuery.toLowerCase();
    result = result.filter(t => t.name.toLowerCase().includes(q));
  }

  // 2. Sort
  result.sort((a, b) => {
    const diff = new Date(b.date) - new Date(a.date);
    return appState.sortOrder === "latest" ? diff : -diff;
  });

  return result;
}
```

### Chart.js Integration

```javascript
let chartInstance = null;

function renderChart() {
  const expenses = appState.transactions.filter(t => t.type === "expense");
  const noExpenseMsg = document.getElementById("no-expense-msg");
  const canvas = document.getElementById("expense-chart");

  if (expenses.length === 0) {
    noExpenseMsg.classList.remove("hidden");
    canvas.classList.add("hidden");
    if (chartInstance) { chartInstance.destroy(); chartInstance = null; }
    return;
  }

  noExpenseMsg.classList.add("hidden");
  canvas.classList.remove("hidden");

  // Agregasi per kategori
  const categoryTotals = expenses.reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + t.amount;
    return acc;
  }, {});

  const labels = Object.keys(categoryTotals);
  const data = Object.values(categoryTotals);
  const colors = labels.map((_, i) => CHART_COLORS[i % CHART_COLORS.length]);

  if (chartInstance) chartInstance.destroy();

  chartInstance = new Chart(canvas, {
    type: "pie",
    data: {
      labels,
      datasets: [{ data, backgroundColor: colors, borderWidth: 2 }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: "bottom" }
      }
    }
  });
}
```

### LocalStorage Persistence

```javascript
const STORAGE_KEYS = {
  TRANSACTIONS: "budgetflow_transactions",
  CATEGORIES:   "budgetflow_categories",
  THEME:        "budgetflow_theme"
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    appState.transactions = raw ? JSON.parse(raw) : [];
  } catch {
    appState.transactions = [];
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    appState.customCategories = raw ? JSON.parse(raw) : [];
  } catch {
    appState.customCategories = [];
  }
  appState.theme = localStorage.getItem(STORAGE_KEYS.THEME) || "light";
}

function saveState() {
  localStorage.setItem(STORAGE_KEYS.TRANSACTIONS,
    JSON.stringify(appState.transactions));
  localStorage.setItem(STORAGE_KEYS.CATEGORIES,
    JSON.stringify(appState.customCategories));
  localStorage.setItem(STORAGE_KEYS.THEME, appState.theme);
}
```

---

## Error Handling

### Validasi Form

Validasi dilakukan sebelum menyimpan. Error ditampilkan inline di bawah field terkait.

| Kondisi | Pesan Error | Element |
|---|---|---|
| Item Name kosong | "Item name is required" | `#error-name` |
| Amount kosong / bukan angka positif | "Amount must be a positive number" | `#error-amount` |
| Category tidak dipilih | "Please select a category" | `#error-category` |
| Nama kategori kustom kosong | "Category name cannot be empty" | `#error-category-name` |
| Nama kategori kustom sudah ada | "Category already exists" | `#error-category-name` |

```javascript
function validateForm() {
  const errors = {};
  const name = document.getElementById("item-name").value.trim();
  const amount = parseFloat(document.getElementById("amount").value);
  const category = document.getElementById("category").value;

  if (!name) errors.name = "Item name is required";
  if (!amount || amount <= 0 || isNaN(amount))
    errors.amount = "Amount must be a positive number";
  if (!category) errors.category = "Please select a category";

  return Object.keys(errors).length ? errors : null;
}
```

### LocalStorage Error Handling

Semua operasi baca LocalStorage dibungkus `try/catch`. Jika data korup atau tidak valid, state di-reset ke nilai default tanpa menampilkan error ke pengguna (sesuai Requirement 9.5).

### Chart Error Handling

Instance Chart.js lama selalu di-`destroy()` sebelum membuat yang baru untuk mencegah memory leak dan konflik canvas.

---

## Testing Strategy

### Pendekatan Pengujian

BudgetFlow menggunakan dua lapisan pengujian yang saling melengkapi:

1. **Unit Tests (Example-Based)**: Memverifikasi perilaku spesifik dengan contoh konkret — validasi form, format mata uang, logika filter/sort.
2. **Property-Based Tests (PBT)**: Memverifikasi properti universal yang harus berlaku untuk semua input valid — menggunakan library **fast-check** (JavaScript).

### Library PBT

- **fast-check** (npm: `fast-check`) — library PBT untuk JavaScript/TypeScript
- Setiap property test dikonfigurasi minimum **100 iterasi**
- Tag format: `// Feature: budgetflow, Property N: <deskripsi>`

### Unit Tests

Fokus pada:
- Validasi form dengan input konkret (kosong, angka negatif, dll.)
- Format Rupiah untuk nilai spesifik
- Logika filter pencarian dengan query konkret
- Logika sort dengan dataset kecil
- Penanganan LocalStorage yang korup

### Property-Based Tests

Setiap correctness property diimplementasikan sebagai satu property test dengan fast-check. Detail di bagian Correctness Properties.

### Integration Tests

- Memuat halaman dan memverifikasi elemen DOM ada
- Menambah transaksi dan memverifikasi tampil di list
- Menghapus transaksi dan memverifikasi hilang dari list
- Toggle tema dan memverifikasi atribut `data-theme` berubah

