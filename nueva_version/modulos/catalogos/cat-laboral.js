let areasTrabajoOriginales = [];
let departamentosOriginales = [];
let condicionesOriginales = [];
let funcionesOriginales = [];

// Control del modal reutilizable: { tipo, id, titulo, label, placeholder }
let contextoModalLaboral = null;
let guardandoLaboral = false;

// ==========================================
// 1. ÁREAS DE TRABAJO
// ==========================================
async function cargarAreasTrabajo() {
  areasTrabajoOriginales = await obtenerAreasTrabajo();
  renderizarAreasTrabajo(areasTrabajoOriginales);
}

function renderizarAreasTrabajo(lista) {
  const tbody = document.getElementById('tbodyAreasTrabajo');
  tbody.innerHTML = '';

  lista.forEach(item => {
    tbody.innerHTML += `
      <tr>
        <td>${item.area_trabajo}</td>
        <td>
          ${item.activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-danger">Inactivo</span>'}
        </td>
        <td class="btn-acciones">
          <button class="btn btn-sm btn-outline-primary btn-editar-area" data-id="${item.id_area_trabajo}" title="Editar área">
            <i class="bi bi-pencil-fill"></i>
          </button>
          <button class="btn btn-sm btn-estado-area ${item.activo ? 'btn-danger' : 'btn-success'}"
            data-id="${item.id_area_trabajo}" data-activo="${item.activo}"
            title="${item.activo ? 'Inactivar área' : 'Activar área'}">
            <i class="bi bi-power"></i>
          </button>
        </td>
      </tr>`;
  });

  document.querySelectorAll('.btn-editar-area').forEach(btn => {
    btn.addEventListener('click', () => {
      const reg = areasTrabajoOriginales.find(x => x.id_area_trabajo === Number(btn.dataset.id));
      abrirModalLaboral('area', reg.id_area_trabajo, 'Editar Área de Trabajo', 'Área de Trabajo', reg.area_trabajo);
    });
  });

  document.querySelectorAll('.btn-estado-area').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const nuevoEstado = btn.dataset.activo !== 'true';
      if (!(await confirmarAccion('Confirmar acción', `¿Desea ${nuevoEstado ? 'activar' : 'inactivar'} esta área de trabajo?`))) return;

      const { error } = await cambiarEstadoAreaTrabajo(id, nuevoEstado);
      if (error) return mensajeError(obtenerMensajeErrorSupabase(error));
      mensajeExito(`Área ${nuevoEstado ? 'activada' : 'inactivada'} correctamente`);
      cargarAreasTrabajo();
    });
  });
}

// ==========================================
// 2. DEPARTAMENTOS
// ==========================================
async function cargarDepartamentos() {
  departamentosOriginales = await obtenerDepartamentos();
  renderizarDepartamentos(departamentosOriginales);
}

function renderizarDepartamentos(lista) {
  const tbody = document.getElementById('tbodyDepartamentos');
  tbody.innerHTML = '';

  lista.forEach(item => {
    tbody.innerHTML += `
      <tr>
        <td>${item.departamento}</td>
        <td>
          ${item.activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-danger">Inactivo</span>'}
        </td>
        <td class="btn-acciones">
          <button class="btn btn-sm btn-outline-primary btn-editar-depto" data-id="${item.id_departamento}" title="Editar departamento">
            <i class="bi bi-pencil-fill"></i>
          </button>
          <button class="btn btn-sm btn-estado-depto ${item.activo ? 'btn-danger' : 'btn-success'}"
            data-id="${item.id_departamento}" data-activo="${item.activo}"
            title="${item.activo ? 'Inactivar departamento' : 'Activar departamento'}">
            <i class="bi bi-power"></i>
          </button>
        </td>
      </tr>`;
  });

  document.querySelectorAll('.btn-editar-depto').forEach(btn => {
    btn.addEventListener('click', () => {
      const reg = departamentosOriginales.find(x => x.id_departamento === Number(btn.dataset.id));
      abrirModalLaboral('depto', reg.id_departamento, 'Editar Departamento', 'Departamento', reg.departamento);
    });
  });

  document.querySelectorAll('.btn-estado-depto').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const nuevoEstado = btn.dataset.activo !== 'true';
      if (!(await confirmarAccion('Confirmar acción', `¿Desea ${nuevoEstado ? 'activar' : 'inactivar'} este departamento?`))) return;

      const { error } = await cambiarEstadoDepartamento(id, nuevoEstado);
      if (error) return mensajeError(obtenerMensajeErrorSupabase(error));
      mensajeExito(`Departamento ${nuevoEstado ? 'activado' : 'inactivado'} correctamente`);
      cargarDepartamentos();
    });
  });
}

