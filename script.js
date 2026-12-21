const SUPABASE_URL = "https://qwpiehwsfrujihllehr.supabase.co";
const SUPABASE_KEY = "sb_publishable_ZPd1uO4JLK5V86BmRiVx4w_FK2GFKqk";

let productos = [];

async function cargarProductos() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/productos?select=*&order=id`, {
    headers: {
      "apikey": SUPABASE_KEY,
      "Authorization": `Bearer ${SUPABASE_KEY}`
    }
  });
  productos = await res.json();
  renderizar();
}

function renderizar() {
  const cont = document.getElementById("menu");
  if (!cont) return;
  cont.innerHTML = "";
  productos.forEach(p => {
    cont.innerHTML += `
      <div class="card">
        <img src="${p.img}" />
        <h3>${p.nombre}</h3>
        <p>${p.descripcion || ""}</p>
        <b>$${p.precio}</b>
        <small>${p.cat}</small>
      </div>`;
  });
}

async function agregarProducto(nombre, descripcion, precio, cat, img) {
  await fetch(`${SUPABASE_URL}/rest/v1/productos`, {
    method: "POST",
    headers: {
      "apikey": SUPABASE_KEY,
      "Authorization": `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      "Prefer": "return=representation"
    },
    body: JSON.stringify({ nombre, descripcion, precio, cat, img })
  });
  cargarProductos();
}

cargarProductos();