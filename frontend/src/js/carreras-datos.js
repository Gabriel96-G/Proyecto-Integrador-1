window.SGC = window.SGC || {};
SGC.CarrerasDatos = (() => {
    function leer() {
        return SGC.Datos.leer('carreras');
    }

    function leerEscuelas() {
        return SGC.Datos.leer('escuelas');
    }

    async function guardar(entrada) {
        const errores = SGC.CarrerasValidacion.validar(entrada, leer(), leerEscuelas());
        if (Object.keys(errores).length) throw new Error(Object.values(errores)[0]);
        return SGC.Datos.guardar('carreras', entrada);
    }

    function comprobarEliminacion(id) {
        const sesion = JSON.parse(sessionStorage.getItem('usuarioActual') || 'null');
        const administrador = sesion?.id && SGC.Datos.leer('usuarios')
            .find(u => String(u.id) === String(sesion.id));
        if (!administrador || administrador.rol !== 'administrador' ||
            (administrador.estado && administrador.estado !== 'activo')) {
            throw new Error('Solo un administrador activo puede eliminar carreras.');
        }
        const registros = leer();
        const carrera = id && registros.find(c => String(c.id) === String(id));
        if (!carrera) throw new Error('La carrera ya no está disponible.');
        // Los registros anteriores pueden guardar el código en lugar del identificador.
        const referencias = [carrera.id, carrera.codigo].filter(v => v !== undefined && v !== null)
            .map(v => SGC.Datos.normalizar(v));
        const asociada = registro => [registro.carrera, ...(Array.isArray(registro.carreras)
            ? registro.carreras : [])].some(v => v !== undefined && v !== null &&
                referencias.includes(SGC.Datos.normalizar(v)));
        if (SGC.Datos.leer('cursos').some(asociada)) {
            throw new Error('No se puede eliminar la carrera porque tiene cursos asociados.');
        }
        if (SGC.Datos.leer('usuarios').some(asociada)) {
            throw new Error('No se puede eliminar la carrera porque tiene usuarios asociados.');
        }
        return { registros, carrera };
    }

    async function eliminar(id) {
        comprobarEliminacion(id);
        return SGC.Datos.eliminar('carreras', id);
    }

    return { leer, leerEscuelas, guardar, comprobarEliminacion, eliminar };
})();
