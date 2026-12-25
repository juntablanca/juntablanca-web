const LARGO = {
  'form-name': 20, idioma: 20, estado: 60, referencia: 40, mapa: 120, web: 200,
  tipo: 60, caso: 60, mensaje: 3000, zona: 40, direccion: 250, acceso: 160,
  dia: 10, franja: 20, comentarios: 400, nombre: 120, telefono: 40, email: 160, privacidad: 20,
};
const OBLIGATORIOS = ['tipo', 'zona', 'direccion', 'dia', 'franja', 'nombre', 'telefono', 'email', 'privacidad'];
const VARIAS_LINEAS = ['mensaje', 'comentarios'];
const SIN_ENLACES = ['nombre', 'telefono', 'direccion', 'acceso', 'tipo', 'caso', 'zona', 'franja'];
const FORMA = {
  'form-name': /^visita$/,
  idioma: /^(Español|English)?$/,
  estado: /^(PENDIENTE DE PAGO: comprobar en Stripe|Sin pago)?$/,
  referencia: /^(JB-[A-Z2-9]{8}-\d{8}-(\d{4}|otra))?$/,
  mapa: /^(https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=-?\d{1,3}\.\d{1,6},-?\d{1,3}\.\d{1,6})?$/,
  dia: /^\d{4}-\d{2}-\d{2}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  privacidad: /^aceptada$/,
};

const fechaReal = (d) => { const f = new Date(d + 'T12:00:00Z'); return !isNaN(f) && f.toISOString().slice(0, 10) === d; };

function limpia(campo, v) {
  v = v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B-\u001F\u007F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '').replace(/</g, '‹').replace(/>/g, '›');
  return (VARIAS_LINEAS.includes(campo) ? v : v.replace(/\s+/g, ' ')).trim();
}

export function revisa(texto) {
  const datos = new URLSearchParams(texto), bien = new URLSearchParams();
  for (const [campo, largo] of Object.entries(LARGO)) {
    if (!datos.has(campo)) continue;
    const todos = datos.getAll(campo), v = limpia(campo, todos[0]);
    if (todos.length > 1 || v.length > largo) return { error: campo };
    if (FORMA[campo] && !FORMA[campo].test(v)) return { error: campo };
    if (SIN_ENLACES.includes(campo) && /https?:|www\.|\[url/i.test(v)) return { error: campo };
    bien.set(campo, v);
  }
  if (!bien.has('form-name')) return { error: 'form-name' };
  if (bien.get('web')) return { trampa: true };
  for (const c of OBLIGATORIOS) if (!bien.get(c)) return { error: c };
  if (!bien.get('mensaje') && !bien.get('caso')) return { error: 'mensaje' };
  if (!fechaReal(bien.get('dia'))) return { error: 'dia' };
  const cifras = bien.get('telefono').replace(/\D/g, '').length;
  if (cifras < 9 || cifras > 20) return { error: 'telefono' };
  return { cuerpo: bien.toString() };
}

const no = (estado, texto) => new Response(texto, { status: estado, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

export default async (req, context) => {
  if (req.method !== 'POST') return;
  const origen = req.headers.get('origin');
  if (origen && origen !== 'null' && origen !== new URL(req.url).origin) return no(403, 'Origen no permitido');
  if (!/^application\/x-www-form-urlencoded\b/i.test(req.headers.get('content-type') || '')) return no(415, 'Formato no admitido');
  if (Number(req.headers.get('content-length') || 0) > 30000) return no(413, 'Demasiado largo');
  const texto = await req.text();
  if (texto.length > 30000) return no(413, 'Demasiado largo');
  const r = revisa(texto);
  if (r.trampa) return no(200, 'Recibido');
  if (r.error) return no(422, 'Revisa este dato: ' + r.error);
  const cabeceras = new Headers(req.headers);
  cabeceras.delete('content-length');
  return context.next(new Request(req, { body: r.cuerpo, headers: cabeceras }));
};

export const config = {
  path: '/',
  method: 'POST',
  onError: 'bypass',
  rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
