  const formatS = (v) => 'S/ ' + Number(v).toFixed(2);

  function recalcRow(row) {
    const price = parseFloat(row.dataset.price || 0);
    const qty = Math.max(1, Number(row.querySelector('.qty-input').value || 1));
    const subtotal = price * qty;
    row.querySelector('.subtotal-cell').textContent = formatS(subtotal);
  }

  function recalcAll() {
    const rows = Array.from(document.querySelectorAll('#cartTable tbody tr'));
    let subtotal = 0;
    rows.forEach((r, idx) => {
      const numCell = r.querySelector('.row-num');
      if (numCell) numCell.textContent = idx + 1;
     
      recalcRow(r);
      const sText = r.querySelector('.subtotal-cell').textContent.replace('S/','').trim();
      subtotal += parseFloat(sText || 0);
    });

    const shipping = subtotal > 100 ? 0 : 0; 
    const total = subtotal + shipping;

    document.getElementById('subtotalText').textContent = formatS(subtotal);
    document.getElementById('shippingText').textContent = formatS(shipping);
    document.getElementById('totalText').textContent = formatS(total);

    document.getElementById('checkoutBtn').disabled = subtotal === 0;
  }

  document.addEventListener('DOMContentLoaded', () => {

    document.querySelectorAll('#cartTable .qty-input').forEach(input => {
      input.addEventListener('change', (e) => {
        if (e.target.value <= 0) e.target.value = 1;
        recalcAll();
      });
      input.addEventListener('input', () => recalcAll());
    });

    document.querySelectorAll('#cartTable .remove-item').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const row = e.target.closest('tr');
        if (!row) return;
        row.remove();
        recalcAll();
      });
    });


    document.getElementById('applyCoupon').addEventListener('click', () => {
      const code = document.getElementById('coupon').value.trim().toUpperCase();
      let subtotalEl = document.getElementById('subtotalText');
      let subtotal = parseFloat(subtotalEl.textContent.replace('S/','').trim()) || 0;
      if (code === 'PROMO10') {
        subtotal = subtotal * 0.9;
        alert('Cupón aplicado: 10% de descuento');
      } else if (code === '') {
        alert('Ingresa un cupón');
        return;
      } else {
        alert('Cupón inválido');
        return;
      }

      document.getElementById('subtotalText').textContent = formatS(subtotal);

      const shipping = parseFloat(document.getElementById('shippingText').textContent.replace('S/','').trim()) || 0;
      document.getElementById('totalText').textContent = formatS(subtotal + shipping);
    });


    document.getElementById('checkoutBtn').addEventListener('click', () => {

      alert('Ir a pagar (implementa lógica de checkout backend).');
    });


    recalcAll();
  });


const API_PRODUCTS = '/api/products';   
const API_ADD_TO_CART = '/api/cart';    
const useBackendCart = true;           


let products = [];   
let filtered = [];    


const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const formatPrice = v => 'S/ ' + Number(v).toFixed(2);


function renderProducts(list) {
  const grid = $('#productsGrid');
  grid.innerHTML = '';
  if (!list.length) {
    $('#noResults').style.display = 'block';
    return;
  } else {
    $('#noResults').style.display = 'none';
  }

  list.forEach(p => {
   
    const col = document.createElement('div');
    col.className = 'col-12 col-md-6 col-lg-4';

    col.innerHTML = `
      <div class="card card-product h-100">
        <img src="${p.imageUrl || 'images/default.jpg'}" class="card-img-top product-img" alt="${escapeHtml(p.name)}">
        <div class="card-body d-flex flex-column">
          <h5 class="card-title mb-2">${escapeHtml(p.name)}</h5>
          <p class="card-text text-muted small mb-3">${escapeHtml(p.description || '')}</p>
          <div class="mt-auto d-flex justify-content-between align-items-center">
            <div class="fw-bold">${formatPrice(p.price)}</div>
            <button class="btn btn-danger btn-sm price-btn" data-id="${p.id}" data-price="${p.price}">Agregar</button>
          </div>
        </div>
      </div>
    `;
    grid.appendChild(col);
  });


  $$('.price-btn').forEach(btn => {
    btn.addEventListener('click', onAddToCart);
  });
}

