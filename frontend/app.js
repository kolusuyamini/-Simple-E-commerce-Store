const API_URL = 'http://localhost:5000/api';

const state = {
  token: localStorage.getItem('shop_token') || null,
  user: JSON.parse(localStorage.getItem('shop_user') || 'null'),
  cart: JSON.parse(localStorage.getItem('shop_cart') || '[]'),
  products: [],
  authMode: 'login', // 'login' | 'register'
  activeView: 'catalog', // 'catalog' | 'detail' | 'orders'
};

// DOM Elements
const logoBtn = document.getElementById('logoBtn');
const navProductsBtn = document.getElementById('navProductsBtn');
const navOrdersBtn = document.getElementById('navOrdersBtn');
const navCartBtn = document.getElementById('navCartBtn');
const cartCountEl = document.getElementById('cartCount');
const authArea = document.getElementById('authArea');
const toastEl = document.getElementById('toast');

const authModal = document.getElementById('authModal');
const loginTabBtn = document.getElementById('loginTabBtn');
const registerTabBtn = document.getElementById('registerTabBtn');
const closeAuthModalBtn = document.getElementById('closeAuthModalBtn');
const authForm = document.getElementById('authForm');
const nameFieldGroup = document.getElementById('nameFieldGroup');
const addressFieldGroup = document.getElementById('addressFieldGroup');
const authSubmitBtn = document.getElementById('authSubmitBtn');

const cartDrawer = document.getElementById('cartDrawer');
const closeCartBtn = document.getElementById('closeCartBtn');
const cartItemsContainer = document.getElementById('cartItemsContainer');
const cartTotalEl = document.getElementById('cartTotal');
const shippingAddressInput = document.getElementById('shippingAddressInput');
const checkoutBtn = document.getElementById('checkoutBtn');

const catalogView = document.getElementById('catalogView');
const productDetailView = document.getElementById('productDetailView');
const ordersView = document.getElementById('ordersView');
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const productsGrid = document.getElementById('productsGrid');
const productDetailCard = document.getElementById('productDetailCard');
const backToCatalogBtn = document.getElementById('backToCatalogBtn');
const ordersList = document.getElementById('ordersList');

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.add('hidden'), 2600);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function formatPrice(num) {
  return `$${Number(num).toFixed(2)}`;
}

async function apiFetch(endpoint, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }
  const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'Request failed');
  }
  return data;
}

// Auth handling
function setSession(token, user) {
  state.token = token;
  state.user = user;
  if (token && user) {
    localStorage.setItem('shop_token', token);
    localStorage.setItem('shop_user', JSON.stringify(user));
    if (user.address && !shippingAddressInput.value) {
      shippingAddressInput.value = user.address;
    }
  } else {
    localStorage.removeItem('shop_token');
    localStorage.removeItem('shop_user');
  }
  renderAuthArea();
}

function renderAuthArea() {
  if (state.user) {
    authArea.innerHTML = `
      <span class="muted">Hi, <strong>${escapeHtml(state.user.name)}</strong></span>
      <button id="logoutBtn" class="btn btn-sm" type="button">Log Out</button>
    `;
    document.getElementById('logoutBtn').addEventListener('click', () => {
      setSession(null, null);
      if (state.activeView === 'orders') switchView('catalog');
      showToast('Logged out');
    });
  } else {
    authArea.innerHTML = `
      <button id="openLoginBtn" class="btn btn-sm btn-primary" type="button">Log In / Sign Up</button>
    `;
    document.getElementById('openLoginBtn').addEventListener('click', () => openAuthModal('login'));
  }
}

function openAuthModal(mode = 'login') {
  state.authMode = mode;
  const isReg = mode === 'register';
  loginTabBtn.classList.toggle('active', !isReg);
  registerTabBtn.classList.toggle('active', isReg);
  nameFieldGroup.classList.toggle('hidden', !isReg);
  addressFieldGroup.classList.toggle('hidden', !isReg);
  authSubmitBtn.textContent = isReg ? 'Create Account' : 'Log In';
  authModal.classList.remove('hidden');
}

function closeAuthModal() {
  authModal.classList.add('hidden');
}

// Cart handling
function saveCart() {
  localStorage.setItem('shop_cart', JSON.stringify(state.cart));
  renderCartBadge();
  renderCartDrawer();
}

function renderCartBadge() {
  const totalQty = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  cartCountEl.textContent = totalQty;
}

function addToCart(product, quantity = 1) {
  if (product.stock <= 0) {
    showToast('This item is out of stock.');
    return;
  }

  const existing = state.cart.find((i) => i.productId === product._id);
  const currentQty = existing ? existing.quantity : 0;
  const nextQty = Math.min(product.stock, currentQty + quantity);

  if (existing) {
    existing.quantity = nextQty;
  } else {
    state.cart.push({
      productId: product._id,
      title: product.title,
      price: product.price,
      quantity: nextQty,
      maxStock: product.stock,
    });
  }

  saveCart();
  showToast(`Added "${product.title}" to cart`);
}

