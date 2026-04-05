/* =====================================================
   NEXUS POS — Premium Cashier System
   Main Application JavaScript
   ===================================================== */

// ==================== APP STATE ====================
const AppState = {
    products: [],
    cart: [],
    transactions: [],
    activeCategory: 'all',
    searchQuery: '',
    currentReceipt: null
};

// ==================== UTILITIES ====================
const Utils = {
    // Format currency to Rupiah
    formatRupiah(amount) {
        if (typeof amount !== 'number' || isNaN(amount)) return 'Rp 0';
        return 'Rp ' + amount.toLocaleString('id-ID');
    },

    // Format date
    formatDate(date = new Date()) {
        return date.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    },

    // Format time
    formatTime(date = new Date()) {
        return date.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    },

    // Format full datetime
    formatDateTime(date = new Date()) {
        return date.toLocaleString('id-ID', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });    },

    // Generate unique ID
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    // Generate transaction number
    generateTxNumber() {
        const date = new Date();
        const prefix = 'TXN';
        const dateStr = date.getFullYear().toString().slice(2) +
            String(date.getMonth() + 1).padStart(2, '0') +
            String(date.getDate()).padStart(2, '0');
        const random = Math.floor(Math.random() * 9000 + 1000);
        return `${prefix}-${dateStr}-${random}`;
    },

    // Debounce function
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    // Animate number
    animateNumber(element, target, duration = 500) {
        const start = parseInt(element.textContent.replace(/\D/g, '')) || 0;
        const startTime = performance.now();

        function update(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.floor(start + (target - start) * eased);
            element.textContent = Utils.formatRupiah(current);
            if (progress < 1) requestAnimationFrame(update);
        }
        requestAnimationFrame(update);
    }
};

// ==================== STORAGE MANAGER ====================
const Storage = {    save(key, data) {
        try {
            localStorage.setItem(`nexus_${key}`, JSON.stringify(data));
        } catch (e) {
            console.warn('Storage save failed:', e);
        }
    },

    load(key, defaultValue = []) {
        try {
            const data = localStorage.getItem(`nexus_${key}`);
            return data ? JSON.parse(data) : defaultValue;
        } catch (e) {
            console.warn('Storage load failed:', e);
            return defaultValue;
        }
    },

    clear(key) {
        try {
            localStorage.removeItem(`nexus_${key}`);
        } catch (e) {
            console.warn('Storage clear failed:', e);
        }
    }
};

// ==================== TOAST NOTIFICATION ====================
const Toast = {
    container: null,

    init() {
        this.container = document.getElementById('toastContainer');
    },

    show(message, type = 'info', title = '') {
        const icons = {
            success: 'bi-check-circle-fill',
            error: 'bi-exclamation-triangle-fill',
            warning: 'bi-exclamation-circle-fill',
            info: 'bi-info-circle-fill'
        };

        const titles = {
            success: 'Berhasil',
            error: 'Gagal',
            warning: 'Peringatan',
            info: 'Info'
        };
        const id = Utils.generateId();
        const toastHtml = `
            <div class="toast custom-toast toast-${type}" id="toast-${id}" role="alert" aria-live="assertive" aria-atomic="true">
                <div class="toast-header">
                    <i class="bi ${icons[type]} toast-icon"></i>
                    <strong class="me-auto" style="font-size: 0.82rem;">${title || titles[type]}</strong>
                    <button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Close"></button>
                </div>
                <div class="toast-body">
                    ${message}
                </div>
            </div>
        `;

        this.container.insertAdjacentHTML('beforeend', toastHtml);

        const toastEl = document.getElementById(`toast-${id}`);
        const bsToast = new bootstrap.Toast(toastEl, { delay: 3500 });
        bsToast.show();

        toastEl.addEventListener('hidden.bs.toast', () => {
            toastEl.remove();
        });
    }
};