function escapeHtml(str='') {
  return String(str)
    .replaceAll('&','&amp;')
    .replaceAll('<','&lt;')
    .replaceAll('>','&gt;')
    .replaceAll('"','&quot;')
    .replaceAll("'", '&#039;');
}


function applyFilters() {
  const q = ($('#searchInput').value || '').trim().toLowerCase();
  const min = parseFloat($('#priceMin').value) || 0;
  const maxVal = $('#priceMax').value;
  const max = maxVal === '' ? Infinity : parseFloat(maxVal);
  const sort = $('#sortSelect').value;

  filtered = products.filter(p => {
    const matchesQuery = !q || (p.name && p.name.toLowerCase().includes(q)) || (p.description && p.description.toLowerCase().includes(q));
    const price = Number(p.price) || 0;
    const matchesMin = price >= min;
    const matchesMax = price <= max;
    return matchesQuery && matchesMin && matchesMax;
  });


  if (sort === 'price_asc') filtered.sort((a,b)=>a.price - b.price);
  else if (sort === 'price_desc') filtered.sort((a,b)=>b.price - a.price);
  else if (sort === 'name_asc') filtered.sort((a,b)=>a.name.localeCompare(b.name));
  else if (sort === 'name_desc') filtered.sort((a,b)=>b.name.localeCompare(a.name));
  
  renderProducts(filtered);
}

async function onAddToCart(e) {
  const btn = e.currentTarget;
  const id = btn.dataset.id;
  const price = Number(btn.dataset.price || 0);

  const payload = { productId: id, quantity: 1 };

  if (useBackendCart) {
    try {
      const res = await fetch(API_ADD_TO_CART, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Error al agregar al carrito');
     
      const json = await res.json().catch(()=>null);
    
      incrementCartCounter();
      btn.innerText = 'Agregado';
      btn.disabled = true;
      setTimeout(()=>{ btn.innerText = 'Agregar'; btn.disabled = false; }, 900);
      return;
    } catch(err) {
      console.warn('Backend cart failed, falling back to localStorage', err);
  
    }
  }

 
  const cart = JSON.parse(localStorage.getItem('cart_v1') || '[]');
  const existing = cart.find(it => it.productId == id);
  if (existing) existing.quantity += 1;
  else cart.push({ productId: id, quantity: 1, price: price, name: (filtered.find(p=>p.id==id)||products.find(p=>p.id==id)||{}).name || '' });
  localStorage.setItem('cart_v1', JSON.stringify(cart));
  incrementCartCounter();
  btn.innerText = 'Agregado';
  btn.disabled = true;
  setTimeout(()=>{ btn.innerText = 'Agregar'; btn.disabled = false; }, 800);
}


function incrementCartCounter() {
  const el = document.getElementById('cartCount');
  if (!el) return;
  let n = parseInt(el.textContent || '0') || 0;
  n = n + 1;
  el.textContent = n;
  el.classList.remove('d-none');
}


async function loadProducts() {
  try {
    const res = await fetch(API_PRODUCTS);
    if (!res.ok) throw new Error('No se pudo obtener productos');
    const data = await res.json();
   
    products = Array.isArray(data) ? data : (Array.isArray(data.content) ? data.content : []);
  } catch(err) {
    console.error('Fetch productos falló, cargando demo', err);
   
    products = [
      { id: 'demo-1', name: 'Torta Chocolate', price: 45.00, imageUrl: 'torta-chocolate.jpg', description: 'Torta grande' },
      { id: 'demo-2', name: 'Keke Vainilla', price: 12.50, imageUrl: 'keke-vainilla.jpg', description: 'Caja x6' },
      { id: 'demo-3', name: 'Cupcake Fresa', price: 6.00, imageUrl: 'cupcake-fresa.jpg', description: 'Por unidad' },
    ];
  }

  filtered = [...products];
  renderProducts(filtered);
  recalcCartCountFromStorage();
}


function recalcCartCountFromStorage() {
  const el = document.getElementById('cartCount');
  if (!el) return;
  const cart = JSON.parse(localStorage.getItem('cart_v1') || '[]');
  const totalQty = cart.reduce((s,i)=> s + (i.quantity||0), 0);
  if (totalQty > 0) { el.textContent = totalQty; el.classList.remove('d-none'); } 
  else { el.textContent = ''; el.classList.add('d-none'); }
}


document.addEventListener('DOMContentLoaded', () => {
  loadProducts();

  
  let searchTimer = null;
  $('#searchInput').addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(applyFilters, 300);
  });

  $('#priceMin').addEventListener('change', applyFilters);
  $('#priceMax').addEventListener('change', applyFilters);
  $('#sortSelect').addEventListener('change', applyFilters);
  $('#resetFilters').addEventListener('click', () => {
    $('#searchInput').value = '';
    $('#priceMin').value = '';
    $('#priceMax').value = '';
    $('#sortSelect').value = 'default';
    applyFilters();
  });
});


