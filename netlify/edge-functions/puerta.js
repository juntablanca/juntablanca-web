export default (req) => {
  if (req.method !== 'POST') return;
  return new Response('No permitido', { status: 405, headers: { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
};

export const config = { path: '/*', excludedPath: ['/', '/api/*', '/.netlify/*'], method: 'POST' };