// ==================== PRODUCT MANAGER ====================
const ProductManager = {
    // Default products
    defaults: [
        { id: 'p1', name: 'Nasi Goreng Spesial', price: 25000, category: 'makanan', icon: '🍛', stock: 100 },
        { id: 'p2', name: 'Mie Ayam Bakso', price: 20000, category: 'makanan', icon: '🍜', stock: 100 },
        { id: 'p3', name: 'Ayam Geprek', price: 22000, category: 'makanan', icon: '🍗', stock: 100 },
        { id: 'p4', name: 'Sate Ayam', price: 30000, category: 'makanan', icon: '🍢', stock: 100 },
        { id: 'p5', name: 'Burger Keju', price: 35000, category: 'makanan', icon: '🍔', stock: 100 },
        { id: 'p6', name: 'Es Teh Manis', price: 8000, category: 'minuman', icon: '🧊', stock: 100 },
        { id: 'p7', name: 'Kopi Susu', price: 18000, category: 'minuman', icon: '☕', stock: 100 },
        { id: 'p8', name: 'Jus Alpukat', price: 15000, category: 'minuman', icon: '🥑', stock: 100 },
        { id: 'p9', name: 'Es Jeruk', price: 10000, category: 'minuman', icon: '🍊', stock: 100 },
        { id: 'p10', name: 'Matcha Latte', price: 22000, category: 'minuman', icon: '🍵', stock: 100 },
        { id: 'p11', name: 'Kentang Goreng', price: 15000, category: 'snack', icon: '🍟', stock: 100 },
        { id: 'p12', name: 'Roti Bakar', price: 12000, category: 'snack', icon: '🍞', stock: 100 },
        { id: 'p13', name: 'Pisang Goreng', price: 10000, category: 'snack', icon: '🍌', stock: 100 },
        { id: 'p14', name: 'Dimsum', price: 18000, category: 'snack', icon: '🥟', stock: 100 },
        { id: 'p15', name: 'Air Mineral', price: 5000, category: 'lainnya', icon: '💧', stock: 100 },
        { id: 'p16', name: 'Tisu Basah', price: 3000, category: 'lainnya', icon: '🧻', stock: 100 },
    ],

    categoryIcons: {
        makanan: '🍔',        minuman: '🥤',
        snack: '🍿',
        lainnya: '📦'
    },

    init() {
        AppState.products = Storage.load('products', this.defaults);
        this.renderCategories();
        this.renderProducts();
    },

    renderCategories() {
        const categories = [
            { id: 'all', name: 'Semua', icon: '🏪' }
        ];

        const usedCategories = [...new Set(AppState.products.map(p => p.category))];
        usedCategories.forEach(cat => {
            categories.push({
                id: cat,
                name: cat.charAt(0).toUpperCase() + cat.slice(1),
                icon: this.categoryIcons[cat] || '📦'
            });
        });

        const container = document.getElementById('categoryList');
        container.innerHTML = categories.map(cat => `
            <button class="nav-category ${AppState.activeCategory === cat.id ? 'active' : ''}"
                    data-category="${cat.id}">
                <span class="cat-icon">${cat.icon}</span>
                <span>${cat.name}</span>
                <span class="cat-count">${cat.id === 'all'
                    ? AppState.products.length
                    : AppState.products.filter(p => p.category === cat.id).length}</span>
            </button>
        `).join('');

        // Event listeners
        container.querySelectorAll('.nav-category').forEach(btn => {
            btn.addEventListener('click', () => {
                AppState.activeCategory = btn.dataset.category;
                this.renderCategories();
                this.renderProducts();
            });
        });
    },

    renderProducts() {
        const grid = document.getElementById('productGrid');
        const empty = document.getElementById('emptyProducts');
        let products = AppState.products;

        // Filter by category
        if (AppState.activeCategory !== 'all') {
            products = products.filter(p => p.category === AppState.activeCategory);
        }

        // Filter by search
        if (AppState.searchQuery) {
            const query = AppState.searchQuery.toLowerCase();
            products = products.filter(p =>
                p.name.toLowerCase().includes(query) ||
                p.category.toLowerCase().includes(query)
            );
        }

        if (products.length === 0) {
            grid.innerHTML = '';
            empty.style.display = 'block';
            return;
        }

        empty.style.display = 'none';

        grid.innerHTML = products.map(product => `
            <div class="product-card" data-id="${product.id}">
                <span class="product-category-badge">${product.category}</span>
                <span class="product-icon">${product.icon || '📦'}</span>
                <div class="product-name">${product.name}</div>
                <div class="product-price">${Utils.formatRupiah(product.price)}</div>
                <div class="product-actions">
                    <button class="product-action-btn edit ripple" title="Edit" onclick="event.stopPropagation(); ProductManager.editProduct('${product.id}')">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="product-action-btn delete ripple" title="Hapus" onclick="event.stopPropagation(); ProductManager.deleteProduct('${product.id}')">
                        <i class="bi bi-trash3"></i>
                    </button>
                </div>
            </div>
        `).join('');

        // Click to add to cart
        grid.querySelectorAll('.product-card').forEach(card => {
            card.addEventListener('click', () => {
                CartManager.addItem(card.dataset.id);
            });
        });

        // Update stat        document.getElementById('statProducts').textContent = AppState.products.length;
    },

    addProduct(product) {
        product.id = Utils.generateId();
        product.stock = product.stock || 100;
        AppState.products.push(product);
        Storage.save('products', AppState.products);
        this.renderCategories();
        this.renderProducts();
        Toast.show(`${product.name} berhasil ditambahkan!`, 'success');
    },

    updateProduct(id, updates) {
        const index = AppState.products.findIndex(p => p.id === id);
        if (index === -1) return;

        AppState.products[index] = { ...AppState.products[index], ...updates };
        Storage.save('products', AppState.products);
        this.renderCategories();
        this.renderProducts();
        Toast.show('Produk berhasil diperbarui!', 'success');
    },

    deleteProduct(id) {
        const product = AppState.products.find(p => p.id === id);
        if (!product) return;

        if (confirm(`Hapus produk "${product.name}"?`)) {
            AppState.products = AppState.products.filter(p => p.id !== id);
            AppState.cart = AppState.cart.filter(c => c.id !== id);
            Storage.save('products', AppState.products);
            Storage.save('cart', AppState.cart);
            this.renderCategories();
            this.renderProducts();
            CartManager.render();
            Toast.show(`${product.name} berhasil dihapus!`, 'warning');
        }
    },

    editProduct(id) {
        const product = AppState.products.find(p => p.id === id);
        if (!product) return;

        document.getElementById('editProductId').value = product.id;
        document.getElementById('editProductName').value = product.name;
        document.getElementById('editProductPrice').value = product.price;
        document.getElementById('editProductCategory').value = product.category;
        document.getElementById('editProductStock').value = product.stock;
        document.getElementById('editProductIcon').value = product.icon || '';
        const modal = new bootstrap.Modal(document.getElementById('editProductModal'));
        modal.show();
    }
};

