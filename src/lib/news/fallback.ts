import {
  EconomyPolicyItem,
  GlobalHotPostItem,
  MovieMediaItem,
  MusicReleaseItem,
  TechNewsItem,
  WeiboHotItem,
} from "../types";

export function getFallbackTechNews(todayIso: string): TechNewsItem[] {
  return [
    {
      id: "tech-fb-1",
      title: "新一代开源推理大模型发布：长上下文代码与数学基准全面刷新纪录",
      summary:
        "最新开源权重模型在多步逻辑推理与工具调用评测中逼近闭源旗舰，同时推理成本较上一代降低超 60%，推动端侧与企业私有化部署加速落地。",
      commentary:
        "大白话就是“顶级技术免费公开还更省钱了”。以前得花大价钱买大厂接口的能力，现在企业自己也能低成本部署，用起来更快更划算。",
      source: "AI 前沿观察",
      url: "https://huggingface.co/models",
      publishedAt: todayIso,
      tags: ["大模型", "开源生态"],
      isLive: false,
    },
    {
      id: "tech-fb-2",
      title: "多智能体协同框架成为企业级 AI Agent 核心范式，MCP 生态持续扩容",
      summary:
        "越来越多开发团队采用标准协议连接数据库、代码库与内部业务系统，实现从单轮问答向自主规划、测试验证与长链路执行的跨越。",
      commentary:
        "简单说，AI正在从“陪你聊天”变成“直接帮你干活”。以后查数据、跑测试、写文档这类繁琐流程，可以直接交给多个AI配合跑腿。",
      source: "机器之心",
      url: "https://www.jiqizhixin.com/",
      publishedAt: todayIso,
      tags: ["AI Agent", "开源生态"],
      isLive: false,
    },
    {
      id: "tech-fb-3",
      title: "原生多模态视频理解模型实现毫秒级流式响应，实时交互体验显著提升",
      summary:
        "模型将视觉帧编码与语音流统一至同一 Transformer 架构中，支持复杂场景下的实时画面问答、代码屏幕辅导与低延迟语音打断。",
      commentary:
        "意思是AI的“眼睛和耳朵”几乎没延迟了，你边指着屏幕边问问题，它能秒回且随时能被打断，体验更像真人坐在旁边帮忙。",
      source: "量子位",
      url: "https://www.qbitai.com/",
      publishedAt: todayIso,
      tags: ["多模态", "大模型"],
      isLive: false,
    },
    {
      id: "tech-fb-4",
      title: "具身智能迎来仿真训练新突破：端到端 VLA 策略泛化能力倍增",
      summary:
        "通过大规模物理仿真与少量真实遥操作数据混合微调，通用双臂机器人在柔性物体折叠与精细装配任务上的成功率突破 85%。",
      commentary:
        "说白了就是AI开始长出灵巧的“手脚”了，不再只会下棋写字，叠衣服、拧螺丝这些真实世界里的精细活也越干越稳。",
      source: "AI 科技评论",
      url: "https://arxiv.org/list/cs.AI/recent",
      publishedAt: todayIso,
      tags: ["具身智能", "多模态"],
      isLive: false,
    },
    {
      id: "tech-fb-5",
      title: "国产推理加速芯片与 FP8 量化框架完成深度适配，集群吞吐提升近一倍",
      summary:
        "针对长序列 MoE 架构的显存带宽瓶颈，新编译栈通过算子融合与通信重叠优化，大幅压缩高并发场景下的首字延迟（TTFT）。",
      commentary:
        "核心就一句话：国产算力卡跑大模型更快也更省电了，能有效缓解高峰期大家同时用AI时“转圈圈”卡顿的问题。",
      source: "硬核算力周报",
      url: "https://news.ycombinator.com/",
      publishedAt: todayIso,
      tags: ["算力芯片", "大模型"],
      isLive: false,
    },
    {
      id: "tech-fb-6",
      title: "AI 科研助手在材料发现与蛋白质设计领域加速产出可验证实验候选",
      summary:
        "研究团队结合自动化实验平台与假设生成模型，将新型固态电解质配方的筛选周期从数月缩短至数周。",
      commentary:
        "通俗讲就是AI成了科学家的高效副手，帮人类先把几万种失败配方提前排掉，把新材料研发周期从几个月压到几周。",
      source: "MIT 科技评论中文",
      url: "https://www.technologyreview.com/topic/artificial-intelligence/",
      publishedAt: todayIso,
      tags: ["AI 前沿", "大模型"],
      isLive: false,
    },
  ];
}

