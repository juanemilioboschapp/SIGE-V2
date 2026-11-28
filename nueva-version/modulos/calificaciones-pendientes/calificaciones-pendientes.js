let pendCatalogos = { anos: [], campos: [], calendario: [] };
let pendEstudiantesAgrupados = [];
let pendMateriasActuales = [];

function getDbClientPend() {
    if (typeof supabaseClient !== 'undefined' && typeof supabaseClient.from === 'function') return supabaseClient;
    if (window.supabaseClient && typeof window.supabaseClient.from === 'function') return window.supabaseClient;
    if (typeof db !== 'undefined' && typeof db.from === 'function') return db;
    throw new Error('No se encontró la instancia inicializada de Supabase (supabaseClient).');
}

async function inicializarCalificacionesPendientes() {
    const contenedor = document.querySelector('.modulo-pendientes-container');
    if (!contenedor) return;

    configurarEventosPendientes(contenedor);
    await cargarDatosBasePendientes(contenedor);
}

async function cargarDatosBasePendientes(contenedor) {
    const db = getDbClientPend();
    try {
        const [resAnos, resCampos] = await Promise.all([
            db.from('ano_escolar_tabla').select('id_ano, ano_escolar, activo').order('ano_escolar', { ascending: false }),
            db.from('plantilla_evaluacion_campos_tabla').select('id_campo, id_forma_evaluacion, codigo_campo, nombre_mostrar, tipo_campo').eq('activo', true)
        ]);

        if (resAnos.error) throw resAnos.error;
        if (resCampos.error) throw resCampos.error;

        pendCatalogos.anos = resAnos.data || [];
        pendCatalogos.campos = resCampos.data || [];

        const selAno = contenedor.querySelector('#pendAnoConvocatoria');
        selAno.innerHTML = `<option value="">-- Año escolar de evaluación --</option>` +
            pendCatalogos.anos.map(a => `<option value="${a.id_ano}">${a.ano_escolar}</option>`).join('');

        activarBuscadorSelect('#pendEstudianteSelect', 'Escriba nombre, apellido o código SIGERD...');
    } catch (err) {
        console.error('Error inicializando pendientes:', err);
        mensajeError('Error al cargar catálogos: ' + obtenerMensajeErrorSupabase(err));
    }
}

function obtenerCamposPendientePorForma(idFormaEvaluacion, esCompetencias) {
    const camposForma = pendCatalogos.campos.filter(c => Number(c.id_forma_evaluacion) === Number(idFormaEvaluacion));
    const norm = s => `${s.codigo_campo} ${s.nombre_mostrar}`.toUpperCase().trim();

    if (esCompetencias) {
        const cEsp = camposForma.find(c => norm(c).includes('ESPECIAL') || norm(c).includes('PEND'));
        return { campo1: cEsp || null, campo2: null };
    }

    const campo1 = camposForma.find(c =>
        c.codigo_campo.toUpperCase().trim() === 'PEND 1' ||
        (norm(c).includes('PENDIENTE') && norm(c).includes('1'))
    );
    const campo2 = camposForma.find(c =>
        c.codigo_campo.toUpperCase().trim() === 'PEND 2' ||
        (norm(c).includes('PENDIENTE') && norm(c).includes('2'))
    );

    return { campo1: campo1 || null, campo2: campo2 || null };
}

function buscarRegistroCalendarioPend(idAnoEval, idForma, idCampo) {
    if (!idCampo) return { id_calendario_eval: null, texto: 'Campo no config. en plantilla', cerrado: true, sinFecha: true };

    const reg = pendCatalogos.calendario.find(c =>
        Number(c.id_ano) === Number(idAnoEval) &&
        Number(c.id_forma_evaluacion) === Number(idForma) &&
        Number(c.id_campo) === Number(idCampo) &&
        c.semestre === null
    );

    if (!reg) return { id_calendario_eval: null, texto: 'Sin fecha en calendario', cerrado: false, sinFecha: true };
    return {
        id_calendario_eval: reg.id_calendario_eval,
        texto: formatearMesAnioPend(reg.fecha_evaluacion),
        cerrado: reg.activo === false,
        sinFecha: false
    };
}

function formatearMesAnioPend(iso) {
    if (!iso) return '';
    const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    const [y, m] = iso.split('-');
    return `${meses[parseInt(m, 10) - 1] || m} ${y}`;
}

