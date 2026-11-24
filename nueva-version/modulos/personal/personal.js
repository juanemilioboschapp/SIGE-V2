let personalOriginal = [];
let todosSectoresCache = [];
let postgradosCatalogoCache = [];
let postgradosEmpleadoActual = [];

let personalEditandoId = null;
let guardandoPersonal = false;

// ==========================================
// 1. CARGA DE CATÁLOGOS EN COMBOS
// ==========================================
async function cargarCatalogosPersonal() {
  const [
    provincias, sectores, tiposSangre,
    areasFormacion, postgrados,
    areasTrabajo, departamentos, condiciones, funciones
  ] = await Promise.all([
    obtenerProvincias(), obtenerSectores(), obtenerTiposSangre(),
    obtenerAreasFormacion(), obtenerPostgrados(),
    obtenerAreasTrabajo(), obtenerDepartamentos(), obtenerCondicionesLaborales(), obtenerFuncionesPersonal()
  ]);

  todosSectoresCache = sectores.filter(s => s.activo);
  postgradosCatalogoCache = postgrados.filter(p => p.activo);

  llenarSelectCatalogo('selProvinciaEmp', provincias.filter(p => p.activo), 'id_provincia', 'provincia');
  llenarSelectCatalogo('selTipoSangreEmp', tiposSangre.filter(t => t.activo), 'id_tipo_sangre', 'tipo_sangre');
  llenarSelectCatalogo('selAreaFormacionEmp', areasFormacion.filter(a => a.activo), 'id_area_formacion', 'area_formacion');
  llenarSelectCatalogo('selAreaTrabajoEmp', areasTrabajo.filter(a => a.activo), 'id_area_trabajo', 'area_trabajo');
  llenarSelectCatalogo('selDepartamentoEmp', departamentos.filter(d => d.activo), 'id_departamento', 'departamento');
  llenarSelectCatalogo('selCondicionLaboralEmp', condiciones.filter(c => c.activo), 'id_condicion_laboral', 'condicion_laboral');
  llenarSelectCatalogo('selFuncionEmp', funciones.filter(f => f.activo), 'id_funcion', 'funcion');

  // Filtro de departamentos en pestaña Listado
  llenarSelectCatalogo('selFiltroDeptoPersonal', departamentos.filter(d => d.activo), 'id_departamento', 'departamento', 'Todos los departamentos...');

  // Combo de postgrados (mostrando nivel)
  const selPg = document.getElementById('selPostgradoAgregar');
  selPg.innerHTML = '<option value="">Seleccione Postgrado...</option>' +
    postgradosCatalogoCache.map(pg => `<option value="${pg.id_postgrado}">${pg.nombre_postgrado} (${pg.nivel || 'N/A'})</option>`).join('');
}

function llenarSelectCatalogo(idSelect, lista, campoId, campoTexto, textoDefault = 'Seleccione...') {
  const select = document.getElementById(idSelect);
  select.innerHTML = `<option value="">${textoDefault}</option>` +
    lista.map(item => `<option value="${item[campoId]}">${item[campoTexto]}</option>`).join('');
}

// ==========================================
// 2. LISTADO Y FILTROS DE PERSONAL
// ==========================================
async function cargarListadoPersonal() {
  personalOriginal = await obtenerTodoElPersonal();
  filtrarYRenderizarPersonal();
}

function filtrarYRenderizarPersonal() {
  const q = document.getElementById('txtBuscarPersonal').value.toLowerCase().trim();
  const idDepto = document.getElementById('selFiltroDeptoPersonal').value;
  const estado = document.getElementById('selFiltroEstadoPersonal').value;

  const filtrados = personalOriginal.filter(emp => {
    const nombreCompleto = `${emp.primer_nombre_empleado} ${emp.segundo_nombre_empleado || ''} ${emp.primer_apellido_empleado} ${emp.segundo_apellido_empleado || ''}`.toLowerCase();
    const cedula = (emp.cedula_empleado || '').toLowerCase();
    const funcion = (emp.funciones_personal_tabla?.funcion || '').toLowerCase();

    const coincideTexto = !q || nombreCompleto.includes(q) || cedula.includes(q) || funcion.includes(q);
    const coincideDepto = !idDepto || String(emp.id_departamento) === idDepto;
    const coincideEstado =
      estado === 'todos' ||
      (estado === 'activos' && emp.personal_activo) ||
      (estado === 'inactivos' && !emp.personal_activo);

    return coincideTexto && coincideDepto && coincideEstado;
  });

  renderizarTablaPersonal(filtrados);
}

