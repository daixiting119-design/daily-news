/**
 * Generates plain, conversational Chinese commentary ("大白话简评") for Tech AI news
 * so readers immediately grasp what happened and why it matters without tech jargon.
 */

export function buildPlainTechCommentary(
  title: string,
  summary: string,
  tags: string[]
): string {
  const text = `${title} ${summary}`.toLowerCase();

  // Specific topic-aware plain commentary
  if (/禁止|下架|限制|封杀|诉讼|垄断|版权|监管/.test(text)) {
    return "说白了就是平台规则和AI工具之间开始“抢地盘”了。大厂想把流量和入口握在自己手里，第三方AI应用以后想接入系统权限会越来越难。";
  }

  if (/开源|github|权重|免费|本地部署/.test(text)) {
    return "大白话就是“顶级技术免费公开了”。以前得花钱买大厂接口才能用的能力，现在开发者和普通公司也能自己拿来改、拿来用，AI的使用门槛又降了一截。";
  }

  if (/降价|成本|性价比|便宜|省钱|混推/.test(text)) {
    return "核心就一个字：省钱。以前跑大模型算力贵得吓人，现在用更聪明的调度和硬件方案把成本打下来了，以后我们用到的AI工具只会更便宜、更快。";
  }

  if (/算力|芯片|gpu|物理墙|英伟达|nvidia|硬件/.test(text)) {
    return "意思是光靠堆显卡已经快到头了，芯片和算力必须从底层技术上想新办法。谁先把下一代算力瓶颈打通，谁就能在接下来的AI竞赛里占上风。";
  }

  if (/agent|智能体|代理|操作手机|自动化|工作流|mcp/.test(text)) {
    return "简单理解，AI正在从“只会陪你聊天”变成“直接帮你动手干活”。不管是点手机App还是写代码改文件，以后很多重复操作都能直接交给AI跑腿。";
  }

  if (/编程|代码|coding|测试|自我测试|ide|cursor/.test(text)) {
    return "对写代码的人来说是个实用信号：AI不再只是帮你补全几行代码，而是开始自己写、自己测、自己改错，一个人就能顶过去一个小团队的活。";
  }

  if (/视频|图像|多模态|语音|生图|视觉/.test(text)) {
    return "意思就是AI的“眼睛和耳朵”越来越灵了，看懂画面和听懂说话几乎没有延迟，离真正能边看屏幕边随时陪你沟通的助手又近了一步。";
  }

  if (/机器人|具身|自动驾驶|物理/.test(text)) {
    return "说白了就是AI不再只待在电脑屏幕里，而是开始真正长出“手脚”去适应现实世界，叠衣服、拿东西、干精细活的本事越来越像人了。";
  }

  if (/趋势|年度|报告|预测/.test(text)) {
    return "相当于一份行业“风向标总结”，能帮我们快速看清明年AI圈大家到底在卷什么、哪些方向是真有机会落地的，不用被天天刷屏的杂音带偏。";
  }

  if (tags.includes("大模型")) {
    return "一句话总结：大模型又在变聪明或者变好用了。现在的比拼已经不只是跑分高一点，而是谁更稳、更省钱、更能解决实际工作里的麻烦事。";
  }

  return "大白话来看，这项进展主要是在帮AI变得更实用、门槛更低。技术迭代很快，真正能直接省时间、省成本的工具才最值得普通人关注。";
}
