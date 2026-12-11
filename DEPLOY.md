# Vercel 部署说明

## 一、环境变量（在 Vercel 项目设置 → Environment Variables 里添加）

| 变量名 | 值 | 用途 |
|---|---|---|
| `ARK_API_KEY` | 你的方舟 API Key（`ark-` 开头） | 拍照识别（视觉理解） |
| `TTS_API_KEY` | 你的语音合成 Key（UUID 格式，无 `ark-` 前缀） | 豆包音色朗读 |
| `VISION_MODEL` | （可选）`doubao-seed-2-1-lite-260915` | 视觉模型 ID |
| `TTS_ZH_VOICE` | （可选）`multi_female_tuanzi_v3_uranus_bigtts` | 中文音色 |
| `TTS_EN_VOICE` | （可选）`multi_female_tuanzi_v3_uranus_bigtts` | 英文音色 |
| `TTS_SPEED` | （可选）`0.9` | 朗读语速 |

> **必填只有两个**：`ARK_API_KEY` 和 `TTS_API_KEY`，其余都有默认值。

## 二、部署步骤

1. 把本仓库推到 GitHub（见下方 git 命令）
2. 在 vercel.com 用 GitHub 登录
3. 「Add New Project」→ 导入你的 GitHub 仓库
4. Framework Preset 选 **Other**（无需构建）
5. 在「Environment Variables」里添加上面两个 Key
6. 点 Deploy

## 三、推到 GitHub

```bash
cd /Users/Gaowl/Downloads/单词听写工具
git add -A
git commit -m "改造为 Vercel 安全部署版本：Key 迁移到环境变量"
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

## 四、安全说明

- `api/recognize.js` 和 `api/tts.js` 是 Vercel 云函数，豆包 Key 只存在 Vercel 的环境变量里，**不会暴露到前端**
- 前端 `index.html` 只调用 `/api/recognize` 和 `/api/tts`，不接触任何 Key
- 旧的 `website/config.js` 已删除，Key 不再出现在任何前端文件里