function renderizarTablaPersonal(lista) {
  const tbody = document.getElementById('tbodyPersonal');
  tbody.innerHTML = '';

  lista.forEach(emp => {
    const nombre = `${emp.primer_nombre_empleado} ${emp.segundo_nombre_empleado || ''} ${emp.primer_apellido_empleado} ${emp.segundo_apellido_empleado || ''}`.replace(/\s+/g, ' ').trim();
    const depto = emp.departamentos_tabla?.departamento || 'Sin asignar';
    const funcion = emp.funciones_personal_tabla?.funcion || 'Sin asignar';

    tbody.innerHTML += `
      <tr>
        <td>${formatearCedulaVisual(emp.cedula_empleado)}</td>
        <td>${nombre}</td>
        <td>${emp.telefono_empleado ? formatearTelefonoVisual(emp.telefono_empleado) : '-'}</td>

        <td>${depto}</td>
        <td>${funcion}</td>
        <td>
          ${emp.personal_activo
            ? '<span class="badge bg-success">Activo</span>'
            : '<span class="badge bg-danger">Inactivo</span>'}
        </td>
        <td class="btn-acciones">
          <button class="btn btn-sm btn-outline-primary btn-editar-emp" data-id="${emp.id_personal}" title="Editar ficha">
            <i class="bi bi-pencil-fill"></i>
          </button>
          <button class="btn btn-sm btn-estado-emp ${emp.personal_activo ? 'btn-danger' : 'btn-success'}"
            data-id="${emp.id_personal}" data-activo="${emp.personal_activo}"
            title="${emp.personal_activo ? 'Inactivar empleado' : 'Activar empleado'}">
            <i class="bi bi-power"></i>
          </button>
        </td>
      </tr>`;
  });

  document.querySelectorAll('.btn-editar-emp').forEach(btn => {
    btn.addEventListener('click', () => cargarEmpleadoEnFormulario(Number(btn.dataset.id)));
  });

  document.querySelectorAll('.btn-estado-emp').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const nuevoEstado = btn.dataset.activo !== 'true';
      if (!(await confirmarAccion('Confirmar acción', `¿Desea ${nuevoEstado ? 'activar' : 'inactivar'} este empleado?`))) return;

      const { error } = await cambiarEstadoPersonal(id, nuevoEstado);
      if (error) return mensajeError(obtenerMensajeErrorSupabase(error));
      mensajeExito(`Empleado ${nuevoEstado ? 'activado' : 'inactivado'} correctamente`);
      cargarListadoPersonal();
    });
  });
}

// ==========================================
// 3. CASCADA DIRECCIÓN Y POSTGRADOS DINÁMICOS
// ==========================================
async function cargarMunicipiosEmpleado(idProvincia, idMunSeleccionar = null) {
  const selMun = document.getElementById('selMunicipioEmp');
  const selSec = document.getElementById('selSectorEmp');
  selMun.innerHTML = '<option value="">Seleccione...</option>';
  selMun.disabled = true;
  selSec.innerHTML = '<option value="">Seleccione...</option>';
  selSec.disabled = true;

  if (!idProvincia) return;

  const municipios = await obtenerMunicipios(idProvincia);
  selMun.innerHTML += municipios.map(m => `<option value="${m.id_municipio}">${m.municipio}</option>`).join('');
  selMun.disabled = false;
  if (idMunSeleccionar) selMun.value = idMunSeleccionar;
}

function cargarSectoresEmpleado(idMunicipio, idSecSeleccionar = null) {
  const selSec = document.getElementById('selSectorEmp');
  selSec.innerHTML = '<option value="">Seleccione...</option>';
  selSec.disabled = true;

  if (!idMunicipio) return;

  const filtrados = todosSectoresCache.filter(s => String(s.id_municipio) === String(idMunicipio));
  selSec.innerHTML += filtrados.map(s => `<option value="${s.id_sector}">${s.sector}</option>`).join('');
  selSec.disabled = false;
  if (idSecSeleccionar) selSec.value = idSecSeleccionar;
}

