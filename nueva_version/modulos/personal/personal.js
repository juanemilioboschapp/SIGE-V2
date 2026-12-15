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

  // Inicializar combos vacíos en cascada
  activarBuscadorSelect('#selMunicipioEmp', 'Seleccione...');
  habilitarSelectBuscable('#selMunicipioEmp', false);
  activarBuscadorSelect('#selSectorEmp', 'Seleccione...');
  habilitarSelectBuscable('#selSectorEmp', false);

  // Filtro de departamentos en pestaña Listado
  llenarSelectCatalogo('selFiltroDeptoPersonal', departamentos.filter(d => d.activo), 'id_departamento', 'departamento', 'Todos los departamentos...');

  // Combo de postgrados (mostrando nivel)
  const selPg = document.getElementById('selPostgradoAgregar');
  selPg.innerHTML = '<option value="">Seleccione Postgrado...</option>' +
    postgradosCatalogoCache.map(pg => `<option value="${pg.id_postgrado}">${pg.nombre_postgrado} (${pg.nivel || 'N/A'})</option>`).join('');
  activarBuscadorSelect('#selPostgradoAgregar', 'Escriba para buscar postgrado...');
}

function llenarSelectCatalogo(idSelect, lista, campoId, campoTexto, textoDefault = 'Seleccione...') {
  const select = document.getElementById(idSelect);
  select.innerHTML = `<option value="">${textoDefault}</option>` +
    lista.map(item => `<option value="${item[campoId]}">${item[campoTexto]}</option>`).join('');
  activarBuscadorSelect(select, textoDefault);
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
  activarBuscadorSelect(selMun, 'Seleccione...');

  selSec.innerHTML = '<option value="">Seleccione...</option>';
  selSec.disabled = true;
  activarBuscadorSelect(selSec, 'Seleccione...');

  if (!idProvincia) return;

  const municipios = await obtenerMunicipios(idProvincia);
  selMun.innerHTML += municipios.map(m => `<option value="${m.id_municipio}">${m.municipio}</option>`).join('');
  selMun.disabled = false;
  activarBuscadorSelect(selMun, 'Escriba para buscar municipio...');
  if (idMunSeleccionar) setValorSelect(selMun, idMunSeleccionar);
}

function cargarSectoresEmpleado(idMunicipio, idSecSeleccionar = null) {
  const selSec = document.getElementById('selSectorEmp');
  selSec.innerHTML = '<option value="">Seleccione...</option>';
  selSec.disabled = true;
  activarBuscadorSelect(selSec, 'Seleccione...');

  if (!idMunicipio) return;

  const filtrados = todosSectoresCache.filter(s => String(s.id_municipio) === String(idMunicipio));
  selSec.innerHTML += filtrados.map(s => `<option value="${s.id_sector}">${s.sector}</option>`).join('');
  selSec.disabled = false;
  activarBuscadorSelect(selSec, 'Escriba para buscar sector...');
  if (idSecSeleccionar) setValorSelect(selSec, idSecSeleccionar);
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
        <td>${pg.ciudad_postgrado || '-'}</td>
        <td>${pg.fecha_inicio_postgrado ? convertirISOaDMY(pg.fecha_inicio_postgrado) : '-'}</td>
        <td>${pg.fecha_fin_postgrado ? convertirISOaDMY(pg.fecha_fin_postgrado) : '-'}</td>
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
  document.getElementById('txtTelefonoEmergenciaEmp').value = formatearTelefonoVisual(emp.telefono_emergencia);
  document.getElementById('txtCorreoPersonalEmp').value = emp.correo_personal || '';
  document.getElementById('txtCorreoInstitucionalEmp').value = emp.correo_institucional || '';

  setValorSelect('#selTipoSangreEmp', emp.id_tipo_sangre);
  document.getElementById('selPuedeDonarEmp').value = String(Boolean(emp.puede_donar_sangre));
  document.getElementById('txtCausaNoDonarEmp').value = emp.causa_impide_donar || '';
  document.getElementById('txtAlergiaEmp').value = emp.alergia || '';

  setValorSelect('#selProvinciaEmp', emp.id_provincia);
  await cargarMunicipiosEmpleado(emp.id_provincia, emp.id_municipio);
  cargarSectoresEmpleado(emp.id_municipio, emp.id_sector);
  document.getElementById('txtCalleEmp').value = emp.calle_empleado || '';
  document.getElementById('txtCasaAptoEmp').value = emp.casa_apto_empleado || '';

  setValorSelect('#selAreaFormacionEmp', emp.id_area_formacion);
  document.getElementById('txtCiudadFormacionEmp').value = emp.ciudad_formacion || '';
  document.getElementById('txtFechaInicioFormacionEmp').value = convertirISOaDMY(emp.fecha_inicio_formacion);
  document.getElementById('txtFechaFinFormacionEmp').value = convertirISOaDMY(emp.fecha_fin_formacion);

  setValorSelect('#selAreaTrabajoEmp', emp.id_area_trabajo);
  setValorSelect('#selDepartamentoEmp', emp.id_departamento);
  setValorSelect('#selCondicionLaboralEmp', emp.id_condicion_laboral);
  setValorSelect('#selFuncionEmp', emp.id_funcion);
  
  document.getElementById('hidIdCentroNombramientoEmp').value = emp.id_centro || '';
  document.getElementById('txtCentroNombramientoEmp').value = emp.centros_educativos
  ? `${emp.centros_educativos.nombre} (${emp.centros_educativos.codigo_sigerd})`
  : '';

  document.getElementById('txtFechaIngresoMinisterioEmp').value = convertirISOaDMY(emp.fecha_ingreso_ministerio);
  document.getElementById('txtObservacionEmp').value = emp.observacion || '';

  postgradosEmpleadoActual = (emp.personal_postgrados_tabla || []).map(pg => ({
    id_postgrado: pg.id_postgrado,
    nombre_postgrado: pg.postgrados_tabla?.nombre_postgrado || '',
    nivel: pg.postgrados_tabla?.nivel || '',
    institucion: pg.institucion || '',
    ciudad_postgrado: pg.ciudad_postgrado || '',
    fecha_inicio_postgrado: pg.fecha_inicio_postgrado || null,
    fecha_fin_postgrado: pg.fecha_fin_postgrado || null,
    anio_graduacion: pg.anio_graduacion || ''
  }));
  renderizarPostgradosEmpleado();

  bootstrap.Tab.getOrCreateInstance(document.getElementById('tab-datos-btn')).show();
}

