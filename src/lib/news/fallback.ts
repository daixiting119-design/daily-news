import {
  EconomyPolicyItem,
  GlobalHotPostItem,
  GlobalVideoItem,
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
      id: "gh-rd-fb-1",
      rank: 1,
      title: "有哪些一旦知道后，反而让你觉得整个世界都在“凑合运转”的冷知识？",
      originalTitle:
        "What is a fact you learned that made you realize the entire world is held together by duct tape?",
      plainSummary:
        "来自 r/AskReddit 的高赞日常讨论：网友纷纷爆料金融、航空、基建背后的“草台班子”冷真相。",
      subreddit: "r/AskReddit",
      platform: "Reddit",
      points: 48200,
      commentCount: 6140,
      author: "curious_owl",
      url: "https://www.reddit.com/r/AskReddit/",
      discussionUrl: "https://www.reddit.com/r/AskReddit/",
      topComments: [
        {
          id: "gh-rd-fb-1-c1",
          author: "infra_nerd",
          score: 18400,
          text: "全球很大一部分银行核心账务系统，至今还在几十年前的老旧主机和没人敢轻易改动的古董代码上跑着。",
          originalText:
            "A massive chunk of global banking still runs on decades-old mainframes and legacy code nobody dares rewrite.",
          replyCount: 342,
        },
        {
          id: "gh-rd-fb-1-c2",
          author: "aviation_tech",
          score: 9600,
          text: "我在航空公司做地勤时才知道，很多航班延误并不是机械故障，而是机长和乘务组刚好在等另一趟晚点的飞机接力。",
          originalText:
            "Working ground ops taught me half of flight delays happen because the crew is stuck waiting on another delayed plane.",
          replyCount: 128,
        },
        {
          id: "gh-rd-fb-1-c3",
          author: "dev_bystander",
          score: 5400,
          text: "半个互联网的底层开源工具，往往全靠一两个在业余时间无偿维护的程序员撑着。",
          originalText:
            "Half the modern internet depends on an open-source library maintained by one person in their spare time.",
          replyCount: 89,
        },
      ],
      isLive: false,
    },
    {
      id: "gh-rd-fb-2",
      rank: 2,
      title: "今天才知道：日本老牌旅馆之所以能延续上千年，靠的是把“成年女婿收养为继承人”的传统",
      originalTitle:
        "TIL the oldest continuously operating hotel in the world (705 AD) stayed in the same family for 52 generations partly by adopting adult sons-in-law.",
      plainSummary:
        "来自 r/todayilearned 的冷门人文知识：家族企业长寿52代的秘密竟然是不拘泥血缘、择优收养接班人。",
      subreddit: "r/todayilearned",
      platform: "Reddit",
      points: 34900,
      commentCount: 1920,
      author: "history_buff",
      url: "https://www.reddit.com/r/todayilearned/",
      discussionUrl: "https://www.reddit.com/r/todayilearned/",
      topComments: [
        {
          id: "gh-rd-fb-2-c1",
          author: "econ_reader",
          score: 7800,
          text: "这招在管理学上很聪明：既然亲生子女未必擅长经营，不如直接挑最能干的职业经理人当上门女婿。",
          originalText:
            "Business-wise it is brilliant: if your kids aren't suited to run the company, adopt your best executive into the family.",
          replyCount: 112,
        },
        {
          id: "gh-rd-fb-2-c2",
          author: "kyoto_traveler",
          score: 4100,
          text: "连铃木、丰田、佳能等不少日本老牌大企业历史上也用过类似“成人养子”接班模式。",
          originalText:
            "Major Japanese firms like Suzuki and Toyota historically used adult adoption for succession too.",
          replyCount: 54,
        },
        {
          id: "gh-rd-fb-2-c3",
          author: "casual_guest",
          score: 2300,
          text: "想想这家店开业的时候，欧洲还是中世纪初期，中国正值盛唐，简直不可思议。",
          originalText:
            "Wild to realize this inn opened in 705 AD, centuries before most modern nations existed.",
          replyCount: 31,
        },
      ],
      isLive: false,
    },
    {
      id: "gh-rd-fb-3",
      rank: 3,
      title: "研究显示：每周把手机调成灰度（黑白）屏幕，人均每日刷屏时间下降近 40 分钟",
      originalTitle:
        "Study finds switching phone screens to grayscale cuts daily screen time by nearly 40 minutes without extra willpower.",
      plainSummary:
        "来自 r/technology 的实用生活实验：去掉彩色图标和多巴胺配色后，大脑自然对刷手机失去兴趣。",
      subreddit: "r/technology",
      platform: "Reddit",
      points: 27400,
      commentCount: 2450,
      author: "digital_minimal",
      url: "https://www.reddit.com/r/technology/",
      discussionUrl: "https://www.reddit.com/r/technology/",
      topComments: [
        {
          id: "gh-rd-fb-3-c1",
          author: "ux_designer",
          score: 6900,
          text: "我开了一年灰度模式，每次点开短视频和社交软件瞬间像在看报纸，滑两下就索然无味地锁屏了。",
          originalText:
            "I kept grayscale on for a year. Social feeds suddenly look like a dull newspaper and you lose the urge to scroll.",
          replyCount: 95,
        },
        {
          id: "gh-rd-fb-3-c2",
          author: "night_owl",
          score: 3400,
          text: "设置成晚上十一点自动变黑白最管用，既不影响白天修图拍照，又治好了睡前熬夜刷手机。",
          originalText:
            "Scheduling grayscale at 11 PM works best—normal colors by day, instant boredom at bedtime.",
          replyCount: 44,
        },
        {
          id: "gh-rd-fb-3-c3",
          author: "color_nerd",
          score: 1850,
          text: "那些红色通知小红点在黑白屏上变成了普通灰点，焦虑感直接少一半。",
          originalText:
            "Red notification badges turn into harmless gray dots, cutting half the urgency instantly.",
          replyCount: 22,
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
      id: "music-163-3469027121",
      neteaseId: "3469027121",
      title: "《我不难过》",
      artist: "李荣浩",
      releaseType: "新单曲",
      summary: "李荣浩全新翻唱单曲上线，完整版时长 04:58，支持网易云 / YouTube 完整播放。",
      genre: "华语流行",
      durationSec: 298,
      releaseDate: todayDate,
      source: "网易云新歌榜",
      url: "https://music.163.com/#/song?id=3469027121",
      isLive: false,
    },
    {
      id: "music-163-3462903358",
      neteaseId: "3462903358",
      title: "《成全》",
      artist: "江辰",
      releaseType: "新单曲",
      summary: "网易云新歌榜热播单曲，完整版时长 03:41，支持页面直接听全曲。",
      genre: "华语流行",
      durationSec: 221,
      releaseDate: todayDate,
      source: "网易云新歌榜",
      url: "https://music.163.com/#/song?id=3462903358",
      isLive: false,
    },
    {
      id: "music-163-3468308985",
      neteaseId: "3468308985",
      title: "《过渡期》",
      artist: "Top Barry",
      releaseType: "新单曲",
      summary: "近期新歌榜热单，完整版时长 04:23，支持网易云 / YouTube 完整播放。",
      genre: "说唱 / R&B",
      durationSec: 263,
      releaseDate: todayDate,
      source: "网易云新歌榜",
      url: "https://music.163.com/#/song?id=3468308985",
      isLive: false,
    },
    {
      id: "music-163-3465201773",
      neteaseId: "3465201773",
      title: "《心动一半》",
      artist: "Gareth.T",
      releaseType: "新单曲",
      summary: "Gareth.T 全新港乐单曲，完整版时长 03:53，支持直接听完整歌曲。",
      genre: "粤语 R&B",
      durationSec: 233,
      releaseDate: todayDate,
      source: "网易云新歌榜",
      url: "https://music.163.com/#/song?id=3465201773",
      isLive: false,
    },
    {
      id: "music-163-3463348970",
      neteaseId: "3463348970",
      title: "《25°C》",
      artist: "万妮达Vinida Weng",
      releaseType: "新单曲",
      summary: "万妮达全新上线单曲，完整版时长 03:07，支持直接播放全曲。",
      genre: "Hip-Hop / R&B",
      durationSec: 187,
      releaseDate: todayDate,
      source: "网易云新歌榜",
      url: "https://music.163.com/#/song?id=3463348970",
      isLive: false,
    },
    {
      id: "music-163-3460493895",
      neteaseId: "3460493895",
      title: "《冬天又来临》",
      artist: "罗言",
      releaseType: "新单曲",
      summary: "冬日氛围感新单曲，完整版时长 02:49，支持直接播放完整版。",
      genre: "华语说唱",
      durationSec: 169,
      releaseDate: todayDate,
      source: "网易云新歌榜",
      url: "https://music.163.com/#/song?id=3460493895",
      isLive: false,
    },
  ];
}