function updateCartQty(productId, delta) {
  const item = state.cart.find((i) => i.productId === productId);
  if (!item) return;

  const nextQty = item.quantity + delta;
  if (nextQty <= 0) {
    state.cart = state.cart.filter((i) => i.productId !== productId);
  } else {
    item.quantity = Math.min(item.maxStock || 99, nextQty);
  }
  saveCart();
}

function removeFromCart(productId) {
  state.cart = state.cart.filter((i) => i.productId !== productId);
  saveCart();
}

function renderCartDrawer() {
  if (state.cart.length === 0) {
    cartItemsContainer.innerHTML = `<p class="muted">Your cart is empty.</p>`;
    cartTotalEl.textContent = formatPrice(0);
    return;
  }

  const total = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  cartTotalEl.textContent = formatPrice(total);

  cartItemsContainer.innerHTML = state.cart
    .map(
      (item) => `
      <div class="cart-item">
        <div><strong>${escapeHtml(item.title)}</strong></div>
        <div class="muted">${formatPrice(item.price)} each</div>
        <div class="cart-item-controls">
          <button class="btn btn-sm qty-dec" data-id="${item.productId}" type="button">-</button>
          <span>${item.quantity}</span>
          <button class="btn btn-sm qty-inc" data-id="${item.productId}" type="button">+</button>
          <button class="btn btn-sm btn-danger qty-rm" data-id="${item.productId}" type="button">Remove</button>
        </div>
      </div>
    `
    )
    .join('');

  cartItemsContainer.querySelectorAll('.qty-dec').forEach((btn) =>
    btn.addEventListener('click', () => updateCartQty(btn.dataset.id, -1))
  );
  cartItemsContainer.querySelectorAll('.qty-inc').forEach((btn) =>
    btn.addEventListener('click', () => updateCartQty(btn.dataset.id, 1))
  );
  cartItemsContainer.querySelectorAll('.qty-rm').forEach((btn) =>
    btn.addEventListener('click', () => removeFromCart(btn.dataset.id))
  );
}

// Views
function switchView(view) {
  state.activeView = view;
  catalogView.classList.toggle('hidden', view !== 'catalog');
  productDetailView.classList.toggle('hidden', view !== 'detail');
  ordersView.classList.toggle('hidden', view !== 'orders');

  navProductsBtn.classList.toggle('active', view === 'catalog' || view === 'detail');
  navOrdersBtn.classList.toggle('active', view === 'orders');

  if (view === 'catalog') {
    loadProducts();
  } else if (view === 'orders') {
    loadOrders();
  }
}

async function loadProducts() {
  try {
    const params = new URLSearchParams();
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
    if (categoryFilter.value !== 'All') params.set('category', categoryFilter.value);

    const queryString = params.toString() ? `?${params.toString()}` : '';
    const products = await apiFetch(`/products${queryString}`);
    state.products = products;
    renderProducts(products);
  } catch (err) {
    showToast(err.message);
  }
}

function renderProducts(products) {
  if (!products.length) {
    productsGrid.innerHTML = `<p class="muted">No products match your filter.</p>`;
    return;
  }

  productsGrid.innerHTML = products
    .map(
      (p) => `
      <article class="product-card">
        <img
          src="${escapeHtml(p.imageUrl || 'https://via.placeholder.com/400x240?text=Product')}"
          alt="${escapeHtml(p.title)}"
          class="product-img"
          data-id="${p._id}"
        />
        <div class="product-body">
          <span class="badge">${escapeHtml(p.category)}</span>
          <h3 class="product-title" data-id="${p._id}">${escapeHtml(p.title)}</h3>
          <p class="muted">${escapeHtml(p.description.slice(0, 85))}${p.description.length > 85 ? '...' : ''}</p>
          <div class="product-price">${formatPrice(p.price)}</div>
          <div class="product-actions">
            <button class="btn btn-sm view-detail-btn" data-id="${p._id}" type="button">Details</button>
            <button class="btn btn-sm btn-primary add-cart-btn" data-id="${p._id}" type="button">Add to Cart</button>
          </div>
        </div>
      </article>
    `
    )
    .join('');

  productsGrid.querySelectorAll('[data-id]').forEach((el) => {
    if (el.classList.contains('add-cart-btn')) {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const prod = state.products.find((item) => item._id === el.dataset.id);
        if (prod) addToCart(prod, 1);
      });
    } else {
      el.addEventListener('click', () => openProductDetail(el.dataset.id));
    }
  });
}

