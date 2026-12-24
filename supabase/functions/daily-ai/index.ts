// 火山引擎方舟 × 星光合伙铺「小镇电台」
// 在 Supabase Edge Function（Deno）中运行：每天打烊/开店时生成一句与当天经营相关的轻量播报。
// 密钥只存在于 Edge Function Secrets：supabase secrets set ARK_API_KEY=... ARK_MODEL=...
// 未配置密钥、上游超时或失败时自动回退为本地文案（HTTP 200 + fallback: true），不阻塞游戏。
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const fallbackLines = [
  '今晚的风很温柔，适合把炉火再烧旺一点。',
  '听说镇上的客人都惦记着你们家的热汤。',
  '面包会有的，小费也会有的，慢慢来。',
  '两位合伙人配合得越来越默契了，明天也一起加油吧。',
];
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return Response.json({ error: 'method not allowed' }, { status: 405, headers: cors });
  let body: { day?: number; served?: number; weather?: string } = {};
  try { body = await req.json(); } catch { /* ignore */ }
  const day = Math.max(1, Math.min(999, Number(body.day) || 1));
  const served = Math.max(0, Math.min(100000, Number(body.served) || 0));
  const weather = String(body.weather || '晴朗').slice(0, 12);
  const key = Deno.env.get('ARK_API_KEY') || '';
  const model = Deno.env.get('ARK_MODEL') || 'doubao-seed-1-6-flash-250615';
  const baseUrl = (Deno.env.get('ARK_BASE_URL') || 'https://ark.cn-beijing.volces.com/api/v3').replace(/\/$/, '');
  const local = () => fallbackLines[(day + served) % fallbackLines.length];
  if (!key) return Response.json({ text: local(), fallback: true, reason: 'ARK_API_KEY 未配置' }, { headers: cors });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const resp = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0.9,
        max_tokens: 80,
        messages: [
          { role: 'system', content: '你是双人合作经营游戏《星光合伙铺》里的小镇电台主播。用温暖、俏皮、有画面感的中文，输出一句不超过 42 字的经营点评或打气，不要表情符号、不要引号、不要自报姓名。' },
          { role: 'user', content: `今天是第 ${day} 天，天气：${weather}。两人合伙累计接待了 ${served} 位客人。请播报一句只属于今天的小镇电台。` },
        ],
      }),
    });
    clearTimeout(timer);
    if (!resp.ok) throw new Error(`Ark HTTP ${resp.status}`);
    const data = await resp.json();
    const text = String(data?.choices?.[0]?.message?.content || '').replace(/[\r\n]+/g, ' ').replace(/^["“”]+|["“”]+$/g, '').trim().slice(0, 60);
    if (!text) throw new Error('Ark 返回空内容');
    return Response.json({ text, fallback: false, model }, { headers: cors });
  } catch (err) {
    clearTimeout(timer);
    return Response.json({ text: local(), fallback: true, reason: (err as Error).message.slice(0, 80) }, { headers: cors });
  }
});