async function cargarEstudiantesConPendientes(contenedor) {
    const db = getDbClientPend();
    const idAnoEval = Number(contenedor.querySelector('#pendAnoConvocatoria').value);
    const tipoFiltro = contenedor.querySelector('#pendTipoFiltro').value;
    const selEst = contenedor.querySelector('#pendEstudianteSelect');

    pendEstudiantesAgrupados = [];
    pendMateriasActuales = [];
    contenedor.querySelector('#pendInfoEstudiante').style.display = 'none';
    contenedor.querySelector('#btnGuardarCalifPendientes').disabled = true;
    contenedor.querySelector('#tbodyCalifPendientes').innerHTML = `<tr><td colspan="10" style="text-align:center; padding:18px; color:#64748b;">Buscando estudiantes con materias pendientes...</td></tr>`;

    if (!idAnoEval) {
        selEst.innerHTML = `<option value="">-- Seleccione año escolar primero --</option>`;
        activarBuscadorSelect('#pendEstudianteSelect', 'Escriba nombre, apellido o código SIGERD...');
        return;
    }

    try {
        const [resCal, resEnc, resVal] = await Promise.all([
            db.from('calendario_evaluaciones_tabla').select('*').eq('id_ano', idAnoEval),
            db.from('calificaciones_encabezado_tabla').select(`
                id_calificacion, id_inscripcion, id_componente, id_ordenanza, ciclo, situacion_final,
                componentes_curriculares_tabla ( codigo, componente ),
                ordenanzas_tabla ( ordenanza, minimo_aprobatorio, id_forma_evaluacion, formas_evaluacion_tabla ( forma_evaluacion ) ),
                estudiantes_inscritos_tabla (
                    id_inscripcion, id_estudiante, id_ano, id_grado, activo,
                    ano_escolar_tabla ( ano_escolar ),
                    grados_tabla ( grado ),
                    estudiantes_tabla ( id_estudiante, codigo_sigerd, primer_nombre, segundo_nombre, primer_apellido, segundo_apellido )
                )
            `),
            db.from('calificaciones_valores_tabla').select(`
                id_valor, id_calificacion, id_campo, valor, id_calendario_eval,
                plantilla_evaluacion_campos_tabla ( codigo_campo, nombre_mostrar ),
                calendario_evaluaciones_tabla ( id_ano, fecha_evaluacion, ano_escolar_tabla ( ano_escolar ) )
            `)
        ]);

        if (resCal.error) throw resCal.error;
        if (resEnc.error) throw resEnc.error;
        if (resVal.error) throw resVal.error;
        pendCatalogos.calendario = resCal.data || [];

        const valoresPorCalif = new Map();
        (resVal.data || []).forEach(v => {
            if (!valoresPorCalif.has(v.id_calificacion)) valoresPorCalif.set(v.id_calificacion, []);
            valoresPorCalif.get(v.id_calificacion).push(v);
        });

        const porInscripcion = new Map();
        (resEnc.data || []).forEach(row => {
            const insc = row.estudiantes_inscritos_tabla;
            if (!insc || !insc.estudiantes_tabla) return;

            const min = Number(row.ordenanzas_tabla?.minimo_aprobatorio ?? 70);
            const formaNombre = (row.ordenanzas_tabla?.formas_evaluacion_tabla?.forma_evaluacion || '').toLowerCase();
            const esComp = formaNombre.includes('competencia');

            const vals = valoresPorCalif.get(row.id_calificacion) || [];
            const getNotaCod = cod => {
                const f = vals.find(v => (v.plantilla_evaluacion_campos_tabla?.codigo_campo || '').toUpperCase() === cod && v.valor !== null);
                return f ? Number(f.valor) : null;
            };

            // Obtener la última calificación regular desde valores verticales (CEX -> CC -> CFS/CF)
            const notaBase = getNotaCod('CEX') ?? getNotaCod('CC') ?? getNotaCod('CFS') ?? getNotaCod('CF');
            if (notaBase === null || notaBase >= min) return; // Aún sin cierre o ya aprobada en regular

            const intentosPend = vals.filter(v => {
                const cod = (v.plantilla_evaluacion_campos_tabla?.codigo_campo || '').toUpperCase();
                return cod.includes('PEND') || cod.includes('ESPECIAL');
            });

            const yaAproboEnPendiente = intentosPend.some(v => v.valor !== null && Number(v.valor) >= min);

            if (!porInscripcion.has(row.id_inscripcion)) {
                porInscripcion.set(row.id_inscripcion, { insc, esComp, reprobadasTotal: 0, pendientesActivas: [] });
            }
            const grupo = porInscripcion.get(row.id_inscripcion);
            grupo.reprobadasTotal += 1;

            if (!yaAproboEnPendiente) {
                grupo.pendientesActivas.push({ ...row, min, notaBase, esComp, intentosPend });
            }
        });

        const mapaEstudiantes = new Map();
        porInscripcion.forEach(grupo => {
            if (grupo.reprobadasTotal > 2 || grupo.pendientesActivas.length === 0) return;

            const esMismoAno = Number(grupo.insc.id_ano) === idAnoEval;
            const esAnoAnterior = Number(grupo.insc.id_ano) < idAnoEval;

            if (grupo.esComp && !esMismoAno) return;
            if (!grupo.esComp && !esAnoAnterior) return;
            if (tipoFiltro === 'COMPETENCIAS' && !grupo.esComp) return;
            if (tipoFiltro === 'ARRASTRE' && grupo.esComp) return;

            const est = grupo.insc.estudiantes_tabla;
            if (!mapaEstudiantes.has(est.id_estudiante)) {
                mapaEstudiantes.set(est.id_estudiante, { estudiante: est, materias: [] });
            }
            mapaEstudiantes.get(est.id_estudiante).materias.push(...grupo.pendientesActivas);
        });

        pendEstudiantesAgrupados = Array.from(mapaEstudiantes.values()).sort((a, b) =>
            `${a.estudiante.primer_apellido} ${a.estudiante.primer_nombre}`.localeCompare(`${b.estudiante.primer_apellido} ${b.estudiante.primer_nombre}`)
        );

        selEst.innerHTML = `<option value="">-- Seleccione estudiante (${pendEstudiantesAgrupados.length} disponibles) --</option>` +
            pendEstudiantesAgrupados.map(item => {
                const e = item.estudiante;
                const nombre = [e.primer_nombre, e.segundo_nombre, e.primer_apellido, e.segundo_apellido].filter(Boolean).join(' ');
                return `<option value="${e.id_estudiante}">${nombre} (${e.codigo_sigerd}) — ${item.materias.length} pendiente(s)</option>`;
            }).join('');

        activarBuscadorSelect('#pendEstudianteSelect', pendEstudiantesAgrupados.length
            ? `Buscar entre ${pendEstudiantesAgrupados.length} estudiante(s)...`
            : 'No hay estudiantes con pendientes para este año');
        contenedor.querySelector('#tbodyCalifPendientes').innerHTML = `<tr><td colspan="10" style="text-align:center; padding:18px; color:#64748b;">Seleccione un estudiante de la lista (${pendEstudiantesAgrupados.length} encontrados).</td></tr>`;
    } catch (err) {
        console.error('Error cargando estudiantes con pendientes:', err);
        mensajeError('Error al buscar pendientes: ' + obtenerMensajeErrorSupabase(err));
    }
}