// ==========================================
// 3. CONDICIONES LABORALES
// ==========================================
async function cargarCondicionesLaborales() {
  condicionesOriginales = await obtenerCondicionesLaborales();
  renderizarCondicionesLaborales(condicionesOriginales);
}

function renderizarCondicionesLaborales(lista) {
  const tbody = document.getElementById('tbodyCondiciones');
  tbody.innerHTML = '';

  lista.forEach(item => {
    tbody.innerHTML += `
      <tr>
        <td>${item.condicion_laboral}</td>
        <td>
          ${item.activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-danger">Inactivo</span>'}
        </td>
        <td class="btn-acciones">
          <button class="btn btn-sm btn-outline-primary btn-editar-cond" data-id="${item.id_condicion_laboral}" title="Editar condición">
            <i class="bi bi-pencil-fill"></i>
          </button>
          <button class="btn btn-sm btn-estado-cond ${item.activo ? 'btn-danger' : 'btn-success'}"
            data-id="${item.id_condicion_laboral}" data-activo="${item.activo}"
            title="${item.activo ? 'Inactivar condición' : 'Activar condición'}">
            <i class="bi bi-power"></i>
          </button>
        </td>
      </tr>`;
  });

  document.querySelectorAll('.btn-editar-cond').forEach(btn => {
    btn.addEventListener('click', () => {
      const reg = condicionesOriginales.find(x => x.id_condicion_laboral === Number(btn.dataset.id));
      abrirModalLaboral('cond', reg.id_condicion_laboral, 'Editar Condición Laboral', 'Condición Laboral', reg.condicion_laboral);
    });
  });

  document.querySelectorAll('.btn-estado-cond').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const nuevoEstado = btn.dataset.activo !== 'true';
      if (!(await confirmarAccion('Confirmar acción', `¿Desea ${nuevoEstado ? 'activar' : 'inactivar'} esta condición laboral?`))) return;

      const { error } = await cambiarEstadoCondicionLaboral(id, nuevoEstado);
      if (error) return mensajeError(obtenerMensajeErrorSupabase(error));
      mensajeExito(`Condición ${nuevoEstado ? 'activada' : 'inactivada'} correctamente`);
      cargarCondicionesLaborales();
    });
  });
}

// ==========================================
// 4. FUNCIONES / CARGOS
// ==========================================
async function cargarFuncionesPersonal() {
  funcionesOriginales = await obtenerFuncionesPersonal();
  renderizarFuncionesPersonal(funcionesOriginales);
}

function renderizarFuncionesPersonal(lista) {
  const tbody = document.getElementById('tbodyFunciones');
  tbody.innerHTML = '';

  lista.forEach(item => {
    tbody.innerHTML += `
      <tr>
        <td>${item.funcion}</td>
        <td>
          ${item.activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-danger">Inactivo</span>'}
        </td>
        <td class="btn-acciones">
          <button class="btn btn-sm btn-outline-primary btn-editar-func" data-id="${item.id_funcion}" title="Editar función">
            <i class="bi bi-pencil-fill"></i>
          </button>
          <button class="btn btn-sm btn-estado-func ${item.activo ? 'btn-danger' : 'btn-success'}"
            data-id="${item.id_funcion}" data-activo="${item.activo}"
            title="${item.activo ? 'Inactivar función' : 'Activar función'}">
            <i class="bi bi-power"></i>
          </button>
        </td>
      </tr>`;
  });

  document.querySelectorAll('.btn-editar-func').forEach(btn => {
    btn.addEventListener('click', () => {
      const reg = funcionesOriginales.find(x => x.id_funcion === Number(btn.dataset.id));
      abrirModalLaboral('func', reg.id_funcion, 'Editar Función / Cargo', 'Función / Cargo', reg.funcion);
    });
  });

  document.querySelectorAll('.btn-estado-func').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const nuevoEstado = btn.dataset.activo !== 'true';
      if (!(await confirmarAccion('Confirmar acción', `¿Desea ${nuevoEstado ? 'activar' : 'inactivar'} esta función?`))) return;

      const { error } = await cambiarEstadoFuncionPersonal(id, nuevoEstado);
      if (error) return mensajeError(obtenerMensajeErrorSupabase(error));
      mensajeExito(`Función ${nuevoEstado ? 'activada' : 'inactivada'} correctamente`);
      cargarFuncionesPersonal();
    });
  });
}