function renderizarPostgradosEmpleado() {
  const tbody = document.getElementById('tbodyPostgradosEmp');
  tbody.innerHTML = '';

  postgradosEmpleadoActual.forEach((pg, index) => {
    tbody.innerHTML += `
      <tr>
        <td>${pg.nombre_postgrado}</td>
        <td>${pg.nivel || '-'}</td>
        <td>${pg.institucion || '-'}</td>
        <td>${pg.anio_graduacion || '-'}</td>
        <td class="text-center">
          <button type="button" class="btn btn-sm btn-outline-danger btn-quitar-pg" data-index="${index}" title="Quitar">
            <i class="bi bi-trash-fill"></i>
          </button>
        </td>
      </tr>`;
  });

  document.querySelectorAll('.btn-quitar-pg').forEach(btn => {
    btn.addEventListener('click', () => {
      postgradosEmpleadoActual.splice(Number(btn.dataset.index), 1);
      renderizarPostgradosEmpleado();
    });
  });
}

// ==========================================
// 4. CARGAR EN EDICIÓN Y LIMPIAR FORMULARIO
// ==========================================
async function cargarEmpleadoEnFormulario(idPersonal) {
  const emp = personalOriginal.find(p => p.id_personal === idPersonal);
  if (!emp) return;

  personalEditandoId = emp.id_personal;
  document.getElementById('tituloModuloPersonal').textContent = `Editando: ${emp.primer_nombre_empleado} ${emp.primer_apellido_empleado}`;

  document.getElementById('txtPrimerNombreEmp').value = emp.primer_nombre_empleado || '';
  document.getElementById('txtSegundoNombreEmp').value = emp.segundo_nombre_empleado || '';
  document.getElementById('txtPrimerApellidoEmp').value = emp.primer_apellido_empleado || '';
  document.getElementById('txtSegundoApellidoEmp').value = emp.segundo_apellido_empleado || '';
  document.getElementById('txtCedulaEmp').value = formatearCedulaVisual(emp.cedula_empleado);
  document.getElementById('selSexoEmp').value = emp.sexo || '';
  document.getElementById('txtFechaNacEmp').value = convertirISOaDMY(emp.fecha_nacimiento);
  document.getElementById('txtTelefonoEmp').value = formatearTelefonoVisual(emp.telefono_empleado);
  document.getElementById('txtCorreoPersonalEmp').value = emp.correo_personal || '';
  document.getElementById('txtCorreoInstitucionalEmp').value = emp.correo_institucional || '';

  document.getElementById('selTipoSangreEmp').value = emp.id_tipo_sangre || '';
  document.getElementById('selPuedeDonarEmp').value = String(Boolean(emp.puede_donar_sangre));
  document.getElementById('txtCausaNoDonarEmp').value = emp.causa_impide_donar || '';
  document.getElementById('txtAlergiaEmp').value = emp.alergia || '';

  document.getElementById('selProvinciaEmp').value = emp.id_provincia || '';
  await cargarMunicipiosEmpleado(emp.id_provincia, emp.id_municipio);
  cargarSectoresEmpleado(emp.id_municipio, emp.id_sector);
  document.getElementById('txtCalleEmp').value = emp.calle_empleado || '';
  document.getElementById('txtCasaAptoEmp').value = emp.casa_apto_empleado || '';

  document.getElementById('selAreaFormacionEmp').value = emp.id_area_formacion || '';
  document.getElementById('selAreaTrabajoEmp').value = emp.id_area_trabajo || '';
  document.getElementById('selDepartamentoEmp').value = emp.id_departamento || '';
  document.getElementById('selCondicionLaboralEmp').value = emp.id_condicion_laboral || '';
  document.getElementById('selFuncionEmp').value = emp.id_funcion || '';
  document.getElementById('txtCentroNombramientoEmp').value = emp.centro_nombramiento || '';
  document.getElementById('txtObservacionEmp').value = emp.observacion || '';

  postgradosEmpleadoActual = (emp.personal_postgrados_tabla || []).map(pg => ({
    id_postgrado: pg.id_postgrado,
    nombre_postgrado: pg.postgrados_tabla?.nombre_postgrado || '',
    nivel: pg.postgrados_tabla?.nivel || '',
    institucion: pg.institucion || '',
    anio_graduacion: pg.anio_graduacion || ''
  }));
  renderizarPostgradosEmpleado();

  bootstrap.Tab.getOrCreateInstance(document.getElementById('tab-datos-btn')).show();
}

