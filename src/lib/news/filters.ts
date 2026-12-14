/**
 * Strict domain-specific filters enforcing the user's editorial rules:
 * 1. Tech: AI frontier focus
 * 2. Entertainment: Weibo Hot Search Top 5
 * 3. Economy: Domestic official policy documents
 * 4. Music: ONLY daily new albums & new songs (hard exclude gossip/concerts/variety)
 * 5. Movies/TV/Anime: Current month releases, strictly Top 5 by Douban score
 * 6. Funny: Lighthearted & safe humor (exclude tragic/negative news)
 */

const AI_KEYWORDS = [
  "ai",
  "人工智能",
  "大模型",
  "llm",
  "openai",
  "claude",
  "anthropic",
  "gemini",
  "deepseek",
  "千问",
  "qwen",
  "豆包",
  "kimi",
  "智谱",
  "agent",
  "智能体",
  "多模态",
  "具身智能",
  "人形机器人",
  "算力",
  "gpu",
  "英伟达",
  "nvidia",
  "开源模型",
  "推理模型",
  "文生视频",
  "sora",
  "机器学习",
  "神经网络",
  "aigc",
];

export function isAiFrontierNews(title: string, summary = ""): boolean {
  const haystack = `${title} ${summary}`.toLowerCase();
  return AI_KEYWORDS.some((kw) => haystack.includes(kw));
}

export function extractAiTags(title: string, summary = ""): string[] {
  const haystack = `${title} ${summary}`.toLowerCase();
  const tags: string[] = [];
  if (/大模型|llm|gpt|claude|gemini|deepseek|qwen|千问|推理模型/.test(haystack)) {
    tags.push("大模型");
  }
  if (/agent|智能体|自动化|mcp|工作流/.test(haystack)) {
    tags.push("AI Agent");
  }
  if (/多模态|视频|图像|语音|sora|生图/.test(haystack)) {
    tags.push("多模态");
  }
  if (/开源|github|权重|hugging|open.?source/.test(haystack)) {
    tags.push("开源生态");
  }
  if (/芯片|算力|gpu|nvidia|英伟达|推理加速/.test(haystack)) {
    tags.push("算力芯片");
  }
  if (/机器人|具身|物理ai|自动驾驶/.test(haystack)) {
    tags.push("具身智能");
  }
  if (tags.length === 0) {
    tags.push("AI 前沿");
  }
  return tags.slice(0, 3);
}

const POLICY_KEYWORDS = [
  "国务院",
  "发改委",
  "央行",
  "人民银行",
  "财政部",
  "商务部",
  "工信部",
  "证监会",
  "金融监管总局",
  "国资委",
  "住建部",
  "印发",
  "意见",
  "通知",
  "方案",
  "规划",
  "条例",
  "办法",
  "白皮书",
  "措施",
  "行动计划",
  "重磅文件",
  "政策",
  "纲要",
];

export function isDomesticPolicyDocument(title: string, summary = ""): boolean {
  const haystack = `${title} ${summary}`;
  return POLICY_KEYWORDS.some((kw) => haystack.includes(kw));
}

export function detectAuthority(text: string): string {
  const authorities = [
    ["国务院办公厅", "国务院办公厅"],
    ["国务院", "国务院"],
    ["国家发改委", "国家发改委"],
    ["发改委", "国家发改委"],
    ["中国人民银行", "中国人民银行"],
    ["央行", "中国人民银行"],
    ["财政部", "财政部"],
    ["工信部", "工信部"],
    ["工业和信息化部", "工信部"],
    ["商务部", "商务部"],
    ["证监会", "中国证监会"],
    ["金融监管总局", "国家金融监管总局"],
    ["国资委", "国务院国资委"],
    ["住建部", "住建部"],
    ["中央经济工作", "中央高层会议"],
    ["部委", "多部委联合"],
  ] as const;

  for (const [needle, label] of authorities) {
    if (text.includes(needle)) return label;
  }
  return "国家相关部委";
}

export function detectPolicyDocType(text: string): string {
  if (text.includes("白皮书")) return "白皮书";
  if (text.includes("条例")) return "行政条例";
  if (text.includes("行动方案") || text.includes("实施方案") || text.includes("方案")) {
    return "实施方案";
  }
  if (text.includes("指导意见") || text.includes("意见")) return "指导意见";
  if (text.includes("规划") || text.includes("纲要")) return "发展规划";
  if (text.includes("办法")) return "管理办法";
  if (text.includes("通知")) return "政策通知";
  return "重要政策文件";
}

// Strict music filter: ONLY new albums or new songs; reject concerts, variety, gossip, awards
const MUSIC_INCLUDE_REGEX =
  /新专辑|新歌|单曲|新曲|ep|先行曲|主打歌|首发|上线|发行|新碟|专辑|ost|原声带|album|single|release/i;
const MUSIC_EXCLUDE_REGEX =
  /演唱会|巡演|门票|抢票|加场|综艺|歌手节目|绯闻|恋情|结婚|离婚|官宣|辟谣|塌房|粉丝|应援|音乐节阵容|颁奖|获奖名单|红毯|造型|机场|热搜/i;

export function isStrictMusicRelease(title: string, summary = ""): boolean {
  const haystack = `${title} ${summary}`;
  if (MUSIC_EXCLUDE_REGEX.test(haystack)) {
    return false;
  }
  return MUSIC_INCLUDE_REGEX.test(haystack);
}

export function detectMusicReleaseType(
  title: string,
  summary = ""
): "新专辑" | "新单曲" | "EP" {
  const haystack = `${title} ${summary}`;
  if (/\bep\b|迷你专辑/i.test(haystack)) return "EP";
  if (/专辑|新碟|大碟|原声带|ost|album/i.test(haystack)) return "新专辑";
  return "新单曲";
}

const FUNNY_EXCLUDE_REGEX =
  /身亡|死亡|遇难|去世|自杀|谋杀|杀人|重伤|失联|火灾致|车祸致|刑事拘留|判刑|诈骗案|坠楼|暴力/;

export function isSafeFunnyNews(title: string, summary = ""): boolean {
  const haystack = `${title} ${summary}`;
  return !FUNNY_EXCLUDE_REGEX.test(haystack);
}

export function stripHtml(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