export function getFallbackMoviesByType(monthSlug: string): {
  电影: MovieMediaItem[];
  电视剧: MovieMediaItem[];
  动漫: MovieMediaItem[];
} {
  // Strictly verified 2026-12 releases (Douban / Bangumi)
  const releaseTag = "2026-12";
  const effectiveMonth = monthSlug === releaseTag ? monthSlug : releaseTag;

  const movies: MovieMediaItem[] = [
    {
      id: "mv-fb-1",
      rank: 1,
      title: "以他人之名",
      mediaType: "电影",
      doubanScore: 8.4,
      releaseMonth: effectiveMonth,
      genres: ["剧情", "悬疑", "惊悚"],
      directorOrStudio: "奥里奥尔·保罗",
      summary: "2026-12-11 上映 · 全国全面大停电下的极限悬疑片，毫无通讯与电力中展开层层反转与人性交锋。",
      posterUrl: "https://img9.doubanio.com/view/photo/s_ratio_poster/public/p2938352566.jpg",
      url: "https://movie.douban.com/subject/37854570/",
      isLive: false,
    },
    {
      id: "mv-fb-2",
      rank: 2,
      title: "悲惨世界",
      mediaType: "电影",
      doubanScore: 8.3,
      releaseMonth: effectiveMonth,
      genres: ["剧情", "历史"],
      directorOrStudio: "弗雷德·卡瓦耶",
      summary: "2026-12-04 中国大陆上映 · 改编自雨果名著，文森特·林顿饰演冉·阿让与塔哈·拉希姆饰演沙威展开宿命追逐。",
      posterUrl: "https://img3.doubanio.com/view/photo/s_ratio_poster/public/p2937801208.jpg",
      url: "https://movie.douban.com/subject/36778103/",
      isLive: false,
    },
    {
      id: "mv-fb-3",
      rank: 3,
      title: "目击者约瑟芬",
      mediaType: "电影",
      doubanScore: 8.3,
      releaseMonth: effectiveMonth,
      genres: ["剧情", "惊悚", "犯罪"],
      directorOrStudio: "贝丝·德阿拉霍",
      summary: "2026-12-04 中国大陆上映 · 查宁·塔图姆主演犯罪惊悚片，讲述8岁女孩在公园目击意外事件后的恐惧与真相追查。",
      posterUrl: "https://img3.doubanio.com/view/photo/s_ratio_poster/public/p2937659022.jpg",
      url: "https://movie.douban.com/subject/36963105/",
      isLive: false,
    },
    {
      id: "mv-fb-4",
      rank: 4,
      title: "沧海琴声",
      mediaType: "电影",
      doubanScore: 8.0,
      releaseMonth: effectiveMonth,
      genres: ["动画", "剧情", "音乐"],
      directorOrStudio: "韩蕴光 / 劳尔·加西亚",
      summary: "2026-12-12 中国大陆上映 · 1930年代新加坡背景音乐动画电影，讲述菲与凯因音乐结缘并在战火中守望相助的故事。",
      posterUrl: "https://img2.doubanio.com/view/photo/s_ratio_poster/public/p2938163201.jpg",
      url: "https://movie.douban.com/subject/36575404/",
      isLive: false,
    },
    {
      id: "mv-fb-5",
      rank: 5,
      title: "戴高乐之战：淬炼时代",
      mediaType: "电影",
      doubanScore: 7.7,
      releaseMonth: effectiveMonth,
      genres: ["剧情", "传记", "历史"],
      directorOrStudio: "安东·鲍德里",
      summary: "2026-12-11 中国大陆上映 · 聚焦1940年法国战败至暗时刻，再现戴高乐孤身赴伦敦发表“6·18宣言”的转折岁月。",
      posterUrl: "https://img3.doubanio.com/view/photo/s_ratio_poster/public/p2938023287.jpg",
      url: "https://movie.douban.com/subject/35524329/",
      isLive: false,
    },
  ];

  const tv: MovieMediaItem[] = [
    {
      id: "tv-fb-1",
      rank: 1,
      title: "第二个信号",
      mediaType: "电视剧",
      doubanScore: 9.2,
      releaseMonth: effectiveMonth,
      genres: ["剧情", "悬疑", "犯罪"],
      directorOrStudio: "安泰镇",
      summary: "2026-12-07 韩国开播 · 延续跨时空无线电联手破案经典设定，李帝勋与金惠秀再次联手侦破尘封悬案。",
      posterUrl: "https://img9.doubanio.com/view/photo/s_ratio_poster/public/p2937733355.jpg",
      url: "https://movie.douban.com/subject/34607563/",
      isLive: false,
    },
    {
      id: "tv-fb-2",
      rank: 2,
      title: "梦响年代",
      mediaType: "电视剧",
      doubanScore: 8.9,
      releaseMonth: effectiveMonth,
      genres: ["剧情", "爱情", "历史"],
      directorOrStudio: "李允正",
      summary: "2026-12-11 韩国开播 · 宋慧乔、孔刘主演，背景设于1970年代韩国演艺圈，描摹平凡好友凭借热忱闯出舞台荣耀。",
      posterUrl: "https://img9.doubanio.com/view/photo/s_ratio_poster/public/p2938330984.jpg",
      url: "https://movie.douban.com/subject/36924132/",
      isLive: false,
    },
    {
      id: "tv-fb-3",
      rank: 3,
      title: "伦敦只有谋杀",
      mediaType: "电视剧",
      doubanScore: 8.1,
      releaseMonth: effectiveMonth,
      genres: ["剧情", "喜剧", "悬疑"],
      directorOrStudio: "美国 2026-12 开播",
      summary: "2026-12-08 美国开播 · 史蒂夫·马丁等回归，主角团转战伦敦迎接棘手新案与高能反转喜剧推理。",
      posterUrl: "https://img3.doubanio.com/view/photo/s_ratio_poster/public/p2937588599.jpg",
      url: "https://movie.douban.com/subject/37809855/",
      isLive: false,
    },
    {
      id: "tv-fb-4",
      rank: 4,
      title: "大逃脱：都市怪谈",
      mediaType: "电视剧",
      doubanScore: 7.4,
      releaseMonth: effectiveMonth,
      genres: ["悬疑", "奇幻"],
      directorOrStudio: "韩国 2026-12 开播",
      summary: "2026-12-02 韩国开播 · 实景密室逃脱与都市怪谈世界观升级融合，带来紧张刺激的解谜互动体验。",
      posterUrl: "https://img3.doubanio.com/view/photo/s_ratio_poster/public/p2937032038.jpg",
      url: "https://movie.douban.com/subject/38365862/",
      isLive: false,
    },
    {
      id: "tv-fb-5",
      rank: 5,
      title: "傲慢与偏见",
      mediaType: "电视剧",
      doubanScore: 6.7,
      releaseMonth: effectiveMonth,
      genres: ["剧情", "爱情"],
      directorOrStudio: "尤洛斯·林",
      summary: "2026-12-03 英国开播 · 改编自简·奥斯汀经典小说，艾玛·科林与杰克·劳登演绎伊丽莎白与达西的经典交锋。",
      posterUrl: "https://img3.doubanio.com/view/photo/s_ratio_poster/public/p2937070469.jpg",
      url: "https://movie.douban.com/subject/37070173/",
      isLive: false,
    },
  ];

  const anime: MovieMediaItem[] = [
    {
      id: "an-fb-1",
      rank: 1,
      title: "雪中悍刀行",
      mediaType: "动漫",
      doubanScore: 7.2,
      releaseMonth: effectiveMonth,
      genres: ["动画", "武侠", "古装"],
      directorOrStudio: "2026-12-17 首播",
      summary: "2026-12-17 开播 · 历时三年六千里苦旅后，徐凤年重返北凉接过北凉刀，以江湖入局续写武侠传奇。",
      posterUrl: "https://lain.bgm.tv/pic/cover/l/7c/dd/312309_mhS51.jpg",
      url: "https://movie.douban.com/subject/35170007/",
      isLive: false,
    },
    {
      id: "an-fb-2",
      rank: 2,
      title: "数字马戏团：杂耍番外",
      mediaType: "动漫",
      doubanScore: 7.0,
      releaseMonth: effectiveMonth,
      genres: ["动画", "奇幻", "喜剧"],
      directorOrStudio: "2026-12-11 首播",
      summary: "2026-12-11 开播 · 共7集迷你番外篇，聚焦马戏团全员正片之外的脑洞冒险与荒诞日常趣事。",
      posterUrl: "https://lain.bgm.tv/pic/cover/l/1a/a4/736613_K030C.jpg",
      url: "https://bgm.tv/subject/736613",
      isLive: false,
    },
    {
      id: "an-fb-3",
      rank: 3,
      title: "剧场版 药屋少女的呢喃 亡妃的秘宝",
      mediaType: "动漫",
      doubanScore: 6.7,
      releaseMonth: effectiveMonth,
      genres: ["动画", "悬疑", "古风"],
      directorOrStudio: "2026-12-11 上映",
      summary: "2026-12-11 上映 · 壬氏奉命查办五年前亡故妃子的遗愿谜案，猫猫深入水上都市揭开深藏宫廷的秘宝真相。",
      posterUrl: "https://lain.bgm.tv/pic/cover/l/10/3f/599894_rl3rr.jpg",
      url: "https://bgm.tv/subject/599894",
      isLive: false,
    },
    {
      id: "an-fb-4",
      rank: 4,
      title: "镇魂街 第五季（王国纷争篇）",
      mediaType: "动漫",
      doubanScore: 6.6,
      releaseMonth: effectiveMonth,
      genres: ["动画", "动作", "奇幻"],
      directorOrStudio: "2026-12-11 首播",
      summary: "2026-12-11 开播 · 曹、孙、刘三方阵营合流迎战王国组织危机，灵域乱局中多路枭雄正面交锋。",
      posterUrl: "https://lain.bgm.tv/pic/cover/l/15/95/516076_X181q.jpg",
      url: "https://movie.douban.com/subject/37660601/",
      isLive: false,
    },
    {
      id: "an-fb-5",
      rank: 5,
      title: "火旺",
      mediaType: "动漫",
      doubanScore: 6.5,
      releaseMonth: effectiveMonth,
      genres: ["动画", "奇幻", "悬疑"],
      directorOrStudio: "2026-12-05 首播",
      summary: "2026-12-05 开播 · 改编自另类修仙小说《道诡异仙》，以中式民俗诡谲画风呈现李火旺迷幻真假的交错世界。",
      posterUrl: "https://lain.bgm.tv/pic/cover/l/28/7b/507527_8m2wC.jpg",
      url: "https://movie.douban.com/subject/36912925/",
      isLive: false,
    },
  ];

  return { 电影: movies, 电视剧: tv, 动漫: anime };
}