function limpiarFormularioPersonal() {
  personalEditandoId = null;
  document.getElementById('tituloModuloPersonal').textContent = 'Gestión de Personal';

  ['txtPrimerNombreEmp', 'txtSegundoNombreEmp', 'txtPrimerApellidoEmp', 'txtSegundoApellidoEmp',
   'txtCedulaEmp', 'txtFechaNacEmp', 'txtTelefonoEmp', 'txtTelefonoEmergenciaEmp',
   'txtCorreoPersonalEmp', 'txtCorreoInstitucionalEmp', 'txtCausaNoDonarEmp', 'txtAlergiaEmp',
   'txtCalleEmp', 'txtCasaAptoEmp', 'txtCiudadFormacionEmp', 'txtFechaInicioFormacionEmp',
   'txtFechaFinFormacionEmp', 'hidIdCentroNombramientoEmp', 'txtFechaIngresoMinisterioEmp', 'txtObservacionEmp',
   'txtInstitucionPostgrado', 'txtCiudadPostgrado', 'txtFechaInicioPostgrado',
   'txtFechaFinPostgrado'].forEach(id => {
    document.getElementById(id).value = '';
  });

  document.getElementById('selSexoEmp').value = '';
  ['#selTipoSangreEmp', '#selProvinciaEmp', '#selAreaFormacionEmp',
   '#selAreaTrabajoEmp', '#selDepartamentoEmp', '#selCondicionLaboralEmp',
   '#selFuncionEmp', '#selPostgradoAgregar'].forEach(sel => setValorSelect(sel, ''));

  document.getElementById('selPuedeDonarEmp').value = 'false';
  cargarMunicipiosEmpleado(null);

  postgradosEmpleadoActual = [];
  renderizarPostgradosEmpleado();
}