export function getFallbackGlobalHotTop3(): GlobalHotPostItem[] {
  return [
    {
      id: "gh-fb-1",
      rank: 1,
      title: "AI 智能体利用 303 台显示器的密钥样本破解了 HDMI 的 HDCP 2.x 加密",
      originalTitle: "AI agent cracks HDMI's HDCP 2.x encryption with keys from 303 monitors",
      platform: "Hacker News",
      points: 617,
      commentCount: 197,
      author: "tech_observer",
      url: "https://news.ycombinator.com/",
      discussionUrl: "https://news.ycombinator.com/",
      topComments: [
        {
          id: "gh-fb-1-c1",
          author: "maxrev17",
          text: "这研究太有意思了。厂商这套防盗版加密本来就让普通用户折腾得够呛，现在反倒显得有点讽刺。",
          replyCount: 18,
        },
        {
          id: "gh-fb-1-c2",
          author: "aftbit",
          text: "以前大家为了录屏或投屏经常买个十几块的 HDMI 分线器就能绕过去，说明这套加密防君子不防技术宅。",
          replyCount: 12,
        },
        {
          id: "gh-fb-1-c3",
          author: "dist_epoch",
          text: "理论上同态加密能解决密钥泄露问题，但放到 4K/8K 视频传输的实时算力下根本跑不动。",
          replyCount: 7,
        },
      ],
      isLive: false,
    },
    {
      id: "gh-fb-2",
      rank: 2,
      title: "M4 Mac 上的 Linux 现已支持 Vulkan 1.4 图形驱动，苹果芯片开源生态再进一步",
      originalTitle: "Linux for M4 Macs with Vulkan 1.4 support",
      platform: "Hacker News",
      points: 563,
      commentCount: 255,
      author: "asahi_fan",
      url: "https://news.ycombinator.com/",
      discussionUrl: "https://news.ycombinator.com/",
      topComments: [
        {
          id: "gh-fb-2-c1",
          author: "gpu_wizard",
          text: "在完全没有官方硬件文档的情况下把 Vulkan 1.4 逆向写通，这帮开源开发者简直是奇迹。",
          replyCount: 24,
        },
        {
          id: "gh-fb-2-c2",
          author: "mac_linux",
          text: "对我这种喜欢 Mac 静音续航又习惯用 Linux 工作环境的人来说，买老款二手苹果本突然香起来了。",
          replyCount: 15,
        },
        {
          id: "gh-fb-2-c3",
          author: "kernel_dev",
          text: "唯一遗憾是苹果每一代新芯片都在改硬件细节，逆向驱动团队永远得在后面追赶。",
          replyCount: 9,
        },
      ],
      isLive: false,
    },
    {
      id: "gh-fb-3",
      rank: 3,
      title: "拿到一台全新 Linux 服务器后的第一批基础安全配置清单",
      originalTitle: "First steps on a new server",
      platform: "Hacker News",
      points: 540,
      commentCount: 251,
      author: "sysadmin_joe",
      url: "https://news.ycombinator.com/",
      discussionUrl: "https://news.ycombinator.com/",
      topComments: [
        {
          id: "gh-fb-3-c1",
          author: "ops_veteran",
          text: "禁用密码登录、只开密钥认证、配好防火墙和自动安全更新，这四步做好就能挡掉 99% 的自动扫描攻击。",
          replyCount: 21,
        },
        {
          id: "gh-fb-3-c2",
          author: "cloud_native",
          text: "把 SSH 默认端口或者内网穿透加上，日志瞬间清净很多，不用每天看几万条暴力破解记录。",
          replyCount: 11,
        },
        {
          id: "gh-fb-3-c3",
          author: "simple_stack",
          text: "与其每次手动敲命令，不如花半小时写成一份初始化脚本或 Ansible 剧本，以后重装系统省心十年。",
          replyCount: 6,
        },
      ],
      isLive: false,
    },
  ];
}

