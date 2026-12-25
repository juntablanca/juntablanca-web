/* Safari puede ejecutar esto antes de tener los estilos: sin ellos no hay colores ni medidas, así que se espera a la hoja */
(function (arranca) {
var hoja = document.querySelector('link[rel=stylesheet]'), hecho = false;
function ya() { if (!hecho) { hecho = true; arranca(); } }
if (!hoja || hoja.sheet) ya(); else { hoja.addEventListener('load', ya); hoja.addEventListener('error', ya); addEventListener('load', ya); }
}(function () {
(function () {
'use strict';
var D = document, H = D.documentElement, $ = function (s, c) { return (c || D).querySelector(s); }, $$ = function (s, c) { return [].slice.call((c || D).querySelectorAll(s)); };
var T = JSON.parse($('#txt').textContent), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, fino = matchMedia('(hover:hover) and (pointer:fine)').matches;
var lim = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
if (!$('.portada')) H.classList.add('interior');

/* Modo claro u oscuro, e idioma sin perder el sitio */
$('#modo').addEventListener('click', function () {
  var o = H.dataset.tema !== 'oscuro'; if (o) H.dataset.tema = 'oscuro'; else delete H.dataset.tema;
  try { localStorage.tema = o ? 'oscuro' : 'claro'; } catch (e) {}
});
$('#idioma').addEventListener('click', function () {
  var y = innerHeight / 3, a = $$('section[id]').filter(function (s) { var r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; })[0];
  this.hash = a ? a.id : '';
});

/* Letras que engordan cerca del cursor */
var grupos = $$('[data-letras]').map(function (el) {
  var i = 0, plano = el.textContent.replace(/\s+/g, ' ').trim();
  var trozos = [].slice.call(el.childNodes); el.textContent = '';
  var cap = D.createElement('span'); cap.setAttribute('aria-hidden', 'true');
  trozos.forEach(function (n) {
    if (n.nodeType !== 3) { cap.appendChild(n); return; }
    n.textContent.split(/([ \n\t]+)/).forEach(function (p) {
      if (!p) return; if (!p.trim()) { cap.appendChild(D.createTextNode(' ')); return; }
      var w = D.createElement('span'); w.className = 'pal';
      Array.from(p).forEach(function (c) { var l = D.createElement('span'); l.className = 'let'; l.style.setProperty('--i', i++); l.textContent = c; w.appendChild(l); });
      cap.appendChild(w);
    });
  });
  el.appendChild(cap);
  if (/^H\d$/.test(el.tagName)) el.setAttribute('aria-label', plano);
  else { var o = D.createElement('span'); o.className = 'saltar'; o.textContent = plano; el.appendChild(o); }
  return { el: el, let: $$('.let', el), n: i, base: +getComputedStyle(el).fontWeight || 500, activo: false, visto: false };
});
function letras(x, y) {
  grupos.forEach(function (g) {
    if (!g.visto) return;
    var r = g.el.getBoundingClientRect(), R = 170, cerca = x > r.left - R && x < r.right + R && y > r.top - R && y < r.bottom + R;
    if (!cerca && !g.activo) return; g.activo = cerca;
    var tope = g.base > 600 ? 300 : 900;
    g.let.map(function (l) { var b = l.getBoundingClientRect(); return Math.hypot(b.left + b.width / 2 - x, b.top + b.height / 2 - y); })
      .forEach(function (d, k) { var f = cerca ? lim(1 - d / R, 0, 1) : 0; g.let[k].style.fontWeight = f ? Math.round((g.base + (tope - g.base) * f * f * (3 - 2 * f)) / 20) * 20 : ''; });
  });
}

/* Palabras que se encienden al bajar */
var frases = $$('[data-palabras]').map(function (el) {
  var ps = el.textContent.split(' '); el.textContent = '';
  return { el: el, p: ps.map(function (p, i) { var s = D.createElement('span'); s.className = 'pal'; s.textContent = p; if (i) el.appendChild(D.createTextNode(' ')); el.appendChild(s); return s; }) };
});

/* Aparición */
var io = new IntersectionObserver(function (es) {
  es.forEach(function (e) {
    if (!e.isIntersecting) return; io.unobserve(e.target); e.target.classList.add('lista');
    grupos.forEach(function (g) { if (g.el === e.target) setTimeout(function () { g.el.classList.add('suelta'); g.visto = true; }, quieto ? 0 : 950 + g.n * 14); });
  });
}, { threshold: .15 });
grupos.forEach(function (g) { io.observe(g.el); });
$$('.ver,.conds li,.fichas li,.ideas li,.vias li').forEach(function (e) { e.classList.add('ver'); io.observe(e); });

/* Preguntas frecuentes: cada una se enciende al llegar a ella y se queda encendida */
var ioDudas = new IntersectionObserver(function (es) { es.forEach(function (x) { var on = x.isIntersecting || x.boundingClientRect.top < 0, l = x.target; l.classList.toggle('on', on); while (on && (l = l.previousElementSibling)) l.classList.add('on'); }); }, { rootMargin: '0px 0px -34% 0px' });
$$('.dudas li').forEach(function (l) { ioDudas.observe(l); });

/* Movimiento al bajar y con el ratón */
var marcos = $$('.marco'), flotan = $$('[data-v]'), cab = $('.cab');
var rx = 0, ry = 0, mx = 0, my = 0, px = innerWidth / 2, py = innerHeight / 2, sucio = true, mueve = false;
addEventListener('scroll', function () { sucio = true; }, { passive: true }); addEventListener('resize', function () { sucio = true; });
addEventListener('pointermove', function (e) {
  if (e.pointerType === 'touch') return;
  px = e.clientX; py = e.clientY; rx = px / innerWidth - .5; ry = py / innerHeight - .5; mueve = true;
}, { passive: true });
/* Servicios: las piezas del dibujo van con el scroll. Se colocan al bajar y se separan al subir; el dibujo entero se desliza algo más despacio que su ficha */
var laminas = quieto ? [] : $$('.fichas li').map(function (li, col) {
  var ns = $$('.n', li), is = ns.map(function (n) { return parseFloat(n.style.getPropertyValue('--i')) || 0; }), tope = Math.max.apply(null, is) || 1; li.classList.add('va-scroll');
  return { li: li, foto: $('.lamina', li), svg: $('svg', li), ns: ns, is: is, tope: tope, col: col, p: 0, q: 0, y: 0, dy: 0, puesto: false };
});
function capas(l, vh) {
  if (sucio) {
    var r = l.foto.getBoundingClientRect(); l.cerca = r.bottom > -200 && r.top < vh + 200; if (!l.cerca) return;
    var fin = vh * .55 - r.height / 2, c = innerWidth > 767 ? l.col * .1 : 0;
    l.q = lim((vh * .92 - r.top) / (vh * .92 - fin) * (1 + c) - c, 0, 1); l.y = lim((r.top + r.height / 2 - vh / 2) / vh, -.7, .7) * r.height * .11;
  }
  if (!l.cerca || l.puesto && Math.abs(l.q - l.p) < .0008 && Math.abs(l.y - l.dy) < .05) return;
  l.puesto = true; l.p += (l.q - l.p) * .14; l.dy += (l.y - l.dy) * .14; if (Math.abs(l.q - l.p) < .0008) l.p = l.q;
  l.svg.style.translate = '0 ' + l.dy.toFixed(2) + 'px';
  l.ns.forEach(function (n, k) {
    var i = l.is[k] / l.tope, f = lim((l.p - i * .55) / .449, 0, 1), lejos = Math.pow(1 - f, 3) * (55 + 70 * i);
    /* en la fachada las piedras entran de frente; en las estancias, todo baja a su sitio */
    n.style.transform = f === 1 ? 'none' : l.col === 1 ? 'translate(' + (-lejos * .866).toFixed(2) + 'px,' + (lejos * .5).toFixed(2) + 'px)' : 'translate(0,' + (-lejos).toFixed(2) + 'px)';
    n.style.opacity = lim(f * 2.6, 0, 1).toFixed(3);
  });
}
function cuadro(ms) {
  var s = ms / 1000, vh = innerHeight;
  if (sucio) cab.classList.toggle('baja', scrollY > 40);
  if (!quieto) {
    mx += (rx - mx) * .06; my += (ry - my) * .06;
    if (sucio) {
      marcos.forEach(function (m) { var r = m.getBoundingClientRect(); if (r.bottom < -80 || r.top > vh + 80) return; m.firstChild.style.transform = 'translate3d(0,' + (-lim((vh - r.top) / (vh + r.height), 0, 1) * 13.7) + '%,0)'; });
      flotan.forEach(function (f) { var r = f.parentNode.getBoundingClientRect(); if (r.bottom < -300 || r.top > vh + 300) return; f.style.transform = 'translate3d(0,' + ((r.top + r.height / 2 - vh / 2) * f.dataset.v) + 'px,0)'; });
    }
    laminas.forEach(function (l) { capas(l, vh); });
    if (mueve && fino) letras(px, py);
  }
  if (sucio) frases.forEach(function (f) { var r = f.el.getBoundingClientRect(), k = quieto ? 1 : lim((vh * .88 - r.top) / (vh * .5), 0, 1) * f.p.length; f.p.forEach(function (w, i) { w.style.opacity = lim(k - i, .18, 1); }); });
  sucio = mueve = false; requestAnimationFrame(cuadro);
}
requestAnimationFrame(cuadro);

/* Cursor con la forma del isotipo */
if (fino) {
  var cur = $('#cursor'); cur.classList.add('fuera');
  var mira = function (el) {
    if (!el || !el.closest) return;
    var foto = el.closest('.marco'), enlace = el.closest('a,button,label,.pasos li'), campo = el.closest('input:not([type=radio]):not([type=checkbox]),textarea');
    var marcada = el.closest('.op'); marcada = marcada && $('input', marcada).checked;
    var bt = el.closest('.boton'), blanco = bt && !el.closest('.cab') && bt.closest('.azul');
    var claro = foto || el.id === 'ventana' || bt || el.closest('.act') || (el.closest('.azul') && !marcada) || (el.closest('.gris') && marcada);
    cur.className = (campo ? 'fuera ' : '') + (foto ? 'foto ' : enlace ? 'enlace ' : '') + (claro ? 'claro' : '');
    if (blanco) cur.className = 'enlace claro';
    if (el.closest('.compara,.casa canvas')) cur.className = 'fuera';
    var pista = el.closest('[data-pista]'); if (pista) { $('b', cur).textContent = pista.dataset.pista + ' ↗'; cur.className = 'pista'; }
  };
  addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return; H.classList.add('con-cursor');
    cur.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)'; mira(e.target);
  }, { passive: true });
  addEventListener('scroll', function () { if (H.classList.contains('con-cursor')) mira(D.elementFromPoint(px, py)); }, { passive: true });
  addEventListener('pointerdown', function () { cur.classList.add('pulsa'); }); addEventListener('pointerup', function () { cur.classList.remove('pulsa'); });
  H.addEventListener('mouseleave', function () { cur.classList.add('fuera'); });
}

/* Barra flotante: aparece al dejar la portada y se aparta en el formulario y en el pie */
var isla = $('.isla');
if (isla) {
  var secs = $$('section[id]'), portada = $('.portada'), sig = $('.isla-sigue', isla), nom = $('b', sig), viejo;
  var pinta = function () {
    var vh = innerHeight, ve = portada.getBoundingClientRect().bottom < vh * .35 && $('#visita').getBoundingClientRect().top > vh * .8;
    isla.classList.toggle('ve', ve); isla.inert = !ve;
    var s = secs.filter(function (x) { return x.getBoundingClientRect().top > vh * .5; })[0]; if (!s || s.id === viejo) return; viejo = s.id;
    sig.hash = s.id; var h = $('h2', s); nom.textContent = s.id === 'visita' ? T.visita : s.dataset.isla || h.getAttribute('aria-label') || h.textContent;
    nom.classList.remove('cambia'); void nom.offsetWidth; nom.classList.add('cambia');
  };
  addEventListener('scroll', pinta, { passive: true }); addEventListener('resize', pinta); pinta();
  sig.addEventListener('click', function (e) { e.preventDefault(); e.stopImmediatePropagation(); var s = D.getElementById(viejo); if (s) s.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' }); });
  $('.isla-sube', isla).addEventListener('click', function (e) { e.preventDefault(); scrollTo({ top: 0, behavior: quieto ? 'auto' : 'smooth' }); });
}

/* Antes y después: se mueve solo hasta que alguien lo toca */
$$('.compara').forEach(function (c) {
  var r = $('input', c), solo = !quieto, visto = false, t = 0, ult = 0, x = 50, id = null, x0 = 0, tira = false;
  function pon(v) { x = lim(v, 0, 100); c.style.setProperty('--x', x + '%'); }
  function para() { solo = false; }
  function lleva(e) { var b = c.getBoundingClientRect(); para(); pon((e.clientX - b.left) / b.width * 100); r.value = Math.round(x); }
  function anda(ms) {
    if (!solo || !visto) { ult = 0; return; }
    if (ult) t += Math.min(ms - ult, 60); ult = ms;
    pon(50 + Math.sin(t / 1400) * 36); requestAnimationFrame(anda);
  }
  new IntersectionObserver(function (es) { var v = es[es.length - 1].isIntersecting; if (v && !visto) { visto = true; requestAnimationFrame(anda); } else visto = v; }, { threshold: .35 }).observe(c);
  c.addEventListener('pointerdown', function (e) {
    if (e.button || id !== null) return; id = e.pointerId; x0 = e.clientX; tira = e.pointerType !== 'touch';
    if (tira) { e.preventDefault(); c.setPointerCapture(id); lleva(e); }
  });
  c.addEventListener('pointermove', function (e) {
    if (e.pointerId !== id) return;
    if (!tira && Math.abs(e.clientX - x0) > 4) { tira = true; c.setPointerCapture(id); }
    if (tira) lleva(e);
  });
  c.addEventListener('pointerup', function (e) { if (e.pointerId === id) { lleva(e); id = null; } });
  c.addEventListener('pointercancel', function (e) { if (e.pointerId === id) id = null; });
  r.addEventListener('focus', function () { para(); r.value = Math.round(x); });
  r.addEventListener('input', function () { para(); pon(+r.value); });
});

/* Tira de fotos: se arrastra con el ratón */
$$('.tira').forEach(function (t) {
  var x0 = null, s0;
  t.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && t.scrollWidth > t.clientWidth) { x0 = e.clientX; s0 = t.scrollLeft; t.setPointerCapture(e.pointerId); } });
  t.addEventListener('pointermove', function (e) { if (x0 !== null) t.scrollLeft = s0 - (e.clientX - x0); });
  t.addEventListener('pointerup', function () { x0 = null; }); t.addEventListener('pointercancel', function () { x0 = null; });
});

/* La solicitud de visita se abre encima de la página */
function ventana(f, empieza) {
  var v = D.createElement('dialog'), hoja = D.createElement('div'), cab = D.createElement('div'), tit = D.createElement('p'), x = D.createElement('button'), hueco = D.createElement('div'), cur = $('#cursor'), cuerpo = f.cuerpo, avance = $('.avance', f), sale;
  v.id = 'ventana'; hoja.className = 'hoja'; cab.className = 'hoja-cab'; x.type = 'button'; x.setAttribute('aria-label', T.cerrar);
  tit.textContent = $('#visita h2').getAttribute('aria-label'); v.setAttribute('aria-label', tit.textContent); (function () { var a = D.createElement('span'), b = D.createElement('span'); a.className = 'tit-l'; b.className = 'tit-c'; a.textContent = tit.textContent; b.textContent = T.visita; tit.replaceChildren(a, b); })();
  x.innerHTML = '<svg viewBox="-20 -20 40 40" aria-hidden="true"><path d="M-1.3-18h2.6v15h-2.6zM-1.3 3h2.6v15h-2.6zM-18-1.3h15v2.6h-15zM3-1.3h15v2.6H3z"/></svg>'; cab.append(tit, x); hoja.appendChild(cab); v.appendChild(hoja); D.body.appendChild(v);
  function abre() {
    if (v.open) return; clearTimeout(sale); v.classList.remove('sale');
    hueco.style.height = cuerpo.offsetHeight + 'px'; cuerpo.replaceWith(hueco); cab.insertBefore(avance, x); hoja.appendChild(cuerpo); if (cur) { cur.className = ''; v.appendChild(cur); }
    H.classList.add('abierto'); v.showModal(); history.pushState({ visita: 1 }, ''); empieza();
  }
  function quita() { if (!v.open) return; v.classList.add('sale'); sale = setTimeout(function () { v.close(); recoge(); }, quieto ? 0 : 240); }
  function cierra() { if (history.state && history.state.visita) history.back(); else quita(); }
  function recoge() {
    if (!hueco.parentNode) return;
    v.classList.remove('sale'); H.classList.remove('abierto'); hueco.replaceWith(cuerpo); f.prepend(avance); if (cur) D.body.appendChild(cur);
    if (history.state && history.state.visita) history.back();
  }
  v.addEventListener('close', recoge);
  addEventListener('popstate', quita); x.onclick = cierra;
  v.addEventListener('cancel', function (e) { e.preventDefault(); cierra(); });
  v.addEventListener('pointerdown', function (e) { if (e.target === v) cierra(); });
  if (history.state && history.state.visita) history.replaceState(null, '');
  $$('a[href="#visita"]').forEach(function (a) { a.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); abre(); }); });
  try { if (sessionStorage.visita) { sessionStorage.removeItem('visita'); abre(); } } catch (e) {}
}
$$('a[href="index.html#visita"]').forEach(function (a) { a.addEventListener('click', function () { try { sessionStorage.visita = 1; } catch (e) {} }); });