// ==========================================
// 5. EVENTOS, MÁSCARAS Y GUARDADO DE FICHA
// ==========================================
function configurarEventosPersonal() {
  document.querySelectorAll('.btn-siguiente-tab').forEach(btn => {
    btn.addEventListener('click', () => bootstrap.Tab.getOrCreateInstance(document.getElementById(btn.dataset.siguiente)).show());
  });
  document.querySelectorAll('.btn-anterior-tab').forEach(btn => {
    btn.addEventListener('click', () => bootstrap.Tab.getOrCreateInstance(document.getElementById(btn.dataset.anterior)).show());
  });

  document.getElementById('btnNuevoEmpleado').addEventListener('click', () => {
    limpiarFormularioPersonal();
    bootstrap.Tab.getOrCreateInstance(document.getElementById('tab-datos-btn')).show();
  });

  document.getElementById('btnCancelarEdicionEmp').addEventListener('click', () => {
    limpiarFormularioPersonal();
    bootstrap.Tab.getOrCreateInstance(document.getElementById('tab-listado-btn')).show();
  });

  document.getElementById('txtBuscarPersonal').addEventListener('input', filtrarYRenderizarPersonal);
  document.getElementById('selFiltroDeptoPersonal').addEventListener('change', filtrarYRenderizarPersonal);
  document.getElementById('selFiltroEstadoPersonal').addEventListener('change', filtrarYRenderizarPersonal);

  document.getElementById('selProvinciaEmp').addEventListener('change', e => cargarMunicipiosEmpleado(e.target.value));
  document.getElementById('selMunicipioEmp').addEventListener('change', e => cargarSectoresEmpleado(e.target.value));

  activarMascaraCedula('.mascara-cedula');
  activarMascaraTelefono('.mascara-telefono');
  activarMascaraFechaDMY('.fecha-dmy');

  document.getElementById('btnAgregarPostgradoEmp').addEventListener('click', () => {
    const idPg = Number(document.getElementById('selPostgradoAgregar').value);
    const institucion = document.getElementById('txtInstitucionPostgrado').value.trim();
    const ciudadPg = document.getElementById('txtCiudadPostgrado').value.trim();
    const fInicioTxt = document.getElementById('txtFechaInicioPostgrado').value.trim();
    const fFinTxt = document.getElementById('txtFechaFinPostgrado').value.trim();

    if (!idPg) return mensajeAdvertencia('Seleccione un postgrado de la lista');
    if (postgradosEmpleadoActual.some(p => p.id_postgrado === idPg)) {
      return mensajeAdvertencia('Este postgrado ya fue agregado a la ficha');
    }

    let fInicioISO = null, fFinISO = null;
    if (fInicioTxt) {
      fInicioISO = convertirDMYaISO(fInicioTxt);
      if (!fInicioISO) return mensajeAdvertencia('Fecha inicio de postgrado inválida (dd/mm/yyyy)');
    }
    if (fFinTxt) {
      fFinISO = convertirDMYaISO(fFinTxt);
      if (!fFinISO) return mensajeAdvertencia('Fecha final de postgrado inválida (dd/mm/yyyy)');
    }

    const catPg = postgradosCatalogoCache.find(p => p.id_postgrado === idPg);
    postgradosEmpleadoActual.push({
      id_postgrado: idPg,
      nombre_postgrado: catPg?.nombre_postgrado || '',
      nivel: catPg?.nivel || '',
      institucion,
      ciudad_postgrado: ciudadPg,
      fecha_inicio_postgrado: fInicioISO,
      fecha_fin_postgrado: fFinISO
    });

    setValorSelect('#selPostgradoAgregar', '');
    ['txtInstitucionPostgrado', 'txtCiudadPostgrado', 'txtFechaInicioPostgrado', 'txtFechaFinPostgrado']
      .forEach(id => document.getElementById(id).value = '');
    renderizarPostgradosEmpleado();
  });

    document.getElementById('btnGuardarPersonal').addEventListener('click', async () => {
    if (guardandoPersonal) return;

    const primerNombre = document.getElementById('txtPrimerNombreEmp').value.trim();
    const primerApellido = document.getElementById('txtPrimerApellidoEmp').value.trim();
    const cedula = limpiarSoloDigitos(document.getElementById('txtCedulaEmp').value);
    const sexo = document.getElementById('selSexoEmp').value;
    const fechaNacTexto = document.getElementById('txtFechaNacEmp').value.trim();
    const fInicioFormTxt = document.getElementById('txtFechaInicioFormacionEmp').value.trim();
    const fFinFormTxt = document.getElementById('txtFechaFinFormacionEmp').value.trim();

    const fIngresoMinTxt = document.getElementById('txtFechaIngresoMinisterioEmp').value.trim();
      let fIngresoMinISO = null;
      if (fIngresoMinTxt) {
        fIngresoMinISO = convertirDMYaISO(fIngresoMinTxt);
        if (!fIngresoMinISO) return mensajeAdvertencia('Fecha de ingreso al ministerio inválida (use dd/mm/yyyy)');
    }


    if (!primerNombre || !primerApellido || !cedula || !sexo) {
      return mensajeAdvertencia('Complete los campos obligatorios (*) en la pestaña Datos Personales');
    }
    if (cedula.length !== 11) {
      return mensajeAdvertencia('La cédula debe tener exactamente 11 dígitos');
    }

    let fechaNacISO = null, fInicioFormISO = null, fFinFormISO = null;
    if (fechaNacTexto) {
      fechaNacISO = convertirDMYaISO(fechaNacTexto);
      if (!fechaNacISO) return mensajeAdvertencia('La fecha de nacimiento no es válida (use dd/mm/yyyy)');
    }
    if (fInicioFormTxt) {
      fInicioFormISO = convertirDMYaISO(fInicioFormTxt);
      if (!fInicioFormISO) return mensajeAdvertencia('Fecha inicio de formación inválida (use dd/mm/yyyy)');
    }
    if (fFinFormTxt) {
      fFinFormISO = convertirDMYaISO(fFinFormTxt);
      if (!fFinFormISO) return mensajeAdvertencia('Fecha final de formación inválida (use dd/mm/yyyy)');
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
      telefono_emergencia: limpiarSoloDigitos(document.getElementById('txtTelefonoEmergenciaEmp').value) || null,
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
      ciudad_formacion: document.getElementById('txtCiudadFormacionEmp').value.trim() || null,
      fecha_inicio_formacion: fInicioFormISO,
      fecha_fin_formacion: fFinFormISO,
      id_area_trabajo: document.getElementById('selAreaTrabajoEmp').value || null,
      id_departamento: document.getElementById('selDepartamentoEmp').value || null,
      id_condicion_laboral: document.getElementById('selCondicionLaboralEmp').value || null,
      id_funcion: document.getElementById('selFuncionEmp').value || null,
      id_centro: document.getElementById('hidIdCentroNombramientoEmp').value || null,
      fecha_ingreso_ministerio: fIngresoMinISO,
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

    configurarBuscadorCentroNombramiento();


}

// ==========================================
// 6. INICIALIZACIÓN DEL MÓDULO
// ==========================================
function configurarBuscadorCentroNombramiento() {
  const input = document.getElementById('txtCentroNombramientoEmp');
  const hidId = document.getElementById('hidIdCentroNombramientoEmp');
  const menu = document.getElementById('menuCentrosNombramiento');
  if (!input || !hidId || !menu) return;

  let timerBusqueda = null;

  input.addEventListener('input', () => {
    clearTimeout(timerBusqueda);
    hidId.value = ''; // Limpia el ID previo si el usuario modifica el texto
    const texto = input.value.trim();

    if (texto.length < 2) {
      menu.classList.remove('show');
      menu.innerHTML = '';
      return;
    }

    timerBusqueda = setTimeout(async () => {
      const resultados = await buscarCentrosEducativosRapido(texto);
      menu.innerHTML = '';

      if (resultados.length === 0) {
        menu.innerHTML = '<span class="dropdown-item-text small text-muted py-1">Sin coincidencias</span>';
        menu.classList.add('show');
        return;
      }

      resultados.forEach(c => {
        const textoMostrar = `${c.nombre} (${c.codigo_sigerd})`;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dropdown-item small py-1 text-wrap';
        btn.textContent = textoMostrar;
        btn.addEventListener('mousedown', e => {
          e.preventDefault();
          input.value = textoMostrar;
          hidId.value = c.id_centro; // Guarda el ID real del centro educativo
          menu.classList.remove('show');
        });
        menu.appendChild(btn);
      });

      menu.classList.add('show');
    }, 250);
  });

  input.addEventListener('blur', () => {
    setTimeout(() => {
      menu.classList.remove('show');
      if (!hidId.value) input.value = ''; // Evita dejar texto suelto si no eligió un centro válido
    }, 150);
  });
}


async function inicializarPersonal() {
  configurarEventosPersonal();

  if (typeof activarFormatoNombrePropio === 'function') {
    activarFormatoNombrePropio([
      'txtPrimerNombreEmp',
      'txtSegundoNombreEmp',
      'txtPrimerApellidoEmp',
      'txtSegundoApellidoEmp',
      'txtCalleEmp',
      'txtCiudadFormacionEmp',
      'txtInstitucionPostgrado',
      'txtCiudadPostgrado'
    ]);
  }

  await cargarCatalogosPersonal();
  await cargarListadoPersonal();
}