async function openProductDetail(productId) {
  try {
    const product = await apiFetch(`/products/${productId}`);
    switchView('detail');

    productDetailCard.innerHTML = `
      <img
        src="${escapeHtml(product.imageUrl || 'https://via.placeholder.com/500x360?text=Product')}"
        alt="${escapeHtml(product.title)}"
        class="detail-img"
      />
      <div>
        <span class="badge">${escapeHtml(product.category)}</span>
        <h2 style="margin-bottom:0.5rem;">${escapeHtml(product.title)}</h2>
        <div style="font-size:1.4rem; font-weight:700; margin-bottom:0.75rem;">
          ${formatPrice(product.price)}
        </div>
        <p style="margin-bottom:1rem;">${escapeHtml(product.description)}</p>
        <p class="muted" style="margin-bottom:1rem;">
          Availability: <strong>${product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</strong>
        </p>

        <div style="display:flex; align-items:center; gap:0.65rem;">
          <input
            id="detailQtyInput"
            type="number"
            class="qty-input"
            min="1"
            max="${Math.max(1, product.stock)}"
            value="1"
            ${product.stock <= 0 ? 'disabled' : ''}
          />
          <button
            id="detailAddBtn"
            class="btn btn-primary"
            type="button"
            ${product.stock <= 0 ? 'disabled' : ''}
          >
            Add to Cart
          </button>
        </div>
      </div>
    `;

    document.getElementById('detailAddBtn').addEventListener('click', () => {
      const qty = parseInt(document.getElementById('detailQtyInput').value, 10) || 1;
      addToCart(product, qty);
    });
  } catch (err) {
    showToast(err.message);
  }
}

async function loadOrders() {
  if (!state.token) {
    ordersList.innerHTML = `
      <div class="order-card">
        <p class="muted" style="margin-bottom:0.75rem;">Please log in to view your order history.</p>
        <button id="ordersLoginBtn" class="btn btn-primary btn-sm" type="button">Log In</button>
      </div>
    `;
    document.getElementById('ordersLoginBtn')?.addEventListener('click', () => openAuthModal('login'));
    return;
  }

  try {
    const orders = await apiFetch('/orders/my');
    if (!orders.length) {
      ordersList.innerHTML = `<div class="order-card"><p class="muted">You haven't placed any orders yet.</p></div>`;
      return;
    }

    ordersList.innerHTML = orders
      .map(
        (order) => `
        <div class="order-card">
          <div class="order-header">
            <div>
              <strong>Order #${order._id.slice(-6).toUpperCase()}</strong>
              <span class="muted"> · ${new Date(order.createdAt).toLocaleString()}</span>
            </div>
            <span class="badge">${escapeHtml(order.status)}</span>
          </div>
          <p class="muted" style="margin-bottom:0.5rem;">Ship to: ${escapeHtml(order.shippingAddress)}</p>
          <ul style="padding-left:1.2rem; margin-bottom:0.6rem;">
            ${order.items
              .map((i) => `<li>${escapeHtml(i.title)} &times; ${i.quantity} (${formatPrice(i.price * i.quantity)})</li>`)
              .join('')}
          </ul>
          <div><strong>Total Paid: ${formatPrice(order.totalAmount)}</strong></div>
        </div>
      `
      )
      .join('');
  } catch (err) {
    showToast(err.message);
  }
}

async function handleCheckout() {
  if (!state.token) {
    cartDrawer.classList.add('hidden');
    openAuthModal('login');
    showToast('Please log in to place an order.');
    return;
  }

  if (state.cart.length === 0) {
    showToast('Your cart is empty.');
    return;
  }

  const shippingAddress = shippingAddressInput.value.trim();
  if (!shippingAddress) {
    showToast('Please enter a shipping address.');
    return;
  }

  try {
    await apiFetch('/orders', {
      method: 'POST',
      body: JSON.stringify({
        items: state.cart.map((i) => ({ productId: i.productId, quantity: i.quantity, title: i.title })),
        shippingAddress,
      }),
    });

    state.cart = [];
    saveCart();
    cartDrawer.classList.add('hidden');
    showToast('Order placed successfully!');
    await loadProducts();
    switchView('orders');
  } catch (err) {
    showToast(err.message);
  }
}

// Event Listeners
logoBtn.addEventListener('click', () => switchView('catalog'));
navProductsBtn.addEventListener('click', () => switchView('catalog'));
navOrdersBtn.addEventListener('click', () => switchView('orders'));
backToCatalogBtn.addEventListener('click', () => switchView('catalog'));

navCartBtn.addEventListener('click', () => {
  renderCartDrawer();
  cartDrawer.classList.remove('hidden');
});
closeCartBtn.addEventListener('click', () => cartDrawer.classList.add('hidden'));

loginTabBtn.addEventListener('click', () => openAuthModal('login'));
registerTabBtn.addEventListener('click', () => openAuthModal('register'));
closeAuthModalBtn.addEventListener('click', closeAuthModal);

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('emailInput').value;
  const password = document.getElementById('passwordInput').value;
  const name = document.getElementById('nameInput').value;
  const address = document.getElementById('addressInput').value;

  try {
    const endpoint = state.authMode === 'register' ? '/auth/register' : '/auth/login';
    const body =
      state.authMode === 'register' ? { name, email, password, address } : { email, password };

    const data = await apiFetch(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });

    setSession(data.token, data.user);
    authForm.reset();
    closeAuthModal();
    showToast(`Welcome, ${data.user.name}!`);
    if (state.activeView === 'orders') loadOrders();
  } catch (err) {
    showToast(err.message);
  }
});

checkoutBtn.addEventListener('click', handleCheckout);
searchInput.addEventListener('input', loadProducts);
categoryFilter.addEventListener('change', loadProducts);

// Init
renderAuthArea();
renderCartBadge();
renderCartDrawer();
if (state.user?.address) {
  shippingAddressInput.value = state.user.address;
}
loadProducts();