const API_PRODUCTS = '/api/products'; 
const MAX_ITEMS = 9;                 
const ITEMS_PER_SLIDE = 3;           


const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const isDessert = (p) => {
  if (!p) return false;
  const cat = (p.category || '').toString().toLowerCase();
  const name = (p.name || '').toString().toLowerCase();
  const desc = (p.description || '').toString().toLowerCase();
  const keywords = ['postre','postres','dessert','desserts','cake','torta','pastel','keke','cupcake'];
  if (keywords.some(k => cat.includes(k))) return true;
  if (keywords.some(k => name.includes(k) || desc.includes(k))) return true;
  return false;
};
const escapeHtml = s => String(s || '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');


function buildSlides(items) {
  const inner = $('#carouselInner');
  inner.innerHTML = ''; 
  if (!items.length) {
    inner.innerHTML = `
      <div class="carousel-item active">
        <div class="row gx-3">
          <div class="col-12 text-center py-4 text-muted">No hay postres destacados.</div>
        </div>
      </div>`;
    return;
  }

  for (let i = 0; i < items.length; i += ITEMS_PER_SLIDE) {
    const chunk = items.slice(i, i + ITEMS_PER_SLIDE);
    const isActive = i === 0 ? 'active' : '';
    const slide = document.createElement('div');
    slide.className = `carousel-item ${isActive}`;
  
    const row = document.createElement('div');
    row.className = 'row gx-3';


    chunk.forEach(p => {
      const col = document.createElement('div');
    
      col.className = 'col-12 col-md-6 col-lg-4 mb-3';
      col.innerHTML = `
        <div class="card card-carousel h-100">
          <img src="${escapeHtml(p.imageUrl || 'images/default.jpg')}" alt="${escapeHtml(p.name)}" class="card-img-top">
          <div class="card-body">
            <h5 class="card-title">${escapeHtml(p.name)}</h5>
          </div>
        </div>
      `;
      row.appendChild(col);
    });

    slide.appendChild(row);
    inner.appendChild(slide);
  }
}

async function loadCarouselProducts() {
  let products = [];
  try {
    const res = await fetch(API_PRODUCTS);
    if (!res.ok) throw new Error('Fetch products failed');
    const data = await res.json();
   
    const list = Array.isArray(data) ? data : (Array.isArray(data.content) ? data.content : []);
  
    products = list.filter(isDessert).slice(0, MAX_ITEMS);
  } catch (err) {
    console.warn('No se pudo obtener productos. Usando demo.', err);
   
    products = [
      { id: 'demo-1', name: 'Torta de Chocolate', imageUrl: 'torta-chocolate.jpg' },
      { id: 'demo-2', name: 'Cupcake de Fresa', imageUrl: 'cupcake-fresa.jpg' },
      { id: 'demo-3', name: 'Keke Vainilla', imageUrl: 'keke-vainilla.jpg' },
      { id: 'demo-4', name: 'Pastelitos surtidos', imageUrl: 'pastelitos.jpg' },
      { id: 'demo-5', name: 'Macarons', imageUrl: 'macarons.jpg' },
      { id: 'demo-6', name: 'Cheesecake', imageUrl: 'cheesecake.jpg' }
    ].slice(0, MAX_ITEMS);
  }

  buildSlides(products);
  
  const carouselEl = document.getElementById('productCarousel');
  if (carouselEl) {
  
    if (window.bootstrap && window.bootstrap.Carousel) {
     
      new bootstrap.Carousel(carouselEl, {
        interval: 2500,
        ride: 'carousel',
        pause: false,
        wrap: true
      });
    }
  }
}


document.addEventListener('DOMContentLoaded', () => {
  loadCarouselProducts();
});
