// Un solo panel: la sesión determina qué módulos aparecen.
(() => {
    const usuario = SGC.Sesion.comprobar();
    if (!usuario) return;
    document.getElementById("nombre-usuario").textContent = usuario.nombre;
    SGC.Idioma.rol(document.getElementById("rol-usuario"), usuario.rol);
    document.getElementById("panel-inicio").hidden = false;
})();
