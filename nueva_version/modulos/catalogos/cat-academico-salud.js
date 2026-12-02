let areasFormacionOriginales = [];
let postgradosOriginales = [];
let tiposSangreOriginales = [];

let contextoModalAcademico = null;
let guardandoAcademico = false;

// ==========================================
// 1. ÁREAS DE FORMACIÓN
// ==========================================
async function cargarAreasFormacion() {
  areasFormacionOriginales = await obtenerAreasFormacion();
  renderizarAreasFormacion(areasFormacionOriginales);
}

function renderizarAreasFormacion(lista) {
  const tbody = document.getElementById('tbodyAreasFormacion');
  tbody.innerHTML = '';

  lista.forEach(item => {
    tbody.innerHTML += `
      <tr>
        <td>${item.area_formacion}</td>
        <td>
          ${item.activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-danger">Inactivo</span>'}
        </td>
        <td class="btn-acciones">
          <button class="btn btn-sm btn-outline-primary btn-editar-formacion" data-id="${item.id_area_formacion}" title="Editar área">
            <i class="bi bi-pencil-fill"></i>
          </button>
          <button class="btn btn-sm btn-estado-formacion ${item.activo ? 'btn-danger' : 'btn-success'}"
            data-id="${item.id_area_formacion}" data-activo="${item.activo}"
            title="${item.activo ? 'Inactivar área' : 'Activar área'}">
            <i class="bi bi-power"></i>
          </button>
        </td>
      </tr>`;
  });

  document.querySelectorAll('.btn-editar-formacion').forEach(btn => {
    btn.addEventListener('click', () => {
      const reg = areasFormacionOriginales.find(x => x.id_area_formacion === Number(btn.dataset.id));
      abrirModalAcademico('formacion', reg.id_area_formacion, 'Editar Área de Formación', 'Área de Formación', reg.area_formacion);
    });
  });

  document.querySelectorAll('.btn-estado-formacion').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const nuevoEstado = btn.dataset.activo !== 'true';
      if (!(await confirmarAccion('Confirmar acción', `¿Desea ${nuevoEstado ? 'activar' : 'inactivar'} esta área de formación?`))) return;

      const { error } = await cambiarEstadoAreaFormacion(id, nuevoEstado);
      if (error) return mensajeError(obtenerMensajeErrorSupabase(error));
      mensajeExito(`Área ${nuevoEstado ? 'activada' : 'inactivada'} correctamente`);
      cargarAreasFormacion();
    });
  });
}

// ==========================================
// 2. POSTGRADOS
// ==========================================
async function cargarPostgrados() {
  postgradosOriginales = await obtenerPostgrados();
  renderizarPostgrados(postgradosOriginales);
}

function renderizarPostgrados(lista) {
  const tbody = document.getElementById('tbodyPostgrados');
  tbody.innerHTML = '';

  lista.forEach(item => {
    tbody.innerHTML += `
      <tr>
        <td>${item.nombre_postgrado}</td>
        <td>${item.nivel || 'No especificado'}</td>
        <td>
          ${item.activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-danger">Inactivo</span>'}
        </td>
        <td class="btn-acciones">
          <button class="btn btn-sm btn-outline-primary btn-editar-postgrado" data-id="${item.id_postgrado}" title="Editar postgrado">
            <i class="bi bi-pencil-fill"></i>
          </button>
          <button class="btn btn-sm btn-estado-postgrado ${item.activo ? 'btn-danger' : 'btn-success'}"
            data-id="${item.id_postgrado}" data-activo="${item.activo}"
            title="${item.activo ? 'Inactivar postgrado' : 'Activar postgrado'}">
            <i class="bi bi-power"></i>
          </button>
        </td>
      </tr>`;
  });

  document.querySelectorAll('.btn-editar-postgrado').forEach(btn => {
    btn.addEventListener('click', () => {
      const reg = postgradosOriginales.find(x => x.id_postgrado === Number(btn.dataset.id));
      abrirModalAcademico('postgrado', reg.id_postgrado, 'Editar Postgrado', 'Nombre del Postgrado', reg.nombre_postgrado, reg.nivel || '');
    });
  });

  document.querySelectorAll('.btn-estado-postgrado').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const nuevoEstado = btn.dataset.activo !== 'true';
      if (!(await confirmarAccion('Confirmar acción', `¿Desea ${nuevoEstado ? 'activar' : 'inactivar'} este postgrado?`))) return;

      const { error } = await cambiarEstadoPostgrado(id, nuevoEstado);
      if (error) return mensajeError(obtenerMensajeErrorSupabase(error));
      mensajeExito(`Postgrado ${nuevoEstado ? 'activado' : 'inactivado'} correctamente`);
      cargarPostgrados();
    });
  });
}

// ==========================================
// 3. TIPOS DE SANGRE
// ==========================================
async function cargarTiposSangre() {
  tiposSangreOriginales = await obtenerTiposSangre();
  renderizarTiposSangre(tiposSangreOriginales);
}

