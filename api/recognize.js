// Vercel Serverless Function：拍照识别（藏方舟 Key，不暴露到前端）
// 环境变量：ARK_API_KEY（方舟 Key）、VISION_MODEL（可选，默认 doubao-seed-2-1-lite-260915）

export default async function handler(req, res) {
  // 只允许 POST
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const apiKey = process.env.ARK_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: '服务端未配置 ARK_API_KEY' });
  }

  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch (e) {
    return res.status(400).json({ error: '请求体格式错误' });
  }

  const dataUrl = body && body.image; // 前端传入 data:image/xxx;base64,...
  if (!dataUrl) {
    return res.status(400).json({ error: '缺少图片数据' });
  }

  const model = process.env.VISION_MODEL || 'doubao-seed-2-1-lite-260915';
  const prompt = '请识别这张英语单词表图片中的每个单词，提取「单词」「中文释义」「英文释义」。严格按以下格式输出，每行一个，用竖线分隔，不要输出任何多余文字、解释或标题：\n单词 | 中文释义 | 英文释义';

  const upstreamBody = {
    model,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: dataUrl } },
          { type: 'text', text: prompt }
        ]
      }
    ]
  };

  try {
    const upstream = await fetch('https://ark.cn-beijing.volces.com/api/v3/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + apiKey
      },
      body: JSON.stringify(upstreamBody)
    });

    if (!upstream.ok) {
      const t = await upstream.text();
      return res.status(upstream.status).json({ error: '识别上游失败(' + upstream.status + '): ' + t.slice(0, 200) });
    }

    const json = await upstream.json();
    const content = json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
    if (!content) {
      return res.status(502).json({ error: '识别结果为空' });
    }
    return res.status(200).json({ text: content });
  } catch (err) {
    return res.status(502).json({ error: '识别失败：' + err.message });
  }
}
