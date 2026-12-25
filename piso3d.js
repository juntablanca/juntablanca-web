/* El piso de «Quiénes somos», en 3D y sin librerías. Se gira arrastrando o con las flechas.
   Medidas en metros: x e y en planta, z hacia arriba. Si no hay WebGL se queda el dibujo fijo. */
/* Safari puede ejecutar esto antes de tener los estilos: sin ellos no hay colores ni medidas, así que se espera a la hoja */
(function (arranca) {
var hoja = document.querySelector('link[rel=stylesheet]'), hecho = false;
function ya() { if (!hecho) { hecho = true; arranca(); } }
if (!hoja || hoja.sheet) ya(); else { hoja.addEventListener('load', ya); hoja.addEventListener('error', ya); addEventListener('load', ya); }
}(function () {
'use strict';
var fig = document.querySelector('.casa'); if (!fig) return;
var marco = fig.querySelector('.casa-marco'), lienzo = document.createElement('canvas'), H = document.documentElement;
var gl = lienzo.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }); if (!gl) return;
var quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- modelo ---------- */
/* colores: 0-2 existente (arriba, y, x) · 3-5 nuevo · 6 vidrio · 7 trazo · 8 trazo suave · 9 trazo blanco · 10 mampara · 11-13 tabiques del baño, translúcidos */
var F = [], R = [], turno = 0, muro = -1, dx = 0, ALTO = 2.6, G = .3, S = .004;
function cara(p, m) { for (var i = 1; i < p.length - 1; i++) [p[0], p[i], p[i + 1]].forEach(function (q) { F.push(q[0] + dx, q[1], q[2], m, turno, muro); }); }
function raya(a, b, m, w) {
  [[a, b, 1], [a, b, -1], [b, a, -1], [b, a, -1], [a, b, -1], [b, a, 1]].forEach(function (v) { R.push(v[0][0] + dx, v[0][1], v[0][2], v[1][0] + dx, v[1][1], v[1][2], v[2], m, turno, muro, w || 1); });
}
function borde(p, m, w) { p.forEach(function (q, i) { raya(q, p[(i + 1) % p.length], m, w); }); }
function rect(eje, k, a0, b0, a1, b1) { return [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(function (q) { return eje === 'x' ? [k, q[0], q[1]] : eje === 'y' ? [q[0], k, q[1]] : [q[0], q[1], k]; }); }
function plano(p, m, t) { cara(p, m); borde(p, t); }
function caja(x0, y0, z0, x1, y1, z1) {
  var n = turno ? 3 : 0, t = turno ? 9 : 7;
  cara(rect('z', z1, x0, y0, x1, y1), n); cara(rect('z', z0, x0, y0, x1, y1), n);
  [y0, y1].forEach(function (y) { cara(rect('y', y, x0, z0, x1, z1), n + 1); }); [x0, x1].forEach(function (x) { cara(rect('x', x, y0, z0, y1, z1), n + 2); });
  borde(rect('z', z1, x0, y0, x1, y1), t); borde(rect('z', z0, x0, y0, x1, y1), t);
  [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(function (q) { raya([q[0], q[1], z0], [q[0], q[1], z1], t); });
}
function aro(x, y, z, r, n) { var p = []; for (var i = 0; i < n; i++) p.push([x + r * Math.cos(i / n * 2 * Math.PI), y + r * Math.sin(i / n * 2 * Math.PI), z]); return p; }
function tubo(x, y, z0, z1, r) {
  var n = 32, a = aro(x, y, z0, r, n), b = aro(x, y, z1, r, n), c = turno ? 3 : 0, t = turno ? 9 : 7;
  a.forEach(function (q, i) { var j = (i + 1) % n; cara([q, a[j], b[j], b[i]], c + 1); });
  cara(b, c); borde(b, t); borde(a, t);
}
/* muro sin aristas propias: las líneas se dibujan aparte, solo donde la masa cambia de plano */
function bloque(n, x0, y0, z0, x1, y1) {
  muro = n; cara(rect('z', ALTO, x0, y0, x1, y1), 0); cara(rect('z', z0, x0, y0, x1, y1), 0);
  [y0, y1].forEach(function (y) { cara(rect('y', y, x0, z0, x1, ALTO), 1); }); [x0, x1].forEach(function (x) { cara(rect('x', x, y0, z0, y1, ALTO), 2); });
}
function doble(n, a, b) { muro = n; [0, ALTO].forEach(function (z) { raya([a[0], a[1], z], [b[0], b[1], z], 7); }); }
function cima(n, a, b) { muro = n; raya([a[0], a[1], ALTO], [b[0], b[1], ALTO], 7); }
function canto(n, q, z) { muro = n; raya([q[0], q[1], 0], [q[0], q[1], z || ALTO], 7); }
/* encuentro del muro a con el b, que hace la esquina. Si miden lo mismo no hay junta; si no, se ve el escalón.
   100 junta · 200 arista del que llega · 300 rincón (la cifra lleva los dos muros) */
function esquina(a, b, dentro, fuera) { var k = a * 10 + b; doble(100 + k, dentro, fuera); canto(100 + k, fuera); canto(200 + k, dentro); canto(300 + k, dentro); }
/* hueco: marco, hojas y vidrio, por dentro y por fuera del muro */
function hueco(eje, dentro, fuera, a0, a1, z0, z1, hojas, trav) {
  [[dentro, 1], [fuera, -1]].forEach(function (l) {
    var k = l[0] + l[1] * S, k2 = k + l[1] * S, w = (a1 - a0 - .12) / hojas; plano(rect(eje, k, a0, z0, a1, z1), 0, 7);
    for (var h = 0; h < hojas; h++) {
      var a = a0 + .06 + w * h; plano(rect(eje, k2, a + .04, z0 + .1, a + w - .04, z1 - .1), 6, 7);
      trav.forEach(function (t) { var p = rect(eje, k2, a + .04, z0 + (z1 - z0) * t, a + w - .04, z1); raya(p[0], p[1], 7); });
    }
  });
}

(function modela() {
  var i, j, k, x, y, z, g;
  /* vivienda de 8,20 x 5,00 m por dentro. Forjado y suelo de tablas */
  /* el forjado y los muros de fachada son un solo volumen: sin línea entre ellos, salvo en el umbral de la puerta */
  (function () {
    var a = -G, b = 8.2 + G, c = 5 + G, f = -.28, q = [[a, a], [b, a], [b, c], [a, c]];
    cara(rect('z', 0, a, a, b, c), 0); cara(rect('z', f, a, a, b, c), 0); [a, c].forEach(function (y) { cara(rect('y', y, a, f, b, 0), 1); }); [a, b].forEach(function (x) { cara(rect('x', x, a, f, c, 0), 2); });
    borde(rect('z', f, a, a, b, c), 7); q.forEach(function (p) { raya([p[0], p[1], f], [p[0], p[1], 0], 7); }); raya([2.9, c, 0], [3.8, c, 0], 7);
  }());
  for (k = 1; k < 13; k++) { raya([0, .4 * k, S], [4.4, .4 * k, S], 8, .75); raya([k < 6 ? 6.6 : 4.4, .4 * k, S], [8.2, .4 * k, S], 8, .75); }
  for (k = 0; k < 13; k++) for (j = 1; j < 3; j++) { x = 1.5 * j + (k % 3) * .5; if (x < 4.4) raya([x, .4 * k, S], [x, Math.min(5, .4 * k + .4), S], 8, .75); }
  raya([3.8, 5, S], [3.8, 4.1, S], 7);
  for (i = 0; i < 12; i++) { g = function (t) { var a = -Math.PI / 2 - t * Math.PI / 24; return [3.8 + .9 * Math.cos(a), 5 + .9 * Math.sin(a), S]; }; raya(g(i), g(i + 1), 7); }
  /* muros: los que quedan delante de la vista se cortan bajos */
  var X = 8.2, Y = 5, XG = X + G, YG = Y + G;
  bloque(0, -G, -G, 0, 0, YG); bloque(1, 0, -G, 0, XG, 0); bloque(2, X, 0, 0, XG, YG); bloque(3, 0, Y, 0, 2.9, YG); bloque(3, 3.8, Y, 0, X, YG); bloque(4, 2.9, Y, 2.1, 3.8, YG);
  cima(0, [-G, -G], [-G, YG]); doble(0, [0, 0], [0, Y]); cima(0, [-G, -G], [0, -G]); cima(0, [-G, YG], [0, YG]); canto(0, [-G, -G]); canto(0, [-G, YG]);
  cima(1, [0, -G], [XG, -G]); doble(1, [0, 0], [X, 0]); cima(1, [XG, -G], [XG, 0]); canto(1, [XG, -G]);
  cima(2, [XG, 0], [XG, YG]); doble(2, [X, 0], [X, Y]); cima(2, [X, YG], [XG, YG]); canto(2, [XG, YG]);
  esquina(1, 0, [0, 0], [0, -G]); esquina(2, 1, [X, 0], [XG, 0]); esquina(3, 2, [X, Y], [X, YG]); esquina(3, 0, [0, Y], [0, YG]);
  [Y, YG].forEach(function (y) {
    var l = y === Y ? doble : cima; l(3, [0, y], [2.9, y]); l(3, [3.8, y], [X, y]); canto(3, [2.9, y], 2.1); canto(3, [3.8, y], 2.1);
    muro = 4; [2.1, ALTO].forEach(function (z) { raya([2.9, y, z], [3.8, y, z], 7); });
  });
  [2.9, 3.8].forEach(function (x) { muro = 3; raya([x, Y, 0], [x, YG, 0], 7); muro = 4; raya([x, Y, 2.1], [x, YG, 2.1], 7); muro = 433; raya([x, Y, ALTO], [x, YG, ALTO], 7); }); muro = -1;
  muro = 0; hueco('x', 0, -G, .9, 2.1, .02, 2.3, 2, [.34, .67]); hueco('x', 0, -G, 3.1, 4.3, .02, 2.3, 2, [.34, .67]); muro = -1;
  dx = -.6; /* desde aquí, baño y vestidor se corren 60 cm hacia la cocina */
  /* 1 suelo del baño */
  turno = 1; cara(rect('z', S, 5.15, 0, 7.05, 2.2), 3); cara(rect('z', S, 6, 2.2, 6.8, 2.35), 3);
  for (k = 1; k < 7; k++) raya([5.15 + 1.9 * k / 7, .8, 2 * S], [5.15 + 1.9 * k / 7, 2.2, 2 * S], 9, .8);
  for (k = 1; k < 5; k++) raya([5.15, .8 + .28 * k, 2 * S], [7.05, .8 + .28 * k, 2 * S], 9, .8);
  raya([6.8, 2.2, 3 * S], [6.8, 1.4, 3 * S], 9, 1.4);
  for (i = 0; i < 12; i++) { g = function (t) { var a = -Math.PI / 2 - t * Math.PI / 24; return [6.8 + .8 * Math.cos(a), 2.2 + .8 * Math.sin(a), 3 * S]; }; raya(g(i), g(i + 1), 9, 1.4); }
  /* 2 cocina de pared a pared, 4,40 m. Desde el balcón: apoyo 60 · placa con horno 60 · preparación, cajones 80 ·
     fregadero 60 · lavavajillas 60 · nevera 60 · despensa 60 (las columnas, lejos de la luz) */
  dx = 0; turno = 2; caja(0, 0, 0, 3.2, .6, .92); y = .6 + S;
  var v = function (x, a, b) { raya([x, y, a], [x, y, b], 9); }, h = function (a, b, z) { raya([a, y, z], [b, y, z], 9); };
  h(0, 4.4, .1); h(0, 3.2, .87); [.6, 1.2, 2, 2.6].forEach(function (x) { v(x, .1, .87); }); v(.52, .62, .78); v(2.08, .62, .78);
  h(1.2, 2, .36); h(1.2, 2, .62); [.29, .55, .8].forEach(function (z) { h(1.42, 1.78, z); });
  h(2.72, 3.08, .8); h(.6, 1.2, .74); plano(rect('y', y, .68, .22, 1.12, .6), 5, 9); h(.7, 1.1, .67);
  plano(rect('z', .92 + S, .64, .07, 1.16, .53), 5, 9);
  [[.78, .19], [1.02, .19], [.78, .41], [1.02, .41]].forEach(function (p) { borde(aro(p[0], p[1], .92 + 2 * S, .08, 20), 9); });
  plano(rect('z', .92 + S, 2.06, .14, 2.54, .5), 5, 9);
  raya([2.3, .08, .92], [2.3, .08, 1.24], 4, 1.6); raya([2.3, .08, 1.24], [2.3, .28, 1.24], 4, 1.6); raya([2.3, .28, 1.24], [2.3, .28, 1.16], 4, 1.6);
  /* 3 columnas, campana y balda */
  turno = 3; caja(3.2, 0, 0, 3.8, .6, 2.2); caja(3.8, 0, 0, 4.4, .6, 2.2); h(3.2, 4.4, .1); h(3.2, 3.8, .8); v(3.28, .9, 1.3); v(3.28, .5, .7); v(3.88, .9, 1.3);
  muro = 1; caja(.6, 0, 1.6, 1.2, .34, 1.7); caja(.78, 0, 1.7, 1.02, .24, 2.45);
  caja(1.4, 0, 1.5, 3, .26, 1.56); caja(1.6, .05, 1.56, 1.72, .22, 1.82); caja(1.72, .05, 1.56, 1.8, .22, 1.76); tubo(2.75, .14, 1.56, 1.68, .1); muro = -1;
  /* 4 armario que separa el dormitorio */
  dx = -.6; turno = 4; caja(5, 3.2, 0, 5.6, 5, 2.2);
  x = 5.6 + S; z = .45; /* puertas solo por delante; tapa y trasera lisas */
  for (k = 1; k < 4; k++) raya([x, 3.2 + z * k, .08], [x, 3.2 + z * k, 2.12], 9);
  raya([x, 3.2, .08], [x, 5, .08], 9); raya([x, 3.2, 2.12], [x, 5, 2.12], 9);
  for (k = 0; k < 4; k++) { j = 3.2 + z * k + (k % 2 ? .07 : z - .07); raya([x, j, .95], [x, j, 1.2], 9); }
  /* Baño de 1,90 x 2,20 m (4,2 m²). Desde la puerta: inodoro suspendido · lavabo 60 · ducha 190 x 80 al fondo. El agua, en el tabique de la cocina.
     5 mueble con lavabo y espejo */
  turno = 5; caja(5.15, .8, .4, 5.6, 1.4, .85); x = 5.6 + S; raya([x, .8, .62], [x, 1.4, .62], 9); raya([x, .98, .56], [x, 1.22, .56], 9); raya([x, .98, .79], [x, 1.22, .79], 9);
  tubo(5.4, 1.1, .85, .96, .17); borde(aro(5.4, 1.1, .96 + S, .13, 28), 9); raya([5.19, 1.1, .85], [5.19, 1.1, 1.1], 4, 1.6); raya([5.19, 1.1, 1.1], [5.32, 1.1, 1.1], 4, 1.6);
  caja(5.15, .8, 1.05, 5.17, 1.4, 1.9); plano(rect('x', 5.17 + S, .84, 1.09, 1.36, 1.86), 3, 9);
  /* 6 inodoro con cisterna oculta, y ducha a ras de suelo */
  turno = 6; caja(5.15, 1.4, 0, 5.33, 2.2, 1.1); plano(rect('x', 5.33 + S / 2, 1.4, 0, 2.2, 1.1), 3, 9); plano(rect('x', 5.33 + S, 1.68, .84, 1.92, .98), 4, 9); raya([5.33 + 2 * S, 1.8, .84], [5.33 + 2 * S, 1.8, .98], 9);
  var taza = function (m, z) { var p = [[5.33, 1.8 - m, z], [5.33, 1.8 + m, z]]; for (i = 0; i <= 16; i++) p.push([5.65 + m * 1.15 * Math.sin(i * Math.PI / 16), 1.8 + m * Math.cos(i * Math.PI / 16), z]); return p; };
  var ta = taza(.15, .14), tb = taza(.18, .4), tc = taza(.18, .44);
  ta.forEach(function (q, i) { var j = (i + 1) % ta.length; if (i) { cara([q, ta[j], tb[j], tb[i]], 5); cara([tb[i], tb[j], tc[j], tc[i]], 5); } });
  cara(tc, 4); borde(ta, 9); borde(tb, 9, .8); borde(tc, 9);
  caja(5.15, 0, 0, 7.05, .8, .03); plano(rect('z', .03 + S, 5.35, .08, 6.85, .14), 5, 9);
  raya([5.75, .05, 1], [5.75, .05, 2.12], 4, 1.8); raya([5.75, .05, 2.12], [5.75, .4, 2.12], 4, 1.8); tubo(5.75, .4, 2.08, 2.11, .14); caja(5.66, 0, 1.02, 5.84, .07, 1.08);
  /* 7 vestidor: un solo frente empotrado, de pared a pared y hasta arriba. Puertas 40 · hueco abierto 80 con barra y cajones · puertas 40 */
  turno = 7; y = .6 + S; h = function (a, b, z) { raya([a, y, z], [b, y, z], 9); };
  [[7.205, 7.6, 7.53], [8.4, 8.795, 8.47]].forEach(function (m) { caja(m[0], 0, 0, m[1], .6, ALTO); h(m[0], m[1], .08); v(m[2], 1, 1.3); });
  caja(7.6, 0, 0, 8.4, .6, .8); [.08, .44].forEach(function (z) { h(7.6, 8.4, z); }); [.36, .72].forEach(function (z) { h(7.85, 8.15, z); });
  caja(7.6, 0, 2.2, 8.4, .6, ALTO); caja(7.6, 0, .8, 8.4, .03, 2.2); raya([7.6, .3, 2.06], [8.4, .3, 2.06], 9, 1.6);
  [[7.7, 1.2], [7.78, 1.05], [7.86, 1.25], [7.94, 1.1], [8.08, 1.3], [8.16, 1.15]].forEach(function (p) { caja(p[0], .1, p[1], p[0] + .035, .5, 1.98); });
}());
var opacas = F.length / 6;
turno = 6; cara(rect('y', .8, 5.15, .03, 6.35, 2), 10); borde(rect('y', .8, 5.15, .03, 6.35, 2), 9);
var vidrio = F.length / 6, rayas = R.length / 11;
/* tabiques del baño: una sola pieza en U con el hueco de la puerta. Enteros siempre y algo translúcidos */
(function tabiques() {
  turno = 0; muro = -1; var L = function (a, b) { raya(a, b, 7); };
  [[5, 0, 5.15, 2.35], [5.15, 2.2, 7.05, 2.35], [7.05, 0, 7.2, 2.35]].forEach(function (t) { cara(rect('z', ALTO, t[0], t[1], t[2], t[3]), 11); });
  [[2.35, 5, 7.2], [2.2, 5.15, 7.05]].forEach(function (f) {
    var y = f[0]; cara(rect('y', y, f[1], 0, 6, ALTO), 12); cara(rect('y', y, 6.8, 0, f[2], ALTO), 12); cara(rect('y', y, 6, 2.1, 6.8, ALTO), 12);
    L([f[1], y, ALTO], [f[2], y, ALTO]); L([f[1], y, 0], [6, y, 0]); L([6.8, y, 0], [f[2], y, 0]); L([f[1], y, 0], [f[1], y, ALTO]); L([f[2], y, 0], [f[2], y, ALTO]);
    L([6, y, 0], [6, y, 2.1]); L([6.8, y, 0], [6.8, y, 2.1]); L([6, y, 2.1], [6.8, y, 2.1]);
  });
  [[5, 2.35], [5.15, 2.2], [7.05, 2.2], [7.2, 2.35]].forEach(function (f) { var x = f[0]; cara(rect('x', x, 0, 0, f[1], ALTO), 13); L([x, 0, 0], [x, f[1], 0]); L([x, 0, ALTO], [x, f[1], ALTO]); L([x, 0, 0], [x, 0, ALTO]); });
  [5, 7.05].forEach(function (x) { cara(rect('y', 0, x, 0, x + .15, ALTO), 12); });
  [6, 6.8].forEach(function (x) { cara(rect('x', x, 2.2, 0, 2.35, 2.1), 13); L([x, 2.2, 0], [x, 2.35, 0]); L([x, 2.2, 2.1], [x, 2.35, 2.1]); }); cara(rect('z', 2.1, 6, 2.2, 6.8, 2.35), 11);
}());

/* ---------- WebGL ---------- */
var COMUN = 'precision highp float;uniform vec4 v;uniform vec4 e;uniform vec2 o;uniform float muros[5];uniform float cae[8];uniform vec3 pal[14];varying vec4 c;' +
  /* v: cos y sen del giro, cos y sen de la inclinación · e: escala x, escala y, ancho, alto */
  'vec4 pon(vec3 p,float t,float m){float h=99.,g=-9.;vec4 no=vec4(3.,3.,3.,1.);if(m>99.){float k=floor((m+.5)/100.),i=floor(mod(m+.5,100.)/10.),j=floor(mod(m+.5,10.)),a=muros[int(i)],b=muros[int(j)];if(k>3.5){h=a;if(h>=2.12)return no;}else if(k>2.5)h=min(a,b);else if(k>1.5){g=b;h=max(a,b);}else{g=min(a,b);h=max(a,b);if(h-g<.01)return no;}}else if(m>=0.){h=muros[int(m+.5)];if(m>3.5&&h<2.12)return no;}p.z=max(min(p.z,h),g)+cae[int(t+.5)]*2.;p-=vec3(4.1,2.5,.95);float d=dot(p.xy,v.xy);' +
  'return vec4(dot(p.xy,vec2(v.y,-v.x))*e.x+o.x,(p.z*v.z-d*v.w)*e.y+o.y,-(d*v.z+p.z*v.w)*.06,1.);}' +
  'vec4 tinte(float k,float t){float a=1.-cae[int(t+.5)];if(k>11.5)a*=.7;else if(k>10.5)a*=.94;else if(k>9.5)a*=.13;return vec4(pal[int(k+.5)]*a,a);}';
var VS_F = COMUN + 'attribute vec3 p;attribute vec3 d;void main(){gl_Position=pon(p,d.y,d.z);c=tinte(d.x,d.y);}';
/* sesgo: cuánto se adelanta cada línea a su cara; las oscuras, un poco más, para que no se peleen con las blancas que caen en el mismo sitio.
   fino: grosor según el tamaño del piso en pantalla (oscuras, blancas) */
var VS_R = COMUN + 'attribute vec3 p;attribute vec3 q;attribute float s;attribute vec4 d;uniform float dpr;uniform float sesgo;uniform vec2 fino;void main(){bool bl=d.x>8.5&&d.x<9.5;vec4 a=pon(p,d.y,d.z),b=pon(q,d.y,d.z);vec2 r=(b.xy-a.xy)*e.zw;float l=length(r);r=l>.01?r/l:vec2(1.,0.);' +
  'a.xy+=vec2(-r.y,r.x)*s*max(d.w*dpr*(bl?fino.y:fino.x),1.)/e.zw;a.z-=bl?sesgo:sesgo+.0004;gl_Position=a;c=tinte(d.x,d.y);}';
var FS = 'precision mediump float;varying vec4 c;void main(){gl_FragColor=c;}';
function programa(vs) {
  var pr = gl.createProgram();
  [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, FS]].forEach(function (s) { var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); gl.attachShader(pr, o); });
  gl.linkProgram(pr); return gl.getProgramParameter(pr, gl.LINK_STATUS) ? pr : null;
}
function memoria(d) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); return b; }
var pF = programa(VS_F), pR = programa(VS_R); if (!pF || !pR) return;
var bF = memoria(F), bR = memoria(R), nF = F.length / 6, nR = R.length / 11;

