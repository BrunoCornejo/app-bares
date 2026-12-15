const productosBase = [
  { id: 1, nombre: "Milanesa con Papas", desc: "Milanesa de pollo o carne con papas", precio: 11500, cat: "comida", img: "https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?w=300" },
  { id: 2, nombre: "Empanadas x3", desc: "Carne, pollo o jamón y queso", precio: 5800, cat: "comida", img: "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=300" },
  { id: 3, nombre: "Lomito Completo", desc: "Lomito, jamón, queso, huevo y papas", precio: 13200, cat: "comida", img: "https://images.unsplash.com/photo-1521305916504-4a1121188589?w=300" },
  { id: 5, nombre: "Cerveza Tirada 500ml", desc: "Rubia bien fría", precio: 4500, cat: "bebidas", img: "https://images.unsplash.com/photo-1535958636474-b021ee887b13?w=300" },
  { id: 6, nombre: "Fernet con Coca", desc: "Fernet Branca 50/50 bien frío", precio: 6500, cat: "bebidas", img: "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=300" },
  { id: 8, nombre: "Combo Milanga + Birra", desc: "Milanesa con papas + Cerveza tirada", precio: 14500, cat: "combos", img: "https://images.unsplash.com/photo-1571613316887-6f8d5cbf7ef7?w=300" },
];
let productosNuevos = JSON.parse(localStorage.getItem('productosNuevos') || '[]');
let eliminadosGuardados = JSON.parse(localStorage.getItem('eliminados') || '[]');
let productos = [...productosBase, ...productosNuevos].filter(p => !eliminadosGuardados.includes(p.id));
let categoriaActual = 'todo';
let pedido = [];
let editandoId = null;
const esAdmin = new URLSearchParams(window.location.search).get('admin') === '1';
if (esAdmin) {
  document.getElementById('btn-abrir-panel').style.display = 'block';
  document.body.classList.add('modo-bar');
}
function abrirPanel() {
  document.getElementById('panel-admin').style.display = 'block';
  document.getElementById('btn-abrir-panel').style.display = 'none';
}
function cerrarPanel() {
  document.getElementById('panel-admin').style.display = 'none';
  document.getElementById('btn-abrir-panel').style.display = 'block';
}
function mostrar(lista) {
  document.getElementById('contador').textContent = `(${lista.length})`;
  document.getElementById('menu').innerHTML = lista.map(p => `
    <div class="card">
      <img src="${p.img}" alt="${p.nombre}">
      <div class="card-info"><b>${p.nombre}</b><p>${p.desc}</p><span class="precio">$${p.precio.toLocaleString('es-AR')}</span></div>
      <button class="btn-add" onclick="agregar(${p.id})">+ Agregar</button>
      ${esAdmin ? `<div class="admin-row"><button onclick="editarProducto(${p.id})" class="btn-edit">✏️ Editar</button><button onclick="eliminarProducto(${p.id})" class="btn-del">🗑️ Eliminar</button></div>` : ''}
    </div>
  `).join('');
}
function filtrar() {
  const texto = document.getElementById('buscador').value.toLowerCase();
  mostrar(productos.filter(p => (categoriaActual === 'todo' || p.cat === categoriaActual) && p.nombre.toLowerCase().includes(texto)));
}
function filtrarCategoria(cat) {
  categoriaActual = cat;
  document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('activo'));
  event.target.classList.add('activo');
  filtrar();
}
function agregar(id) {
  id = Number(id);
  const prod = productos.find(p => p.id === id);
  if (!prod) { alert('No encontré ese producto'); return; }
  pedido.push(prod);
  actualizarPedido();
  const toast = document.getElementById('toast');
  if (toast) {
    toast.textContent = `✅ ${prod.nombre} agregado`;
    toast.style.display = 'block';
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => toast.style.display = 'none', 1500);
  }
}
function actualizarPedido() {
  const total = pedido.reduce((s, p) => s + p.precio, 0);
  document.getElementById('total').textContent = `$${total.toLocaleString('es-AR')}`;
  if (pedido.length === 0) document.getElementById('lista-pedido').textContent = 'Todavía no agregaste nada';
  else {
    const conteo = {};
    pedido.forEach(p => conteo[p.nombre] = (conteo[p.nombre] || 0) + 1);
    document.getElementById('lista-pedido').innerHTML = Object.entries(conteo).map(([n, c]) => `${c}x ${n}`).join('<br>');
  }
}
function limpiar() { pedido = []; actualizarPedido(); }
function pedirWhatsApp() {
  if (pedido.length === 0) { alert('Agregá algo primero'); return; }
  const total = pedido.reduce((s, p) => s + p.precio, 0);
  const texto = `Hola! Quiero pedir:%0A` + pedido.map(p => `- ${p.nombre} $${p.precio}`).join('%0A') + `%0A%0ATotal: $${total}`;
  window.open(`https://wa.me/5493815000000?text=${texto}`, '_blank');
}
function agregarProductoAdmin() {
  const nombre = document.getElementById('n-nombre').value;
  const desc = document.getElementById('n-desc').value;
  const precio = parseInt(document.getElementById('n-precio').value);
  const cat = document.getElementById('n-cat').value;
  let img = document.getElementById('n-img').value;
  if (!nombre || !precio) { alert('Poné nombre y precio'); return; }
  if (!img) img = "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=300";
  if (editandoId) {
    const p = productos.find(x => x.id === editandoId);
    if (p) { p.nombre = nombre; p.desc = desc; p.precio = precio; p.cat = cat; p.img = img; }
    const pn = productosNuevos.find(x => x.id === editandoId);
    if (pn) { pn.nombre = nombre; pn.desc = desc; pn.precio = precio; pn.cat = cat; pn.img = img; }
    else productosNuevos.push({...p});
    localStorage.setItem('productosNuevos', JSON.stringify(productosNuevos));
    editandoId = null;
    document.getElementById('btn-guardar-admin').textContent = '+ Agregar al menú';
    alert('Editado!');
  } else {
    const nuevo = { id: Date.now(), nombre, desc, precio, cat, img };
    productosNuevos.push(nuevo);
    productos.push(nuevo);
    localStorage.setItem('productosNuevos', JSON.stringify(productosNuevos));
    alert('Agregado!');
  }
  document.getElementById('n-nombre').value = '';
  document.getElementById('n-desc').value = '';
  document.getElementById('n-precio').value = '';
  document.getElementById('n-img').value = '';
  filtrar();
}
function editarProducto(id) {
  const p = productos.find(x => x.id === id);
  if (!p) return;
  editandoId = id;
  abrirPanel();
  document.getElementById('n-nombre').value = p.nombre;
  document.getElementById('n-desc').value = p.desc;
  document.getElementById('n-precio').value = p.precio;
  document.getElementById('n-cat').value = p.cat;
  document.getElementById('n-img').value = p.img;
  document.getElementById('btn-guardar-admin').textContent = '💾 Guardar cambios';
  document.getElementById('panel-admin').scrollIntoView({ behavior: 'smooth' });
}
function eliminarProducto(id) {
  if (!confirm('¿Seguro que querés eliminar este producto?')) return;
  productos = productos.filter(p => p.id !== id);
  productosNuevos = productosNuevos.filter(p => p.id !== id);
  let eliminados = JSON.parse(localStorage.getItem('eliminados') || '[]');
  if (!eliminados.includes(id)) eliminados.push(id);
  localStorage.setItem('eliminados', JSON.stringify(eliminados));
  localStorage.setItem('productosNuevos', JSON.stringify(productosNuevos));
  filtrar();
}
function borrarNuevos() {
  localStorage.removeItem('productosNuevos');
  localStorage.removeItem('eliminados');
  productos = [...productosBase];
  productosNuevos = [];
  filtrar();
  alert('Borrados los agregados');
}
mostrar(productos);
function cancelarEdicion() {
  editandoId = null;
  document.getElementById('n-nombre').value = '';
  document.getElementById('n-desc').value = '';
  document.getElementById('n-precio').value = '';
  document.getElementById('n-img').value = '';
  const btn = document.getElementById('btn-guardar-admin');
  if (btn) btn.textContent = '+ Agregar al menú';
}