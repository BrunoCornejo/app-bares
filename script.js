const SUPABASE_URL = "https://qwpiehwsfrujihlehkr.supabase.co";
const SUPABASE_KEY = "sb_publishable_ZPd1uO4JLK5V86BmRiVx4w_FK2GFKqk";
const HEADERS = { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY, 'Content-Type': 'application/json', Prefer: 'return=representation' };

// Estos son los 6 originales, para que "Borrar los que agregué" sepa cuáles son los de base
const nombresBase = ["Milanesa con Papas", "Empanadas x3", "Lomito Completo", "Cerveza Tirada 500ml", "Fernet con Coca", "Combo Milanga + Birra"];

let productos = [];
let categoriaActual = 'todo';
let pedido = [];
let editandoId = null;
const esAdmin = new URLSearchParams(window.location.search).get('admin') === '1';
if (esAdmin) {
  document.getElementById('btn-abrir-panel').style.display = 'block';
  document.body.classList.add('modo-bar');
}

async function cargarProductos() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/productos?select=*&order=id`, { headers: HEADERS });
  const datos = await res.json();
  // Convertimos descripcion de la base a desc como usaba tu código
  productos = datos.map(p => ({ id: p.id, nombre: p.nombre, desc: p.descripcion, precio: p.precio, cat: p.cat, img: p.img }));
  filtrar();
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
async function agregarProductoAdmin() {
  const nombre = document.getElementById('n-nombre').value;
  const desc = document.getElementById('n-desc').value;
  const precio = parseInt(document.getElementById('n-precio').value);
  const cat = document.getElementById('n-cat').value;
  let img = document.getElementById('n-img').value;
  if (!nombre || !precio) { alert('Poné nombre y precio'); return; }
  if (!img) img = "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=300";
  if (editandoId) {
    await fetch(`${SUPABASE_URL}/rest/v1/productos?id=eq.${editandoId}`, {
      method: 'PATCH', headers: HEADERS,
      body: JSON.stringify({ nombre, descripcion: desc, precio, cat, img })
    });
    editandoId = null;
    document.getElementById('btn-guardar-admin').textContent = '+ Agregar al menú';
    alert('Editado!');
  } else {
    await fetch(`${SUPABASE_URL}/rest/v1/productos`, {
      method: 'POST', headers: HEADERS,
      body: JSON.stringify({ nombre, descripcion: desc, precio, cat, img, disponible: true })
    });
    alert('Agregado!');
  }
  document.getElementById('n-nombre').value = '';
  document.getElementById('n-desc').value = '';
  document.getElementById('n-precio').value = '';
  document.getElementById('n-img').value = '';
  await cargarProductos();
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
async function eliminarProducto(id) {
  if (!confirm('¿Seguro que querés eliminar este producto?')) return;
  await fetch(`${SUPABASE_URL}/rest/v1/productos?id=eq.${id}`, { method: 'DELETE', headers: HEADERS });
  await cargarProductos();
}
async function borrarNuevos() {
  // Igual que antes: borra solo los que agregaste, deja los 6 de base
  const agregados = productos.filter(p => !nombresBase.includes(p.nombre));
  for (const p of agregados) {
    await fetch(`${SUPABASE_URL}/rest/v1/productos?id=eq.${p.id}`, { method: 'DELETE', headers: HEADERS });
  }
  await cargarProductos();
  alert('Borrados los agregados');
}
function cancelarEdicion() {
  editandoId = null;
  document.getElementById('n-nombre').value = '';
  document.getElementById('n-desc').value = '';
  document.getElementById('n-precio').value = '';
  document.getElementById('n-img').value = '';
  const btn = document.getElementById('btn-guardar-admin');
  if (btn) btn.textContent = '+ Agregar al menú';
}
cargarProductos();