/* ---------- colores de la web, claro u oscuro ---------- */
var pal = new Float32Array(42);
function colores() {
  var cs = getComputedStyle(H), c = ['--e1', '--e2', '--e3', '--b1', '--b2', '--b3', '', '--et', '--es', '--bt', '--b1', '--e1', '--e2', '--e3'].map(function (n) {
    var h = n ? cs.getPropertyValue(n).trim().slice(1) : '000'; if (h.length === 3) h = h.replace(/./g, '$&$&'); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; });
  });
  c[6] = c[0].map(function (v, i) { return v * .84 + c[3][i] * .16; });
  c.forEach(function (v, i) { pal.set(v, i * 3); });
}

/* ---------- vista ---------- */
var RAD = Math.PI / 180, GIRO = 45 * RAD, INCL = 35.264 * RAD, giro = GIRO, incl = INCL, vg = 0, vi = 0, vuelta = null, t0 = 0, listo = false, agarrado = false, tocado = false, visible = false, pide = 0, ultimo = 0;
var zoom = 1, ox = 0, oy = 0, meta = 0, TOPE = 4, pie = 0; /* pie: hueco de abajo para los botones en el móvil */
var solo = !quieto, fase = 0, brio = 0, VAIVEN = 36 * RAD; /* gira solo, de lado a lado, hasta que alguien lo toca */
var W = 0, A = 0, esc = 1, dpr = 1, cae = new Float32Array(8), muros = new Float32Array(5);
var marcas = [].slice.call(marco.querySelectorAll('.marcas li')).map(function (li) { return { li: li, p: li.dataset.p.split(',').map(Number) }; });
var suave = function (t) { return 1 - Math.pow(1 - t, 4); }, corta = function (v) { return Math.min(1, Math.max(0, v)); };
/* las posiciones de cada dato en la gráfica se preguntan una sola vez */
function sitio(pr, n, at) { var m = pr.sitios || (pr.sitios = {}); return n in m ? m[n] : m[n] = at ? gl.getAttribLocation(pr, n) : gl.getUniformLocation(pr, n); }
function pinta() {
  var ca = Math.cos(giro), sa = Math.sin(giro), ce = Math.cos(incl), se = Math.sin(incl);
  esc = Math.min(W / 10.9, (A - pie) / (10.45 * se + 2.9 * ce + .75)) * zoom;
  [-ca, -sa, ca, sa, sa].forEach(function (d, i) { var t = corta((d + .12) / .4); t = t * t * (3 - 2 * t); muros[i] = ALTO + (.32 - ALTO) * t; });
  gl.viewport(0, 0, lienzo.width, lienzo.height); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  function usa(pr, b, paso, at) {
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    at.forEach(function (x) { var l = sitio(pr, x[0], true); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, x[1], gl.FLOAT, false, paso * 4, x[2] * 4); });
    var u = function (n) { return sitio(pr, n); };
    gl.uniform4f(u('v'), ca, sa, ce, se); gl.uniform4f(u('e'), 2 * esc / W, 2 * esc / A, lienzo.width, lienzo.height); gl.uniform2f(u('o'), 2 * ox / W, (pie - 2 * oy) / A); gl.uniform1fv(u('muros'), muros); gl.uniform1fv(u('cae'), cae); gl.uniform3fv(u('pal'), pal); gl.uniform1f(u('dpr'), dpr); gl.uniform1f(u('sesgo'), .06 * Math.min(.05, .012 + .5 / esc * ce / se)); gl.uniform2f(u('fino'), Math.min(1, Math.max(.7, esc / 66)), Math.min(1, Math.max(.5, esc / 66)));
  }
  var aF = [['p', 3, 0], ['d', 3, 3]];
  var aR = [['p', 3, 0], ['q', 3, 3], ['s', 1, 6], ['d', 4, 7]], T = gl.TRIANGLES;
  var cristal = function () { gl.depthMask(false); gl.drawArrays(T, opacas, vidrio - opacas); gl.depthMask(true); };
  usa(pF, bF, 6, aF); gl.drawArrays(T, 0, opacas);
  usa(pR, bR, 11, aR); gl.drawArrays(T, 0, rayas);
  /* tabiques: primero solo profundidad, para que se vea una piel y no las caras de dentro */
  usa(pF, bF, 6, aF); cristal();
  gl.colorMask(false, false, false, false); gl.drawArrays(T, vidrio, nF - vidrio); gl.colorMask(true, true, true, true); gl.drawArrays(T, vidrio, nF - vidrio); cristal();
  usa(pR, bR, 11, aR); gl.drawArrays(T, rayas, nR - rayas);
  marcas.forEach(function (m) {
    var x = m.p[0] - 4.1, y = m.p[1] - 2.5, z = Math.min(m.p[2], m.p[3] >= 0 ? muros[m.p[3]] : 99) - .95, d = x * ca + y * sa;
    m.li.style.transform = 'translate(' + (W / 2 + ox + (x * sa - y * ca) * esc).toFixed(1) + 'px,' + ((A - pie) / 2 + oy - (z * ce - d * se) * esc).toFixed(1) + 'px)'; m.li.style.zIndex = Math.round(100 + d * 10);
  });
}
function anda(t) {
  pide = 0; var dt = Math.min(48, t - ultimo || 16), sigue = false; ultimo = t;
  var entra = 0;
  if (t0) {
    var s = (t - t0) / 1000; cae[0] = 0;
    for (var i = 1; i < 8; i++) cae[i] = 1 - suave(corta((s - .05 - i * .09) / .8));
    entra = 38 * RAD * (1 - suave(corta(s / 1.6)));
    if (s < 1.6) sigue = true; else { t0 = 0; fig.classList.add('puesto'); }
  }
  /* el vaivén arranca mientras caen las piezas, sin pausa entre una cosa y la otra */
  if (solo && listo) {
    if (agarrado || pinza) brio = 0; else { brio = Math.min(1, brio + dt / 900); fase += dt * brio / 3000; giro = GIRO - entra + Math.sin(fase) * VAIVEN; }
    sigue = true;
  }
  if (vuelta) {
    var q = corta((t - vuelta.t) / 900), k = q < .5 ? 4 * q * q * q : 1 - Math.pow(2 - 2 * q, 3) / 2; giro = vuelta.g + (vuelta.a - vuelta.g) * k; incl = vuelta.i + (INCL - vuelta.i) * k; zoom = vuelta.z + (1 - vuelta.z) * k; ox = vuelta.x * (1 - k); oy = vuelta.y * (1 - k);
    if (q < 1) sigue = true; else { giro = GIRO; vuelta = null; botones(); fig.classList.remove('girado'); }
  } else if (!agarrado && Math.abs(vg) + Math.abs(vi) > .00002) {
    giro += vg * dt; incl += vi * dt; var f = Math.pow(.994, dt); vg *= f; vi *= f; sigue = true;
  }
  if (meta) { var zz = zoom + (meta - zoom) * (quieto ? 1 : 1 - Math.pow(.988, dt)); if (Math.abs(meta - zz) < .004) { zz = meta; meta = 0; } else sigue = true; amplia(zz, 0, 0); }
  incl = Math.min(88 * RAD, Math.max(12 * RAD, incl)); pinta(); if (sigue && visible) pideme();
}
function pideme() { if (!pide) pide = requestAnimationFrame(anda); }
function mide() {
  var r = marco.getBoundingClientRect(); if (!r.width) return; W = lienzo.clientWidth; A = lienzo.clientHeight; pie = innerWidth < 768 ? 60 : 0; dpr = Math.min(3, devicePixelRatio || 1);
  lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(A * dpr); pinta();
}
/* amplía dejando quieto el punto (mx, my), medido desde el centro */
function amplia(z, mx, my) {
  z = Math.min(TOPE, Math.max(1, z)); var k = z / zoom; ox = mx - (mx - ox) * k; oy = my - (my - oy) * k; zoom = z;
  var lx = W * .5 * (z - 1), ly = A * .5 * (z - 1); ox = Math.min(lx, Math.max(-lx, ox)); oy = Math.min(ly, Math.max(-ly, oy));
}
function toca() { tocado = true; solo = false; vuelta = null; fig.classList.add('girado'); }