// ==================== CART MANAGER ====================
const CartManager = {
    init() {
        AppState.cart = Storage.load('cart', []);
        this.render();
    },

    addItem(productId) {
        const product = AppState.products.find(p => p.id === productId);
        if (!product) return;

        const existingItem = AppState.cart.find(c => c.id === productId);
        if (existingItem) {
            existingItem.qty += 1;
        } else {
            AppState.cart.push({
                id: product.id,
                name: product.name,
                price: product.price,
                icon: product.icon || '📦',
                qty: 1
            });
        }

        this.saveAndRender();
        Toast.show(`${product.name} ditambahkan ke keranjang`, 'success');
    },

    removeItem(productId) {
        AppState.cart = AppState.cart.filter(c => c.id !== productId);
        this.saveAndRender();
        Toast.show('Item dihapus dari keranjang', 'info');
    },

    updateQty(productId, newQty) {
        if (newQty <= 0) {
            this.removeItem(productId);
            return;
        }

        const item = AppState.cart.find(c => c.id === productId);
        if (item) {
            item.qty = newQty;
            this.saveAndRender();        }
    },

    clear() {
        if (AppState.cart.length === 0) return;
        if (confirm('Bersihkan semua item dari keranjang?')) {
            AppState.cart = [];
            this.saveAndRender();
            Toast.show('Keranjang dibersihkan', 'info');
        }
    },

    saveAndRender() {
        Storage.save('cart', AppState.cart);
        this.render();
    },

    getSubtotal() {
        return AppState.cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    },

    getDiscount() {
        const toggle = document.getElementById('discountToggle');
        if (!toggle.checked) return 0;

        const value = parseFloat(document.getElementById('discountValue').value) || 0;
        const type = document.getElementById('discountType').value;
        const subtotal = this.getSubtotal();

        if (type === 'percent') {
            return subtotal * (Math.min(value, 100) / 100);
        }
        return Math.min(value, subtotal);
    },

    getTax() {
        const toggle = document.getElementById('taxToggle');
        if (!toggle.checked) return 0;

        const value = parseFloat(document.getElementById('taxValue').value) || 0;
        const subtotal = this.getSubtotal() - this.getDiscount();
        return subtotal * (Math.min(value, 100) / 100);
    },

    getTotal() {
        return this.getSubtotal() - this.getDiscount() + this.getTax();
    },

    getTotalItemCount() {
        return AppState.cart.reduce((sum, item) => sum + item.qty, 0);    },

    render() {
        const cartItems = document.getElementById('cartItems');
        const emptyCart = document.getElementById('emptyCart');
        const cartFooter = document.getElementById('cartFooter');
        const cartCount = document.getElementById('cartCount');
        const statCartItems = document.getElementById('statCartItems');

        // Update counts
        const itemCount = this.getTotalItemCount();
        cartCount.textContent = itemCount;
        statCartItems.textContent = itemCount;

        if (AppState.cart.length === 0) {
            emptyCart.style.display = 'flex';
            cartItems.innerHTML = '';
            cartFooter.style.display = 'none';
            return;
        }

        emptyCart.style.display = 'none';
        cartFooter.style.display = 'block';

        cartItems.innerHTML = AppState.cart.map(item => `
            <div class="cart-item" data-id="${item.id}">
                <div class="cart-item-icon">${item.icon}</div>
                <div class="cart-item-info">
                    <div class="cart-item-name">${item.name}</div>
                    <div class="cart-item-price">${Utils.formatRupiah(item.price)}</div>
                </div>
                <div class="cart-item-qty">
                    <button class="qty-btn" onclick="CartManager.updateQty('${item.id}', ${item.qty - 1})">
                        <i class="bi bi-dash"></i>
                    </button>
                    <span class="qty-value">${item.qty}</span>
                    <button class="qty-btn" onclick="CartManager.updateQty('${item.id}', ${item.qty + 1})">
                        <i class="bi bi-plus"></i>
                    </button>
                </div>
                <div class="cart-item-total">${Utils.formatRupiah(item.price * item.qty)}</div>
                <button class="cart-item-remove" onclick="CartManager.removeItem('${item.id}')" title="Hapus">
                    <i class="bi bi-x-lg"></i>
                </button>
            </div>
        `).join('');

        // Update summary
        this.updateSummary();
    },
    updateSummary() {
        const subtotal = this.getSubtotal();
        const discount = this.getDiscount();
        const tax = this.getTax();
        const total = this.getTotal();

        document.getElementById('subtotal').textContent = Utils.formatRupiah(subtotal);
        document.getElementById('totalAmount').textContent = Utils.formatRupiah(total);
    }
};