/* Mapa para confirmar la dirección: Instituto Geográfico Nacional. Google Maps solo se abre si se pulsa el enlace. */
function mapa(tras, campo) {
  var caja = D.createElement('div'), marco = D.createElement('div'), pie = D.createElement('p'), preg = D.createElement('b'), a = D.createElement('a'), cred = D.createElement('small');
  caja.className = 'mapa'; caja.hidden = true; marco.className = 'mapa-marco'; marco.setAttribute('role', 'img'); preg.textContent = T['mapa-es']; a.textContent = T['mapa-abre']; a.href = 'https://www.google.com/maps'; a.target = '_blank'; a.rel = 'noopener noreferrer'; cred.textContent = T['mapa-cred'];
  pie.append(preg, a); caja.append(marco, pie); tras.after(caja);
  return function (o) {
    marco.textContent = ''; caja.hidden = !o; marco.hidden = false; if (campo) campo.value = ''; if (!o) return;
    var z = 17, m = Math.pow(2, z) * 256, r = o.lat * Math.PI / 180, x = (o.lng + 180) / 360 * m, y = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * m;
    a.href = 'https://www.google.com/maps/search/?api=1&query=' + o.lat.toFixed(6) + ',' + o.lng.toFixed(6); if (campo) campo.value = a.href;
    marco.setAttribute('aria-label', T['mapa-alt'] + ' ' + o.via + ', ' + o.pob);
    for (var i = Math.floor((x - 440) / 256); i * 256 < x + 440; i++) for (var j = Math.floor((y - 110) / 256); j * 256 < y + 110; j++) {
      var t = D.createElement('img'); t.alt = ''; t.referrerPolicy = 'no-referrer'; t.draggable = false; t.style.left = 'calc(50% + ' + Math.round(i * 256 - x) + 'px)'; t.style.top = 'calc(50% + ' + Math.round(j * 256 - y) + 'px)';
      t.onerror = function () { marco.hidden = true; };
      t.src = 'https://www.ign.es/wmts/ign-base?layer=IGNBaseTodo&style=default&tilematrixset=GoogleMapsCompatible&Service=WMTS&Request=GetTile&Version=1.0.0&Format=image/jpeg&TileMatrix=' + z + '&TileCol=' + i + '&TileRow=' + j; marco.appendChild(t);
    }
    var p = D.createElement('i'); p.innerHTML = '<svg viewBox="0 0 32 42" aria-hidden="true"><path d="M16 1C7.700 1 1 7.700 1 16c0 11 15 25 15 25s15-14 15-25C31 7.700 24.300 1 16 1z"/><circle cx="16" cy="16" r="5.500"/></svg>'; marco.append(p, cred);
  };
}