/* ---------- gestos ---------- */
var px = 0, py = 0, pt = 0, dedos = {}, pinza = null;
function dos() {
  var k = Object.keys(dedos); if (k.length !== 2) return null; var p = dedos[k[0]], q = dedos[k[1]], r = lienzo.getBoundingClientRect();
  return { d: Math.max(20, Math.hypot(p.x - q.x, p.y - q.y)), x: (p.x + q.x) / 2 - r.left - W / 2, y: (p.y + q.y) / 2 - r.top - (A - pie) / 2 };
}
function coge(x, y, t) { agarrado = true; px = x; py = y; pt = t; vg = vi = 0; }
lienzo.addEventListener('pointerdown', function (e) {
  if (e.button) return; if (e.isPrimary) dedos = {}; dedos[e.pointerId] = { x: e.clientX, y: e.clientY }; meta = 0; vuelta = null; lienzo.setPointerCapture(e.pointerId); fig.classList.add('agarrado');
  pinza = dos(); if (pinza) { agarrado = false; vg = vi = 0; } else if (Object.keys(dedos).length === 1) coge(e.clientX, e.clientY, e.timeStamp);
});
lienzo.addEventListener('pointermove', function (e) {
  var yo = dedos[e.pointerId]; if (!yo) return; yo.x = e.clientX; yo.y = e.clientY;
  if (pinza) { var n = dos(); if (!n) return; toca(); amplia(zoom * n.d / pinza.d, pinza.x, pinza.y); ox += n.x - pinza.x; oy += n.y - pinza.y; amplia(zoom, 0, 0); pinza = n; botones(); pideme(); return; }
  if (!agarrado) return; var dx = e.clientX - px, dy = e.clientY - py, dt = Math.max(1, e.timeStamp - pt); if (!dx && !dy) return;
  var k = Math.PI / Math.min(620, Math.max(300, W)) / Math.sqrt(zoom); toca(); giro += dx * k; incl += dy * k * .7; vg = vg * .6 + dx * k / dt * .4; vi = vi * .6 + dy * k * .7 / dt * .4; px = e.clientX; py = e.clientY; pt = e.timeStamp; pideme();
});
function suelta(e) {
  if (!dedos[e.pointerId]) return; delete dedos[e.pointerId]; var k = Object.keys(dedos), antes = pinza; pinza = dos();
  if (k.length === 1) { coge(dedos[k[0]].x, dedos[k[0]].y, e.timeStamp); return; } if (k.length) return;
  if (solo && e.type !== 'pointercancel') toca();
  agarrado = false; fig.classList.remove('agarrado'); if (quieto || antes || e.type === 'pointercancel' || e.timeStamp - pt > 80) vg = vi = 0;
  vg = Math.max(-.004, Math.min(.004, vg)); vi = Math.max(-.001, Math.min(.001, vi)); pideme();
}
lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta);
/* con dos dedos se amplía el piso, no la página */
['touchstart', 'touchmove'].forEach(function (n) { lienzo.addEventListener(n, function (e) { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false }); });
['gesturestart', 'gesturechange'].forEach(function (n) { lienzo.addEventListener(n, function (e) { e.preventDefault(); }); });
var bz = [].slice.call(marco.querySelectorAll('.casa-zoom button'));
function botones() { var z = meta || zoom; bz[0].disabled = z > TOPE - .01; bz[1].disabled = z < 1.01; }
bz.forEach(function (b, i) { b.addEventListener('click', function () { toca(); vg = vi = 0; meta = Math.min(TOPE, Math.max(1, (meta || zoom) * (i ? 1 / 1.5 : 1.5))); botones(); pideme(); }); });
lienzo.addEventListener('keydown', function (e) {
  var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); toca();
  if (quieto) { giro += d[0] * 10 * RAD; incl += d[1] * 6 * RAD; } else { vg = d[0] * .0012; vi = d[1] * .0007; } pideme();
});
marco.querySelector('.casa-vuelve').addEventListener('click', function () {
  var a = GIRO + Math.round((giro - GIRO) / (2 * Math.PI)) * 2 * Math.PI; vg = vi = meta = 0; lienzo.focus({ preventScroll: true });
  if (quieto) { giro = GIRO; incl = INCL; zoom = 1; ox = oy = 0; botones(); fig.classList.remove('girado'); } else vuelta = { t: performance.now(), g: giro, a: a, i: incl, z: zoom, x: ox, y: oy }; pideme();
});

