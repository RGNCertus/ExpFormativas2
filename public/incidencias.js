import { getConsultores, createIncidencia } from './api.js';

function mostrarAviso(mensaje) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = mensaje;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2500);
}

document.addEventListener("DOMContentLoaded", async function () {
  const campos = ["consultor", "fecha", "estado", "entregable", "tipo", "descripcion"];
  const form = document.getElementById("incidenciaForm");

  const correo = sessionStorage.getItem("correoCertus") || "usuario@certus.edu.pe";
  const nombre = sessionStorage.getItem("nombreCertus") || correo.split("@")[0];

  document.getElementById("userEmail").textContent = correo;
  document.getElementById("userName").textContent = nombre;
  document.querySelector(".user-avatar").textContent = nombre.charAt(0).toUpperCase();
  
  document.getElementById("currentDate").textContent = new Date().toLocaleDateString("es-PE", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });

  document.getElementById("userButton").addEventListener("click", function () {
    document.getElementById("userMenu").classList.toggle("hidden");
  });

  document.getElementById("logoutButton").addEventListener("click", function () {
    sessionStorage.removeItem("correoCertus");
    window.location.href = "index.html";
  });

  document.getElementById("menuToggle").addEventListener("click", function () {
    document.getElementById("mainNav").classList.toggle("open");
  });

  async function cargarConsultores() {
    const selector = document.getElementById("consultor");
    try {
      const consultores = await getConsultores();
      const base = ["Consultor 01", "Consultor 02", "Consultor 03", "Consultor 04", "Consultor 05"];
      const nombres = [...new Set(base.concat(consultores.map(c => c.nombre)).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
      
      selector.replaceChildren();
      const inicial = document.createElement("option");
      inicial.value = ""; inicial.textContent = "Seleccionar consultor";
      selector.append(inicial);

      nombres.forEach(nombre => {
        const reg = consultores.find(c => c.nombre === nombre);
        const estado = reg?.estado || "Activo";
        const opcion = document.createElement("option");
        opcion.value = nombre;
        opcion.textContent = nombre + (estado === "Activo" ? "" : " · " + estado);
        opcion.disabled = estado === "Inactivo";
        selector.append(opcion);
      });
    } catch (e) {
      console.error("Error cargando consultores:", e);
    }
  }
  await cargarConsultores();

  function fijarFechaHoy() {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, "0");
    const dia = String(hoy.getDate()).padStart(2, "0");
    document.getElementById("fecha").value = hoy.getFullYear() + "-" + mes + "-" + dia;
  }

  function marcar(campo, mensaje) {
    const contenedor = campo.closest(".field");
    contenedor.classList.toggle("invalid", Boolean(mensaje));
    contenedor.querySelector(".form-message").textContent = mensaje || "";
  }

  function validar() {
    let valido = true;
    campos.forEach(function (id) {
      const campo = document.getElementById(id);
      const vacio = campo.value.trim() === "";
      marcar(campo, vacio ? "Este campo es obligatorio." : "");
      if (vacio) valido = false;
    });
    return valido;
  }

  function limpiar() {
    form.reset();
    fijarFechaHoy();
    campos.forEach(function (id) {
      marcar(document.getElementById(id), "");
    });
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (!validar()) return;

    const nueva = {};
    campos.forEach(function (id) {
      nueva[id] = document.getElementById(id).value.trim();
    });

    try {
      await createIncidencia(nueva);
      limpiar();
      mostrarAviso("Incidencia registrada correctamente.");
    } catch (e) {
      console.error(e);
      mostrarAviso("Error al guardar. Revisa la consola.");
    }
  });

  document.getElementById("limpiarBtn").addEventListener("click", limpiar);

  campos.forEach(function (id) {
    document.getElementById(id).addEventListener("input", function (e) {
      marcar(e.target, "");
    });
  });

  fijarFechaHoy();
});