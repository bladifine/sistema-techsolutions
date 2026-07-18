// ==========================================
// CONFIGURACIÓN DE TU NUEVA BD DE FIREBASE
// ==========================================
const firebaseConfig = {
    apiKey: "AIzaSyARKeIN6SgxsMSvUBnZNZzfuz-lvecello",
    authDomain: "techsolutions-sistema.firebaseapp.com",
    databaseURL: "https://techsolutions-sistema-default-rtdb.firebaseio.com",
    projectId: "techsolutions-sistema",
    storageBucket: "techsolutions-sistema.firebasestorage.app",
    messagingSenderId: "1053746950496",
    appId: "1:1053746950496:web:ba6c510d88dc862dd6ee05"
};

// Inicializar Firebase
firebase.initializeApp(firebaseConfig);
const database = firebase.database();

// Objeto base de datos en memoria local
let db = {
    categorias: [],
    productos: [],
    clientes: [],
    ventas: []
};

let carritoVenta = [];

// Escuchar cambios de Firebase en tiempo real
document.addEventListener('DOMContentLoaded', () => {
    database.ref('/').on('value', (snapshot) => {
        const data = snapshot.val();
        if (data) {
            // Convertir objetos de Firebase en arreglos o mantenerlos si ya lo son
            db.categorias = data.categorias ? Object.values(data.categorias) : [];
            db.productos = data.productos ? Object.values(data.productos) : [];
            db.clientes = data.clientes ? Object.values(data.clientes) : [];
            db.ventas = data.ventas ? Object.values(data.ventas) : [];
        } else {
            db = { categorias: [], productos: [], clientes: [], ventas: [] };
        }
        actualizarVistas();
        actualizarTodosLosSelectores();
    });
});

// Enviar datos actualizados a Firebase
function sync() {
    database.ref('/').set(db);
}

// CONFIGURACIÓN Y RESPALDO
function exportarDatos() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(db, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", "respaldo_techsolutions.json");
    dlAnchor.click();
}

// Limpiar la base de datos de la nube por completo
function borrarTodo() {
    if(confirm("⚠️ ¿BORRAR TODO EN FIREBASE? Esta acción limpiará la base de datos de la nube.")) {
        database.ref('/').set(null).then(() => {
            location.reload();
        });
    }
}

// GESTIÓN
function guardarCategoria() {
    const nom = document.getElementById('catNombre').value.trim();
    if(!nom) return alert("Ingrese nombre de categoría");
    db.categorias.push({ id: Date.now(), nombre: nom });
    sync();
    document.getElementById('catNombre').value = "";
    alert("Categoría guardada");
}

function guardarProducto() {
    const catId = document.getElementById('selCat').value;
    const nom = document.getElementById('prodNombre').value.trim();
    const pre = parseFloat(document.getElementById('prodPrecio').value);
    const cant = parseInt(document.getElementById('prodCant').value);
    
    if(!catId || !nom || isNaN(pre) || isNaN(cant)) return alert("Datos incompletos");
    const cat = db.categorias.find(c => c.id == catId);
    if(!cat) return alert("Categoría no válida");

    db.productos.push({ id: Date.now(), nombre: nom, categoria: cat.nombre, precio: pre, stock: cant });
    sync();
    document.getElementById('prodNombre').value = "";
    document.getElementById('prodPrecio').value = "";
    document.getElementById('prodCant').value = "";
    alert("Producto Registrado");
}

function agregarCliente() {
    const nom = document.getElementById('cliNombre').value.trim();
    if(!nom) return alert("Nombre requerido");
    
    db.clientes.push({ 
        id: Date.now(), 
        nombre: nom, 
        email: document.getElementById('cliEmail').value, 
        telefono: document.getElementById('cliTelf').value 
    });
    sync();
    document.getElementById('cliNombre').value = "";
    document.getElementById('cliEmail').value = "";
    document.getElementById('cliTelf').value = "";
    alert("Cliente guardado");
}

// VENTAS
function agregarAlCarrito() {
    const pId = document.getElementById('ventaProductoId').value;
    const cant = parseInt(document.getElementById('ventaCantidad').value);
    const prod = db.productos.find(p => p.id == pId);
    if(!prod || cant <= 0 || cant > prod.stock) return alert("Error en cantidad o stock insuficiente");
    
    carritoVenta.push({ id: prod.id, nombre: prod.nombre, precio: prod.precio, cantidad: cant, subtotal: prod.precio * cant });
    actualizarTablaCarrito();
}

function actualizarTablaCarrito() {
    const t = document.getElementById('tablaCarrito');
    if(!t) return;
    let total = 0;
    t.innerHTML = carritoVenta.map((i, idx) => {
        total += i.subtotal;
        return `<tr><td>${i.nombre}</td><td>${i.cantidad}</td><td>$${i.precio}</td><td>$${i.subtotal}</td><td><button class="btn-eliminar" onclick="carritoVenta.splice(${idx},1);actualizarTablaCarrito()">❌</button></td></tr>`;
    }).join('');
    document.getElementById('totalVenta').innerText = total.toFixed(2);
}

function finalizarVenta() {
    const cId = document.getElementById('ventaClienteId').value;
    if(!cId || carritoVenta.length === 0) return alert("Carrito vacío o falta seleccionar cliente");
    const cliente = db.clientes.find(c => c.id == cId);
    
    const venta = { 
        id: Date.now(), 
        clienteId: cId, 
        clienteNombre: cliente.nombre, 
        items: [...carritoVenta], 
        total: parseFloat(document.getElementById('totalVenta').innerText), 
        fecha: new Date().toLocaleString() 
    };
    
    // Descontar Stock
    carritoVenta.forEach(item => {
        const p = db.productos.find(prod => prod.id == item.id);
        if(p) p.stock -= item.cantidad;
    });
    
    db.ventas.push(venta);
    sync();
    
    if(confirm("¡Venta procesada con éxito! ¿Ir al módulo de recibos?")) {
        window.location.href = "recibo.html";
    }
    carritoVenta = []; 
    actualizarTablaCarrito();
}

