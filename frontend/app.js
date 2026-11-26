const API_URL = "http://localhost:3000";

// Elementos generales
const loginPanel = document.getElementById("loginPanel");
const loginForm = document.getElementById("loginForm");
const mensajeLogin = document.getElementById("mensajeLogin");
const registroEstudianteForm = document.getElementById("registroEstudianteForm");
const mensajeRegistro = document.getElementById("mensajeRegistro");
const navegacionPrincipal = document.getElementById("navegacionPrincipal");
const sesion = document.getElementById("sesion");
const cerrarSesion = document.getElementById("cerrarSesion");
const adminPanel = document.getElementById("adminPanel");

// Navegación
const btnAlmuerzos = document.getElementById("btnAlmuerzos");
const btnMesas = document.getElementById("btnMesas");
const vistaAlmuerzos = document.getElementById("vistaAlmuerzos");
const vistaMesas = document.getElementById("vistaMesas");

// Almuerzos
const fechaMenu = document.getElementById("fechaMenu");
const cargarAlmuerzos = document.getElementById("cargarAlmuerzos");
const listaAlmuerzos = document.getElementById("listaAlmuerzos");
const almuerzoForm = document.getElementById("almuerzoForm");
const mensajeAlmuerzo = document.getElementById("mensajeAlmuerzo");

// Pedidos
const pedidoForm = document.getElementById("pedidoForm");
const mensajePedido = document.getElementById("mensajePedido");
const cargarPedidos = document.getElementById("cargarPedidos");
const listaPedidos = document.getElementById("listaPedidos");

// Mesas
const panelMesasAdmin = document.getElementById("panelMesasAdmin");
const panelReservaEstudiante = document.getElementById("panelReservaEstudiante");
const cargarMesasOcupadas = document.getElementById("cargarMesasOcupadas");
const listaMesasOcupadas = document.getElementById("listaMesasOcupadas");
const resumenMesasOcupadas = document.getElementById("resumenMesasOcupadas");
const disponibilidadForm = document.getElementById("disponibilidadForm");
const mesasDisponibles = document.getElementById("mesasDisponibles");
const mensajeReserva = document.getElementById("mensajeReserva");
let busquedaMesasActual = null;

// Datos de sesión
let token = localStorage.getItem("token");
let usuario = JSON.parse(localStorage.getItem("usuario") || "null");

// Almuerzos consultados
let almuerzosActuales = [];

// Funciones generales
function escaparHTML(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, caracter => {
    const equivalencias = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return equivalencias[caracter];
  });
}

function mostrarMensaje(elemento, mensaje, error = false) {
  elemento.textContent = mensaje;
  elemento.className = error
    ? "mensaje error"
    : "mensaje exito";
}

async function solicitarAPI(ruta, opciones = {}) {
  const encabezados = {
    "Content-Type": "application/json",
    ...(opciones.headers || {})
  };

  if (token) {
    encabezados.Authorization = `Bearer ${token}`;
  }

  const respuesta = await fetch(`${API_URL}${ruta}`, {
    ...opciones,
    headers: encabezados
  });

  const contenido = await respuesta.json().catch(() => ({}));

  if (!respuesta.ok) {
    throw new Error(
      contenido.error ||
      contenido.mensaje ||
      "Ocurrió un error al comunicarse con el servidor."
    );
  }

  return contenido;
}

function obtenerDatos(respuesta) {
  if (Array.isArray(respuesta)) {
    return respuesta;
  }

  if (Array.isArray(respuesta.datos)) {
    return respuesta.datos;
  }

  return [];
}

// Navegación entre las dos secciones
function mostrarVista(vista) {
  const mostrarAlmuerzos = vista === "almuerzos";

  vistaAlmuerzos.hidden = !mostrarAlmuerzos;
  vistaMesas.hidden = mostrarAlmuerzos;

  btnAlmuerzos.classList.toggle("activo", mostrarAlmuerzos);
  btnMesas.classList.toggle("activo", !mostrarAlmuerzos);
}

btnAlmuerzos.addEventListener("click", () => {
  mostrarVista("almuerzos");
});

btnMesas.addEventListener("click", () => {
  mostrarVista("mesas");
});

