const SUPABASE_URL = "https://qwpiehwsfrujihllehkr.supabase.co";
const SUPABASE_KEY = "sb_publishable_ZPd1uO4JLK5V86BmRiVx4w_FK2GFKqk";

let productos = [];
let carrito = {};
let categoriaActual = 'todo';
let editandoId = null;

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
    console.log("Lo que devuelve Supabase:", data);
    if (!Array.isArray(data)) {
      console.log("Error de Supabase, no es lista:", data);
      productos = [];
    } else {
      productos = data;
    }
    renderizar();
  } catch (e) {
    console.log("Error cargando", e);
    productos = [];
    renderizar();
  }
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
      <div style="flex:1">
        <h3>${p.nombre}</h3>
        <p>${p.descripcion || ""}</p>
        <b>$${p.precio}</b>
      </div>
      <button onclick="agregarAlPedido(${p.id})" style="background:#22c55e; color:white; border:none; padding:10px 14px; border-radius:10px; font-weight:800; cursor:pointer;">+ Agregar</button>
      ${window.location.search.includes("admin=1") ? `<div style="display:flex; gap:6px; margin-top:8px;"><button onclick="editarProducto(${p.id})" style="flex:1; background:#f59e0b; color:white; border:none; padding:8px; border-radius:8px; cursor:pointer;">✏️ Editar</button><button onclick="eliminarProducto(${p.id})" style="flex:1; background:#ef4444; color:white; border:none; padding:8px; border-radius:8px; cursor:pointer;">🗑️ Borrar</button></div>` : ""}
    </div>
  `).join("");
  actualizarPedido();
}

function filtrar() { renderizar(); }

function filtrarCategoria(cat, el) {
  categoriaActual = cat;
  document.querySelectorAll(".cat-btn").forEach(b => b.classList.remove("activo"));
  if (el) el.classList.add("activo");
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
  const listaEl = document.getElementById("lista-pedido");
  if (listaEl) listaEl.innerHTML = texto || "Todavía no agregaste nada";
  const totalEl = document.getElementById("total");
  if (totalEl) totalEl.textContent = "$" + total;
}

function limpiar() { carrito = {}; actualizarPedido(); }

function pedirWhatsApp() {
  let msg = "Hola! Quiero pedir:\n";
  for (let id in carrito) {
    const p = productos.find(x => x.id == id);
    if (p) msg += `- ${carrito[id]}x ${p.nombre} $${p.precio * carrito[id]}\n`;
  }
  let total = 0;
  for (let id in carrito) { const p = productos.find(x => x.id == id); if (p) total += p.precio * carrito[id]; }
  msg += `Total: $${total}`;
  window.open("https://wa.me/3810000000?text=" + encodeURIComponent(msg), "_blank");
}

// ADMIN
function abrirPanel() {
  editandoId = null;
  document.getElementById("n-nombre").value = "";
  document.getElementById("n-desc").value = "";
  document.getElementById("n-precio").value = "";
  document.getElementById("n-img").value = "";
  document.getElementById("panel-admin").style.display = "block";
}
function cerrarPanel() { document.getElementById("panel-admin").style.display = "none"; }

async function agregarProductoAdmin() {
  const nombre = document.getElementById("n-nombre").value;
  const descripcion = document.getElementById("n-desc").value;
  const precio = parseInt(document.getElementById("n-precio").value);
  const cat = document.getElementById("n-cat").value;
  const img = document.getElementById("n-img").value || "https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?w=300";
  if (!nombre || !precio) return alert("Falta nombre o precio");

  let res;
  if (editandoId !== null) {
    console.log("Guardando edición de:", editandoId);
    res = await fetch(`${SUPABASE_URL}/rest/v1/productos?id=eq.${editandoId}`, {
      method: "PATCH",
      headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json", "Prefer": "return=representation" },
      body: JSON.stringify({ nombre, descripcion, precio, cat, img })
    });
    editandoId = null;
  } else {
    console.log("Creando nuevo producto");
    res = await fetch(`${SUPABASE_URL}/rest/v1/productos`, {
      method: "POST",
      headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json", "Prefer": "return=representation" },
      body: JSON.stringify({ nombre, descripcion, precio, cat, img })
    });
  }
  if (!res.ok) { const err = await res.json().catch(()=>({})); console.log(err); return alert("Supabase no dejó guardar: " + (err.message || "revisá las políticas")); }
  document.getElementById("n-nombre").value = ""; document.getElementById("n-desc").value = ""; document.getElementById("n-precio").value = ""; document.getElementById("n-img").value = "";
  cerrarPanel();
  cargarProductos();
}

function editarProducto(id) {
  const p = productos.find(x => x.id == id);
  if (!p) return alert("No encontré ese producto");
  editandoId = p.id;
  console.log("Editando ahora:", editandoId, p.nombre);
  document.getElementById("n-nombre").value = p.nombre;
  document.getElementById("n-desc").value = p.descripcion || "";
  document.getElementById("n-precio").value = p.precio;
  document.getElementById("n-cat").value = p.cat;
  document.getElementById("n-img").value = p.img || "";
  document.getElementById("panel-admin").style.display = "block";
}

function cancelarEdicion() { editandoId = null; cerrarPanel(); }

async function eliminarProducto(id) {
  if (!confirm("¿Borrar este producto?")) return;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/productos?id=eq.${id}`, {
    method: "DELETE",
    headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${SUPABASE_KEY}` }
  });
  if (!res.ok) { const err = await res.json().catch(()=>({})); console.log(err); return alert("Supabase no dejó borrar: " + (err.message || "revisá las políticas")); }
  cargarProductos();
}

async function borrarNuevos() {
  alert("Usá el botón 🗑️ Borrar en cada producto para borrarlo");
}

cargarProductos();