// Páginas sueltas: número del carrito y botón «Añadir al carrito» (el carrito vive en la portada).
(function () {
  var CLAVE = 'sb-cesta';
  function leer() { try { return JSON.parse(localStorage.getItem(CLAVE) || '[]'); } catch (e) { return []; } }
  function contar() { var n = 0; leer().forEach(function (l) { n += l.c || 0; }); var el = document.getElementById('cuenta-cesta'); if (el) el.textContent = n; }
  contar();
  var b = document.querySelector('[data-comprar]');
  if (!b) return;
  b.addEventListener('click', function () {
    var id = +b.getAttribute('data-comprar');
    var c = Math.max(1, Math.min(20, +(document.getElementById('cant') || {}).value || 1));
    var cesta = leer(), l = null;
    cesta.forEach(function (x) { if (x.id === id) l = x; });
    if (l) l.c = Math.min(20, l.c + c); else cesta.push({ id: id, c: c });
    try { localStorage.setItem(CLAVE, JSON.stringify(cesta)); } catch (e) {}
    contar();
    var ok = document.getElementById('bat-ok');
    if (ok) ok.innerHTML = 'Añadida al carrito. <a href="/#cesta">Ver el carrito y hacer el pedido</a>';
  });
})();