function limpiarFormularioPersonal() {
  personalEditandoId = null;
  document.getElementById('tituloModuloPersonal').textContent = 'Gestión de Personal';

  ['txtPrimerNombreEmp', 'txtSegundoNombreEmp', 'txtPrimerApellidoEmp', 'txtSegundoApellidoEmp',
   'txtCedulaEmp', 'txtFechaNacEmp', 'txtTelefonoEmp', 'txtCorreoPersonalEmp', 'txtCorreoInstitucionalEmp',
   'txtCausaNoDonarEmp', 'txtAlergiaEmp', 'txtCalleEmp', 'txtCasaAptoEmp', 'txtCentroNombramientoEmp',
   'txtObservacionEmp', 'txtInstitucionPostgrado', 'txtAnioPostgrado'].forEach(id => {
    document.getElementById(id).value = '';
  });

  ['selSexoEmp', 'selTipoSangreEmp', 'selProvinciaEmp', 'selAreaFormacionEmp',
   'selAreaTrabajoEmp', 'selDepartamentoEmp', 'selCondicionLaboralEmp', 'selFuncionEmp', 'selPostgradoAgregar'].forEach(id => {
    document.getElementById(id).value = '';
  });

  document.getElementById('selPuedeDonarEmp').value = 'false';
  document.getElementById('selMunicipioEmp').innerHTML = '<option value="">Seleccione...</option>';
  document.getElementById('selMunicipioEmp').disabled = true;
  document.getElementById('selSectorEmp').innerHTML = '<option value="">Seleccione...</option>';
  document.getElementById('selSectorEmp').disabled = true;

  postgradosEmpleadoActual = [];
  renderizarPostgradosEmpleado();
}

