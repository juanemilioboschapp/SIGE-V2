// modulos/calificaciones/calificaciones.js
let ordenanzaActualCalif = null;
let plantillaCamposCalif = [];
let estudiantesNotasSemestral = [];

function llenarComboCalif(id, lista, campoId, campoTexto) {
    const cmb = document.getElementById(id);
    cmb.innerHTML = '<option value="">Seleccione...</option>';
    lista.forEach(item => {
        const texto = typeof campoTexto === 'function' ? campoTexto(item) : item[campoTexto];
        cmb.innerHTML += `<option value="${item[campoId]}">${texto}</option>`;
    });
}

async function inicializarCalificaciones() {
    try {
        const filtros = await obtenerFiltrosBaseCalificaciones();
        llenarComboCalif('cmbCalifAno', filtros.anos, 'id_ano', 'ano_escolar');
        llenarComboCalif('cmbCalifSeccion', filtros.secciones, 'id_seccion', 'seccion');

        document.getElementById('cmbCalifAno').addEventListener('change', cargarOfertasDelAnoCalif);
        document.getElementById('cmbCalifOferta').addEventListener('change', manejarCambioContextoCalif);
        document.getElementById('cmbCalifSeccion').addEventListener('change', cargarMatrizCalificaciones);
        document.getElementById('cmbCalifComponente').addEventListener('change', cargarMatrizCalificaciones);

        document.getElementById('cmbCalifSemestre').addEventListener('change', async () => {
            const ctx = obtenerContextoFiltrosCalif();
            const componentes = await obtenerComponentesGrado(ctx);
            llenarComboCalif('cmbCalifComponente', componentes, 'id_componente', c => c.componentes_curriculares_tabla.componente);
            document.getElementById('contenedorTablaSemestral').style.display = 'none';
            document.getElementById('btnGuardarCalificaciones').disabled = true;
        });

        document.getElementById('btnGuardarCalificaciones').addEventListener('click', guardarCalificacionesSemestral);
    } catch (e) {
        console.error(e);
        mensajeError('Error al inicializar módulo de calificaciones.');
    }
}

async function cargarOfertasDelAnoCalif() {
    const idAno = Number(document.getElementById('cmbCalifAno').value);
    const cmb = document.getElementById('cmbCalifOferta');
    cmb.innerHTML = '<option value="">Seleccione...</option>';
    await manejarCambioContextoCalif();
    if (!idAno) return;

    try {
        const ofertas = await obtenerOfertasConfiguradasPorAno(idAno);
        ofertas.forEach(o => {
            const grado = o.grados_tabla?.grado || '';
            const mod = o.modalidades_tabla?.modalidad || '';
            const tit = o.titulo_tabla?.titulo || o.titulo_tabla?.nombre || '';
            cmb.innerHTML += `<option value="${o.id_grado}|${o.id_modalidad}|${o.id_titulo}">${grado} - ${mod} - ${tit}</option>`;
        });
    } catch (e) {
        console.error(e);
        mensajeError('Error cargando grados y títulos del año.');
    }
}

function obtenerContextoFiltrosCalif() {
    const ofertaVal = document.getElementById('cmbCalifOferta').value || '';
    const [id_grado, id_modalidad, id_titulo] = ofertaVal.split('|').map(Number);

    return {
        id_ano: Number(document.getElementById('cmbCalifAno').value) || null,
        id_grado: id_grado || null,
        id_modalidad: id_modalidad || null,
        id_titulo: id_titulo || null,
        id_seccion: Number(document.getElementById('cmbCalifSeccion').value) || null,
        id_componente: Number(document.getElementById('cmbCalifComponente').value) || null,
        numero_semestre: Number(document.getElementById('cmbCalifSemestre').value) || 1
    };
}

