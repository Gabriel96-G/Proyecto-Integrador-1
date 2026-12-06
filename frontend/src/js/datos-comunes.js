window.SGC = window.SGC || {};
SGC.Datos = (() => {
    const normalizar = valor => String(valor ?? '').trim().normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');

    function referenciaEscuela(escuela) {
        return String(escuela.id || escuela.codigo);
    }

    return { normalizar, referenciaEscuela };
})();
