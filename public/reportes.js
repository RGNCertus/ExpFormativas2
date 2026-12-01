import {
  getIncidencias,
  getConsultores,
  createConsultor,
  updateConsultor,
  deleteIncidencia
} from './api.js';

document.addEventListener("DOMContentLoaded", async () => {
  const $ = id => document.getElementById(id);
  const individual = location.pathname.endsWith("reporte-consultor.html");

  const correo = sessionStorage.getItem("correoCertus") || "usuario@certus.edu.pe";
  const nombre = sessionStorage.getItem("nombreCertus") || correo.split("@")[0];

  $("userEmail").textContent = correo;
  $("userName").textContent = nombre;
  document.querySelector(".user-avatar").textContent = nombre.charAt(0).toUpperCase();

  $("currentDate").textContent = new Date().toLocaleDateString("es-PE", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });

  $("userButton").addEventListener("click", () => {
    $("userMenu").classList.toggle("hidden");
  });

  $("logoutButton").addEventListener("click", () => {
    sessionStorage.removeItem("correoCertus");
    location.href = "index.html";
  });

  $("menuToggle").addEventListener("click", () => {
    $("mainNav").classList.toggle("open");
  });

  let datos = [];
  try { datos = await getIncidencias(); } catch (e) { datos = []; }

  let consultores = [];
  try { consultores = await getConsultores(); } catch (e) { consultores = []; }

  if (consultores.length === 0) {
    const base = ["Consultor 01", "Consultor 02", "Consultor 03", "Consultor 04", "Consultor 05"];
    for (const n of base) {
      try { await createConsultor({ nombre: n, estado: "Activo" }); } catch (e) {}
    }
    try { consultores = await getConsultores(); } catch (e) { consultores = []; }
  }

  const texto = x => String(x ?? "");
  const fecha = x => {
    if (!x) return "—";
    const [y, m, d] = x.split("-");
    return y && m && d ? `${d}/${m}/${y}` : x;
  };
  const csvCell = v => '"' + texto(v).replace(/"/g, '""') + '"';

  let exportRows = [];

  function mostrarAviso(mensaje) {
    const toast = $("toast");
    if (!toast) return;
    toast.textContent = mensaje;
    toast.classList.add("show");
    window.setTimeout(() => toast.classList.remove("show"), 2500);
  }

  function celda(tr, value) {
    const td = document.createElement("td");
    td.textContent = texto(value);
    tr.append(td);
    return td;
  }

  function pintarConsultores() {
    const body = $("tablaConsultores");
    if (!body) return;
    const busqueda = texto($("buscarConsultor")?.value).trim().toLowerCase();
    const lista = consultores.filter(c => c.nombre.toLowerCase().includes(busqueda));
    body.replaceChildren();

    lista.forEach(c => {
      const incidenciasConsultor = datos.filter(x => x.consultor === c.nombre);
      const pendientesConsultor = incidenciasConsultor.filter(x => x.estado === "Pendiente").length;
      const ultima = incidenciasConsultor.map(x => x.fecha).filter(Boolean).sort().pop();

      const tr = document.createElement("tr");
      const nombreTd = celda(tr, c.nombre);
      nombreTd.classList.add("consultant-name");

      const estadoTd = celda(tr, c.estado);
      const badge = document.createElement("span");
      badge.className = "status " + (
        c.estado === "Activo" ? "status-info" :
        c.estado === "Ocupado" ? "status-warning" : "status-danger"
      );
      badge.textContent = c.estado;
      estadoTd.replaceChildren(badge);

      celda(tr, incidenciasConsultor.length);
      celda(tr, pendientesConsultor);
      celda(tr, ultima ? fecha(ultima) : "—");

      const acciones = document.createElement("td");
      const select = document.createElement("select");
      select.className = "consultant-status-select";
      ["Activo", "Inactivo", "Ocupado"].forEach(estado => {
        const option = document.createElement("option");
        option.value = estado;
        option.textContent = estado;
        option.selected = estado === c.estado;
        select.append(option);
      });
      select.addEventListener("change", async () => {
        c.estado = select.value;
        try {
          await updateConsultor(c._id, { estado: select.value });
          mostrarAviso("Estado actualizado.");
          pintarConsultores();
        } catch (e) { mostrarAviso("Error al actualizar."); }
      });
      acciones.append(select);
      tr.append(acciones);
      body.append(tr);
    });

    const sinConsultores = $("sinConsultores");
    if (sinConsultores) {
      sinConsultores.hidden = lista.length > 0;
    }
  }

  const filtros = individual ? ["consultorFiltro", "estadoFiltro", "desde", "hasta"] : ["buscar", "desde", "hasta"];

  function filtrar() {
    return datos.filter(x => {
      if (individual && $("consultorFiltro").value && x.consultor !== $("consultorFiltro").value) return false;
      if (individual && $("estadoFiltro").value && x.estado !== $("estadoFiltro").value) return false;
      if (!individual && $("buscar").value && !texto(x.consultor).toLowerCase().includes($("buscar").value.trim().toLowerCase())) return false;
      if ($("desde").value && x.fecha < $("desde").value) return false;
      if ($("hasta").value && x.fecha > $("hasta").value) return false;
      return true;
    });
  }

  async function eliminar(ids, mensaje) {
    if (!confirm(mensaje)) return;
    for (const id of ids) {
      try { await deleteIncidencia(id); } catch (e) {}
    }
    try { datos = await getIncidencias(); } catch (e) { datos = []; }
    pintar();
    if (individual) pintarConsultores();
  }

  function botonEliminar(ids, mensaje) {
    const td = document.createElement("td");
    const b = document.createElement("button");
    b.type = "button"; 
    b.className = "btn-eliminar"; 
    b.title = "Eliminar";
    b.innerHTML = '<img src="./img/Eliminar.png" alt="Eliminar" class="icono-eliminar">';
    b.addEventListener("click", () => eliminar(ids, mensaje));
    td.append(b);
    return td;
  }

  if (individual) {
    consultores.forEach(c => {
      const o = document.createElement("option");
      o.value = c.nombre; o.textContent = c.nombre;
      $("consultorFiltro").append(o);
    });
  }

  function pintar() {
    const filas = filtrar();
    const body = $("tablaReporte");
    body.replaceChildren();

    $("total").textContent = filas.length;
    $("pendientes").textContent = filas.filter(x => x.estado === "Pendiente").length;
    $("correccion").textContent = filas.filter(x => x.estado === "En corrección").length;
    $("resueltas").textContent = filas.filter(x => x.estado === "Resuelto").length;

    if (individual) {
      exportRows = [["Fecha", "Consultor", "Entregable", "Tipo", "Descripción", "Estado"]];
      [...filas].sort((a, b) => texto(b.fecha).localeCompare(texto(a.fecha))).forEach(x => {
        const tr = document.createElement("tr");
        [fecha(x.fecha), x.consultor, x.entregable, x.tipo, x.descripcion].forEach(v => celda(tr, v));
        const td = celda(tr, x.estado);
        const badge = document.createElement("span");
        badge.className = "status " + (x.estado === "Resuelto" ? "status-info" : x.estado === "Pendiente" ? "status-danger" : "status-warning");
        badge.textContent = texto(x.estado);
        td.replaceChildren(badge);
        tr.append(botonEliminar([x._id], "¿Eliminar esta incidencia?"));
        body.append(tr);
        exportRows.push([fecha(x.fecha), x.consultor, x.entregable, x.tipo, x.descripcion, x.estado]);
      });
    } else {
      const grupos = new Map();
      filas.forEach(x => {
        const n = x.consultor || "Sin consultor";
        if (!grupos.has(n)) grupos.set(n, []);
        grupos.get(n).push(x);
      });
      exportRows = [["Consultor", "Total", "Pendientes", "En corrección", "Resueltas", "Porcentaje"]];
      [...grupos].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).forEach(([n, items]) => {
        const p = items.filter(x => x.estado === "Pendiente").length;
        const c = items.filter(x => x.estado === "En corrección").length;
        const r = items.filter(x => x.estado === "Resuelto").length;
        const row = [n, items.length, p, c, r, Math.round(r / items.length * 100) + "%"];
        const tr = document.createElement("tr");
        row.forEach(v => celda(tr, v));
        tr.append(botonEliminar(items.map(x => x._id), `¿Eliminar incidencias de ${n}?`));
        body.append(tr); exportRows.push(row);
      });
    }

    $("sinDatos").hidden = filas.length > 0;
    $("resultadoInfo").textContent = individual ? `${filas.length} incidencia(s)` : `${exportRows.length - 1} consultor(es) · ${filas.length} registro(s)`;
    if (individual) pintarConsultores();
  }

  filtros.forEach(id => {
    $(id).addEventListener(id === "buscar" ? "input" : "change", pintar);
  });

  $("limpiarFiltros").addEventListener("click", () => {
    filtros.forEach(id => { $(id).value = ""; });
    pintar();
  });

  $("exportar").addEventListener("click", () => {
    const csv = "\uFEFF" + exportRows.map(r => r.map(csvCell).join(";")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = individual ? "reporte_por_consultor.csv" : "reporte_consolidado.csv";
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  $("exportarPDF")?.addEventListener("click", () => {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      mostrarAviso("No se pudo cargar la librería PDF.");
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });

    doc.setFontSize(16);
    doc.setTextColor(40);
    doc.text(individual ? "Reporte de incidencias por consultor" : "Reporte consolidado de incidencias", 40, 40);

    doc.setFontSize(10);
    doc.setTextColor(100);

    if (individual) {
      const consultor = $("consultorFiltro")?.value || "Todos";
      const estado = $("estadoFiltro")?.value || "Todos";
      const desde = $("desde")?.value || "—";
      const hasta = $("hasta")?.value || "—";
      doc.text(`Consultor: ${consultor}`, 40, 60);
      doc.text(`Estado: ${estado}`, 40, 75);
      doc.text(`Desde: ${desde}   Hasta: ${hasta}`, 40, 90);
    } else {
      const desde = $("desde")?.value || "—";
      const hasta = $("hasta")?.value || "—";
      doc.text(`Desde: ${desde}   Hasta: ${hasta}`, 40, 60);
    }

    const fechaGen = new Date().toLocaleString("es-PE");
    doc.text(`Generado: ${fechaGen}`, 40, individual ? 105 : 75);

    const startY = individual ? 125 : 95;

    if (!exportRows || exportRows.length <= 1) {
      doc.setFontSize(12);
      doc.setTextColor(150);
      doc.text("No hay incidencias para los filtros seleccionados.", 40, startY + 20);
      doc.save(individual ? "reporte_por_consultor.pdf" : "reporte_consolidado.pdf");
      return;
    }

    const head = [exportRows[0]];
    const body = exportRows.slice(1);

    doc.autoTable({
      head, body, startY,
      styles: { fontSize: 8, cellPadding: 4, overflow: "linebreak" },
      headStyles: { fillColor: [45, 55, 72], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      margin: { left: 40, right: 40 }
    });

    const totalPaginas = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPaginas; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(120);
      doc.text(`Sistema de gestión de incidencias · CERTUS  |  Página ${i} de ${totalPaginas}`, 40, doc.internal.pageSize.getHeight() - 20);
    }

    doc.save(individual ? `reporte_por_consultor_${Date.now()}.pdf` : `reporte_consolidado_${Date.now()}.pdf`);
  });

  $("agregarConsultor")?.addEventListener("click", async () => {
    const campo = $("nuevoConsultor");
    const nombreNuevo = campo.value.trim().replace(/\s+/g, " ");
    if (!nombreNuevo) { mostrarAviso("Escribe el nombre."); return; }
    if (consultores.some(c => c.nombre.toLowerCase() === nombreNuevo.toLowerCase())) { mostrarAviso("Ya existe."); return; }
    try {
      await createConsultor({ nombre: nombreNuevo, estado: "Activo" });
      consultores = await getConsultores();
      campo.value = ""; pintarConsultores(); mostrarAviso("Consultor agregado.");
    } catch (e) { mostrarAviso("Error al agregar."); }
  });

  pintar();
});