// Manejo de sesión
function actualizarSesion() {
  if (token && usuario) {
    const nombre = usuario.nombre || usuario.correo || "Usuario";
    const rol = String(usuario.rol || "").toLowerCase();
    const esAdministrador = ["admin", "administrador"].includes(rol);
    const esEstudiante = rol === "estudiante";

    sesion.textContent = `Sesión iniciada: ${nombre} (${esAdministrador ? "Administrador" : "Estudiante"})`;
    cerrarSesion.hidden = false;
    loginPanel.hidden = true;
    navegacionPrincipal.hidden = false;
    vistaAlmuerzos.hidden = false;

    adminPanel.hidden = !esAdministrador;
    panelMesasAdmin.hidden = !esAdministrador;
    panelReservaEstudiante.hidden = !esEstudiante;

    if (esEstudiante) {
      const campoNombre = document.getElementById("nombreReservante");
      campoNombre.value = nombre;
      campoNombre.readOnly = true;
    }

    if (esAdministrador) {
      consultarMesasOcupadas();
    }
  } else {
    sesion.textContent = "No has iniciado sesión";
    cerrarSesion.hidden = true;
    loginPanel.hidden = false;
    navegacionPrincipal.hidden = true;
    vistaAlmuerzos.hidden = true;
    vistaMesas.hidden = true;
    adminPanel.hidden = true;
    panelMesasAdmin.hidden = true;
    panelReservaEstudiante.hidden = true;
  }
}

loginForm.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  try {
    const resultado = await solicitarAPI("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        correo: document.getElementById("correo").value.trim(),
        password: document.getElementById("password").value
      })
    });

    token = resultado.token || resultado.accessToken;
    usuario = resultado.usuario || resultado.user;

    if (!token || !usuario) {
      throw new Error("El servidor no devolvió los datos de sesión esperados.");
    }

    localStorage.setItem("token", token);
    localStorage.setItem("usuario", JSON.stringify(usuario));

    actualizarSesion();
    mostrarMensaje(mensajeLogin, "Inicio de sesión correcto.");

  } catch (error) {
    mostrarMensaje(mensajeLogin, error.message, true);
  }
});

registroEstudianteForm.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const nombre = document.getElementById("nombreRegistro").value.trim();
  const correo = document.getElementById("correoRegistro").value.trim().toLowerCase();
  const password = document.getElementById("passwordRegistro").value;
  const confirmarPassword = document.getElementById("confirmarPasswordRegistro").value;

  try {
    if (!correo.endsWith("@pucesm.edu.ec")) {
      throw new Error("Debes utilizar un correo terminado en @pucesm.edu.ec.");
    }

    if (password !== confirmarPassword) {
      throw new Error("Las contraseñas no coinciden.");
    }

    const resultado = await solicitarAPI("/auth/registro-estudiante", {
      method: "POST",
      body: JSON.stringify({ nombre, correo, password })
    });

    registroEstudianteForm.reset();
    mostrarMensaje(mensajeRegistro, `${resultado.mensaje} Ahora inicia sesión con tu correo institucional.`);
    document.getElementById("correo").value = correo;
  } catch (error) {
    mostrarMensaje(mensajeRegistro, error.message, true);
  }
});

cerrarSesion.addEventListener("click", () => {
  localStorage.removeItem("token");
  localStorage.removeItem("usuario");

  token = null;
  usuario = null;

  actualizarSesion();
  mostrarMensaje(mensajeLogin, "Sesión cerrada correctamente.");
});

