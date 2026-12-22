const SUPABASE_URL = "https://qwpiehwsfrujihllehkr.supabase.co";
const SUPABASE_KEY = "sb_publishable_ZPd1uO4JLK5V86BmRiVx4w_FK2GFKqk";

let productos = [];
let carrito = {};
let categoriaActual = 'todo';
let editandoId = null;

function el(id1, id2) {
  return document.getElementById(id1) || (id2 ? document.getElementById(id2) : null);
}

// *** ARREGLO PARA SIEMPRE: sacar el panel de adentro de #menu ***
function asegurarPanel() {
  let panel = document.getElementById("panel-admin");
  if (panel) {
    if (panel.parentElement && panel.parentElement.id === "menu") {
      document.body.appendChild(panel);
    }
    return panel;
  }
  panel = document.createElement("div");
  panel.id = "panel-admin";
  panel.style.cssText = "display:none; position:fixed; top:50%; left:50%; transform:translate(-50%,-50%); background:white; padding:20px; border-radius:16px; box-shadow:0 10px 40px rgba(0,0,0,.4); z-index:9999; width:90%; max-width:400px;";
  panel.innerHTML = `
    <h3 id="titulo-panel">Producto</h3>
    <input id="n-nombre" placeholder="Nombre" style="width:100%; padding:10px; margin:6px 0; border-radius:8px; border:1px solid #ddd;">
    <input id="n-desc" placeholder="Descripción" style="width:100%; padding:10px; margin:6px 0; border-radius:8px; border:1px solid #ddd;">
    <input id="n-precio" type="number" placeholder="Precio" style="width:100%; padding:10px; margin:6px 0; border-radius:8px; border:1px solid #ddd;">
    <select id="n-cat" style="width:100%; padding:10px; margin:6px 0; border-radius:8px; border:1px solid #ddd;">
      <option value="comida">comida</option><option value="bebidas">bebidas</option><option value="postres">postres</option><option value="promos">promos</option>
    </select>
    <input id="n-img" placeholder="Link imagen (opcional)" style="width:100%; padding:10px; margin:6px 0; border-radius:8px; border:1px solid #ddd;">
    <div style="display:flex; gap:8px; margin-top:10px;">
      <button onclick="agregarProductoAdmin()" style="flex:1; background:#22c55e; color:white; border:none; padding:12px; border-radius:10px; font-weight:800; cursor:pointer;">Guardar</button>
      <button onclick="cancelarEdicion()" style="flex:1; background:#eee; border:none; padding:12px; border-radius:10px; cursor:pointer;">Cancelar</button>
    </div>`;
  document.body.appendChild(panel);
  return panel;
}
asegurarPanel();

// MOSTRAR PANEL SI ES ADMIN
if (window.location.search.includes("admin=1")) {
  const btn = document.getElementById("btn-abrir-panel");
  if (btn) btn.style.display = "block";
}

async function cargarProductos() {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/productos?select=*&order=id`, {
      headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}` }
    });
    const data = await res.json();
    productos = Array.isArray(data) ? data : [];
    renderizar();
  } catch (e) { console.log("Error cargando", e); productos = []; renderizar(); }
}

function getFiltrados() {
  if (!Array.isArray(productos)) productos = [];
  let lista = productos;
  if (categoriaActual !== 'todo') lista = lista.filter(p => p.cat === categoriaActual);
  const texto = (document.getElementById("buscador")?.value || "").toLowerCase();
  if (texto) lista = lista.filter(p => (p.nombre + " " + (p.descripcion || "")).toLowerCase().includes(texto));
  return lista;
}

function renderizar() {
  asegurarPanel();
  const cont = document.getElementById("menu");
  if (!cont) return;
  const lista = getFiltrados();
  const contador = document.getElementById("contador");
  if (contador) contador.textContent = `(${lista.length})`;
  if (lista.length === 0) {
    cont.innerHTML = `<p style="text-align:center; padding:20px; opacity:.6;">No hay productos en esta categoría</p>`;
    actualizarPedido();
    return;
  }
  cont.innerHTML = lista.map(p => `
    <div class="card">
      <img src="${p.img || 'https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?w=300'}" onerror="this.src='https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?w=300'">
      <div style="flex:1"><h3>${p.nombre}</h3><p>${p.descripcion || ""}</p><b>$${p.precio}</b></div>
      <button onclick="agregarAlPedido(${p.id})" style="background:#22c55e; color:white; border:none; padding:10px 14px; border-radius:10px; font-weight:800; cursor:pointer;">+ Agregar</button>
      ${window.location.search.includes("admin=1") ? `<div style="display:flex; gap:6px; margin-top:8px;"><button onclick="editarProducto(${p.id})" style="flex:1; background:#f59e0b; color:white; border:none; padding:8px; border-radius:8px; cursor:pointer;">✏️ Editar</button><button onclick="eliminarProducto(${p.id})" style="flex:1; background:#ef4444; color:white; border:none; padding:8px; border-radius:8px; cursor:pointer;">🗑️ Borrar</button></div>` : ""}
    </div>
  `).join("");
  actualizarPedido();
}