// ==========================================
// 5. EVENTOS, MÁSCARAS Y GUARDADO DE FICHA
// ==========================================
function configurarEventosPersonal() {
  // Navegación entre pestañas (Anterior / Siguiente)
  document.querySelectorAll('.btn-siguiente-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      bootstrap.Tab.getOrCreateInstance(document.getElementById(btn.dataset.siguiente)).show();
    });
  });

  document.querySelectorAll('.btn-anterior-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      bootstrap.Tab.getOrCreateInstance(document.getElementById(btn.dataset.anterior)).show();
    });
  });

  // Botones Nuevo y Cancelar
  document.getElementById('btnNuevoEmpleado').addEventListener('click', () => {
    limpiarFormularioPersonal();
    bootstrap.Tab.getOrCreateInstance(document.getElementById('tab-datos-btn')).show();
  });

  document.getElementById('btnCancelarEdicionEmp').addEventListener('click', () => {
    limpiarFormularioPersonal();
    bootstrap.Tab.getOrCreateInstance(document.getElementById('tab-listado-btn')).show();
  });

  // Filtros en pestaña Listado
  document.getElementById('txtBuscarPersonal').addEventListener('input', filtrarYRenderizarPersonal);
  document.getElementById('selFiltroDeptoPersonal').addEventListener('change', filtrarYRenderizarPersonal);
  document.getElementById('selFiltroEstadoPersonal').addEventListener('change', filtrarYRenderizarPersonal);

  // Cascada Provincia -> Municipio -> Sector
  document.getElementById('selProvinciaEmp').addEventListener('change', e => {
    cargarMunicipiosEmpleado(e.target.value);
  });

  document.getElementById('selMunicipioEmp').addEventListener('change', e => {
    cargarSectoresEmpleado(e.target.value);
  });

  // Máscara automática de Cédula (000-0000000-0) y Fecha (dd/mm/yyyy)
  activarMascaraCedula('.mascara-cedula');
  activarMascaraTelefono('.mascara-telefono');
  activarMascaraFechaDMY('.fecha-dmy');


  // Agregar Postgrado a la lista temporal
  document.getElementById('btnAgregarPostgradoEmp').addEventListener('click', () => {
    const idPg = Number(document.getElementById('selPostgradoAgregar').value);
    const institucion = document.getElementById('txtInstitucionPostgrado').value.trim();
    const anio = document.getElementById('txtAnioPostgrado').value.trim();

    if (!idPg) return mensajeAdvertencia('Seleccione un postgrado de la lista');
    if (postgradosEmpleadoActual.some(p => p.id_postgrado === idPg)) {
      return mensajeAdvertencia('Este postgrado ya fue agregado a la ficha');
    }

    const catPg = postgradosCatalogoCache.find(p => p.id_postgrado === idPg);
    postgradosEmpleadoActual.push({
      id_postgrado: idPg,
      nombre_postgrado: catPg?.nombre_postgrado || '',
      nivel: catPg?.nivel || '',
      institucion,
      anio_graduacion: anio ? Number(anio) : null
    });

    document.getElementById('selPostgradoAgregar').value = '';
    document.getElementById('txtInstitucionPostgrado').value = '';
    document.getElementById('txtAnioPostgrado').value = '';
    renderizarPostgradosEmpleado();
  });

  // Guardar Ficha Completa
    // Guardar Ficha Completa
  document.getElementById('btnGuardarPersonal').addEventListener('click', async () => {
    if (guardandoPersonal) return;

    const primerNombre = document.getElementById('txtPrimerNombreEmp').value.trim();
    const primerApellido = document.getElementById('txtPrimerApellidoEmp').value.trim();
    const cedula = limpiarSoloDigitos(document.getElementById('txtCedulaEmp').value);
    const sexo = document.getElementById('selSexoEmp').value;
    const fechaNacTexto = document.getElementById('txtFechaNacEmp').value.trim();

    if (!primerNombre || !primerApellido || !cedula || !sexo) {
      return mensajeAdvertencia('Complete los campos obligatorios (*) en la pestaña Datos Personales');
    }

    if (cedula.length !== 11) {
      return mensajeAdvertencia('La cédula debe tener exactamente 11 dígitos');
    }

    let fechaNacISO = null;
    if (fechaNacTexto) {
      fechaNacISO = convertirDMYaISO(fechaNacTexto);
      if (!fechaNacISO) return mensajeAdvertencia('La fecha de nacimiento no es válida (use dd/mm/yyyy)');
    }

    const datosPersonal = {
      primer_nombre_empleado: primerNombre,
      segundo_nombre_empleado: document.getElementById('txtSegundoNombreEmp').value.trim() || null,
      primer_apellido_empleado: primerApellido,
      segundo_apellido_empleado: document.getElementById('txtSegundoApellidoEmp').value.trim() || null,
      cedula_empleado: cedula,
      sexo: sexo,
      fecha_nacimiento: fechaNacISO,
      telefono_empleado: limpiarSoloDigitos(document.getElementById('txtTelefonoEmp').value) || null,
      correo_personal: document.getElementById('txtCorreoPersonalEmp').value.trim() || null,
      correo_institucional: document.getElementById('txtCorreoInstitucionalEmp').value.trim() || null,
      id_tipo_sangre: document.getElementById('selTipoSangreEmp').value || null,
      puede_donar_sangre: document.getElementById('selPuedeDonarEmp').value === 'true',
      causa_impide_donar: document.getElementById('txtCausaNoDonarEmp').value.trim() || null,
      alergia: document.getElementById('txtAlergiaEmp').value.trim() || null,
      id_provincia: document.getElementById('selProvinciaEmp').value || null,
      id_municipio: document.getElementById('selMunicipioEmp').value || null,
      id_sector: document.getElementById('selSectorEmp').value || null,
      calle_empleado: document.getElementById('txtCalleEmp').value.trim() || null,
      casa_apto_empleado: document.getElementById('txtCasaAptoEmp').value.trim() || null,
      id_area_formacion: document.getElementById('selAreaFormacionEmp').value || null,
      id_area_trabajo: document.getElementById('selAreaTrabajoEmp').value || null,
      id_departamento: document.getElementById('selDepartamentoEmp').value || null,
      id_condicion_laboral: document.getElementById('selCondicionLaboralEmp').value || null,
      id_funcion: document.getElementById('selFuncionEmp').value || null,
      centro_nombramiento: document.getElementById('txtCentroNombramientoEmp').value.trim() || null,
      observacion: document.getElementById('txtObservacionEmp').value.trim() || null
    };

    if (!personalEditandoId) datosPersonal.personal_activo = true;

    guardandoPersonal = true;
    const { error } = await guardarFichaPersonal(personalEditandoId, datosPersonal, postgradosEmpleadoActual);
    guardandoPersonal = false;

    if (error) {
      return mensajeError(obtenerMensajeErrorSupabase(error, 'Ya existe un empleado registrado con esta cédula.'));
    }

    mensajeExito(personalEditandoId ? 'Ficha de personal actualizada' : 'Empleado registrado correctamente');
    limpiarFormularioPersonal();
    await cargarListadoPersonal();
    bootstrap.Tab.getOrCreateInstance(document.getElementById('tab-listado-btn')).show();
  });

}

// ==========================================
// 6. INICIALIZACIÓN DEL MÓDULO
// ==========================================
async function inicializarPersonal() {
  configurarEventosPersonal();
  await cargarCatalogosPersonal();
  await cargarListadoPersonal();
}