// Consultar almuerzos
async function consultarAlmuerzos() {
  try {
    listaAlmuerzos.innerHTML = "<p>Consultando menú...</p>";

    const respuesta = await solicitarAPI("/almuerzos");
    const almuerzos = obtenerDatos(respuesta);

    const fechaSeleccionada = fechaMenu.value;

    almuerzosActuales = almuerzos.filter((almuerzo) => {
      const fecha = String(
        almuerzo.fechaDisponibilidad ||
        almuerzo.fecha_disponibilidad ||
        ""
      ).slice(0, 10);

      return (
        (!fechaSeleccionada || fecha === fechaSeleccionada) &&
        almuerzo.disponible !== false
      );
    });

    listaAlmuerzos.innerHTML = "";

    const selector = document.getElementById("almuerzoPedido");
    selector.innerHTML = '<option value="">Selecciona un almuerzo</option>';

    if (almuerzosActuales.length === 0) {
      listaAlmuerzos.innerHTML =
        "<p>No hay almuerzos disponibles para esta fecha.</p>";
      return;
    }

    almuerzosActuales.forEach((almuerzo) => {
      const id = almuerzo.id;
      const nombre = almuerzo.nombre || "Almuerzo";
      const descripcion = almuerzo.descripcion || "Sin descripción";
      const precio = Number(almuerzo.precio || 0);

      const tarjeta = document.createElement("article");
      tarjeta.className = "elemento-lista";

      tarjeta.innerHTML = `
        <h3>${escaparHTML(nombre)}</h3>
        <p>${escaparHTML(descripcion)}</p>
        <p><strong>Precio:</strong> $${precio.toFixed(2)}</p>
      `;

      listaAlmuerzos.appendChild(tarjeta);

      const opcion = document.createElement("option");
      opcion.value = id;
      opcion.textContent = `${nombre} - $${precio.toFixed(2)}`;

      selector.appendChild(opcion);
    });

  } catch (error) {
    listaAlmuerzos.textContent = error.message;
  }
}

cargarAlmuerzos.addEventListener("click", consultarAlmuerzos);

// Publicar almuerzo
almuerzoForm.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  try {
    const datos = {
      nombre: document.getElementById("nombreAlmuerzo").value.trim(),
      descripcion: document.getElementById("descripcionAlmuerzo").value.trim(),
      precio: Number(document.getElementById("precioAlmuerzo").value),
      fechaDisponibilidad: document.getElementById("fechaDisponibilidad").value,
      disponible: true
    };

    await solicitarAPI("/almuerzos", {
      method: "POST",
      body: JSON.stringify(datos)
    });

    mostrarMensaje(
      mensajeAlmuerzo,
      "Almuerzo publicado correctamente."
    );

    almuerzoForm.reset();
    await consultarAlmuerzos();

  } catch (error) {
    mostrarMensaje(mensajeAlmuerzo, error.message, true);
  }
});

// Registrar pedido
pedidoForm.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  try {
    const almuerzoId = Number(
      document.getElementById("almuerzoPedido").value
    );

    const cantidad = Number(
      document.getElementById("cantidadPedido").value
    );

    if (!almuerzoId || !Number.isInteger(cantidad) || cantidad < 1) {
      throw new Error("Selecciona un almuerzo y una cantidad válida.");
    }

    const datos = {
      clienteNombre: document.getElementById("clienteNombre").value.trim(),
      tipoPedido: document.getElementById("tipoPedido").value,
      detalles: [
        {
          almuerzoId,
          cantidad
        }
      ]
    };

    await solicitarAPI("/pedidos", {
      method: "POST",
      body: JSON.stringify(datos)
    });

    mostrarMensaje(
      mensajePedido,
      "Pedido registrado correctamente."
    );

    pedidoForm.reset();
    document.getElementById("cantidadPedido").value = 1;

  } catch (error) {
    mostrarMensaje(mensajePedido, error.message, true);
  }
});

// Consultar pedidos
async function consultarPedidos() {
  try {
    listaPedidos.innerHTML = "<p>Consultando pedidos...</p>";

    const respuesta = await solicitarAPI("/pedidos");
    const pedidos = obtenerDatos(respuesta);

    listaPedidos.innerHTML = "";

    if (pedidos.length === 0) {
      listaPedidos.innerHTML = "<p>No hay pedidos registrados.</p>";
      return;
    }

    pedidos.forEach((pedido) => {
      const tarjeta = document.createElement("article");
      tarjeta.className = "elemento-lista";

      tarjeta.innerHTML = `
        <h3>Pedido #${escaparHTML(pedido.id)}</h3>
        <p><strong>Cliente:</strong>
          ${escaparHTML(pedido.clienteNombre || pedido.cliente_nombre)}
        </p>
        <p><strong>Tipo:</strong>
          ${escaparHTML(pedido.tipoPedido || pedido.tipo_pedido)}
        </p>
        <p><strong>Estado:</strong>
          ${escaparHTML(pedido.estado)}
        </p>
      `;

      listaPedidos.appendChild(tarjeta);
    });

  } catch (error) {
    listaPedidos.textContent = error.message;
  }
}