async function manejarCambioContextoCalif() {
    const ctx = obtenerContextoFiltrosCalif();
    document.getElementById('contenedorTablaSemestral').style.display = 'none';
    document.getElementById('barraSubfiltrosSemestral').style.display = 'none';
    document.getElementById('btnGuardarCalificaciones').disabled = true;
    document.getElementById('cmbCalifComponente').innerHTML = '<option value="">Seleccione...</option>';

    if (!ctx.id_ano || !ctx.id_modalidad || !ctx.id_titulo || !ctx.id_grado) return;

    try {
        const ordenanza = await obtenerOrdenanzaEvaluacionGrado(ctx);
        ordenanzaActualCalif = ordenanza;
        if (!ordenanza) {
            document.getElementById('lblInfoOrdenanza').textContent = 'Sin ordenanza de evaluación asignada a este grado.';
            return;
        }

        plantillaCamposCalif = await obtenerPlantillaYControlCalif({
            id_ano: ctx.id_ano,
            id_forma_evaluacion: ordenanza.id_forma_evaluacion
        });

        const forma = ordenanza.formas_evaluacion_tabla?.forma_evaluacion?.toUpperCase() || '';
        const esSemestral = forma.includes('SEMEST');

        document.getElementById('lblInfoOrdenanza').textContent = `Ordenanza: ${ordenanza.ordenanza} (${forma})`;
        document.getElementById('badgeMinimoAprobatorio').textContent = `Mínimo aprobatorio: ${ordenanza.minimo_aprobatorio}`;

        if (esSemestral) {
            document.getElementById('cmbCalifSemestre').value = '1';
            document.getElementById('barraSubfiltrosSemestral').style.display = 'flex';
            ctx.numero_semestre = 1;
        } else {
            ctx.numero_semestre = null;
        }

        const componentes = await obtenerComponentesGrado(ctx);
        llenarComboCalif('cmbCalifComponente', componentes, 'id_componente', c => c.componentes_curriculares_tabla.componente);
    } catch (e) {
        console.error(e);
        mensajeError('Error al consultar la ordenanza del grado.');
    }
}

async function cargarMatrizCalificaciones() {
    const ctx = obtenerContextoFiltrosCalif();
    const forma = ordenanzaActualCalif?.formas_evaluacion_tabla?.forma_evaluacion?.toUpperCase() || '';
    if (!ctx.id_seccion || !ctx.id_componente || !forma.includes('SEMEST')) return;

    document.getElementById('thTituloSemestre').textContent = ctx.numero_semestre === 1 ? 'PRIMER SEMESTRE' : 'SEGUNDO SEMESTRE';
    const cerrados = new Map(plantillaCamposCalif.map(c => [c.codigo_campo, c.cerrado]));

    try {
        estudiantesNotasSemestral = await obtenerEstudiantesYNotasVertical({ ...ctx, ciclo: ctx.numero_semestre });
        const tbody = document.getElementById('tbodyCalifSemestral');
        tbody.innerHTML = '';

        estudiantesNotasSemestral.forEach((item, idx) => {
            const est = item.estudiantes_tabla || {};
            const nombre = `${est.apellidos || est.primer_apellido || ''} ${est.nombres || est.primer_nombre || ''}`.trim();
            const v = item.registro?.valores || {};
            const inpHtml = cod => `<td><input type="number" min="0" max="100" class="form-control form-control-sm text-center p-0 bg-warning-subtle inp-sem" data-codigo="${cod}" data-cerrado="${cerrados.get(cod) ? '1' : '0'}" ${cerrados.get(cod) ? 'disabled' : ''} value="${v[cod] ?? ''}"></td>`;

            tbody.innerHTML += `
                <tr data-idx="${idx}">
                    <td>${item.numero_orden || idx + 1}</td>
                    <td class="text-start text-nowrap">${nombre}</td>
                    ${['P1', 'P2', 'P3', 'P4'].map(inpHtml).join('')}
                    <td class="fw-bold" data-calc="pcp"></td>
                    <td data-calc="pct70_pcp"></td>
                    ${inpHtml('CPFS')}
                    <td data-calc="pct30_cpfs"></td>
                    <td class="fw-bold" data-calc="cfs"></td>
                    <td data-calc="pct50_pcp"></td>
                    ${inpHtml('CPC')}
                    <td data-calc="pct50_cpc"></td>
                    <td class="fw-bold" data-calc="cc"></td>
                    <td data-calc="pct30_pcp"></td>
                    ${inpHtml('CPEX')}
                    <td data-calc="pct70_cpex"></td>
                    <td class="fw-bold" data-calc="cex"></td>
                    <td class="fw-bold" data-calc="situacion_final"></td>
                </tr>`;
            recalcularFilaSemestral(tbody.lastElementChild);
        });

        tbody.querySelectorAll('.inp-sem').forEach(inp => {
            inp.addEventListener('input', e => {
                const el = e.target;
                if (el.value !== '') {
                    const num = Number(el.value);
                    if (isNaN(num) || num < 0 || num > 100) {
                        mensajeError('La calificación debe estar entre 0 y 100.');
                        el.value = '';
                    }
                }
                recalcularFilaSemestral(el.closest('tr'));
            });
        });


        document.getElementById('contenedorTablaSemestral').style.display = 'block';
        document.getElementById('btnGuardarCalificaciones').disabled = estudiantesNotasSemestral.length === 0;
    } catch (e) {
        console.error(e);
        mensajeError('Error al cargar calificaciones.');
    }
}

