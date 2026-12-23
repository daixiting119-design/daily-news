import { runWorkersAiNumbered } from "./translate";

/**
 * Generates plain, conversational Chinese commentary ("大白话简评") for Tech AI news
 * so readers immediately grasp what happened and why it matters without tech jargon.
 * Prefers Cloudflare Workers AI batch generation so each commentary matches its exact article.
 */

export async function buildPlainTechCommentariesBatch(
  items: Array<{ title: string; summary: string; tags: string[] }>
): Promise<string[]> {
  if (items.length === 0) return [];

  const inputs = items.map((item) => {
    const cleanTitle = item.title.replace(/\s+/g, " ").trim();
    const cleanSummary = item.summary.replace(/\s+/g, " ").trim();
    const isRedundant =
      !cleanSummary ||
      cleanSummary.startsWith(cleanTitle.slice(0, Math.min(18, cleanTitle.length))) ||
      cleanSummary.includes("点击阅读详情");
    return isRedundant
      ? `标题：${cleanTitle}`
      : `标题：${cleanTitle}｜摘要：${cleanSummary.slice(0, 180)}`;
  });

  const map = await runWorkersAiNumbered(
    "你是一位懂技术但表达极接地气的科技新闻编辑，正在给普通读者写「大白话简评」。请针对下面 [1]、[2]... 编号的每条 AI 科技新闻，分别写出 1 句 35-65 字的简体中文简评：必须紧扣该条新闻本身的具体人物、公司、技术或事件，说明「这件事到底讲了啥、为啥值得关注」；严禁套用空洞万能句，严禁各条回复雷同，严禁编造原文没有的数字或事实。必须严格保留相同编号 [1]、[2]... 每条一行，不要输出额外解释。",
    inputs,
    650,
    0.35,
    4200
  );

  return items.map((item, idx) => {
    const aiLine = map?.get(idx + 1)?.trim();
    if (aiLine && aiLine.length >= 15) {
      return aiLine;
    }
    return buildPlainTechCommentary(item.title, item.summary, item.tags);
  });
}

export function buildPlainTechCommentary(
  title: string,
  summary: string,
  tags: string[]
): string {
  const text = `${title} ${summary}`.toLowerCase();

  if (/竞赛|获奖|夺得|金牌|第一|大赛|公开赛|挑战赛/.test(text)) {
    return `这条讲的是「${title.slice(0, 22)}${title.length > 22 ? "…" : ""}」相关赛事与人才培养进展，说明高校和年轻开发者正成为 AI 实战创新的主力。`;
  }

  if (/交流会|论坛|峰会|大会|研讨会|落地|基地/.test(text)) {
    return "大白话来看，这是行业或科研机构在推动 AI 从概念走向实际应用场景落地，重点在产业协同与实际示范效果。";
  }

  if (/禁止|下架|限制|封杀|诉讼|垄断|版权|监管/.test(text)) {
    return "说白了就是平台规则和 AI 工具之间在划定边界，大厂把控入口，第三方工具接入与合规门槛正在变高。";
  }

  if (/开源|github|权重|本地部署/.test(text)) {
    return "大白话就是把核心模型或工具开放给开发者免费使用和二改，中小企业与个人玩家也能低成本上手。";
  }

  if (/降价|成本|性价比|便宜|省钱|混推/.test(text)) {
    return "核心就一点：把大模型运行成本打下来，同样的钱能跑更多任务，日常使用的 AI 工具响应更快、费用更低。";
  }

  if (/算力|芯片|gpu|昇腾|英伟达|nvidia|硬件/.test(text)) {
    return "重点落在底层芯片与算力供给上——不管是联合训练还是国产替代，谁掌握更稳更强的算力底座，模型迭代就越占主动。";
  }

  if (/agent|智能体|代理|操作手机|自动化|工作流|mcp/.test(text)) {
    return "简单说，AI 正在从“陪聊工具”升级成“能替你连续执行任务的数字助手”，重点是帮人省掉重复操作。";
  }

  if (/编程|代码|coding|codex|测试|ide|cursor|trae/.test(text)) {
    return "对写代码和做产品的人很实用：AI 已经能参与实际开发与协同改错，一个人或小团队的产出效率明显放大。";
  }

  if (/视频|图像|多模态|语音|生图|视觉/.test(text)) {
    return "核心看点是 AI 看画面和听语音的联动变强了，交互更像日常面对面沟通，不再局限在打字对话框里。";
  }

  if (/机器人|具身|自动驾驶/.test(text)) {
    return "说白了就是让 AI 结合硬件真正进入现实场景干活，从看懂环境到做出精准动作都在加速成熟。";
  }

  if (/趋势|年度|报告|预测/.test(text)) {
    return "相当于一份行业阶段复盘，帮你快速看清技术主线往哪走、哪些方向真在落地。";
  }

  if (tags.includes("大模型")) {
    return "这条聚焦大模型能力或架构的新一步演进，关键看点在于实际效果更稳、推理更快、也更贴近真实需求。";
  }

  return "这条新闻反映了 AI 在具体场景或科研上的最新动作，值得重点关注其后续真实应用效果。";
}
