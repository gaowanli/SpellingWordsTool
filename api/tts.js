// Vercel Serverless Function：豆包音色朗读（藏语音 Key，不暴露到前端）
// 环境变量：TTS_API_KEY（语音 Key）
// 返回 JSON：{ audio: "<base64>" }，前端解码后播放

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const apiKey = process.env.TTS_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: '服务端未配置 TTS_API_KEY' });
  }

  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch (e) {
    return res.status(400).json({ error: '请求体格式错误' });
  }

  const text = body && body.text;
  if (!text) {
    return res.status(400).json({ error: '缺少文本' });
  }

  const lang = (body && body.lang) || 'zh-CN';
  const isEn = (lang === 'en-US' || lang === 'en');
  const voiceId = isEn
    ? (process.env.TTS_EN_VOICE || 'multi_female_tuanzi_v3_uranus_bigtts')
    : (process.env.TTS_ZH_VOICE || 'multi_female_tuanzi_v3_uranus_bigtts');
  const langCode = isEn ? 'en' : 'zh-CN';
  const speed = parseFloat(process.env.TTS_SPEED || '0.9');

  const upstreamBody = {
    text: text,
    model_id: 'doubao-seed-tts-3.0',
    language_code: langCode,
    voice_settings: { speed }
  };

  try {
    const upstream = await fetch(
      'https://voice.cn-beijing.volces.com/api/v3/text-to-speech/' + encodeURIComponent(voiceId) + '/streaming',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Api-Key': apiKey
        },
        body: JSON.stringify(upstreamBody)
      }
    );

    if (!upstream.ok) {
      const t = await upstream.text();
      return res.status(upstream.status).json({ error: 'TTS 上游失败(' + upstream.status + '): ' + t.slice(0, 200) });
    }

    const raw = await upstream.text();
    // 响应为 JSONL：逐行收集 audio 事件的 base64 片段
    const chunks = [];
    const lines = raw.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      try {
        const ev = JSON.parse(line);
        if (ev.event === 'audio' && ev.audio) chunks.push(ev.audio);
      } catch (e) {}
    }
    if (chunks.length === 0) {
      return res.status(502).json({ error: '未获取到音频数据' });
    }
    return res.status(200).json({ audio: chunks.join('') });
  } catch (err) {
    return res.status(502).json({ error: 'TTS 失败：' + err.message });
  }
}