export function getFallbackGlobalVideos(): GlobalVideoItem[] {
  return [
    {
      id: "vid-fb-1",
      rank: 1,
      title: "《GTA 6》最新动向与发售窗口猜测引发全网围观",
      originalTitle: "GTA 6 Official Trailer & Release Window Buzz",
      trendKeyword: "GTA 6",
      trendRegion: "Google 全球趋势 · US/GB",
      searchHeat: "1000+ 搜索飙升",
      videoId: "QdBZY2fkU-0",
      channel: "Rockstar Games",
      viewCount: "2.3亿次观看",
      duration: "01:31",
      publishedTime: "近期热点",
      thumbnailUrl: "https://i.ytimg.com/vi/QdBZY2fkU-0/hqdefault.jpg",
      highlightSummary:
        "看点摘要：围绕游戏发售时间与新情报的讨论持续占据欧美搜索热榜，相关解析与预告视频在 YouTube 播放量居高不下。",
      source: "YouTube 热门 + Google 热搜",
      url: "https://www.youtube.com/watch?v=QdBZY2fkU-0",
      isLive: false,
    },
    {
      id: "vid-fb-2",
      rank: 2,
      title: "全球气候与极端降雪预警成欧美热搜焦点",
      originalTitle: "Major Winter Snowstorm & Forecast Update",
      trendKeyword: "snow weather forecast",
      trendRegion: "Google 全球趋势 · US",
      searchHeat: "1000+ 搜索飙升",
      videoId: "Y2fUMJQQCYY",
      channel: "WNEM TV5",
      viewCount: "实时热播",
      duration: "13:20",
      publishedTime: "今日更新",
      thumbnailUrl: "https://i.ytimg.com/vi/Y2fUMJQQCYY/hqdefault.jpg",
      highlightSummary:
        "看点摘要：多地强降雪与寒潮出行预警推高气象搜索量，当地新闻频道发布的实时降雪预报视频成为民众关注重点。",
      source: "YouTube 新闻 + Google 热搜",
      url: "https://www.youtube.com/watch?v=Y2fUMJQQCYY",
      isLive: false,
    },
  ];
}