cargarPedidos.addEventListener("click", consultarPedidos);

// Consultar todas las mesas y mostrar si tienen una reserva vigente o futura.
async function consultarMesasOcupadas() {
  try {
    listaMesasOcupadas.innerHTML = "<p>Consultando el estado de las mesas...</p>";

    const respuesta = await solicitarAPI("/mesas/ocupadas");
    const mesas = obtenerDatos(respuesta);

    const totalMesas = Number(respuesta.totalMesas || 0);
    const totalReservadas = Number(respuesta.totalReservadas || 0);
    const totalNoReservadas = Number(respuesta.totalNoReservadas || 0);

    resumenMesasOcupadas.textContent =
      `${totalReservadas} mesas reservadas · ${totalNoReservadas} mesas no reservadas · ${totalMesas} en total`;

    listaMesasOcupadas.innerHTML = "";

    if (mesas.length === 0) {
      listaMesasOcupadas.innerHTML = "<p>No hay mesas activas registradas.</p>";
      return;
    }

    mesas.forEach((mesa) => {
      const tarjeta = document.createElement("article");
      const reservada = mesa.reserva_id !== null;
      tarjeta.className = `tarjeta-mesa ${reservada ? "mesa-reservada" : "mesa-libre"}`;

      const numero = mesa.numero ?? mesa.mesa_id;
      const capacidad = Number(mesa.capacidad || 0);
      const inicio = mesa.fecha_inicio
        ? new Date(mesa.fecha_inicio).toLocaleString("es-EC", {
            day: "2-digit", month: "2-digit", year: "numeric",
            hour: "2-digit", minute: "2-digit"
          })
        : "";
      const fin = mesa.fecha_fin
        ? new Date(mesa.fecha_fin).toLocaleTimeString("es-EC", {
            hour: "2-digit", minute: "2-digit"
          })
        : "";

      tarjeta.innerHTML = `
        <div class="mesa-cabecera">
          <div>
            <span class="mesa-etiqueta">MESA</span>
            <h3>${escaparHTML(numero)}</h3>
          </div>
          <span class="estado-mesa ${reservada ? "estado-reservada" : "estado-libre"}">
            ${reservada ? "Reservada" : "No reservada"}
          </span>
        </div>
        <p class="mesa-capacidad">Capacidad: <strong>${escaparHTML(capacidad)} personas</strong></p>
        ${reservada ? `
          <div class="datos-reserva">
            <p><strong>Reservada por:</strong> ${escaparHTML(mesa.nombre_reservante)}</p>
            <p><strong>Personas:</strong> ${escaparHTML(mesa.cantidad_personas)}</p>
            <p><strong>Fecha y hora:</strong> ${escaparHTML(inicio)}</p>
            <p><strong>Hasta:</strong> ${escaparHTML(fin)}</p>
          </div>
        ` : `
          <p class="texto-libre">Esta mesa no tiene reservas vigentes ni futuras.</p>
        `}
      `;

      listaMesasOcupadas.appendChild(tarjeta);
    });

  } catch (error) {
    listaMesasOcupadas.textContent = error.message;
    mostrarMensaje(resumenMesasOcupadas, error.message, true);
  }
}

cargarMesasOcupadas.addEventListener("click", consultarMesasOcupadas);