/* ---------- arranque ---------- */
lienzo.tabIndex = 0; lienzo.setAttribute('role', 'img'); lienzo.setAttribute('aria-label', marco.dataset.gira);
marco.removeAttribute('role'); marco.removeAttribute('aria-label'); marco.insertBefore(lienzo, marco.firstChild); fig.classList.add('tresd');
botones(); colores(); for (var i = 1; i < 8; i++) cae[i] = quieto ? 0 : 1; if (!quieto) giro = GIRO - 38 * RAD; else fig.classList.add('puesto');
addEventListener('load', function () { colores(); pideme(); });
new MutationObserver(function () { colores(); pideme(); }).observe(H, { attributes: true, attributeFilter: ['data-tema'] });
new ResizeObserver(mide).observe(marco); mide();
new IntersectionObserver(function (es) {
  var e = es[es.length - 1]; visible = e.isIntersecting; if (!visible) return;
  if (!listo && e.intersectionRatio > .2) { listo = true; if (!quieto) t0 = performance.now(); } pideme();
}, { threshold: [0, .22] }).observe(marco);
/* si el navegador retira la memoria gráfica, vuelve el dibujo fijo */
lienzo.addEventListener('webglcontextlost', function () { solo = false; fig.classList.remove('tresd'); marco.setAttribute('role', 'img'); });
}));
