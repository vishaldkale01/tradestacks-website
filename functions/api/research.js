// Bind only a dedicated, approved public dataset. No caller-controlled keys.
export async function onRequestGet({env}) {
  const headers = {'Content-Type':'application/json','Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff'};
  try {
    const body = await env.RESEARCH.get('research-latest');
    if (body) return new Response(body,{headers});
  } catch {
    // Missing binding, quota exhaustion and storage failures fail closed.
  }
  return new Response('{"error":"Research unavailable"}',{status:503,headers});
}