export function getFallbackWeiboTop10(todayIso: string): WeiboHotItem[] {
  const topics: Array<{
    title: string;
    category: string;
    heat: string;
    hotTag: WeiboHotItem["hotTag"];
  }> = [
    { title: "明年起部分应税消费品征收环节后移", category: "财经", heat: "412.8万", hotTag: "爆" },
    { title: "紧急拨付1.4亿元支持救灾工作", category: "社会", heat: "326.4万", hotTag: "沸" },
    { title: "年度视听盛典红毯生图", category: "文娱", heat: "289.1万", hotTag: "热" },
    { title: "全国多地迎来大范围降温降雪", category: "民生", heat: "245.0万", hotTag: "热" },
    { title: "国产大模型开源推理成本再降一半", category: "科技", heat: "198.7万", hotTag: "新" },
    { title: "个人养老金制度全面推开细则解读", category: "财经", heat: "174.2万", hotTag: "" },
    { title: "冬季呼吸道疾病防护指南", category: "健康", heat: "152.6万", hotTag: "" },
    { title: "多地官宣元旦春节文旅惠民券", category: "旅游", heat: "136.9万", hotTag: "新" },
    { title: "热播悬疑剧大结局反转封神", category: "剧集", heat: "118.4万", hotTag: "热" },
    { title: "新能源汽车冬季续航实测对比", category: "汽车", heat: "102.5万", hotTag: "" },
  ];

  return topics.map((t, idx) => ({
    id: `wb-fb-${idx + 1}`,
    rank: idx + 1,
    title: t.title,
    summary: `微博全站综合热搜第 ${idx + 1} 位（${t.category} · 热度 ${t.heat}）。`,
    category: t.category,
    heat: t.heat,
    hotTag: t.hotTag,
    source: "微博热搜榜",
    url: `https://s.weibo.com/weibo?q=${encodeURIComponent(`#${t.title}#`)}`,
    publishedAt: todayIso,
    isLive: false,
  }));
}

export function getFallbackEconomyPolicies(todayIso: string): EconomyPolicyItem[] {
  return [
    {
      id: "eco-fb-1",
      title: "国务院办公厅印发关于进一步激发服务消费潜能、推动消费提质扩容的若干措施",
      summary:
        "文件围绕文旅康养、数字消费、绿色智能家电及县域商业体系提出一揽子增量支持举措，明确财政贴息与消费基础设施专项支持方向。",
      authority: "国务院办公厅",
      docType: "重要政策文件",
      keyPoints: [
        "扩大服务消费供给，支持文旅、托育与银发经济提质升级",
        "延续优化消费品以旧换新资金拨付机制，提升直达效率",
      ],
      source: "中国政府网",
      url: "https://www.gov.cn/zhengce/zuixin/",
      publishedAt: todayIso,
      isLive: false,
    },
    {
      id: "eco-fb-2",
      title: "国家发改委、工信部联合发布“人工智能+制造”与算力基础设施协同发展实施方案",
      summary:
        "方案部署全国一体化算力网节点优化，支持重点行业建设高质量工业数据集，并对中小企业算力券补贴给出明确指引。",
      authority: "国家发改委",
      docType: "实施方案",
      keyPoints: [
        "统筹东数西算枢纽节点，降低人工智能训练与推理用电用算成本",
        "加快工业大模型在研发设计、质检排产环节规模化应用",
      ],
      source: "国家发改委官网",
      url: "https://www.ndrc.gov.cn/xxgk/zcfb/",
      publishedAt: todayIso,
      isLive: false,
    },
    {
      id: "eco-fb-3",
      title: "中国人民银行发布关于做好科技金融、绿色金融与普惠小微精准滴灌工作的通知",
      summary:
        "通知要求用好用足科技创新和技术改造再贷款工具，引导金融机构加大对专精特新企业中长期信用贷款投放，稳步降低综合融资成本。",
      authority: "中国人民银行",
      docType: "政策通知",
      keyPoints: [
        "强化结构性货币政策工具定向支持力度",
        "完善科创企业全生命周期金融服务与尽职免责机制",
      ],
      source: "中国人民银行",
      url: "http://www.pbc.gov.cn/",
      publishedAt: todayIso,
      isLive: false,
    },
    {
      id: "eco-fb-4",
      title: "财政部印发关于完善地方政府专项债券“自审自发”试点与项目资金绩效管理的指导意见",
      summary:
        "意见扩大专项债用作项目资本金行业范围，建立全生命周期收益平衡监测机制，更好发挥政府投资带动放大效应。",
      authority: "财政部",
      docType: "指导意见",
      keyPoints: [
        "提高专项债资金使用效率，严控低效重复建设",
        "向新型基础设施、城市更新与民生补短板重点倾斜",
      ],
      source: "财政部",
      url: "https://www.mof.gov.cn/",
      publishedAt: todayIso,
      isLive: false,
    },
    {
      id: "eco-fb-5",
      title: "商务部等部门联合印发推进跨境电商海外仓高质量发展与数字贸易规则对接行动计划",
      summary:
        "计划围绕通关便利化、海外仓融资增信、跨境结算效率及自主品牌出海提出具体落地时间表，巩固外贸新动能。",
      authority: "商务部",
      docType: "实施方案",
      keyPoints: [
        "推广跨境电商零售出口跨关区退货便利措施",
        "支持企业布局智慧化海外仓与本地化售后网络",
      ],
      source: "商务部",
      url: "https://www.mofcom.gov.cn/",
      publishedAt: todayIso,
      isLive: false,
    },
  ];
}