function renderizarMateriasPendientesEstudiante(contenedor, idEstudiante) {
    const tbody = contenedor.querySelector('#tbodyCalifPendientes');
    const infoBox = contenedor.querySelector('#pendInfoEstudiante');
    const btnGuardar = contenedor.querySelector('#btnGuardarCalifPendientes');
    const idAnoEval = Number(contenedor.querySelector('#pendAnoConvocatoria').value);

    const registro = pendEstudiantesAgrupados.find(x => Number(x.estudiante.id_estudiante) === Number(idEstudiante));
    if (!registro) {
        pendMateriasActuales = [];
        infoBox.style.display = 'none';
        btnGuardar.disabled = true;
        tbody.innerHTML = `<tr><td colspan="10" style="text-align:center; padding:18px; color:#64748b;">Seleccione un estudiante.</td></tr>`;
        return;
    }

    const e = registro.estudiante;
    const nombreCompleto = [e.primer_nombre, e.segundo_nombre, e.primer_apellido, e.segundo_apellido].filter(Boolean).join(' ');
    infoBox.innerHTML = `<strong>Estudiante:</strong> ${nombreCompleto} &nbsp;|&nbsp; <strong>Código SIGERD:</strong> ${e.codigo_sigerd} &nbsp;|&nbsp; <strong>Asignaturas Pendientes:</strong> ${registro.materias.length}`;
    infoBox.style.display = 'block';

    pendMateriasActuales = registro.materias;
    let haySinFecha = false;

    tbody.innerHTML = pendMateriasActuales.map((m, idx) => {
        const idForma = m.ordenanzas_tabla?.id_forma_evaluacion;
        const { campo1, campo2 } = obtenerCamposPendientePorForma(idForma, m.esComp);
        const cal1 = buscarRegistroCalendarioPend(idAnoEval, idForma, campo1?.id_campo);
        const cal2 = !m.esComp ? buscarRegistroCalendarioPend(idAnoEval, idForma, campo2?.id_campo) : null;

        if (cal1.sinFecha || (cal2 && cal2.sinFecha)) haySinFecha = true;

        const yaReg1 = m.intentosPend.find(v => Number(v.id_campo) === Number(campo1?.id_campo) && Number(v.id_calendario_eval) === Number(cal1.id_calendario_eval));
        const yaReg2 = !m.esComp ? m.intentosPend.find(v => Number(v.id_campo) === Number(campo2?.id_campo) && Number(v.id_calendario_eval) === Number(cal2?.id_calendario_eval)) : null;

        const histHtml = m.intentosPend.length
            ? `<div style="font-size:0.72rem; color:#64748b; margin-top:2px;">Hist: ${m.intentosPend.map(h => `${h.plantilla_evaluacion_campos_tabla?.codigo_campo}: ${h.valor} (${h.calendario_evaluaciones_tabla?.ano_escolar_tabla?.ano_escolar || ''})`).join(' | ')}</div>`
            : '';

        const textoFecha = m.esComp
            ? `<span style="color:${cal1.sinFecha ? '#b45309' : '#0f172a'};">${cal1.texto}</span>`
            : `<div style="font-size:0.75rem;">P1: <strong>${cal1.texto}</strong></div><div style="font-size:0.75rem;">P2: <strong>${cal2.texto}</strong></div>`;

        return `
        <tr data-idx="${idx}" style="border-bottom:1px solid #f1f5f9;">
          <td style="padding:6px 8px; font-weight:600;">${m.estudiantes_inscritos_tabla?.ano_escolar_tabla?.ano_escolar || '-'}</td>
          <td style="padding:6px 8px;">${m.estudiantes_inscritos_tabla?.grados_tabla?.grado || '-'}</td>
          <td style="padding:6px 8px;"><strong>${m.componentes_curriculares_tabla?.componente || ''}</strong>${histHtml}</td>
          <td style="padding:6px 8px; text-align:center;">${Number(m.ciclo) > 0 ? `${m.ciclo}°` : 'Anual'}</td>
          <td style="padding:6px 8px; text-align:center; font-weight:600;">${m.min}</td>
          <td style="padding:6px 8px; text-align:center; color:#dc2626; font-weight:600;">${m.notaBase}</td>
          <td style="padding:6px 8px; text-align:center;">
            <input type="number" step="0.01" min="0" max="100" class="form-control form-control-sm text-center input-pend-1"
              value="${yaReg1 ? yaReg1.valor : ''}" ${yaReg1 || cal1.cerrado ? 'disabled' : ''} />
          </td>
          <td style="padding:6px 8px; text-align:center;">
            ${m.esComp
              ? '<span style="color:#94a3b8; font-size:0.75rem;">N/A</span>'
              : `<input type="number" step="0.01" min="0" max="100" class="form-control form-control-sm text-center input-pend-2"
                  value="${yaReg2 ? yaReg2.valor : ''}" ${yaReg2 || cal2?.cerrado ? 'disabled' : ''} />`
            }
          </td>
          <td style="padding:6px 8px; text-align:center;">${textoFecha}</td>
          <td style="padding:6px 8px; text-align:center;"><span class="badge bg-warning text-dark">Pendiente</span></td>
        </tr>`;
    }).join('');

    contenedor.querySelector('#pendAvisoCalendario').textContent = haySinFecha
        ? 'Advertencia: Configure las fechas faltantes en Calendario de Evaluaciones antes de registrar para vincular la fecha oficial.'
        : '';
    btnGuardar.disabled = false;
}