function renderizarTiposSangre(lista) {
  const tbody = document.getElementById('tbodyTiposSangre');
  tbody.innerHTML = '';

  lista.forEach(item => {
    tbody.innerHTML += `
      <tr>
        <td>${item.tipo_sangre}</td>
        <td>
          ${item.activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-danger">Inactivo</span>'}
        </td>
        <td class="btn-acciones">
          <button class="btn btn-sm btn-outline-primary btn-editar-sangre" data-id="${item.id_tipo_sangre}" title="Editar tipo de sangre">
            <i class="bi bi-pencil-fill"></i>
          </button>
          <button class="btn btn-sm btn-estado-sangre ${item.activo ? 'btn-danger' : 'btn-success'}"
            data-id="${item.id_tipo_sangre}" data-activo="${item.activo}"
            title="${item.activo ? 'Inactivar tipo de sangre' : 'Activar tipo de sangre'}">
            <i class="bi bi-power"></i>
          </button>
        </td>
      </tr>`;
  });

  document.querySelectorAll('.btn-editar-sangre').forEach(btn => {
    btn.addEventListener('click', () => {
      const reg = tiposSangreOriginales.find(x => x.id_tipo_sangre === Number(btn.dataset.id));
      abrirModalAcademico('sangre', reg.id_tipo_sangre, 'Editar Tipo de Sangre', 'Tipo de Sangre', reg.tipo_sangre);
    });
  });

  document.querySelectorAll('.btn-estado-sangre').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const nuevoEstado = btn.dataset.activo !== 'true';
      if (!(await confirmarAccion('Confirmar acción', `¿Desea ${nuevoEstado ? 'activar' : 'inactivar'} este tipo de sangre?`))) return;

      const { error } = await cambiarEstadoTipoSangre(id, nuevoEstado);
      if (error) return mensajeError(obtenerMensajeErrorSupabase(error));
      mensajeExito(`Tipo de sangre ${nuevoEstado ? 'activado' : 'inactivado'} correctamente`);
      cargarTiposSangre();
    });
  });
}

// ==========================================
// 4. MODAL REUTILIZABLE, BUSCADORES E INICIO
// ==========================================
function abrirModalAcademico(tipo, id, titulo, label, valor = '', nivel = '') {
  contextoModalAcademico = { tipo, id };
  document.getElementById('tituloModalAcademicoSalud').textContent = titulo;
  document.getElementById('lblCampoAcademicoSalud').textContent = label;
  document.getElementById('txtValorAcademicoSalud').value = valor;

  const grupoNivel = document.getElementById('grupoNivelPostgrado');
  const selNivel = document.getElementById('selNivelPostgrado');

  if (tipo === 'postgrado') {
    grupoNivel.hidden = false;
    selNivel.value = nivel;
  } else {
    grupoNivel.hidden = true;
    selNivel.value = '';
  }

  bootstrap.Modal.getOrCreateInstance(document.getElementById('modalAcademicoSalud')).show();
}

function configurarEventosAcademicoSalud() {
  document.getElementById('btnNuevaAreaFormacion').addEventListener('click', () =>
    abrirModalAcademico('formacion', null, 'Nueva Área de Formación', 'Área de Formación'));
  document.getElementById('btnNuevoPostgrado').addEventListener('click', () =>
    abrirModalAcademico('postgrado', null, 'Nuevo Postgrado', 'Nombre del Postgrado'));
  document.getElementById('btnNuevoTipoSangre').addEventListener('click', () =>
    abrirModalAcademico('sangre', null, 'Nuevo Tipo de Sangre', 'Tipo de Sangre'));

  document.getElementById('btnGuardarAcademicoSalud').addEventListener('click', async () => {
    if (guardandoAcademico || !contextoModalAcademico) return;
    const valor = document.getElementById('txtValorAcademicoSalud').value.trim();
    const nivel = document.getElementById('selNivelPostgrado').value;
    const { tipo, id } = contextoModalAcademico;

    if (!valor) return mensajeAdvertencia('Complete el campo requerido');
    if (tipo === 'postgrado' && !nivel) return mensajeAdvertencia('Seleccione el nivel del postgrado');

    guardandoAcademico = true;
    let res;

    if (tipo === 'formacion') res = await guardarAreaFormacion(id, valor);
    if (tipo === 'postgrado') res = await guardarPostgrado(id, valor, nivel);
    if (tipo === 'sangre') res = await guardarTipoSangre(id, valor);

    guardandoAcademico = false;
    if (res?.error) return mensajeError(obtenerMensajeErrorSupabase(res.error, 'Este registro ya existe.'));

    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalAcademicoSalud')).hide();
    mensajeExito(id ? 'Registro actualizado' : 'Registro guardado');

    if (tipo === 'formacion') cargarAreasFormacion();
    if (tipo === 'postgrado') cargarPostgrados();
    if (tipo === 'sangre') cargarTiposSangre();
  });

  // Buscadores en tiempo real
  document.getElementById('txtBuscarAreaFormacion').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    renderizarAreasFormacion(areasFormacionOriginales.filter(x => x.area_formacion.toLowerCase().includes(q)));
  });
  document.getElementById('txtBuscarPostgrado').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    renderizarPostgrados(postgradosOriginales.filter(x =>
      x.nombre_postgrado.toLowerCase().includes(q) || (x.nivel || '').toLowerCase().includes(q)
    ));
  });
  document.getElementById('txtBuscarTipoSangre').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    renderizarTiposSangre(tiposSangreOriginales.filter(x => x.tipo_sangre.toLowerCase().includes(q)));
  });
}

async function inicializarCatAcademicoSalud() {
  configurarEventosAcademicoSalud();
  await cargarAreasFormacion();
  await cargarPostgrados();
  await cargarTiposSangre();
}