// ==================== PAYMENT MANAGER ====================
const PaymentManager = {
    init() {
        this.setupListeners();
    },

    setupListeners() {
        const paymentAmount = document.getElementById('paymentAmount');

        paymentAmount.addEventListener('input', () => {
            this.updatePaymentSummary();
        });

        document.getElementById('processPaymentBtn').addEventListener('click', () => {
            this.processPayment();
        });

        // Update payment modal when opened
        document.getElementById('paymentModal').addEventListener('show.bs.modal', () => {
            this.openPaymentModal();
        });
    },

    openPaymentModal() {
        if (AppState.cart.length === 0) {
            Toast.show('Keranjang kosong!', 'warning');
            return;
        }

        const total = CartManager.getTotal();
        document.getElementById('paymentTotalDisplay').textContent = Utils.formatRupiah(total);
        document.getElementById('payTotal').textContent = Utils.formatRupiah(total);
        document.getElementById('payAmount').textContent = 'Rp 0';
        document.getElementById('payChange').textContent = 'Rp 0';
        document.getElementById('payChange').classList.remove('negative');
        document.getElementById('paymentAmount').value = '';
        document.getElementById('processPaymentBtn').disabled = true;
        // Generate quick cash buttons
        this.generateQuickCash(total);
    },

    generateQuickCash(total) {
        const container = document.getElementById('quickCashButtons');
        const denominations = [
            1000, 2000, 5000, 10000, 20000, 50000,
            100000, 200000, 500000
        ];

        let quickAmounts = new Set();

        // Add exact total
        quickAmounts.add(Math.ceil(total / 1000) * 1000);

        // Add nearest denominations
        denominations.forEach(d => {
            if (d >= total) quickAmounts.add(d);
        });

        // Add total rounded up to nearest 1000, 5000, 10000
        quickAmounts.add(Math.ceil(total / 1000) * 1000);
        quickAmounts.add(Math.ceil(total / 5000) * 5000);
        quickAmounts.add(Math.ceil(total / 10000) * 10000);
        quickAmounts.add(Math.ceil(total / 50000) * 50000);
        quickAmounts.add(Math.ceil(total / 100000) * 100000);

        // Filter and sort
        let amounts = [...quickAmounts]
            .filter(a => a >= total)
            .sort((a, b) => a - b)
            .slice(0, 6);

        // If less than 3, add more
        if (amounts.length < 3) {
            for (let i = total; amounts.length < 6; i += 10000) {
                if (!amounts.includes(i) && i >= total) {
                    amounts.push(Math.ceil(i / 1000) * 1000);
                }
            }
            amounts = [...new Set(amounts)].sort((a, b) => a - b).slice(0, 6);
        }

        container.innerHTML = amounts.map(amount => `
            <button class="quick-cash-btn" onclick="PaymentManager.setQuickCash(${amount})">
                ${Utils.formatRupiah(amount)}
            </button>
        `).join('');
    },
    setQuickCash(amount) {
        document.getElementById('paymentAmount').value = amount;
        this.updatePaymentSummary();
    },

    updatePaymentSummary() {
        const total = CartManager.getTotal();
        const paid = parseFloat(document.getElementById('paymentAmount').value) || 0;
        const change = paid - total;

        document.getElementById('payAmount').textContent = Utils.formatRupiah(paid);

        const changeEl = document.getElementById('payChange');
        changeEl.textContent = Utils.formatRupiah(Math.abs(change));

        if (change >= 0) {
            changeEl.classList.remove('negative');
            document.getElementById('processPaymentBtn').disabled = false;
        } else {
            changeEl.classList.add('negative');
            document.getElementById('processPaymentBtn').disabled = true;
        }
    },

    processPayment() {
        const total = CartManager.getTotal();
        const paid = parseFloat(document.getElementById('paymentAmount').value) || 0;
        const change = paid - total;

        if (paid < total) {
            Toast.show('Jumlah pembayaran kurang!', 'error');
            return;
        }

        const subtotal = CartManager.getSubtotal();
        const discount = CartManager.getDiscount();
        const tax = CartManager.getTax();

        const transaction = {
            id: Utils.generateTxNumber(),
            date: Utils.formatDateTime(),
            items: [...AppState.cart],
            subtotal,
            discount,
            tax,
            total,
            paid,
            change,
            discountEnabled: document.getElementById('discountToggle').checked,            taxEnabled: document.getElementById('taxToggle').checked
        };

        // Save transaction
        AppState.transactions = Storage.load('transactions', []);
        AppState.transactions.unshift(transaction);
        Storage.save('transactions', AppState.transactions);

        // Clear cart
        AppState.cart = [];
        Storage.save('cart', AppState.cart);

        // Close payment modal
        bootstrap.Modal.getInstance(document.getElementById('paymentModal')).hide();

        // Show receipt
        this.showReceipt(transaction);

        // Reset UI
        CartManager.render();
        TransactionManager.render();
        document.getElementById('paymentAmount').value = '';
        document.getElementById('processPaymentBtn').disabled = true;

        Toast.show('Pembayaran berhasil! 🎉', 'success');
    },

    showReceipt(transaction) {
        AppState.currentReceipt = transaction;
        const container = document.getElementById('receiptContent');

        container.innerHTML = `
            <div class="receipt">
                <div class="receipt-header">
                    <div class="receipt-store">NEXUS POS</div>
                    <div class="receipt-info">Premium Cashier System</div>
                    <div class="receipt-info">${transaction.date}</div>
                    <div class="receipt-info">No: ${transaction.id}</div>
                </div>

                <div class="receipt-items">
                    ${transaction.items.map(item => `
                        <div class="receipt-item">
                            <span class="receipt-item-name">${item.name}</span>
                            <span class="receipt-item-qty">x${item.qty}</span>
                            <span class="receipt-item-price">${Utils.formatRupiah(item.price * item.qty)}</span>
                        </div>
                    `).join('')}
                </div>
                <hr class="receipt-divider">

                <div class="receipt-summary">
                    <div class="receipt-summary-row">
                        <span>Subtotal</span>
                        <span>${Utils.formatRupiah(transaction.subtotal)}</span>
                    </div>
                    ${transaction.discount > 0 ? `
                        <div class="receipt-summary-row" style="color: var(--success);">
                            <span>Diskon</span>
                            <span>-${Utils.formatRupiah(transaction.discount)}</span>
                        </div>
                    ` : ''}
                    ${transaction.tax > 0 ? `
                        <div class="receipt-summary-row">
                            <span>Pajak</span>
                            <span>+${Utils.formatRupiah(transaction.tax)}</span>
                        </div>
                    ` : ''}
                    <div class="receipt-summary-row total">
                        <span>TOTAL</span>
                        <span>${Utils.formatRupiah(transaction.total)}</span>
                    </div>
                    <div class="receipt-summary-row" style="margin-top: 0.25rem;">
                        <span>Dibayar</span>
                        <span>${Utils.formatRupiah(transaction.paid)}</span>
                    </div>
                    <div class="receipt-summary-row" style="font-weight: 700; color: var(--success);">
                        <span>Kembalian</span>
                        <span>${Utils.formatRupiah(transaction.change)}</span>
                    </div>
                </div>

                <div class="receipt-footer">
                    <p>⭐ Terima kasih atas kunjungan Anda ⭐</p>
                    <p>Barang yang sudah dibeli tidak dapat dikembalikan</p>
                </div>
            </div>
        `;

        const modal = new bootstrap.Modal(document.getElementById('receiptModal'));
        modal.show();
    },

    printReceipt() {
        const transaction = AppState.currentReceipt;
        if (!transaction) return;

        const printArea = document.getElementById('printArea');
        const receiptEl = document.querySelector('#receiptContent .receipt');
        if (receiptEl) {
            printArea.innerHTML = receiptEl.outerHTML;
            window.print();
            setTimeout(() => {
                printArea.innerHTML = '';
            }, 1000);
        }
    }
};