// Consultar disponibilidad y permitir reservar una mesa
disponibilidadForm.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  try {
    const nombreReservante = document.getElementById("nombreReservante").value.trim();
    const fechaReserva = document.getElementById("fechaReserva").value;
    const horaInicio = document.getElementById("horaInicioReserva").value;
    const horaFin = document.getElementById("horaFinReserva").value;
    const cantidadPersonas = Number(
      document.getElementById("cantidadPersonas").value
    );

    if (!nombreReservante) {
      throw new Error("Escribe el nombre de quien realizará la reserva.");
    }

    if (!fechaReserva || !horaInicio || !horaFin) {
      throw new Error("Completa el día y las horas de la reserva.");
    }

    if (horaFin <= horaInicio) {
      throw new Error("La hora de finalización debe ser posterior a la hora de inicio.");
    }

    if (!Number.isInteger(cantidadPersonas) || cantidadPersonas < 1) {
      throw new Error("Ingresa una cantidad válida de personas.");
    }

    const fechaInicio = `${fechaReserva}T${horaInicio}:00`;
    const fechaFin = `${fechaReserva}T${horaFin}:00`;

    busquedaMesasActual = {
      nombreReservante,
      fechaReserva,
      horaInicio,
      horaFin,
      cantidadPersonas
    };

    mesasDisponibles.innerHTML = "<p>Buscando mesas disponibles...</p>";
    mensajeReserva.textContent = "";

    const parametros = new URLSearchParams({
      fechaInicio,
      fechaFin,
      cantidadPersonas: String(cantidadPersonas)
    });

    const respuesta = await solicitarAPI(
      `/mesas/disponibles?${parametros.toString()}`
    );

    const mesas = obtenerDatos(respuesta);
    mesasDisponibles.innerHTML = "";

    if (mesas.length === 0) {
      mesasDisponibles.innerHTML =
        "<p>No hay mesas disponibles para ese día y horario.</p>";
      return;
    }

    mesas.forEach((mesa) => {
      const tarjeta = document.createElement("article");
      tarjeta.className = "elemento-lista";

      const nombre = mesa.nombre || mesa.numero || `Mesa ${mesa.id}`;
      const capacidad = mesa.capacidad || mesa.capacidad_personas || "No especificada";

      tarjeta.innerHTML = `
        <h3>${escaparHTML(nombre)}</h3>
        <p><strong>Capacidad:</strong> ${escaparHTML(capacidad)} personas</p>
        <p><strong>Horario:</strong> ${escaparHTML(horaInicio)} a ${escaparHTML(horaFin)}</p>
        <button type="button" class="reservar-mesa" data-mesa-id="${escaparHTML(mesa.id)}">
          Reservar esta mesa
        </button>
      `;

      mesasDisponibles.appendChild(tarjeta);
    });

    mesasDisponibles.querySelectorAll(".reservar-mesa").forEach((boton) => {
      boton.addEventListener("click", () => reservarMesa(Number(boton.dataset.mesaId)));
    });

  } catch (error) {
    mesasDisponibles.textContent = error.message;
  }
});

async function reservarMesa(mesaId) {
  if (!token || !usuario || usuario.rol !== "estudiante") {
    mostrarMensaje(mensajeReserva, "Inicia sesión con tu cuenta institucional para reservar.", true);
    return;
  }

  if (!busquedaMesasActual) {
    mostrarMensaje(mensajeReserva, "Primero consulta la disponibilidad.", true);
    return;
  }

  try {
    const datos = {
      mesaId,
      nombreReservante: busquedaMesasActual.nombreReservante,
      cantidadPersonas: busquedaMesasActual.cantidadPersonas,
      fechaReserva: busquedaMesasActual.fechaReserva,
      horaInicio: busquedaMesasActual.horaInicio,
      horaFin: busquedaMesasActual.horaFin
    };

    await solicitarAPI("/mesas/reservas", {
      method: "POST",
      body: JSON.stringify(datos)
    });

    mostrarMensaje(mensajeReserva, "¡Tu mesa fue reservada correctamente!");

    const botonReservado = mesasDisponibles.querySelector(
      `.reservar-mesa[data-mesa-id="${mesaId}"]`
    );
    if (botonReservado) {
      botonReservado.disabled = true;
      botonReservado.textContent = "Mesa reservada";
    }

  } catch (error) {
    mostrarMensaje(mensajeReserva, error.message, true);
  }
}

// Inicialización
function obtenerFechaActual() {
  const ahora = new Date();
  const zonaLocal = new Date(
    ahora.getTime() - ahora.getTimezoneOffset() * 60000
  );

  return zonaLocal.toISOString().slice(0, 10);
}

fechaMenu.value = obtenerFechaActual();
document.getElementById("fechaDisponibilidad").value =
  obtenerFechaActual();
document.getElementById("fechaReserva").value = obtenerFechaActual();

mostrarVista("almuerzos");
actualizarSesion();
consultarAlmuerzos();