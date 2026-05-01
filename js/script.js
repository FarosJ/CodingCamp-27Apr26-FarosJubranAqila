/**
 * js/script.js  –  Expense & Budget Visualizer
 * -----------------------------------------------
 * Architecture : Module-like IIFE with clear sections:
 *   1. Constants & State
 *   2. LocalStorage helpers
 *   3. DOM helpers & Toast
 *   4. Theme
 *   5. Rendering (list + summary + chart)
 *   6. Form handlers
 *   7. Custom categories
 *   8. Sort / Search
 *   9. Delete
 *  10. Bootstrap (init)
 */

(function () {
  'use strict';

  /* ================================================================
     1. CONSTANTS & STATE
     ================================================================ */

  /** Storage keys */
  const KEYS = {
    transactions: 'bf_transactions',
    categories:   'bf_categories',
    theme:        'bf_theme',
    sort:         'bf_sort',
  };

  /** Default categories (emoji + label) — hanya 3 kategori inti */
  const DEFAULT_CATEGORIES = [
    { emoji: '🍔', label: 'Makanan',      isCustom: false },
    { emoji: '🚗', label: 'Transportasi', isCustom: false },
    { emoji: '🎮', label: 'Hiburan',      isCustom: false },
  ];

  /**
   * Rich colour palette for chart slices.
   * Using HSL-tuned colours that look great in both themes.
   */
  const CHART_COLORS = [
    '#4f6ef7', '#10b981', '#f59e0b', '#ef4444',
    '#8b5cf6', '#06b6d4', '#f97316', '#ec4899',
    '#14b8a6', '#6366f1', '#84cc16', '#e11d48',
  ];

  /** Reactive application state */
  const state = {
    /** @type {Array<Transaction>} */
    transactions: [],
    /** @type {Array<Category>} */
    categories:   [],
    /** @type {string} */
    sort: 'date-desc',
    /** @type {string} */
    searchQuery: '',
    /** @type {string} 'expense' | 'income' */
    activeType: 'expense',
  };

  /** Chart.js instance (singleton) */
  let chartInstance = null;

  /* ================================================================
     2. LOCALSTORAGE HELPERS
     ================================================================ */

  /**
   * Load a JSON value from localStorage.
   * @param {string} key
   * @param {*} fallback
   * @returns {*}
   */
  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  /**
   * Persist a value to localStorage as JSON.
   * @param {string} key
   * @param {*} value
   */
  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.warn('[BudgetFlow] Could not write to localStorage:', err);
    }
  }

  /* ================================================================
     3. DOM HELPERS & TOAST
     ================================================================ */

  /**
   * Query a single element – throws if missing in development.
   * @param {string} selector
   * @returns {HTMLElement}
   */
  const $ = (selector) => document.querySelector(selector);

  /**
   * Format a number as Indonesian Rupiah with abbreviation.
   * @param {number} value
   * @returns {string}
   */
  function formatCurrency(value) {
    if (Math.abs(value) >= 1_000_000) {
      return 'Rp ' + (value / 1_000_000).toFixed(2) + 'jt';
    }
    return 'Rp ' + new Intl.NumberFormat('id-ID').format(value);
  }

  /**
   * Format a Date object or ISO string to "DD Mon YYYY".
   * @param {string} isoString
   * @returns {string}
   */
  function formatDate(isoString) {
    return new Date(isoString).toLocaleDateString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  }

  /**
   * Create and auto-dismiss a toast notification.
   * @param {string} message
   * @param {'success'|'error'|'info'} [type='info']
   */
  function showToast(message, type = 'info') {
    let container = $('#toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    // Auto-remove after 3 s
    setTimeout(() => {
      toast.style.animation = 'toastOut 300ms ease forwards';
      toast.addEventListener('animationend', () => toast.remove(), { once: true });
    }, 3000);
  }

  /* ================================================================
     4. THEME
     ================================================================ */

  function initTheme() {
    const saved = load(KEYS.theme, 'light');
    applyTheme(saved);
  }

  /**
   * Apply a theme name to the <html> element.
   * @param {'light'|'dark'} theme
   */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    save(KEYS.theme, theme);
  }

  /**
   * Toggle theme dengan animasi ripple yang menyebar dari posisi tombol.
   * Menggunakan View Transitions API jika tersedia (Chrome 111+).
   * Graceful degradation: langsung ganti tema di browser lama.
   */
  function toggleTheme() {
    const current   = document.documentElement.getAttribute('data-theme');
    const nextTheme = current === 'dark' ? 'light' : 'dark';
    const btn       = $('#theme-toggle');

    // Animasi spin pada tombol
    btn.classList.remove('spinning');
    // Force reflow agar animasi bisa di-restart
    void btn.offsetWidth;
    btn.classList.add('spinning');
    btn.addEventListener('animationend', () => btn.classList.remove('spinning'), { once: true });

    // Hitung posisi pusat tombol toggle sebagai titik asal ripple
    const rect = btn.getBoundingClientRect();
    const originX = Math.round(rect.left + rect.width  / 2);
    const originY = Math.round(rect.top  + rect.height / 2);

    // Hitung radius maksimum yang dibutuhkan agar lingkaran menutupi seluruh layar
    const maxRadius = Math.hypot(
      Math.max(originX, window.innerWidth  - originX),
      Math.max(originY, window.innerHeight - originY)
    );

    // Jika View Transitions API tidak tersedia, langsung ganti
    if (!document.startViewTransition) {
      applyTheme(nextTheme);
      renderChart();
      return;
    }

    // Tandai agar CSS transition pada elemen tidak bentrok dengan View Transition
    document.documentElement.dataset.transitioning = 'true';

    // Mulai view transition
    const transition = document.startViewTransition(() => {
      applyTheme(nextTheme);
    });

    // Setelah pseudo-elements siap, jalankan animasi clip-path
    transition.ready.then(() => {
      // light→dark: lingkaran baru (gelap) expand dari titik ke layar penuh
      // dark→light: lingkaran baru (terang) expand dari titik ke layar penuh
      // Keduanya pakai pola yang sama: layer baru expand dari origin
      const clipStart = `circle(0px at ${originX}px ${originY}px)`;
      const clipEnd   = `circle(${maxRadius}px at ${originX}px ${originY}px)`;

      document.documentElement.animate(
        { clipPath: [clipStart, clipEnd] },
        {
          duration:      800,
          easing:        'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    });

    // Bersihkan flag dan re-render chart setelah transisi selesai
    transition.finished.then(() => {
      delete document.documentElement.dataset.transitioning;
      renderChart();
    });
  }

  /* ================================================================
     5a. RENDER – BALANCE SUMMARY
     ================================================================ */

  function renderSummary() {
    const income  = state.transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const expense = state.transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const balance = income - expense;

    const balanceEl = $('#total-balance');
    balanceEl.textContent = formatCurrency(balance);
    balanceEl.classList.toggle('negative', balance < 0);

    $('#total-income').textContent  = formatCurrency(income);
    $('#total-expense').textContent = formatCurrency(expense);
  }

  /* ================================================================
     5b. RENDER – TRANSACTION LIST
     ================================================================ */

  /**
   * Return category emoji for a given label.
   * @param {string} label
   * @returns {string}
   */
  function getCategoryEmoji(label) {
    const cat = state.categories.find(c => c.label === label);
    return cat ? cat.emoji : '📦';
  }

  /**
   * Return sorted + filtered transactions based on current state.
   * @returns {Array<Transaction>}
   */
  function getSortedFiltered() {
    let items = [...state.transactions];

    // Search filter
    if (state.searchQuery) {
      const q = state.searchQuery.toLowerCase();
      items = items.filter(
        t => t.name.toLowerCase().includes(q) ||
             t.category.toLowerCase().includes(q)
      );
    }

    // Sort
    switch (state.sort) {
      case 'date-desc':    items.sort((a, b) => new Date(b.date) - new Date(a.date)); break;
      case 'date-asc':     items.sort((a, b) => new Date(a.date) - new Date(b.date)); break;
      case 'amount-desc':  items.sort((a, b) => b.amount - a.amount); break;
      case 'amount-asc':   items.sort((a, b) => a.amount - b.amount); break;
      case 'category-asc': items.sort((a, b) => a.category.localeCompare(b.category)); break;
    }
    return items;
  }

  function renderTransactionList() {
    const list       = $('#transaction-list');
    const emptyState = $('#empty-state');
    const items      = getSortedFiltered();

    list.innerHTML = '';

    if (items.length === 0) {
      emptyState.classList.add('visible');
      return;
    }
    emptyState.classList.remove('visible');

    const fragment = document.createDocumentFragment();

    items.forEach(txn => {
      const li = document.createElement('li');
      li.className = 'transaction-item';
      li.dataset.id = txn.id;
      li.setAttribute('role', 'listitem');

      const emoji   = getCategoryEmoji(txn.category);
      const sign    = txn.type === 'income' ? '+' : '-';
      const amtCls  = txn.type === 'income' ? 'income' : 'expense';

      li.innerHTML = `
        <div class="txn-left">
          <div class="txn-emoji" aria-hidden="true">${emoji}</div>
          <div class="txn-info">
            <div class="txn-name" title="${escapeHtml(txn.name)}">${escapeHtml(txn.name)}</div>
            <div class="txn-meta">
              <span class="txn-category">${escapeHtml(txn.category)}</span>
              <span class="txn-date">${formatDate(txn.date)}</span>
            </div>
          </div>
        </div>
        <div class="txn-right">
          <span class="txn-category txn-category--inline">${escapeHtml(txn.category)}</span>
          <span class="txn-amount ${amtCls}" aria-label="${sign}${formatCurrency(txn.amount)}">
            ${sign}${formatCurrency(txn.amount)}
          </span>
          <button
            class="btn-delete"
            data-id="${txn.id}"
            aria-label="Delete transaction ${escapeHtml(txn.name)}"
            title="Delete"
          >🗑</button>
        </div>
      `;
      fragment.appendChild(li);
    });

    list.appendChild(fragment);
  }

  /**
   * Escape HTML special characters to prevent XSS.
   * @param {string} str
   * @returns {string}
   */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ================================================================
     5c. RENDER – PIE CHART
     ================================================================ */

  function renderChart() {
    const canvas   = $('#expense-chart');
    const emptyMsg = $('#chart-empty-msg');
    const legendEl = $('#chart-legend');

    // Aggregate expense amounts by category
    const expenseOnly = state.transactions.filter(t => t.type === 'expense');
    const totals = {};
    expenseOnly.forEach(t => {
      totals[t.category] = (totals[t.category] || 0) + t.amount;
    });

    const labels = Object.keys(totals);
    const data   = Object.values(totals);

    if (labels.length === 0) {
      emptyMsg.classList.add('visible');
      canvas.hidden = true;
      legendEl.innerHTML = '';
      if (chartInstance) { chartInstance.destroy(); chartInstance = null; }
      return;
    }

    emptyMsg.classList.remove('visible');
    canvas.hidden = false;

    const isDark   = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#e6eaf8' : '#1a1d2e';
    const colors   = labels.map((_, i) => CHART_COLORS[i % CHART_COLORS.length]);

    const chartData = {
      labels,
      datasets: [{
        data,
        backgroundColor: colors,
        borderColor: isDark ? '#161b27' : '#ffffff',
        borderWidth: 3,
        hoverOffset: 10,
      }],
    };

    if (chartInstance) {
      // Update existing chart for smooth transitions
      chartInstance.data = chartData;
      chartInstance.options.plugins.legend.labels.color = textColor;
      chartInstance.update('active');
    } else {
      chartInstance = new Chart(canvas, {
        type: 'pie',
        data: chartData,
        options: {
          responsive: true,
          maintainAspectRatio: true,
          animation: { duration: 500, easing: 'easeInOutQuart' },
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => {
                  const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                  const pct   = ((ctx.parsed / total) * 100).toFixed(1);
                  return ` ${formatCurrency(ctx.parsed)} (${pct}%)`;
                },
              },
              bodyFont: { family: 'Inter', size: 13, weight: '600' },
              titleFont: { family: 'Inter', size: 12 },
            },
          },
        },
      });
    }

    // Rebuild custom legend
    legendEl.innerHTML = labels
      .map((label, i) => `
        <div class="legend-item">
          <span class="legend-dot" style="background:${colors[i]}"></span>
          <span>${escapeHtml(label)}</span>
        </div>
      `)
      .join('');
  }

  /* ================================================================
     5d. RENDER – CATEGORY SELECT
     ================================================================ */

  function renderCategorySelect() {
    const select = $('#item-category');
    if (!select) return;

    // Preserve current selection
    const current = select.value;

    select.innerHTML = state.categories
      .map(cat => `<option value="${escapeHtml(cat.label)}">${cat.emoji} ${escapeHtml(cat.label)}</option>`)
      .join('');

    // Restore selection if still valid
    if ([...select.options].some(o => o.value === current)) {
      select.value = current;
    }
  }

  /* ================================================================
     5e. FULL RENDER (orchestrator)
     ================================================================ */

  function render() {
    renderSummary();
    renderTransactionList();
    renderChart();
  }

  /* ================================================================
     6. FORM HANDLERS
     ================================================================ */

  /**
   * Validate form fields. Returns true if valid, false otherwise.
   * Side-effect: displays/clears inline error messages.
   * @returns {boolean}
   */
  function validateForm() {
    const nameInput   = /** @type {HTMLInputElement} */($('#item-name'));
    const amountInput = /** @type {HTMLInputElement} */($('#item-amount'));
    const catSelect   = /** @type {HTMLSelectElement} */($('#item-category'));

    let valid = true;

    // Clear previous errors
    clearError('error-name');
    clearError('error-amount');
    clearError('error-category');
    nameInput.classList.remove('error');
    amountInput.classList.remove('error');
    catSelect.classList.remove('error');

    // Name validation
    const name = nameInput.value.trim();
    if (!name) {
      showError('error-name', 'Item name is required.');
      nameInput.classList.add('error');
      valid = false;
    } else if (name.length < 2) {
      showError('error-name', 'Name must be at least 2 characters.');
      nameInput.classList.add('error');
      valid = false;
    }

    // Amount validation
    const rawAmount = parseFloat(amountInput.value);
    if (!amountInput.value.trim() || isNaN(rawAmount)) {
      showError('error-amount', 'Please enter a valid amount.');
      amountInput.classList.add('error');
      valid = false;
    } else if (rawAmount <= 0) {
      showError('error-amount', 'Amount must be greater than 0.');
      amountInput.classList.add('error');
      valid = false;
    }

    // Category validation
    if (!catSelect.value) {
      showError('error-category', 'Please select a category.');
      catSelect.classList.add('error');
      valid = false;
    }

    return valid;
  }

  function showError(id, msg) {
    const el = $(`#${id}`);
    if (el) el.textContent = msg;
  }

  function clearError(id) {
    const el = $(`#${id}`);
    if (el) el.textContent = '';
  }

  /**
   * Handle form submission – create a new transaction.
   * @param {Event} e
   */
  function handleFormSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    const name     = $('#item-name').value.trim();
    const amount   = parseFloat($('#item-amount').value);
    const category = $('#item-category').value;
    const type     = state.activeType;

    /** @type {Transaction} */
    const transaction = {
      id:       `txn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name,
      amount,
      category,
      type,
      date:     new Date().toISOString(),
    };

    state.transactions.unshift(transaction);
    save(KEYS.transactions, state.transactions);

    // Reset form
    $('#transaction-form').reset();
    clearError('error-name');
    clearError('error-amount');
    clearError('error-category');

    render();
    showToast(`"${name}" added successfully! ✅`, 'success');

    // Scroll list into view on mobile
    if (window.innerWidth <= 900) {
      document.querySelector('.transactions-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /* ================================================================
     7. CUSTOM CATEGORIES
     ================================================================ */

  function initCustomCategory() {
    const toggleBtn = $('#toggle-custom-cat');
    const area      = $('#custom-category-area');
    const addBtn    = $('#add-custom-cat-btn');
    const input     = $('#custom-category-input');

    toggleBtn.addEventListener('click', () => {
      const isHidden = area.hidden;
      area.hidden = !isHidden;
      toggleBtn.setAttribute('aria-expanded', String(isHidden));
      if (isHidden) {
        input.focus();
        renderCategoryChips(); // refresh chip list setiap panel dibuka
      }
    });

    addBtn.addEventListener('click', () => addCustomCategory(input));

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); addCustomCategory(input); }
    });

    // Event delegation untuk tombol hapus di dalam chip list
    $('#category-chips-list').addEventListener('click', (e) => {
      const btn = e.target.closest('.cat-chip-delete');
      if (!btn) return;
      deleteCategory(btn.dataset.label);
    });
  }

  /**
   * Add a user-defined category if it doesn't already exist.
   * @param {HTMLInputElement} input
   */
  function addCustomCategory(input) {
    const label = input.value.trim();
    if (!label) { showToast('Category name cannot be empty.', 'error'); return; }
    if (label.length < 2) { showToast('Category must be at least 2 characters.', 'error'); return; }

    const exists = state.categories.some(
      c => c.label.toLowerCase() === label.toLowerCase()
    );
    if (exists) { showToast(`"${label}" already exists.`, 'error'); return; }

    // Tandai eksplisit sebagai custom agar tidak salah dideteksi sebagai default
    const newCat = { emoji: '🏷️', label, isCustom: true };
    state.categories.push(newCat);
    save(KEYS.categories, state.categories);

    renderCategorySelect();
    renderCategoryChips();

    // Select the newly added category
    $('#item-category').value = label;

    input.value = '';
    showToast(`Category "${label}" added! 🏷️`, 'success');
  }

  /**
   * Delete a category by label.
   * Default categories (isCustom !== true) cannot be deleted.
   * Menampilkan modal konfirmasi sebelum menghapus.
   * @param {string} label
   */
  function deleteCategory(label) {
    const cat = state.categories.find(
      c => c.label.toLowerCase() === label.toLowerCase()
    );

    if (!cat || cat.isCustom !== true) {
      showToast(`"${label}" adalah kategori default dan tidak bisa dihapus.`, 'error');
      return;
    }

    // Tampilkan modal konfirmasi
    showDeleteCategoryModal(label);
  }

  /**
   * Tampilkan modal konfirmasi hapus kategori.
   * @param {string} label
   */
  function showDeleteCategoryModal(label) {
    // Hapus modal lama jika ada
    const existing = $('#delete-cat-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id        = 'delete-cat-modal';
    modal.className = 'modal-overlay';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'modal-title');

    modal.innerHTML = `
      <div class="modal-box">
        <div class="modal-icon" aria-hidden="true">🗑️</div>
        <h3 class="modal-title" id="modal-title">Hapus Kategori?</h3>
        <p class="modal-body">
          Hapus <strong>"${escapeHtml(label)}"</strong>?<br>
          <span style="font-size:.7rem">Transaksi yang ada tidak terpengaruh.</span>
        </p>
        <div class="modal-actions">
          <button class="modal-btn modal-btn--cancel" id="modal-cancel">Batal</button>
          <button class="modal-btn modal-btn--confirm" id="modal-confirm">Ya, Hapus</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Fokus ke tombol batal untuk aksesibilitas
    requestAnimationFrame(() => {
      modal.classList.add('modal-overlay--visible');
      $('#modal-cancel').focus();
    });

    // Tutup modal
    function closeModal() {
      modal.classList.remove('modal-overlay--visible');
      modal.addEventListener('transitionend', () => modal.remove(), { once: true });
    }

    // Konfirmasi hapus
    function confirmDelete() {
      closeModal();
      state.categories = state.categories.filter(
        c => c.label.toLowerCase() !== label.toLowerCase()
      );
      save(KEYS.categories, state.categories);
      renderCategorySelect();
      renderCategoryChips();
      showToast(`Kategori "${label}" dihapus.`, 'info');
    }

    $('#modal-cancel').addEventListener('click', closeModal);
    $('#modal-confirm').addEventListener('click', confirmDelete);

    // Tutup saat klik backdrop
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    // Tutup dengan Escape
    function onKeydown(e) {
      if (e.key === 'Escape') {
        closeModal();
        document.removeEventListener('keydown', onKeydown);
      }
    }
    document.addEventListener('keydown', onKeydown);
  }

  /**
   * Render the category chip list inside the manage panel.
   * Each chip shows emoji + label, with a delete button for custom categories.
   */
  function renderCategoryChips() {
    const list = $('#category-chips-list');
    if (!list) return;

    if (state.categories.length === 0) {
      list.innerHTML = '<li class="cat-chips-empty">No categories yet.</li>';
      return;
    }

    list.innerHTML = state.categories.map(cat => {
      // Gunakan field isCustom sebagai sumber kebenaran,
      // bukan perbandingan label — lebih aman dan tidak bisa salah deteksi
      const isCustom = cat.isCustom === true;
      return `
        <li class="cat-chip ${isCustom ? 'cat-chip--custom' : 'cat-chip--default'}">
          <span class="cat-chip-emoji" aria-hidden="true">${cat.emoji}</span>
          <span class="cat-chip-label">${escapeHtml(cat.label)}</span>
          ${isCustom
            ? `<button
                 class="cat-chip-delete"
                 data-label="${escapeHtml(cat.label)}"
                 aria-label="Delete category ${escapeHtml(cat.label)}"
                 title="Delete category"
               >✕</button>`
            : `<span class="cat-chip-badge" title="Default category">default</span>`
          }
        </li>
      `;
    }).join('');
  }

  /* ================================================================
     8. SORT & SEARCH
     ================================================================ */

  function initSortAndSearch() {
    const sortSelect = $('#sort-select');
    const searchInput = $('#search-input');

    // Restore saved sort
    sortSelect.value = state.sort;

    sortSelect.addEventListener('change', () => {
      state.sort = sortSelect.value;
      save(KEYS.sort, state.sort);
      renderTransactionList();
    });

    // Debounced search
    let debounceTimer;
    searchInput.addEventListener('input', () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        state.searchQuery = searchInput.value.trim();
        renderTransactionList();
      }, 200);
    });
  }

  /* ================================================================
     9. DELETE TRANSACTION
     ================================================================ */

  /**
   * Handle click events on the transaction list (event delegation).
   * @param {MouseEvent} e
   */
  function handleListClick(e) {
    const btn = e.target.closest('.btn-delete');
    if (!btn) return;

    const id = btn.dataset.id;
    const item = $('#transaction-list').querySelector(`[data-id="${id}"]`);

    // Animate out, then remove from state
    if (item) {
      item.classList.add('removing');
      item.addEventListener('animationend', () => {
        state.transactions = state.transactions.filter(t => t.id !== id);
        save(KEYS.transactions, state.transactions);
        render();
        showToast('Transaction removed. 🗑️', 'info');
      }, { once: true });
    }
  }

  /* ================================================================
     10. TYPE TOGGLE (Income / Expense)
     ================================================================ */

  function initTypeToggle() {
    const btns = document.querySelectorAll('.type-btn');
    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        btns.forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        state.activeType = btn.dataset.type;
      });
    });
  }

  /* ================================================================
     11. FOOTER YEAR
     ================================================================ */

  function setFooterYear() {
    const el = $('#footer-year');
    if (el) el.textContent = new Date().getFullYear();
  }

  /* ================================================================
     12. BOOTSTRAP / INIT
     ================================================================ */

  function init() {
    // Restore state from localStorage
    state.transactions = load(KEYS.transactions, []);
    state.categories   = load(KEYS.categories, null);
    state.sort         = load(KEYS.sort, 'date-desc');

    // Kategori custom bawaan (bisa dihapus user)
    const INITIAL_CUSTOM = [
      { emoji: '💊', label: 'Kesehatan',  isCustom: true },
      { emoji: '🛍️', label: 'Belanja',    isCustom: true },
      { emoji: '💼', label: 'Pendapatan', isCustom: true },
    ];

    if (!state.categories) {
      // Pertama kali buka: default + custom bawaan
      state.categories = [...DEFAULT_CATEGORIES, ...INITIAL_CUSTOM];
    } else {
      // Pastikan 3 default selalu ada (tidak bisa dihapus)
      DEFAULT_CATEGORIES.forEach(def => {
        if (!state.categories.some(c => c.label === def.label)) {
          state.categories.unshift(def);
        }
      });
    }

    // Migration: paksa set isCustom berdasarkan DEFAULT_CATEGORIES terbaru.
    // Tidak percaya nilai isCustom lama karena definisi default sudah berubah.
    const defaultLabels = new Set(DEFAULT_CATEGORIES.map(d => d.label.toLowerCase()));
    state.categories = state.categories.map(cat => ({
      ...cat,
      isCustom: !defaultLabels.has(cat.label.toLowerCase()),
    }));

    // Simpan kembali setelah migration agar konsisten
    save(KEYS.categories, state.categories);

    // Theme
    initTheme();
    $('#theme-toggle').addEventListener('click', toggleTheme);

    // Category select options
    renderCategorySelect();

    // Form
    $('#transaction-form').addEventListener('submit', handleFormSubmit);

    // Type toggle
    initTypeToggle();

    // Custom categories
    initCustomCategory();

    // Sort + search
    initSortAndSearch();

    // Delete (event delegation on the list)
    $('#transaction-list').addEventListener('click', handleListClick);

    // Footer
    setFooterYear();

    // Initial render
    render();
  }

  // Kick off when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