// ==================== TRANSACTION MANAGER ====================
const TransactionManager = {
    init() {
        AppState.transactions = Storage.load('transactions', []);
        this.render();
    },

    render() {
        const tbody = document.getElementById('transactionBody');
        const empty = document.getElementById('emptyTransactions');
        const count = document.getElementById('transactionCount');
        const statTx = document.getElementById('statTransactions');
        const statRevenue = document.getElementById('statRevenue');

        count.textContent = AppState.transactions.length;
        statTx.textContent = AppState.transactions.length;

        const totalRevenue = AppState.transactions.reduce((sum, tx) => sum + tx.total, 0);
        statRevenue.textContent = Utils.formatRupiah(totalRevenue);

        if (AppState.transactions.length === 0) {
            tbody.innerHTML = '';
            empty.style.display = 'block';
            document.getElementById('transactionTable').style.display = 'none';
            return;
        }

        empty.style.display = 'none';
        document.getElementById('transactionTable').style.display = 'table';

        tbody.innerHTML = AppState.transactions.map((tx, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>${tx.date}</td>
                <td>${tx.items.length} item</td>
                <td>${Utils.formatRupiah(tx.subtotal)}</td>
                <td>${tx.discount > 0 ? '-' + Utils.formatRupiah(tx.discount) : '-'}</td>
                <td>${tx.tax > 0 ? Utils.formatRupiah(tx.tax) : '-'}</td>
                <td><strong>${Utils.formatRupiah(tx.total)}</strong></td>                <td>${Utils.formatRupiah(tx.paid)}</td>
                <td style="color: var(--success);">${Utils.formatRupiah(tx.change)}</td>
                <td>
                    <div class="d-flex gap-1">
                        <button class="btn-sm-icon view" title="Lihat Struk" onclick="TransactionManager.viewReceipt('${tx.id}')">
                            <i class="bi bi-eye"></i>
                        </button>
                        <button class="btn-sm-icon delete-tx" title="Hapus" onclick="TransactionManager.deleteTransaction('${tx.id}')">
                            <i class="bi bi-trash3"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    },

    viewReceipt(id) {
        const tx = AppState.transactions.find(t => t.id === id);
        if (tx) {
            PaymentManager.showReceipt(tx);
        }
    },

    deleteTransaction(id) {
        if (confirm('Hapus transaksi ini?')) {
            AppState.transactions = AppState.transactions.filter(t => t.id !== id);
            Storage.save('transactions', AppState.transactions);
            this.render();
            Toast.show('Transaksi dihapus', 'info');
        }
    },

    clearAll() {
        if (AppState.transactions.length === 0) return;
        if (confirm('Hapus semua riwayat transaksi?')) {
            AppState.transactions = [];
            Storage.save('transactions', AppState.transactions);
            this.render();
            Toast.show('Semua riwayat dihapus', 'info');
        }
    }
};

// ==================== THEME MANAGER ====================
const ThemeManager = {
    init() {
        const saved = localStorage.getItem('nexus_theme') || 'dark';
        this.setTheme(saved);

        document.getElementById('darkModeToggle').addEventListener('click', () => {            const current = document.documentElement.getAttribute('data-theme');
            const next = current === 'dark' ? 'light' : 'dark';
            this.setTheme(next);
        });
    },

    setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('nexus_theme', theme);

        const icon = document.getElementById('themeIcon');
        icon.className = theme === 'dark' ? 'bi bi-moon-fill' : 'bi bi-sun-fill';
    }
};

// ==================== DATETIME UPDATER ====================
const DateTimeUpdater = {
    init() {
        this.update();
        setInterval(() => this.update(), 1000);
    },

    update() {
        const now = new Date();
        const el = document.getElementById('headerDateTime');
        const cartDate = document.getElementById('cartDate');

        if (el) {
            el.textContent = Utils.formatTime(now);
        }
        if (cartDate) {
            cartDate.textContent = Utils.formatDate(now);
        }
    }
};

// ==================== APP INITIALIZATION ====================
const App = {
    init() {
        // Show skeleton loader
        const skeleton = document.getElementById('skeleton-loader');

        // Simulate loading
        setTimeout(() => {
            skeleton.classList.add('hidden');
            document.getElementById('app').style.opacity = '1';
        }, 1200);

        // Initialize all managers
        Toast.init();        ThemeManager.init();
        DateTimeUpdater.init();
        ProductManager.init();
        CartManager.init();
        TransactionManager.init();
        PaymentManager.init();

        // Setup event listeners
        this.setupEventListeners();
    },

    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-link[data-section]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.dataset.section;
                this.switchSection(section);

                // Update active state
                document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
                link.classList.add('active');

                // Close sidebar on mobile
                document.getElementById('sidebar').classList.remove('open');
                document.querySelector('.sidebar-overlay')?.classList.remove('active');
            });
        });

        // Mobile menu toggle
        document.getElementById('menuToggle').addEventListener('click', () => {
            document.getElementById('sidebar').classList.toggle('open');

            // Create overlay if not exists
            let overlay = document.querySelector('.sidebar-overlay');
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.className = 'sidebar-overlay';
                document.body.appendChild(overlay);
            }
            overlay.classList.toggle('active');

            overlay.addEventListener('click', () => {
                document.getElementById('sidebar').classList.remove('open');
                overlay.classList.remove('active');
            }, { once: true });
        });

        // Close sidebar button
        document.getElementById('sidebarClose').addEventListener('click', () => {            document.getElementById('sidebar').classList.remove('open');
            document.querySelector('.sidebar-overlay')?.classList.remove('active');
        });

        // Search
        const searchInput = document.getElementById('searchInput');
        searchInput.addEventListener('input', Utils.debounce((e) => {
            AppState.searchQuery = e.target.value.trim();
            ProductManager.renderProducts();
        }, 300));

        // Discount toggle
        document.getElementById('discountToggle').addEventListener('change', (e) => {
            document.getElementById('discountInputGroup').style.display = e.target.checked ? 'flex' : 'none';
            CartManager.updateSummary();
        });

        // Tax toggle
        document.getElementById('taxToggle').addEventListener('change', (e) => {
            document.getElementById('taxInputGroup').style.display = e.target.checked ? 'flex' : 'none';
            CartManager.updateSummary();
        });

        // Discount input change
        document.getElementById('discountValue').addEventListener('input', () => {
            CartManager.updateSummary();
        });
        document.getElementById('discountType').addEventListener('change', () => {
            CartManager.updateSummary();
        });

        // Tax input change
        document.getElementById('taxValue').addEventListener('input', () => {
            CartManager.updateSummary();
        });

        // Clear cart
        document.getElementById('clearCartBtn').addEventListener('click', () => {
            CartManager.clear();
        });

        // Save product
        document.getElementById('saveProductBtn').addEventListener('click', () => {
            const name = document.getElementById('productName').value.trim();
            const price = parseFloat(document.getElementById('productPrice').value);
            const category = document.getElementById('productCategory').value;
            const stock = parseInt(document.getElementById('productStock').value) || 100;
            const icon = document.getElementById('productIcon').value.trim() || '📦';

            if (!name) {                Toast.show('Nama produk harus diisi!', 'error');
                return;
            }
            if (!price || price <= 0) {
                Toast.show('Harga harus lebih dari 0!', 'error');
                return;
            }

            ProductManager.addProduct({ name, price, category, stock, icon });

            // Reset form
            document.getElementById('addProductForm').reset();
            bootstrap.Modal.getInstance(document.getElementById('addProductModal')).hide();
        });

        // Update product
        document.getElementById('updateProductBtn').addEventListener('click', () => {
            const id = document.getElementById('editProductId').value;
            const name = document.getElementById('editProductName').value.trim();
            const price = parseFloat(document.getElementById('editProductPrice').value);
            const category = document.getElementById('editProductCategory').value;
            const stock = parseInt(document.getElementById('editProductStock').value) || 100;
            const icon = document.getElementById('editProductIcon').value.trim() || '📦';

            if (!name || !price || price <= 0) {
                Toast.show('Data produk tidak valid!', 'error');
                return;
            }

            ProductManager.updateProduct(id, { name, price, category, stock, icon });
            bootstrap.Modal.getInstance(document.getElementById('editProductModal')).hide();
        });

        // Print receipt
        document.getElementById('printReceiptBtn').addEventListener('click', () => {
            PaymentManager.printReceipt();
        });

        // Clear history
        document.getElementById('clearHistoryBtn').addEventListener('click', () => {
            TransactionManager.clearAll();
        });

        // Reset form on modal close
        document.getElementById('addProductModal').addEventListener('hidden.bs.modal', () => {
            document.getElementById('addProductForm').reset();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {            // Ctrl+K = Focus search
            if (e.ctrlKey && e.key === 'k') {
                e.preventDefault();
                document.getElementById('searchInput').focus();
            }
            // Escape = Close sidebar on mobile
            if (e.key === 'Escape') {
                document.getElementById('sidebar').classList.remove('open');
                document.querySelector('.sidebar-overlay')?.classList.remove('active');
            }
        });
    },

    switchSection(section) {
        document.querySelectorAll('.content-section').forEach(s => {
            s.classList.remove('active');
        });

        const target = document.getElementById(`section-${section}`);
        if (target) {
            target.classList.add('active');
        }

        if (section === 'transactions') {
            TransactionManager.render();
        }
    }
};

// ==================== START APP ====================
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});