export function getFallbackMusicReleases(todayDate: string): MusicReleaseItem[] {
  return [
    {
      id: "music-fb-1",
      title: "《冬日频率 Winter Frequency》",
      artist: "林宥嘉",
      releaseType: "新单曲",
      summary:
        "全新数字单曲正式上线各大音乐平台，以温暖合成器与弦乐交织呈现冬日都市情绪。",
      genre: "华语流行",
      releaseDate: todayDate,
      source: "新歌首发雷达",
      url: "https://music.apple.com/cn/browse",
      isLive: false,
    },
    {
      id: "music-fb-2",
      title: "《夜航船 Night Ferry》",
      artist: "告五人",
      releaseType: "新专辑",
      summary:
        "收录 10 首全新创作曲目，延续乐队一贯的复古摇滚与叙事旋律，同步上线无损母带版本。",
      genre: "独立摇滚",
      releaseDate: todayDate,
      source: "新碟速递",
      url: "https://music.apple.com/cn/browse",
      isLive: false,
    },
    {
      id: "music-fb-3",
      title: "《微光信号 Signal of Dawn》",
      artist: "单依纯",
      releaseType: "EP",
      summary:
        "3 首曲目组成的全新概念 EP 零点上线，融合 R&B 律动与细腻人声层次。",
      genre: "流行 / R&B",
      releaseDate: todayDate,
      source: "新歌首发雷达",
      url: "https://music.apple.com/cn/browse",
      isLive: false,
    },
    {
      id: "music-fb-4",
      title: "《城南雨停之后》",
      artist: "毛不易",
      releaseType: "新单曲",
      summary:
        "个人全新民谣抒情单曲发行，以克制吉他编曲记录日常归途中的微小时刻。",
      genre: "华语民谣",
      releaseDate: todayDate,
      source: "新歌首发雷达",
      url: "https://music.apple.com/cn/browse",
      isLive: false,
    },
    {
      id: "music-fb-5",
      title: "《Neon Horizon (Deluxe)》",
      artist: "YOASOBI",
      releaseType: "新专辑",
      summary:
        "全新日系电子流行专辑正式解禁，包含多首全新编曲单曲及主题配乐。",
      genre: "J-Pop / 电子",
      releaseDate: todayDate,
      source: "Apple Music 新碟",
      url: "https://music.apple.com/cn/browse",
      isLive: false,
    },
    {
      id: "music-fb-6",
      title: "《白昼漫游 Daydreaming》",
      artist: "橘子海 Orange Ocean",
      releaseType: "新单曲",
      summary:
        "英伦氛围吉他新单曲上线，清透混响与律动贝斯勾勒海滨冬日午后画面。",
      genre: "独立流行",
      releaseDate: todayDate,
      source: "独立音乐发行榜",
      url: "https://music.apple.com/cn/browse",
      isLive: false,
    },
  ];
}

