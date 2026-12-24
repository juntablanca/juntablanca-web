// Stripe avisa aquí de cada pago. Si es de una visita, reserva el día en Google Calendar.
// En Netlify: STRIPE_AVISO (clave de firma del aviso), AGENDA_URL y AGENDA_CLAVE.
const bytes = (hex) => new Uint8Array((hex.match(/../g) || []).map((x) => parseInt(x, 16)));

// Comprueba que el aviso lo ha firmado Stripe y tiene menos de 5 minutos
async function firmado(texto, cabecera, clave) {
  const partes = (cabecera || '').split(',').map((x) => x.trim().split('='));
  const t = (partes.find((p) => p[0] === 't') || [])[1];
  if (!clave || !/^\d+$/.test(t || '') || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const cod = new TextEncoder();
  const llave = await crypto.subtle.importKey('raw', cod.encode(clave), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  for (const [k, v] of partes) {
    if (k === 'v1' && /^[0-9a-f]{64}$/.test(v || '') && (await crypto.subtle.verify('HMAC', llave, bytes(v), cod.encode(t + '.' + texto)))) return true;
  }
  return false;
}

export default async (req) => {
  if (req.method !== 'POST') return new Response('', { status: 405 });
  const texto = await req.text();
  if (!(await firmado(texto, req.headers.get('stripe-signature'), process.env.STRIPE_AVISO))) return new Response('Firma no válida', { status: 400 });

  const aviso = JSON.parse(texto), pago = aviso.data?.object || {};
  const cobrado = (aviso.type === 'checkout.session.completed' && pago.payment_status === 'paid') || aviso.type === 'checkout.session.async_payment_succeeded';
  const r = /^JB-[A-Z2-9]{8}-(\d{4})(\d{2})(\d{2})-(?:(\d{2})(\d{2})|otra)$/.exec(pago.client_reference_id || '');
  if (!cobrado || !r) return new Response('Nada que reservar');

  try {
    const res = await fetch(process.env.AGENDA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clave: process.env.AGENDA_CLAVE, ref: r[0], fecha: `${r[1]}-${r[2]}-${r[3]}`, hora: r[4] ? `${r[4]}:${r[5]}` : '', prueba: !aviso.livemode }),
      signal: AbortSignal.timeout(9000),
    });
    const j = await res.json();
    if (!j.ok) throw new Error(j.error || 'La agenda no ha guardado la visita');
    return new Response('Reservado');
  } catch (e) {
    console.error('Reserva', r[0], e.message);
    return new Response('Agenda no disponible', { status: 500 }); // Stripe lo vuelve a intentar
  }
};

export const config = { path: '/api/pago' };