/* Sugerencias de dirección: CartoCiudad (IGN). Si no responde, se escribe a mano. */
function direcciones(c, enValencia) {
  var caja = D.createElement('div'), ul = D.createElement('ul'), pie = D.createElement('small'), vivo = D.createElement('p'), lista = [], act = -1, espera, pide, elegida = '';
  caja.className = 'sug'; caja.hidden = true; ul.id = c.id + '-lista'; ul.setAttribute('role', 'listbox'); ul.setAttribute('aria-label', T['dir-lista']); pie.textContent = T['dir-fuente'];
  vivo.className = 'ayuda dir-ok'; vivo.setAttribute('role', 'status');
  var panel = D.createElement('div'); panel.appendChild(ul); panel.appendChild(pie); caja.appendChild(panel); c.after(caja, vivo); var verMapa = mapa($('.acceso', c.parentNode) || vivo, c.form.elements.mapa), acceso = c.form.elements.acceso;
  c.autocomplete = 'off'; c.setAttribute('role', 'combobox'); c.setAttribute('aria-autocomplete', 'list'); c.setAttribute('aria-controls', ul.id); c.setAttribute('aria-expanded', 'false');
  var menor = /^(de|del|la|las|los|el|i|y|en|les|dels|els)$/;
  function bonito(s) { return s.toLowerCase().split(' ').map(function (w, i) { return i && menor.test(w) ? w : w.replace(/^([("]?(?:[dl]['’])?)(.)/, function (_, a, b) { return a + b.toUpperCase(); }); }).join(' '); }
  function lee(x) {
    if (!/^(callejero|portal)$/.test(x.type) || /^(SECTOR|LUGAR|ALDEA)$/i.test(x.tip_via || '')) return null;
    var via = x.address.replace(/\s*\([^()]*\)\s*$/, '').split(',')[0].trim(); if ((via.match(/\(/g) || []).length !== (via.match(/\)/g) || []).length) return null;
    var pob = x.poblacion && x.poblacion.indexOf(',') < 0 ? x.poblacion : x.muni, cp = x.type === 'portal' && /^\d{5}$/.test(x.postalCode || '') ? x.postalCode + ' ' : '';
    return { via: bonito(via), pob: cp + pob, n: x.type === 'portal' ? +x.portalNumber : 0, lat: +x.lat, lng: +x.lng };
  }
  function cierra() { clearTimeout(espera); if (pide) pide.abort(); pide = null; caja.hidden = true; act = -1; c.setAttribute('aria-expanded', 'false'); c.removeAttribute('aria-activedescendant'); }
  function marca(i) {
    act = i; [].forEach.call(ul.children, function (l, k) { l.setAttribute('aria-selected', k === i); });
    if (i < 0) c.removeAttribute('aria-activedescendant'); else c.setAttribute('aria-activedescendant', ul.children[i].id);
  }
  function elige(o) {
    cierra(); c.value = o.via + ', ' + o.pob; elegida = o.n ? c.value : ''; vivo.textContent = o.n ? '' : T['dir-num']; verMapa(o.n && o.lat && o.lng ? o : null);
    if (!o.n) c.value = o.via + ' , ' + o.pob;
    c.dispatchEvent(new Event('change', { bubbles: true })); if (o.n && acceso) { acceso.focus({ preventScroll: true }); return; } c.focus({ preventScroll: true }); var k = o.n ? c.value.length : o.via.length + 1; c.setSelectionRange(k, k);
  }
  function pinta(os) {
    lista = os; ul.textContent = ''; if (!os.length) { caja.hidden = true; c.setAttribute('aria-expanded', 'false'); return; }
    os.forEach(function (o, i) {
      var l = D.createElement('li'), a = D.createElement('b'), b = D.createElement('span'); l.id = ul.id + i; l.setAttribute('role', 'option'); a.textContent = o.via; b.textContent = o.pob; l.appendChild(a); l.appendChild(b);
      l.addEventListener('pointerdown', function (e) { e.preventDefault(); }); l.addEventListener('mousedown', function (e) { e.preventDefault(); }); l.addEventListener('click', function () { elige(o); }); ul.appendChild(l);
    });
    marca(-1); caja.classList.remove('busca'); caja.hidden = false; c.setAttribute('aria-expanded', 'true');
  }
  function trae(q, senal) {
    var u = new URLSearchParams({ q: q, limit: 10, no_process: 'municipio,provincia,comunidad autonoma,poblacion,toponimo,expendeduria,punto_recarga_electrica,ngbe,refcatastral,codpost,carretera' });
    if (enValencia()) u.set('municipio_filter', 'València'); else u.set('provincia_filter', 'València/Valencia');
    return fetch('https://www.cartociudad.es/geocoder/api/geocoder/candidates?' + u, { signal: senal, credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) { return r.ok ? r.text() : '[]'; }).then(function (t) { return (JSON.parse(t || '[]') || []).map(lee).filter(Boolean); });
  }
  async function busca() {
    var q = c.value.replace(/\s*,\s*/g, ' ').replace(/^\s*(c\/|c\.)\s*/i, 'calle ').replace(/^\s*(avda?|av)\.?\s+/i, 'avenida ').replace(/^\s*(pza|plz|pl)\.?\s+/i, 'plaza ').trim();
    var sin = q.replace(/^(calle|carrer|avenida|avinguda|plaza|plaça)\s+((de|del|la|las|los|el|les)\s+)*/i, ''), num = (q.match(/\s\d{1,3}(?=\s|$)/g) || []).pop();
    if (sin.length < 3 || /^(calle|carrer|avenida|avinguda|plaza|plaça)$/i.test(q)) return cierra();
    if (pide) pide.abort(); var yo = pide = new AbortController(), reloj = setTimeout(function () { yo.abort(); }, 9000);
    var llano = function (t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
    var tipo = q !== sin ? llano(q.split(' ')[0]).replace('avinguda', 'avenida').replace('carrer', 'calle').replace('placa', 'plaza') : '', pal = llano(sin).split(' ').filter(function (w) { return !menor.test(w); }), os = [];
    var nota = function (o) { var v = ' ' + llano(o.via + ' ' + o.pob).replace(/[^a-z0-9]+/g, ' '); return (tipo && llano(o.via).indexOf(tipo) === 0 ? 2 : 0) + pal.filter(function (w) { return v.indexOf(' ' + w) > -1; }).length * 3 - v.length / 100; };
    /* Enseña lo que va llegando: el servicio a veces tarda */
    var suma = function (r) {
      if (yo !== pide || D.activeElement !== c) return; os = os.concat(r); if (!os.length) return; var vistos = {};
      pinta(os.map(function (o) { return [nota(o), o]; }).filter(function (x) { return x[0] > 1; }).sort(function (a, b) { return b[0] - a[0]; }).map(function (x) { return x[1]; }).filter(function (o) { var k = o.via + o.pob; return vistos[k] ? false : vistos[k] = true; }).slice(0, 5));
    };
    var con = function (t, fil) { return trae(t, yo.signal).catch(function () { return []; }).then(function (r) { suma(fil(r)); }); };
    try {
      if (num) { var justo = function (r) { return r.filter(function (o) { return o.n === +num; }); }; await con(q, justo); if (!os.length && sin !== q && yo === pide) await con(sin, justo); }
      /* Algunas calles solo salen con número: se pide también el 1 y se le quita */
      else await Promise.all([con(sin, function (r) { return r.filter(function (o) { return !o.n; }); }), con(q + ' 1', function (r) { return r.filter(function (o) { return o.n === 1 && / 1$/.test(o.via); }).map(function (o) { return { via: o.via.replace(/ 1$/, ''), pob: o.pob.replace(/^\d{5} /, ''), n: 0 }; }); })]);
      if (yo === pide && !os.length) cierra();
    } finally { clearTimeout(reloj); }
  }
  c.addEventListener('input', function (e) { if (e.isComposing) return; clearTimeout(espera); if (pide) pide.abort(); pide = null; if (elegida && c.value.indexOf(elegida) === 0) return cierra(); elegida = ''; vivo.textContent = ''; verMapa(null); marca(-1); caja.classList.add('busca'); espera = setTimeout(busca, 260); });
  c.addEventListener('blur', cierra);
  c.addEventListener('keydown', function (e) {
    if (caja.hidden || caja.classList.contains('busca') || e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); marca((act + (e.key === 'ArrowDown' ? 1 : act < 0 ? 0 : -1) + lista.length) % lista.length); }
    else if (e.key === 'Enter' && act > -1) { e.preventDefault(); e.stopPropagation(); elige(lista[act]); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cierra(); }
  });
}

var LOCAL = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|.+\.local)$/.test(location.hostname);

/* Agenda de visitas. DIAS_VISITA: 0 domingo, 1 lunes ... 6 sábado. ANTELACION: días de margen desde hoy.
   Los días ocupados llegan de /api/dias, que lee Google Calendar. En local son inventados. */
var DIAS_VISITA = [1, 2, 3, 4, 5], ANTELACION = 2;
/* Horas de visita. HORAS: las de siempre. HORAS_DIA: días con otras horas, por ejemplo { 6: ['12:00'] } */
var HORAS = ['18:00'], HORAS_DIA = {}, llenos = {};
/* Festivos en Valencia: sin visitas. 'MM-DD' vale todos los años; con año, solo ese.
   Cada verano hay que añadir los del año siguiente: los de fecha variable y los dos locales. */
var FESTIVOS = ['01-01', '01-06', '05-01', '10-09', '10-12', '12-08', '12-25',
  '2027-01-22', '2027-03-19', '2027-03-26', '2027-03-29', '2027-04-05', '2027-11-01', '2027-12-06'];
function festivo(v) { return FESTIVOS.indexOf(v) > -1 || FESTIVOS.indexOf(v.slice(5)) > -1; }
/* Horas que quedan libres un día. Ocupado llega como '2027-01-09' (todo el día) o '2027-01-09 12:00' */
function horasLibres(v) { return !v ? HORAS : llenos[v] || festivo(v) ? [] : (HORAS_DIA[new Date(v + 'T12:00').getDay()] || HORAS).filter(function (h) { return !llenos[v + ' ' + h]; }); }
function ocupados() {
  if (LOCAL) {
    var en = function (n) { var d = new Date(); d.setDate(d.getDate() + n); return [d.getFullYear(), ('0' + (d.getMonth() + 1)).slice(-2), ('0' + d.getDate()).slice(-2)].join('-'); };
    return Promise.resolve([en(6), en(7), en(13), en(20)]);
  }
  return fetch('/api/dias', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { return Array.isArray(j.ocupados) ? j.ocupados : null; }).catch(function () { return null; });
}

/* Calendario a la vista: guarda el día en el campo de fecha del formulario */
function calendario(c, elegido) {
  var len = H.lang === 'en' ? 'en-GB' : 'es-ES', caja = D.createElement('div'), cab = D.createElement('div'), tit = D.createElement('p'), dias = D.createElement('div'), ini = new Date(), foco;
  ini = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + ANTELACION, 12); var tope = new Date(ini.getFullYear(), ini.getMonth() + 6, 0, 12), mes = new Date(ini.getFullYear(), ini.getMonth(), 1, 12);
  var iso = function (d) { return [d.getFullYear(), ('0' + (d.getMonth() + 1)).slice(-2), ('0' + d.getDate()).slice(-2)].join('-'); };
  var libre = function (d) { return d >= ini && d <= tope && DIAS_VISITA.indexOf(d.getDay()) > -1 && horasLibres(iso(d)).length > 0; };
  var primero = function (a, m) { for (var i = 1, z = new Date(a, m + 1, 0).getDate(); i <= z; i++) { var d = new Date(a, m, i, 12); if (libre(d)) return d; } return null; };
  var flecha = function (k, n, tr) { var b = D.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', T[k]); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + tr + '"/></svg>'; b.onclick = function () { mes = new Date(mes.getFullYear(), mes.getMonth() + n, 1, 12); foco = null; pinta(); }; return b; };
  var antes = flecha('mes-ant', -1, 'm15 5-7 7 7 7'), sig = flecha('mes-sig', 1, 'm9 5 7 7-7 7');
  caja.className = 'cal'; caja.setAttribute('role', 'group'); caja.setAttribute('aria-label', T['cal']); cab.className = 'cal-cab'; tit.setAttribute('aria-live', 'polite'); cab.append(tit, antes, sig); dias.className = 'cal-dias'; caja.append(cab, dias);
  c.hidden = true; c.after(caja);
  function pinta(enfoca) {
    var a = mes.getFullYear(), m = mes.getMonth(), t = mes.toLocaleDateString(len, { month: 'long', year: 'numeric' }); tit.textContent = t.charAt(0).toUpperCase() + t.slice(1);
    antes.disabled = new Date(a, m, 1) <= new Date(ini.getFullYear(), ini.getMonth(), 1); sig.disabled = new Date(a, m + 1, 1) > tope; dias.textContent = '';
    for (var s = 0; s < 7; s++) { var w = D.createElement('span'); w.setAttribute('aria-hidden', 'true'); w.textContent = new Date(2024, 0, 1 + s, 12).toLocaleDateString(len, { weekday: 'narrow' }); dias.appendChild(w); }
    var hueco = (new Date(a, m, 1).getDay() + 6) % 7, n = new Date(a, m + 1, 0).getDate(), uno = primero(a, m), activo = foco && libre(foco) && foco.getMonth() === m && foco.getFullYear() === a ? iso(foco) : c.value.slice(0, 7) === iso(mes).slice(0, 7) ? c.value : uno ? iso(uno) : '';
    for (var i = 1; i <= n; i++) (function (d) {
      var b = D.createElement('button'), v = iso(d); b.type = 'button'; b.textContent = d.getDate(); b.disabled = !libre(d); b.tabIndex = v === activo ? 0 : -1; b.setAttribute('aria-label', d.toLocaleDateString(len, { weekday: 'long', day: 'numeric', month: 'long' })); b.setAttribute('aria-pressed', v === c.value);
      if (d.getDate() === 1) b.style.gridColumnStart = hueco + 1;
      b.onclick = function () { c.value = v; foco = d; pinta(true); c.dispatchEvent(new Event('input', { bubbles: true })); elegido(); }; dias.appendChild(b);
      if (enfoca && v === activo) b.focus({ preventScroll: true });
    })(new Date(a, m, i, 12));
  }
  dias.addEventListener('keydown', function (e) {
    var k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!k || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault();
    var b = D.activeElement, d = new Date(mes.getFullYear(), mes.getMonth(), +b.textContent + k, 12); while (d >= ini && d <= tope && !libre(d)) d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + k, 12); if (!libre(d)) return; foco = d; mes = new Date(d.getFullYear(), d.getMonth(), 1, 12); pinta(true);
  });
  c.focus = function (o) { var b = $('.cal-dias [tabindex="0"]', caja); if (b) b.focus(o); };
  var abre = function () { while (!primero(mes.getFullYear(), mes.getMonth()) && new Date(mes.getFullYear(), mes.getMonth() + 1, 1) <= tope) mes = new Date(mes.getFullYear(), mes.getMonth() + 1, 1, 12); };
  abre(); pinta();
  if (LOCAL) { var av = D.createElement('p'); av.className = 'cal-prueba'; av.textContent = T['cal-prueba']; caja.appendChild(av); }
  c.agenda = function (l) {
    if (!l) return; llenos = {}; l.forEach(function (v) { llenos[v] = 1; }); if (c.value && !horasLibres(c.value).length) c.value = '';
    var en = dias.contains(D.activeElement); if (!c.value && !foco) abre(); pinta(en);
  };
  ocupados().then(c.agenda);
}

/* Pago de la visita (Stripe). En PAGO, los tipos de visita que se pagan. En modo prueba usa el enlace que no cobra. */
var PAGO = ['Reforma', 'Medición', 'Trabajo pequeño', 'Fachada o rehabilitación'], STRIPE = 'https://buy.stripe.com/eVqcN71rC5cHe8cgFB28800', STRIPE_PRUEBA = 'https://buy.stripe.com/test_dRmaEW5Mw4aJaIt3Tz0x200';

/* Formularios: una pregunta cada vez */
$$('.tf').forEach(function (f) {
  var ps = $$('.paso', f), n = 0, fin = ps.length - 1, ant = $('.ant', f), seg = $('.seg', f), espera;
  var visita = f.getAttribute('name') === 'visita', cu = $('.cuenta', f), ba = $('.barra', f), hasta = 0;
  /* La visita enseña todas las preguntas seguidas y enciende la siguiente al responder. El contacto va de una en una. */
  var seguido = visita && !!window.HTMLDialogElement; if (seguido) f.classList.add('seguido');
  var campos = function (p) { return $$('input,textarea', p); };
  var valor = function (p) { var c = campos(p); return c[0].type === 'radio' ? (c.filter(function (x) { return x.checked; })[0] || { value: '' }).value : c[0].value.trim(); };
  var dato = function (k) { var p = ps.filter(function (x) { return x.dataset.n === k; })[0]; return p ? valor(p) : ''; };
  var hoy = new Date(Date.now() + ANTELACION * 864e5), dia = $('[type=date]', f);
  if (dia) dia.min = [hoy.getFullYear(), ('0' + (hoy.getMonth() + 1)).slice(-2), ('0' + hoy.getDate()).slice(-2)].join('-');
  var paga = function () { return visita && PAGO.indexOf(dato('tipo')) > -1; }, enviar = $('.final .boton', f), txEnviar = enviar.textContent;
  function nota() {
    if (!visita) return ''; var t = dato('tipo'), z = dato('zona');
    return t === 'Reforma' ? T['n-reforma'] : t === 'Medición' ? T[z === 'Alrededores' ? 'n-med-a' : 'n-med-v'] : t === 'Trabajo pequeño' ? T['n-peq'] : t ? T['n-fach'] : '';
  }
  /* Casos comunes: solo los de lo elegido en la primera pregunta */
  var caso = f.elements.caso, grupos = caso ? $$('optgroup', caso) : [], tipoCaso = '';
  function casos() {
    var t = dato('tipo'); if (!caso || t === tipoCaso) return; tipoCaso = t; f.elements.mensaje.placeholder = T.ej[t] || f.elements.mensaje.placeholder; var v = caso.value, g = grupos.filter(function (x) { return x.label === t; })[0];
    caso.replaceChildren.apply(caso, [caso.options[0]].concat(g ? $$('option', g).map(function (o) { return o.cloneNode(true); }) : grupos)); caso.value = v; if (caso.selectedIndex < 0) caso.selectedIndex = 0;
  }
  /* Horas: solo las libres del día elegido */
  function horas() {
    if (!dia) return; var l = horasLibres(dia.value), k = 0;
    $$('.op', f).forEach(function (o) {
      var r = $('input', o); if (r.name !== 'franja') return; o.hidden = r.value !== 'Otra hora' && l.indexOf(r.value) < 0;
      if (o.hidden) r.checked = false; else $('kbd', o).textContent = String.fromCharCode(65 + k++);
    });
  }
  function mira(p) {
    var c = campos(p)[0], v = valor(p), m = '';
    if (p === ps[fin]) m = c.checked ? '' : T.casilla;
    else if (!v && caso && p.contains(caso)) m = !caso.value ? T['caso-vacio'] : caso.value === 'Otra cosa' ? T['caso-otro'] : '';
    else if (!v) m = c.required ? T[c.type === 'radio' ? 'elige' : c.type === 'date' ? 'dia-falta' : 'vacio'] : '';
    else if (c.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) m = T.correo;
    else if (c.type === 'tel' && v.replace(/\D/g, '').length < 9) m = T.tel;
    else if (!c.checkValidity()) m = c.validationMessage;
    return m;
  }
  function falla(p) {
    var c = campos(p)[0], m = mira(p);
    $('.error', p).textContent = m; campos(p).forEach(function (x) { if (m && x.name === c.name) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid'); });
    return m;
  }
  function resumen() {
    var dl = $('.resumen', f); dl.textContent = '';
    ps.slice(0, fin).forEach(function (p, i) {
      var v = valor(p); if (caso && p.contains(caso) && caso.value) v = caso.options[caso.selectedIndex].textContent + (v ? ' · ' + v : ''); if (!v) return; var r = $('input:checked', p), b = D.createElement('button'), a = D.createElement('span'), c = D.createElement('span');
      if (r) v = $('span', r.parentNode).textContent;  if (campos(p)[0].type === 'date') v = new Date(v + 'T12:00').toLocaleDateString(H.lang === 'en' ? 'en-GB' : 'es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
      if (p.dataset.n === 'franja') v = v.replace(/^(Sí|Yes), /, ''); if (/^(franja|dia)$/.test(p.dataset.n)) v = v.charAt(0).toUpperCase() + v.slice(1);
      if (p.dataset.n === 'direccion' && f.elements.acceso.value.trim()) v += ' · ' + f.elements.acceso.value.trim();
      if (p.dataset.n === 'franja' && f.elements.comentarios.value.trim()) v += ' · ' + f.elements.comentarios.value.trim();
      b.type = 'button'; a.textContent = p.dataset.corto; c.textContent = v; b.appendChild(a); b.appendChild(c); b.onclick = function () { va(i, true); }; dl.appendChild(b);
    });
  }
  function cuentas(q) {
    var fu = D.createElement('b'); ba.style.setProperty('--p', q); fu.textContent = Math.round(q * 100) + (H.lang === 'en' ? '%' : ' %'); cu.replaceChildren(fu);
  }
  function cierre() {
    resumen(); enviar.textContent = paga() ? T['b-pago'] : txEnviar; var co = $('.condic', f);
    if (co) { co.hidden = !paga(); $$('[data-t]', co).forEach(function (x) { x.hidden = x.dataset.t.split('|').indexOf(dato('tipo')) < 0; }); }
  }
  function saluda(p) { var q = $('[data-q]', p), nom = dato('nombre').split(' ')[0]; if (q && nom) q.textContent = q.dataset.q.replace('{nombre}', nom); }

  /* Lámina que acompaña: cambia con el tipo de trabajo y resume lo elegido */
  var linea, fotos = {}, previa = '', vista = false;
  if (seguido) (function () {
    var v = D.createElement('div'), m = D.createElement('div'); v.className = 'acompana'; v.setAttribute('aria-hidden', 'true'); m.className = 'acompana-foto';
    var pon = function (k, l) { l = l.cloneNode(true); m.appendChild(l); var ns = $$('.n', l), o = function (x) { return parseFloat(x.style.getPropertyValue('--i')) || 0; }; fotos[k] = { l: l, ns: ns.sort(function (a, b) { return o(a) - o(b); }) }; };
    pon('', $('#lamina-visita').content.firstElementChild); $$('.dibujo').forEach(function (a) { pon(a.dataset.tipo, $('.lamina', a)); });
    new IntersectionObserver(function (es, io) { if (es[es.length - 1].isIntersecting) { vista = true; io.disconnect(); dibuja(); } }, { threshold: .3 }).observe(m);
    /* al pasar por una opción, antes de elegir, se ve ese trabajo terminado */
    $$('[data-n=tipo] .op', f).forEach(function (o) { ['pointerenter', 'pointerleave'].forEach(function (ev) { o.addEventListener(ev, function (e) { if (e.pointerType === 'touch') return; previa = ev === 'pointerenter' ? $('input', o).value : ''; dibuja(); }); }); });
    linea = D.createElement('p'); v.append(m, linea);
    var c = D.createElement('div'), av = D.createElement('div'); c.className = 'compra'; av.className = 'avance'; av.append(cu, ba); f.prepend(av); f.replaceWith(c); c.append(v, f); f.cuerpo = c;
  })();
  /* Sin elegir nada, la visita. Al elegir, ese trabajo se construye con cada respuesta y queda entero al final */
  function dibuja() {
    if (!seguido) return; var t = dato('tipo'), q = t || previa, k = fotos[q] ? q : '', nuevas = 0;
    Object.keys(fotos).forEach(function (x) { fotos[x].l.classList.toggle('on', x === k); });
    var ns = fotos[k].ns, tope = !vista ? 0 : t && k ? Math.max(1, Math.ceil(ns.length * hasta / fin)) : ns.length;
    ns.forEach(function (p, j) { var ya = j < tope; if (ya === p.classList.contains('ya')) return; p.style.setProperty('--d', ya ? nuevas++ : 0); p.classList.toggle('ya', ya); });
  }
  function acompana() {
    dibuja();
    var t = dato('tipo'), l = [], r = function (k) { var x = $('input[name=' + k + ']:checked', f); return x ? $('span', x.parentNode).textContent : ''; };
    if (t) l.push(r('tipo')); if (caso && caso.value && caso.value !== 'Otra cosa') l.push(caso.options[caso.selectedIndex].textContent); if (dato('zona')) l.push(r('zona'));
    if (dia.value) l.push(new Date(dia.value + 'T12:00').toLocaleDateString(H.lang === 'en' ? 'en-GB' : 'es-ES', { weekday: 'long', day: 'numeric', month: 'long' }) + (/^\d/.test(dato('franja')) ? ', ' + dato('franja') : ''));
    var b = D.createElement('b'); b.textContent = T.tuvisita; linea.textContent = T['vis-que']; if (l.length) linea.replaceChildren(b, ' ' + l.map(function (x) { return x.replace(/ /g, '\u00a0'); }).join(' · '));
  }
  /* Qué preguntas están encendidas: hasta la primera sin responder */
  function repasa() {
    casos(); horas(); hasta = ps.findIndex(function (p, k) { return k === fin || mira(p); });
    ps.forEach(function (p, k) { p.inert = k > hasta; p.classList.toggle('espera', k > hasta); p.classList.toggle('lejos', k > hasta + 1); p.classList.toggle('on', k === n); $('.nota', p).textContent = k === fin && paga() ? T['n-pago'] : p.dataset.n === 'direccion' ? nota() : ''; });
    cuentas(hasta / ps.length); acompana(); if (hasta === fin) cierre();
  }
  function lleva(p, foco) {
    var h = f.closest('.hoja'), r = p.getBoundingClientRect(), arriba = $(h ? '.hoja-cab' : '.cab', h || D).getBoundingClientRect().bottom + (h ? 0 : $('.avance', f).offsetHeight), libre = innerHeight - arriba;
    (h || window).scrollTo({ top: (h ? h.scrollTop : scrollY) + r.top - arriba - lim((libre - r.height) / 2, 28, 150), behavior: quieto || !foco ? 'auto' : 'smooth' });
    var c = p === ps[fin] ? $('.preg', p) : fino ? $('input:checked', p) || $('select', p) || campos(p)[0] : null; if (c) c.focus({ preventScroll: true });
  }
  function va(i, foco) {
    if (seguido) { clearTimeout(espera); repasa(); n = lim(i, 0, hasta); ps.forEach(function (p, k) { p.classList.toggle('on', k === n); saluda(p); }); if (foco) lleva(ps[n], true); return; }
    clearTimeout(espera); n = lim(i, 0, fin);
    ps.forEach(function (p, k) { p.classList.toggle('on', k === n); p.classList.toggle('fue', k < n); p.inert = k !== n; });
    cuentas(n / ps.length); ant.disabled = !n; seg.disabled = n === fin;
    casos(); horas(); var p = ps[n]; saluda(p); if (n === fin) cierre();
    $('.nota', p).textContent = n === fin && paga() ? T['n-pago'] : p.dataset.n === 'direccion' || n === fin ? nota() : '';
    if (foco) setTimeout(function () { var c = n === fin ? $('.preg', p) : $('input:checked', p) || $('select', p) || campos(p)[0]; c.focus({ preventScroll: true }); var h = f.closest('.hoja'); if (h) { h.scrollTop = 0; return; } var r = f.getBoundingClientRect(); if (r.top < 60 && innerWidth < 1200 || r.top > innerHeight * .7) scrollTo({ top: scrollY + r.top - 90, behavior: quieto ? 'auto' : 'smooth' }); }, 130);
  }
  function sigue() { if (falla(ps[n])) { var c = $('input:checked', ps[n]) || campos(ps[n])[0]; c.focus({ preventScroll: true }); return; } if (!seguido) return va(n + 1, true); repasa(); va(hasta, true); }
  ant.onclick = function () { va(n - 1, true); }; seg.onclick = sigue; $$('.ir', f).forEach(function (b) { b.onclick = sigue; });
  /* Al elegir pasa sola a la siguiente, salvo si hay comentarios que escribir */
  function solo() {
    clearTimeout(espera); if (!seguido) { if (!$('.comenta', ps[n])) espera = setTimeout(sigue, 380); return; }
    espera = setTimeout(function () {
      if (dato(ps[n].dataset.n) === 'Otra hora') { $('.comenta textarea', ps[n]).focus({ preventScroll: true }); return; }
      repasa(); if (hasta < fin) sigue();
    }, 320);
  }
  if (seguido) {
    ps.forEach(function (p, k) { ['focusin', 'pointerdown'].forEach(function (ev) { p.addEventListener(ev, function () { if (n === k) return; n = k; ps.forEach(function (x, z) { x.classList.toggle('on', z === k); }); }); }); });
    ['input', 'change'].forEach(function (ev) { f.addEventListener(ev, repasa); });
  }
  $$('.op', f).forEach(function (o) { o.addEventListener('pointerup', solo); });
  f.addEventListener('input', function (e) { var p = e.target.closest('.paso'); if (p) $('.error', p).textContent = ''; });
  f.addEventListener('keydown', function (e) {
    if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
    var c = e.target, op = $$('.op:not([hidden])', ps[n]);
    if (e.key === 'Enter' && n < fin && !e.shiftKey && /INPUT|TEXTAREA/.test(c.tagName)) { e.preventDefault(); sigue(); }
    else if (!seguido && op.length && c.tagName !== 'TEXTAREA' && !e.metaKey && !e.ctrlKey && !e.altKey && /^[a-z]$/i.test(e.key)) { var o = op[e.key.toUpperCase().charCodeAt(0) - 65]; if (o) { e.preventDefault(); $('input', o).checked = true; $('input', o).focus({ preventScroll: true }); solo(); } }
  });
  f.addEventListener('submit', async function (e) {
    e.preventDefault(); if (seguido) n = fin; if (n < fin) return sigue(); if (falla(ps[fin])) return;
    var mal = ps.findIndex(function (p, i) { return i < fin && falla(p); }); if (mal > -1) return va(mal, true);
    var b = $('.final .boton', f), er = $('.final .error', f), local = LOCAL;
    b.disabled = true; er.textContent = T.enviando;
    var cobra = paga(), ref = '';
    /* Antes de pagar, mira otra vez si el día sigue libre */
    if (visita && dia) { dia.agenda(await ocupados()); if (!dia.value) { b.disabled = false; er.textContent = ''; var pd = ps.findIndex(function (p) { return p.contains(dia); }); va(pd, true); $('.error', ps[pd]).textContent = T['dia-lleno']; return; } }
    if (visita) { ref = 'JB-' + Array.from(crypto.getRandomValues(new Uint8Array(8))).map(function (x) { return 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]; }).join('') + '-' + dia.value.replace(/-/g, '') + '-' + (dato('franja') === 'Otra hora' ? 'otra' : dato('franja').replace(':', '')); f.elements.referencia.value = ref; f.elements.estado.value = cobra ? 'PENDIENTE DE PAGO: comprobar en Stripe' : 'Sin pago'; }
    try {
      if (!local) { var r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(f)).toString() }); if (!r.ok) throw 0; }
      if (cobra) alPago(local, ref); else gracias(local);
    } catch (x) { er.textContent = T.fallo; b.disabled = false; }
  });
  function alInicio() { var h = f.closest('.hoja'); if (h) h.scrollTop = 0; else if (seguido) scrollTo({ top: scrollY + f.cuerpo.getBoundingClientRect().top - 72, behavior: 'auto' }); }
  /* La solicitud queda pendiente hasta que Stripe confirma el pago */
  function alPago(local, ref) {
    var u = (local ? STRIPE_PRUEBA : STRIPE) + '?client_reference_id=' + ref + '&locale=' + (H.lang === 'en' ? 'en' : 'es');
    var g = D.createElement('div'), p = D.createElement('p'), q = D.createElement('p'), a = D.createElement('a'); g.className = 'gracias'; g.tabIndex = -1;
    p.className = 'preg'; p.textContent = T.okp; q.textContent = T.okp2; a.className = 'boton'; a.href = u; a.textContent = T['ir-pago']; g.append(p, q);
    if (local) { var t = D.createElement('p'); t.textContent = T['prueba-pago']; g.appendChild(t); }
    g.appendChild(a); $('.pasos-tf', f).replaceWith(g); $('.flechas', f).remove(); g.focus({ preventScroll: true }); alInicio();
    setTimeout(function () { location.assign(u); }, 2500);
  }
  function gracias(local) {
    var g = D.createElement('div'); g.className = 'gracias'; g.tabIndex = -1; g.appendChild($('.logo .iso').ownerSVGElement.cloneNode(true)); var s = g.firstChild; s.setAttribute('class', ''); s.setAttribute('viewBox', '81.26 152.74 313.07 313.07'); $$('path', s).forEach(function (p) { p.remove(); });
    var p = D.createElement('p'); p.className = 'preg'; p.textContent = visita ? T.okv : T.okc; g.appendChild(p);
    if (visita) { var a = D.createElement('a'); a.className = 'boton'; a.target = '_blank'; a.rel = 'noopener'; a.href = 'https://wa.me/34623004942?text=' + encodeURIComponent(T.waf); a.textContent = T.fotos; g.appendChild(a); }
    if (local) { var t = D.createElement('p'); t.textContent = T.prueba; g.appendChild(t); }
    cuentas(1); $('.pasos-tf', f).replaceWith(g); $('.flechas', f).remove(); g.focus({ preventScroll: true });
  }
  var dir = $('input[name=direccion]', f); if (dir) direcciones(dir, function () { return dato('zona') !== 'Alrededores'; });
  if (dia) calendario(dia, function () { if (seguido) return solo(); clearTimeout(espera); espera = setTimeout(sigue, 420); });
  va(0);
  if (visita && $('[data-tipo]')) $$('[data-tipo]').forEach(function (a) { a.addEventListener('click', function () { if (!$('.flechas', f)) return; var r = $('input[value="' + a.dataset.tipo + '"]', f); if (r && !r.checked) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } }); });
  if (seguido) ventana(f, function () { if ($('.flechas', f)) { repasa(); va(hasta); if (hasta) lleva(ps[hasta], false); } });
});
})();

/* Cookies: Analytics y Clarity solo entran si la persona acepta, y nunca en local ni en pruebas */
(function () {
  var v = document.getElementById('galletas'), aj = document.getElementById('ajustes'), H = document.documentElement, ANO = 31536e6;
  if (!v) return;
  var lee = function () { try { var p = (localStorage.cookies || '').split('|'); return Date.now() - p[1] < ANO ? p[0] : ''; } catch (e) { return ''; } };
  var carga = function (u) { var s = document.createElement('script'); s.async = true; s.src = u; document.head.appendChild(s); };
  function mide() {
    if (!/^(www\.)?juntablanca\.com$/.test(location.hostname) || window.gtag) return;
    window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    window.gtag('js', new Date()); window.gtag('config', 'G-RKF6TN90WR', { allow_google_signals: false, allow_ad_personalization_signals: false });
    carga('https://www.googletagmanager.com/gtag/js?id=G-RKF6TN90WR');
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
    carga('https://www.clarity.ms/tag/ydaf43rt6z');
  }
  function borra() {
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim(); if (!/^(_ga|_clck|_clsk)/.test(n)) return;
      ['', ';domain=' + location.hostname, ';domain=.' + location.hostname.replace(/^www\./, '')].forEach(function (d) { document.cookie = n + '=;max-age=0;path=/' + d; });
    });
  }
  function pregunta(si) { v.hidden = !si; H.classList.toggle('pregunta', si); }
  v.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var antes = lee();
    try { localStorage.cookies = b.value + '|' + Date.now(); } catch (x) {}
    pregunta(false); if (b.value === 'si') mide(); else { borra(); if (antes === 'si') location.reload(); }
  });
  aj.hidden = false; aj.addEventListener('click', function () { pregunta(true); v.querySelector('button').focus(); });
  if (lee() === 'si') mide(); else if (!lee()) pregunta(true);
})();
}));