export function getFallbackMoviesByType(monthSlug: string): {
  电影: MovieMediaItem[];
  电视剧: MovieMediaItem[];
  动漫: MovieMediaItem[];
} {
  const movies: MovieMediaItem[] = [
    {
      id: "mv-fb-1",
      rank: 1,
      title: "以他人之名",
      mediaType: "电影",
      doubanScore: 8.4,
      releaseMonth: monthSlug,
      genres: ["剧情", "悬疑", "惊悚"],
      directorOrStudio: "奥里奥尔·保罗",
      summary: `${monthSlug} 新上映高分悬疑新片，围绕“自首真相”展开层层反转，口碑领跑当月院线与新片榜。`,
      url: "https://movie.douban.com/subject/37854570/",
      isLive: false,
    },
    {
      id: "mv-fb-2",
      rank: 2,
      title: "疯了！我女友是女性主义者",
      mediaType: "电影",
      doubanScore: 6.8,
      releaseMonth: monthSlug,
      genres: ["喜剧", "爱情"],
      directorOrStudio: "当月新上映",
      summary: `${monthSlug} 新上映都市喜剧片，以轻快讽刺的视角切入当代亲密关系观念碰撞。`,
      url: "https://movie.douban.com/subject/37824195/",
      isLive: false,
    },
    {
      id: "mv-fb-3",
      rank: 3,
      title: "海豹小子",
      mediaType: "电影",
      doubanScore: 6.7,
      releaseMonth: monthSlug,
      genres: ["动画", "冒险", "家庭"],
      directorOrStudio: "当月新上映",
      summary: `${monthSlug} 新上映合家欢动画电影，明快海洋视觉与成长冒险主题适合周末观影。`,
      url: "https://movie.douban.com/subject/36877090/",
      isLive: false,
    },
    {
      id: "mv-fb-4",
      rank: 4,
      title: "超级倒霉日",
      mediaType: "电影",
      doubanScore: 6.5,
      releaseMonth: monthSlug,
      genres: ["喜剧", "剧情"],
      directorOrStudio: "当月新上映",
      summary: `${monthSlug} 新上映荒诞喜剧，讲述主角在接连意外中完成生活重启的爆笑一日。`,
      url: "https://movie.douban.com/subject/37437634/",
      isLive: false,
    },
    {
      id: "mv-fb-5",
      rank: 5,
      title: "丢失的圣诞礼物",
      mediaType: "电影",
      doubanScore: 5.9,
      releaseMonth: monthSlug,
      genres: ["家庭", "节日"],
      directorOrStudio: "当月新上映",
      summary: `${monthSlug} 岁末档新上线温情节日题材电影，气氛轻松温暖。`,
      url: "https://movie.douban.com/subject/36439494/",
      isLive: false,
    },
  ];

  const tv: MovieMediaItem[] = [
    {
      id: "tv-fb-1",
      rank: 1,
      title: "第二个信号",
      mediaType: "电视剧",
      doubanScore: 9.3,
      releaseMonth: monthSlug,
      genres: ["悬疑", "犯罪"],
      directorOrStudio: "当月热播新剧",
      summary: `${monthSlug} 新开播高分续作剧集，跨时空刑侦悬疑主线再度升级，开分即获高口碑。`,
      url: "https://movie.douban.com/subject/34607563/",
      isLive: false,
    },
    {
      id: "tv-fb-2",
      rank: 2,
      title: "梦响年代",
      mediaType: "电视剧",
      doubanScore: 8.9,
      releaseMonth: monthSlug,
      genres: ["剧情", "时代"],
      directorOrStudio: "当月热播新剧",
      summary: `${monthSlug} 新播年代群像剧，质感扎实，细腻描摹青年理想与时代变迁。`,
      url: "https://movie.douban.com/subject/36924132/",
      isLive: false,
    },
    {
      id: "tv-fb-3",
      rank: 3,
      title: "只是异性朋友",
      mediaType: "电视剧",
      doubanScore: 8.4,
      releaseMonth: monthSlug,
      genres: ["爱情", "都市"],
      directorOrStudio: "当月新上线",
      summary: `${monthSlug} 新开播都市情感新剧，以真实自然的台词互动引发观众热议。`,
      url: "https://movie.douban.com/subject/38674674/",
      isLive: false,
    },
    {
      id: "tv-fb-4",
      rank: 4,
      title: "伦敦只有谋杀",
      mediaType: "电视剧",
      doubanScore: 8.1,
      releaseMonth: monthSlug,
      genres: ["喜剧", "悬疑"],
      directorOrStudio: "当月新开播",
      summary: `${monthSlug} 新上线的英伦探案喜剧，节奏轻快、推理巧妙。`,
      url: "https://movie.douban.com/subject/37809855/",
      isLive: false,
    },
    {
      id: "tv-fb-5",
      rank: 5,
      title: "大逃脱：都市怪谈",
      mediaType: "电视剧",
      doubanScore: 7.5,
      releaseMonth: monthSlug,
      genres: ["悬疑", "奇幻"],
      directorOrStudio: "当月新上线",
      summary: `${monthSlug} 新季开播，实景密室与都市奇谈融合带来高能解谜体验。`,
      url: "https://movie.douban.com/subject/38365862/",
      isLive: false,
    },
  ];

  const anime: MovieMediaItem[] = [
    {
      id: "an-fb-1",
      rank: 1,
      title: "闹鬼酒店 第二季",
      mediaType: "动漫",
      doubanScore: 8.6,
      releaseMonth: monthSlug,
      genres: ["动画", "喜剧", "奇幻"],
      directorOrStudio: "当月新番",
      summary: `${monthSlug} 新上线季播动画，延续怪诞幽默风格与高能群像互动。`,
      url: "https://movie.douban.com/subject/37570011/",
      isLive: false,
    },
    {
      id: "an-fb-2",
      rank: 2,
      title: "七龙珠超：比鲁斯",
      mediaType: "动漫",
      doubanScore: 8.4,
      releaseMonth: monthSlug,
      genres: ["热血", "动画", "奇幻"],
      directorOrStudio: "当月新番",
      summary: `${monthSlug} 热播新篇动画，作画与战斗演出全面升级，情怀与爽感兼备。`,
      url: "https://movie.douban.com/subject/38221205/",
      isLive: false,
    },
    {
      id: "an-fb-3",
      rank: 3,
      title: "某暗部的少女共栖",
      mediaType: "动漫",
      doubanScore: 7.7,
      releaseMonth: monthSlug,
      genres: ["科幻", "动作", "动画"],
      directorOrStudio: "当月新番",
      summary: `${monthSlug} 热播学院都市外传动画，聚焦暗部少女们的日常与任务交锋。`,
      url: "https://movie.douban.com/subject/37247391/",
      isLive: false,
    },
    {
      id: "an-fb-4",
      rank: 4,
      title: "愚者之夜",
      mediaType: "动漫",
      doubanScore: 7.4,
      releaseMonth: monthSlug,
      genres: ["科幻", "悬疑", "动画"],
      directorOrStudio: "当月新上线",
      summary: `${monthSlug} 新开播硬核科幻伦理番剧，设定新颖、悬念层层推进。`,
      url: "https://movie.douban.com/subject/37813694/",
      isLive: false,
    },
    {
      id: "an-fb-5",
      rank: 5,
      title: "被流放的开挂魔术师",
      mediaType: "动漫",
      doubanScore: 7.1,
      releaseMonth: monthSlug,
      genres: ["奇幻", "冒险", "动画"],
      directorOrStudio: "当月新番",
      summary: `${monthSlug} 新播奇幻冒险番剧，节奏明快解压。`,
      url: "https://movie.douban.com/subject/38239691/",
      isLive: false,
    },
  ];

  return { 电影: movies, 电视剧: tv, 动漫: anime };
}