// ==========================================
// 5. MODAL REUTILIZABLE, BUSCADORES E INICIO
// ==========================================
function abrirModalLaboral(tipo, id, titulo, label, valor = '') {
  contextoModalLaboral = { tipo, id };
  document.getElementById('tituloModalLaboral').textContent = titulo;
  document.getElementById('lblCampoLaboral').textContent = label;
  document.getElementById('txtValorLaboral').value = valor;
  bootstrap.Modal.getOrCreateInstance(document.getElementById('modalLaboral')).show();
}

function configurarEventosLaboral() {
  document.getElementById('btnNuevaAreaTrabajo').addEventListener('click', () =>
    abrirModalLaboral('area', null, 'Nueva Área de Trabajo', 'Área de Trabajo'));
  document.getElementById('btnNuevoDepartamento').addEventListener('click', () =>
    abrirModalLaboral('depto', null, 'Nuevo Departamento', 'Departamento'));
  document.getElementById('btnNuevaCondicion').addEventListener('click', () =>
    abrirModalLaboral('cond', null, 'Nueva Condición Laboral', 'Condición Laboral'));
  document.getElementById('btnNuevaFuncion').addEventListener('click', () =>
    abrirModalLaboral('func', null, 'Nueva Función / Cargo', 'Función / Cargo'));

  document.getElementById('btnGuardarLaboral').addEventListener('click', async () => {
    if (guardandoLaboral || !contextoModalLaboral) return;
    const valor = document.getElementById('txtValorLaboral').value.trim();
    if (!valor) return mensajeAdvertencia('Complete el campo requerido');

    guardandoLaboral = true;
    const { tipo, id } = contextoModalLaboral;
    let res;

    if (tipo === 'area') res = await guardarAreaTrabajo(id, valor);
    if (tipo === 'depto') res = await guardarDepartamento(id, valor);
    if (tipo === 'cond') res = await guardarCondicionLaboral(id, valor);
    if (tipo === 'func') res = await guardarFuncionPersonal(id, valor);

    guardandoLaboral = false;
    if (res?.error) return mensajeError(obtenerMensajeErrorSupabase(res.error, 'Este registro ya existe.'));

    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalLaboral')).hide();
    mensajeExito(id ? 'Registro actualizado' : 'Registro guardado');

    if (tipo === 'area') cargarAreasTrabajo();
    if (tipo === 'depto') cargarDepartamentos();
    if (tipo === 'cond') cargarCondicionesLaborales();
    if (tipo === 'func') cargarFuncionesPersonal();
  });

  // Buscadores en tiempo real
  document.getElementById('txtBuscarAreaTrabajo').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    renderizarAreasTrabajo(areasTrabajoOriginales.filter(x => x.area_trabajo.toLowerCase().includes(q)));
  });
  document.getElementById('txtBuscarDepartamento').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    renderizarDepartamentos(departamentosOriginales.filter(x => x.departamento.toLowerCase().includes(q)));
  });
  document.getElementById('txtBuscarCondicion').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    renderizarCondicionesLaborales(condicionesOriginales.filter(x => x.condicion_laboral.toLowerCase().includes(q)));
  });
  document.getElementById('txtBuscarFuncion').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    renderizarFuncionesPersonal(funcionesOriginales.filter(x => x.funcion.toLowerCase().includes(q)));
  });
}

async function inicializarCatLaboral() {
  configurarEventosLaboral();
  await cargarAreasTrabajo();
  await cargarDepartamentos();
  await cargarCondicionesLaborales();
  await cargarFuncionesPersonal();
}
