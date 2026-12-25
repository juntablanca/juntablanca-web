export default async () => {
  try {
    const r = await fetch(process.env.AGENDA_URL, { signal: AbortSignal.timeout(8000) });
    const j = await r.json();
    if (!r.ok || !Array.isArray(j.ocupados)) throw new Error('Respuesta inesperada de la agenda');
    const ocupados = j.ocupados.filter((d) => /^\d{4}-\d{2}-\d{2}( \d{2}:\d{2})?$/.test(d));
    return Response.json({ ocupados }, { headers: { 'Cache-Control': 'no-store', 'Netlify-CDN-Cache-Control': 'public, max-age=20', 'Netlify-Vary': 'query=v' } });
  } catch (e) {
    console.error('Agenda:', e.message);
    return Response.json({ error: 'agenda' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
};

export const config = {
  path: '/api/dias',
  method: 'GET',
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
