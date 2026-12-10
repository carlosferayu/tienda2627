// =====================================================================
//  MENÚ SUPERIOR - PC Descomponentes (lo cargan todas las páginas)
//  - El logo sube al principio de la página en la que estés.
//  - «Inicio», «Nosotros» o «Contacto» suben arriba si ya estás en esa
//    página (si estás en otra, simplemente te llevan a ella).
//  - Mide el alto del menú fijo (--alto-menu) para que las anclas y el
//    panel de filtros no queden tapados por él.
// =====================================================================
(() => {
    const barra = document.querySelector(".barra-superior");

    function subirArriba(evento) {
        evento.preventDefault(); // sin recargar y sin añadir #top a la dirección
        const sinAnimacion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: sinAnimacion ? "auto" : "smooth" });
    }

    document.querySelectorAll(".logo").forEach((logo) => logo.addEventListener("click", subirArriba));

    document.querySelectorAll(".nav-principal a").forEach((enlace) => {
        enlace.addEventListener("click", (evento) => {
            const destino = new URL(enlace.href, window.location.href);
            const mismaPagina = destino.pathname === window.location.pathname && destino.search === window.location.search;
            if (mismaPagina) subirArriba(evento);
        });
    });

    function medirMenu() {
        if (!barra) return;
        // En móvil el menú no es fijo (ver estilos.css): entonces no hace falta margen
        const esFijo = getComputedStyle(barra).position === "sticky";
        document.documentElement.style.setProperty("--alto-menu", esFijo ? `${barra.offsetHeight}px` : "0px");
    }

    medirMenu();
    window.addEventListener("resize", medirMenu);
    window.addEventListener("load", medirMenu); // por si las fuentes cambian el alto
})();