function recalcularFilaSemestral(tr) {
    const min = Number(ordenanzaActualCalif?.minimo_aprobatorio || 70);
    const val = cod => { const el = tr.querySelector(`[data-codigo="${cod}"]`); return el.value === '' ? null : Math.min(100, Math.max(0, Number(el.value))); };
    const set = (c, v, rojo = false) => { const el = tr.querySelector(`[data-calc="${c}"]`); el.textContent = v ?? ''; el.classList.toggle('text-danger', rojo); };
    const toggleLock = (cod, cond) => { const el = tr.querySelector(`[data-codigo="${cod}"]`); el.disabled = el.dataset.cerrado === '1' || !cond; };

    const [p1, p2, p3, p4, cpfs, cpc, cpex] = ['P1', 'P2', 'P3', 'P4', 'CPFS', 'CPC', 'CPEX'].map(val);
    const parciales = [p1, p2, p3, p4].filter(v => v !== null);
    const pcp = parciales.length === 4 ? Math.round(parciales.reduce((a, b) => a + b, 0) / 4) : null;
    const pct70_pcp = pcp !== null ? Math.round(pcp * 0.7) : null;
    const pct30_cpfs = cpfs !== null ? Math.round(cpfs * 0.3) : null;
    const cfs = (pct70_pcp !== null && pct30_cpfs !== null) ? pct70_pcp + pct30_cpfs : null;

    const reqComp = cfs !== null && cfs < min;
    toggleLock('CPC', reqComp);
    const pct50_pcp = reqComp ? Math.round(pcp * 0.5) : null;
    const pct50_cpc = (reqComp && cpc !== null) ? Math.round(cpc * 0.5) : null;
    const cc = (pct50_pcp !== null && pct50_cpc !== null) ? pct50_pcp + pct50_cpc : null;

    const reqExt = reqComp && cc !== null && cc < min;
    toggleLock('CPEX', reqExt);
    const pct30_pcp = reqExt ? Math.round(pcp * 0.3) : null;
    const pct70_cpex = (reqExt && cpex !== null) ? Math.round(cpex * 0.7) : null;
    const cex = (pct30_pcp !== null && pct70_cpex !== null) ? pct30_pcp + pct70_cpex : null;

    let sit = '';
    if (cfs !== null) sit = cfs >= min ? 'Promovido' : (cc !== null ? (cc >= min ? 'Promovido' : (cex !== null ? (cex >= min ? 'Promovido' : 'Pendiente') : 'Extraordinario')) : 'Completivo');

    set('pcp', pcp); set('pct70_pcp', pct70_pcp); set('pct30_cpfs', pct30_cpfs); set('cfs', cfs, cfs !== null && cfs < min);
    set('pct50_pcp', pct50_pcp); set('pct50_cpc', pct50_cpc); set('cc', cc, cc !== null && cc < min);
    set('pct30_pcp', pct30_pcp); set('pct70_cpex', pct70_cpex); set('cex', cex, cex !== null && cex < min);
    set('situacion_final', sit, sit === 'Pendiente');

    tr._resumen = { calificacion_final: cfs, calificacion_completivo: cc, calificacion_extraordinario: cex, situacion_final: sit || null };
    tr._valores = { P1: p1, P2: p2, P3: p3, P4: p4, CPFS: cpfs, CPC: reqComp ? cpc : null, CPEX: reqExt ? cpex : null };
}

async function guardarCalificacionesSemestral() {
    const btn = document.getElementById('btnGuardarCalificaciones');
    const ctx = obtenerContextoFiltrosCalif();
    const mapaCampos = new Map(plantillaCamposCalif.map(c => [c.codigo_campo, c.id_campo]));

    try {
        btn.disabled = true;
        const payload = Array.from(document.querySelectorAll('#tbodyCalifSemestral tr')).map(tr => ({
            encabezado: {
                id_inscripcion: estudiantesNotasSemestral[Number(tr.dataset.idx)].id_inscripcion,
                id_componente: ctx.id_componente,
                id_ordenanza: ordenanzaActualCalif.id_ordenanza,
                ciclo: ctx.numero_semestre,
                ...tr._resumen,
                fecha_actualizacion: new Date().toISOString()
            },
            valores: Object.entries(tr._valores)
                .filter(([cod]) => mapaCampos.has(cod))
                .map(([cod, valor]) => ({ id_campo: mapaCampos.get(cod), valor }))
        }));

        await guardarNotasVerticalBD(payload);
        mensajeExito('Calificaciones guardadas correctamente.');
    } catch (e) {
        console.error(e);
        mensajeError(e.message || 'Error al guardar calificaciones.');
    } finally {
        btn.disabled = false;
    }
}

window.inicializarCalificaciones = inicializarCalificaciones;