function filtrar() { renderizar(); }
function filtrarCategoria(cat, e2) {
  categoriaActual = cat;
  document.querySelectorAll(".cat-btn").forEach(b => b.classList.remove("activo"));
  if (e2) e2.classList.add("activo");
  else if (window.event && window.event.target) window.event.target.classList.add("activo");
  renderizar();
}
function agregarAlPedido(id) {
  carrito[id] = (carrito[id] || 0) + 1;
  actualizarPedido();
  const toast = document.getElementById("toast");
  if (toast) { toast.style.display = "block"; setTimeout(() => toast.style.display = "none", 1500); }
}
function actualizarPedido() {
  let total = 0; let texto = "";
  for (let id in carrito) {
    const p = productos.find(x => x.id == id);
    if (!p) continue;
    total += p.precio * carrito[id];
    texto += `${carrito[id]}x ${p.nombre}<br>`;
  }
  const l = document.getElementById("lista-pedido"); if (l) l.innerHTML = texto || "Todavía no agregaste nada";
  const t = document.getElementById("total"); if (t) t.textContent = "$" + total;
}
function limpiar() { carrito = {}; actualizarPedido(); }
function pedirWhatsApp() {
  let msg = "Hola! Quiero pedir:\n";
  for (let id in carrito) { const p = productos.find(x => x.id == id); if (p) msg += `- ${carrito[id]}x ${p.nombre} $${p.precio * carrito[id]}\n`; }
  let total = 0; for (let id in carrito) { const p = productos.find(x => x.id == id); if (p) total += p.precio * carrito[id]; }
  msg += `Total: $${total}`;
  window.open("https://wa.me/3810000000?text=" + encodeURIComponent(msg), "_blank");
}

// ADMIN
function abrirPanel() {
  editandoId = null;
  const panel = asegurarPanel();
  if (el("n-nombre")) el("n-nombre").value = "";
  if (el("n-desc", "n-descripcion")) el("n-desc", "n-descripcion").value = "";
  if (el("n-precio")) el("n-precio").value = "";
  if (el("n-img")) el("n-img").value = "";
  if (el("n-cat")) el("n-cat").value = "comida";
  panel.style.display = "block";
}
function cerrarPanel() { const p = document.getElementById("panel-admin"); if (p) p.style.display = "none"; }

async function agregarProductoAdmin() {
  const nombre = el("n-nombre")?.value.trim() || "";
  const descripcion = el("n-desc", "n-descripcion")?.value || "";
  const precio = parseInt(el("n-precio")?.value || "0");
  const cat = el("n-cat")?.value || "comida";
  const img = el("n-img")?.value || "https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?w=300";
  if (!nombre || !precio) return alert("Falta nombre o precio");
  let res;
  if (editandoId !== null) {
    res = await fetch(`${SUPABASE_URL}/rest/v1/productos?id=eq.${editandoId}`, {
      method: "PATCH",
      headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json", "Prefer": "return=representation" },
      body: JSON.stringify({ nombre, descripcion, precio, cat, img })
    });
  } else {
    res = await fetch(`${SUPABASE_URL}/rest/v1/productos`, {
      method: "POST",
      headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json", "Prefer": "return=representation" },
      body: JSON.stringify({ nombre, descripcion, precio, cat, img })
    });
  }
  if (!res.ok) { const err = await res.json().catch(()=>({})); return alert("Supabase no dejó guardar: " + (err.message || "revisá políticas")); }
  editandoId = null;
  if (el("n-nombre")) el("n-nombre").value = "";
  if (el("n-desc", "n-descripcion")) el("n-desc", "n-descripcion").value = "";
  if (el("n-precio")) el("n-precio").value = "";
  if (el("n-img")) el("n-img").value = "";
  cerrarPanel();
  await cargarProductos();
}

function editarProducto(id) {
  const p = productos.find(x => x.id == id);
  if (!p) return alert("No encontré ese producto, id " + id);
  editandoId = p.id;
  const panel = asegurarPanel();
  if (el("n-nombre")) el("n-nombre").value = p.nombre;
  if (el("n-desc", "n-descripcion")) el("n-desc", "n-descripcion").value = p.descripcion || "";
  if (el("n-precio")) el("n-precio").value = p.precio;
  if (el("n-cat")) el("n-cat").value = p.cat;
  if (el("n-img")) el("n-img").value = p.img || "";
  panel.style.display = "block";
}

function cancelarEdicion() { editandoId = null; cerrarPanel(); }

async function eliminarProducto(id) {
  const p = productos.find(x => x.id == id);
  const nombre = p ? p.nombre : "este producto";
  if (!confirm(`¿Seguro querés eliminar "${nombre}"?`)) return;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/productos?id=eq.${id}`, {
    method: "DELETE",
    headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}` }
  });
  if (!res.ok) { const err = await res.json().catch(()=>({})); return alert("Supabase no dejó borrar: " + (err.message || "revisá políticas")); }
  alert(`Listo, se eliminó "${nombre}"`);
  cargarProductos();
}

async function borrarNuevos() { alert("Usá el botón 🗑️ Borrar en cada producto para borrarlo"); }

window.editarProducto = editarProducto;
window.eliminarProducto = eliminarProducto;
window.agregarProductoAdmin = agregarProductoAdmin;
window.abrirPanel = abrirPanel;
window.cerrarPanel = cerrarPanel;
window.cancelarEdicion = cancelarEdicion;
window.filtrarCategoria = filtrarCategoria;
window.filtrar = filtrar;
window.agregarAlPedido = agregarAlPedido;
window.pedirWhatsApp = pedirWhatsApp;
window.limpiar = limpiar;
window.borrarNuevos = borrarNuevos;

cargarProductos();