function configurarEventosPendientes(contenedor) {
    const db = getDbClientPend();

    contenedor.querySelector('#pendAnoConvocatoria').addEventListener('change', () => cargarEstudiantesConPendientes(contenedor));
    contenedor.querySelector('#pendTipoFiltro').addEventListener('change', () => cargarEstudiantesConPendientes(contenedor));
    contenedor.querySelector('#pendEstudianteSelect').addEventListener('change', e => renderizarMateriasPendientesEstudiante(contenedor, e.target.value));

    contenedor.querySelector('#tbodyCalifPendientes').addEventListener('input', e => {
        if (!e.target.matches('.input-pend-1, .input-pend-2')) return;
        const val = parseFloat(e.target.value);
        if (!isNaN(val) && (val > 100 || val < 0)) {
            e.target.value = '';
            mensajeAdvertencia('La calificación debe estar entre 0 y 100.');
        }
    });

    contenedor.querySelector('#btnGuardarCalifPendientes').addEventListener('click', async () => {
        const idAnoEval = Number(contenedor.querySelector('#pendAnoConvocatoria').value);
        const filas = contenedor.querySelectorAll('#tbodyCalifPendientes tr[data-idx]');
        if (!filas.length) return;

        const nuevasInserciones = [];
        const aprobadasIds = [];

        for (const tr of filas) {
            const m = pendMateriasActuales[Number(tr.dataset.idx)];
            const idForma = m.ordenanzas_tabla?.id_forma_evaluacion;
            const { campo1, campo2 } = obtenerCamposPendientePorForma(idForma, m.esComp);
            const cal1 = buscarRegistroCalendarioPend(idAnoEval, idForma, campo1?.id_campo);
            const cal2 = !m.esComp ? buscarRegistroCalendarioPend(idAnoEval, idForma, campo2?.id_campo) : null;

            const inp1 = tr.querySelector('.input-pend-1');
            const inp2 = tr.querySelector('.input-pend-2');

            if (inp1 && !inp1.disabled && inp1.value !== '') {
                if (!campo1 || !cal1.id_calendario_eval) return mensajeAdvertencia(`Configure primero la fecha de ${campo1?.nombre_mostrar || 'Pendiente 1'} en el Calendario de Evaluaciones para este año.`);
                const nota1 = Number(inp1.value);
                nuevasInserciones.push({ id_calificacion: m.id_calificacion, id_campo: campo1.id_campo, valor: nota1, id_ano_evaluacion: idAnoEval, id_calendario_eval: cal1.id_calendario_eval });
                if (nota1 >= m.min) aprobadasIds.push(m.id_calificacion);
            }

            if (inp2 && !inp2.disabled && inp2.value !== '') {
                if (!campo2 || !cal2?.id_calendario_eval) return mensajeAdvertencia(`Configure primero la fecha de ${campo2?.nombre_mostrar || 'Pendiente 2'} en el Calendario de Evaluaciones para este año.`);
                const nota2 = Number(inp2.value);
                nuevasInserciones.push({ id_calificacion: m.id_calificacion, id_campo: campo2.id_campo, valor: nota2, id_ano_evaluacion: idAnoEval, id_calendario_eval: cal2.id_calendario_eval });
                if (nota2 >= m.min) aprobadasIds.push(m.id_calificacion);
            }
        }

        if (!nuevasInserciones.length) return mensajeAdvertencia('No hay calificaciones nuevas para registrar.');

        try {
            const { error: errIns } = await db.from('calificaciones_valores_tabla').insert(nuevasInserciones);
            if (errIns) throw errIns;

            if (aprobadasIds.length) {
                const { error: errEnc } = await db.from('calificaciones_encabezado_tabla')
                    .update({ situacion_final: 'Aprobado', fecha_actualizacion: new Date().toISOString() })
                    .in('id_calificacion', [...new Set(aprobadasIds)]);
                if (errEnc) throw errEnc;
            }

            mensajeExito('Calificación(es) pendiente(s) agregada(s) correctamente.');
            await cargarEstudiantesConPendientes(contenedor);
        } catch (err) {
            console.error('Error insertando pendientes:', err);
            mensajeError('Error al guardar: ' + obtenerMensajeErrorSupabase(err));
        }
    });
}