// RECIBOS
function actualizarSelectVentasPorCliente() {
    const cliId = document.getElementById('reciboClienteId').value;
    const selVenta = document.getElementById('reciboVentaId');
    if(!selVenta) return;
    const filtradas = db.ventas.filter(v => v.clienteId == cliId);
    selVenta.innerHTML = '<option value="">Todas las ventas</option>' + filtradas.map(v => `<option value="${v.id}">${v.fecha} - $${v.total}</option>`).join('');
}

function generarRecibo() {
    const cliId = document.getElementById('reciboClienteId').value;
    const vtaId = document.getElementById('reciboVentaId').value;
    const contenedor = document.getElementById('reciboContenido');
    if(!cliId) return alert("Por favor seleccione un cliente");
    
    let ventas = db.ventas.filter(v => v.clienteId == cliId);
    if(vtaId) ventas = ventas.filter(v => v.id == vtaId);
    
    if(ventas.length === 0) {
        contenedor.innerHTML = `<div class="recibo-placeholder">⚠️ Este cliente no registra ventas.</div>`;
        return;
    }

    contenedor.innerHTML = ventas.map(v => `
        <div class="form-card" style="background:white; color:black; padding: 30px; border-radius: 15px; margin-bottom:15px; border: 1px solid #ccc;">
            <center>
                <h2 style="color:#4c1d95; font-weight:800;">TECHSOLUTIONS C.A.</h2>
                <p style="font-size:12px; color:#555;">RIF: J-12345678-9</p>
                <p style="font-size:11px; font-style:italic;">"Innovación y Tecnología para tu Negocio"</p>
            </center>
            <br>
            <p><b>Cliente:</b> ${v.clienteNombre}</p>
            <p><b>Fecha/Hora:</b> ${v.fecha}</p>
            <hr style="margin: 10px 0; border: 0; border-top: 1px dashed #333;">
            <h4 style="margin-bottom:8px;">Detalle de Compra:</h4>
            ${v.items.map(i => `<p style="display:flex; justify-content:space-between;"><span>${i.nombre} (x${i.cantidad})</span> <b>$${i.subtotal.toFixed(2)}</b></p>`).join('')}
            <hr style="margin: 10px 0; border: 0; border-top: 1px dashed #333;">
            <h3 style="text-align:right; color:#10b981;">TOTAL: $${v.total.toFixed(2)}</h3>
        </div>`).join('');
}

// ACTUALIZACIÓN DE INTERFAZ
function actualizarTodosLosSelectores() {
    const sc = document.getElementById('selCat');
    if(sc) sc.innerHTML = '<option value="">Seleccionar Categoría</option>' + db.categorias.map(c => `<option value="${c.id}">${c.nombre}</option>`).join('');
    
    const scli = document.getElementById('ventaClienteId') || document.getElementById('reciboClienteId');
    if(scli) scli.innerHTML = '<option value="">Seleccionar Cliente</option>' + db.clientes.map(c => `<option value="${c.id}">${c.nombre}</option>`).join('');
    
    const sp = document.getElementById('ventaProductoId');
    if(sp) sp.innerHTML = '<option value="">Seleccionar Producto</option>' + db.productos.map(p => `<option value="${p.id}">${p.nombre} ($${p.precio}) - Stock: ${p.stock}</option>`).join('');
}

function actualizarVistas() {
    const tc = document.getElementById('tablaClientes');
    if(tc) tc.innerHTML = db.clientes.map(c => `<tr><td>${c.nombre}</td><td>${c.telefono || 'N/T'}</td><td><button class="btn-eliminar" onclick="eliminarRegistro('clientes', ${c.id})">🗑️</button></td></tr>`).join('');
    
    const tp = document.getElementById('tablaProductos');
    if(tp) tp.innerHTML = db.productos.map(p => `<tr><td>${p.nombre}</td><td>${p.categoria}</td><td>$${p.precio}</td><td>${p.stock}</td><td><button class="btn-eliminar" onclick="eliminarRegistro('productos', ${p.id})">🗑️</button></td></tr>`).join('');
    
    const tcat = document.getElementById('tablaCategorias');
    if(tcat) tcat.innerHTML = db.categorias.map(c => `<tr><td>${c.id}</td><td>${c.nombre}</td><td><button class="btn-eliminar" onclick="eliminarRegistro('categorias', ${c.id})">🗑️</button></td></tr>`).join('');

    if(document.getElementById('stat-prod')) document.getElementById('stat-prod').innerText = db.productos.length;
    if(document.getElementById('stat-cli')) document.getElementById('stat-cli').innerText = db.clientes.length;
    if(document.getElementById('stat-vta')) document.getElementById('stat-vta').innerText = db.ventas.length;
}

function eliminarRegistro(tipo, id) {
    if(confirm("¿Seguro que deseas eliminar este registro?")) { 
        db[tipo] = db[tipo].filter(i => i.id !== id); 
        sync(); 
    }
}

// Declaraciones Globales para compatibilidad con botones inline HTML
window.exportarDatos = exportarDatos; window.borrarTodo = borrarTodo; window.guardarCategoria = guardarCategoria;
window.guardarProducto = guardarProducto; window.agregarCliente = agregarCliente; window.agregarAlCarrito = agregarAlCarrito;
window.finalizarVenta = finalizarVenta; window.actualizarSelectVentasPorCliente = actualizarSelectVentasPorCliente;
window.generarRecibo = generarRecibo; window.eliminarRegistro = eliminarRegistro;
