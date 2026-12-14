import {
  EconomyPolicyItem,
  EntertainmentItem,
  FunnyNewsItem,
  MovieMediaItem,
  MusicReleaseItem,
  TechNewsItem,
} from "../types";

export function getFallbackTechNews(todayIso: string): TechNewsItem[] {
  return [
    {
      id: "tech-fb-1",
      title: "新一代开源推理大模型发布：长上下文代码与数学基准全面刷新纪录",
      summary:
        "最新开源权重模型在多步逻辑推理与工具调用评测中逼近闭源旗舰，同时推理成本较上一代降低超 60%，推动端侧与企业私有化部署加速落地。",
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
      source: "MIT Tech Review",
      url: "https://www.technologyreview.com/topic/artificial-intelligence/",
      publishedAt: todayIso,
      tags: ["AI 前沿", "大模型"],
      isLive: false,
    },
  ];
}

export function getFallbackEntertainmentTop5(todayIso: string): EntertainmentItem[] {
  return [
    {
      id: "ent-fb-1",
      rank: 1,
      title: "年度视听盛典红毯生图出炉，多位实力派演员同框引热议",
      summary:
        "盛典内场与红毯无滤镜生图迅速刷屏微博，多位热门剧集主演同台互动成为全场焦点。",
      heat: "318.6万",
      hotTag: "爆",
      source: "微博热搜",
      url: "https://s.weibo.com/top/summary",
      publishedAt: todayIso,
      isLive: false,
    },
    {
      id: "ent-fb-2",
      rank: 2,
      title: "热播悬疑剧大结局反转封神，主演发文告别角色",
      summary:
        "高口碑国产悬疑剧收官之夜伏笔全数回收，剧迷连夜复盘时间线冲上热搜高位。",
      heat: "242.1万",
      hotTag: "沸",
      source: "微博热搜",
      url: "https://s.weibo.com/top/summary",
      publishedAt: todayIso,
      isLive: false,
    },
    {
      id: "ent-fb-3",
      rank: 3,
      title: "国民音综新一季拟邀首发阵容曝光，实力唱将回归引发期待",
      summary:
        "节目组官微释放剪影海报与关键词线索，网友火速解码多位华语乐坛实力派歌手加盟。",
      heat: "189.5万",
      hotTag: "热",
      source: "微博热搜",
      url: "https://s.weibo.com/top/summary",
      publishedAt: todayIso,
      isLive: false,
    },
    {
      id: "ent-fb-4",
      rank: 4,
      title: "贺岁档热门影片路演现场笑料不断，主创即兴方言配音出圈",
      summary:
        "主创团队全国路演互动切片在短视频与微博双双破圈，路人盘口碑持续发酵。",
      heat: "146.3万",
      hotTag: "新",
      source: "微博热搜",
      url: "https://s.weibo.com/top/summary",
      publishedAt: todayIso,
      isLive: false,
    },
    {
      id: "ent-fb-5",
      rank: 5,
      title: "知名喜剧演员跨界执导新片杀青，全明星友情客串名单公开",
      summary:
        "杀青特辑释出多段幕后花絮，熟人局喜剧阵容令观众直呼“已经开始期待定档”。",
      heat: "112.9万",
      hotTag: "热",
      source: "微博热搜",
      url: "https://s.weibo.com/top/summary",
      publishedAt: todayIso,
      isLive: false,
    },
  ];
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
      title: "好东西",
      mediaType: "电影",
      doubanScore: 9.1,
      releaseMonth: monthSlug,
      genres: ["剧情", "爱情", "喜剧"],
      directorOrStudio: "邵艺辉",
      summary:
        "犀利幽默的当代都市群像，台词金句频出，以轻盈叙事探讨独立女性的生活与情感议题。",
      url: "https://movie.douban.com/",
      isLive: false,
    },
    {
      id: "mv-fb-2",
      rank: 2,
      title: "破·地狱",
      mediaType: "电影",
      doubanScore: 8.6,
      releaseMonth: monthSlug,
      genres: ["剧情", "家庭"],
      directorOrStudio: "陈茂贤",
      summary:
        "借香港传统殡葬文化切入生死与亲情和解，黄子华与许冠文双影帝飙戏克制而动人。",
      url: "https://movie.douban.com/",
      isLive: false,
    },
    {
      id: "mv-fb-3",
      rank: 3,
      title: "荒野机器人",
      mediaType: "电影",
      doubanScore: 8.5,
      releaseMonth: monthSlug,
      genres: ["科幻", "动画", "冒险"],
      directorOrStudio: "克里斯·桑德斯",
      summary:
        "手绘油画质感视觉惊艳，漂流孤岛的机器人与小雁之间的守护故事温暖治愈全年龄观众。",
      url: "https://movie.douban.com/",
      isLive: false,
    },
    {
      id: "mv-fb-4",
      rank: 4,
      title: "雄狮少年2",
      mediaType: "电影",
      doubanScore: 8.4,
      releaseMonth: monthSlug,
      genres: ["动画", "动作", "剧情"],
      directorOrStudio: "孙海鹏",
      summary:
        "传统武术与现代格斗热血交锋，动作分镜扎实硬核，续写草根少年不屈成长的热血弧光。",
      url: "https://movie.douban.com/",
      isLive: false,
    },
    {
      id: "mv-fb-5",
      rank: 5,
      title: "小小的我",
      mediaType: "电影",
      doubanScore: 7.9,
      releaseMonth: monthSlug,
      genres: ["剧情", "家庭"],
      directorOrStudio: "杨荔钠",
      summary:
        "细腻聚焦特殊青年勇敢追梦的日常切面，表演真诚克制，呈现普通人生命中的尊严与微光。",
      url: "https://movie.douban.com/",
      isLive: false,
    },
  ];

  const tv: MovieMediaItem[] = [
    {
      id: "tv-fb-1",
      rank: 1,
      title: "山花烂漫时",
      mediaType: "电视剧",
      doubanScore: 9.6,
      releaseMonth: monthSlug,
      genres: ["剧情", "传记"],
      directorOrStudio: "费振翔",
      summary:
        "质朴真挚的现实主义佳作，不刻意煽情却处处直击人心，群像刻画鲜活饱满。",
      url: "https://movie.douban.com/tv/",
      isLive: false,
    },
    {
      id: "tv-fb-2",
      rank: 2,
      title: "小巷人家",
      mediaType: "电视剧",
      doubanScore: 8.4,
      releaseMonth: monthSlug,
      genres: ["剧情", "年代", "家庭"],
      directorOrStudio: "张开宙",
      summary:
        "烟火气十足的年代邻里群像剧，细腻还原几代人在时代浪潮中的守望相助与命运变迁。",
      url: "https://movie.douban.com/tv/",
      isLive: false,
    },
    {
      id: "tv-fb-3",
      rank: 3,
      title: "我是刑警",
      mediaType: "电视剧",
      doubanScore: 7.9,
      releaseMonth: monthSlug,
      genres: ["刑侦", "剧情", "纪实"],
      directorOrStudio: "惠楷栋",
      summary:
        "纪实风格横跨三十余年基层刑侦一线，扎实展现几代刑警攻坚大案要案的韧劲与初心。",
      url: "https://movie.douban.com/tv/",
      isLive: false,
    },
    {
      id: "tv-fb-4",
      rank: 4,
      title: "九重紫",
      mediaType: "电视剧",
      doubanScore: 7.8,
      releaseMonth: monthSlug,
      genres: ["古装", "剧情", "爱情"],
      directorOrStudio: "曾庆杰",
      summary:
        "镜头语言考究、节奏明快利落，男女主双强破局的叙事张力让古装剧焕发新鲜质感。",
      url: "https://movie.douban.com/tv/",
      isLive: false,
    },
    {
      id: "tv-fb-5",
      rank: 5,
      title: "白夜破晓",
      mediaType: "电视剧",
      doubanScore: 7.5,
      releaseMonth: monthSlug,
      genres: ["悬疑", "犯罪"],
      directorOrStudio: "刘英剑",
      summary:
        "经典硬汉派悬疑续篇回归，双胞胎兄弟在迷雾重重的案情中步步逼近最终真相。",
      url: "https://movie.douban.com/tv/",
      isLive: false,
    },
  ];

  const anime: MovieMediaItem[] = [
    {
      id: "an-fb-1",
      rank: 1,
      title: "葬送的芙莉莲",
      mediaType: "动漫",
      doubanScore: 9.5,
      releaseMonth: monthSlug,
      genres: ["奇幻", "冒险", "治愈"],
      directorOrStudio: "MADHOUSE",
      summary:
        "从讨伐魔王之后开始的故事，以静谧诗意的节奏描摹时间、记忆与同行羁绊，作画配乐俱佳。",
      url: "https://movie.douban.com/tv/",
      isLive: false,
    },
    {
      id: "an-fb-2",
      rank: 2,
      title: "双城之战 第二季",
      mediaType: "动漫",
      doubanScore: 9.0,
      releaseMonth: monthSlug,
      genres: ["动作", "科幻", "动画"],
      directorOrStudio: "Fortiche Production",
      summary:
        "顶级三渲二美术与极具冲击力的音乐剪辑，将皮尔特沃夫与祖安的宿命纠葛推向高潮。",
      url: "https://movie.douban.com/tv/",
      isLive: false,
    },
    {
      id: "an-fb-3",
      rank: 3,
      title: "胆大党",
      mediaType: "动漫",
      doubanScore: 8.9,
      releaseMonth: monthSlug,
      genres: ["喜剧", "奇幻", "动作"],
      directorOrStudio: "Science SARU",
      summary:
        "天马行空的色彩运用与高能作画张力，把外星人、都市传说与青春喜剧玩出了极致爽感。",
      url: "https://movie.douban.com/tv/",
      isLive: false,
    },
    {
      id: "an-fb-4",
      rank: 4,
      title: "地。-关于地球的运动-",
      mediaType: "动漫",
      doubanScore: 8.8,
      releaseMonth: monthSlug,
      genres: ["历史", "剧情", "悬疑"],
      directorOrStudio: "MADHOUSE",
      summary:
        "围绕日心说传承展开的智性思想史诗，人物信念感极强，每一集都充满哲学张力。",
      url: "https://movie.douban.com/tv/",
      isLive: false,
    },
    {
      id: "an-fb-5",
      rank: 5,
      title: "牧神记",
      mediaType: "动漫",
      doubanScore: 8.5,
      releaseMonth: monthSlug,
      genres: ["国漫", "奇幻", "玄幻"],
      directorOrStudio: "玄机科技",
      summary:
        "高燃国漫新作，残老村群像性格鲜明，美术建模与打斗编排稳居近期国漫第一梯队。",
      url: "https://movie.douban.com/tv/",
      isLive: false,
    },
  ];

  return { 电影: movies, 电视剧: tv, 动漫: anime };
}

export function getFallbackFunnyNews(todayIso: string): FunnyNewsItem[] {
  return [
    {
      id: "fun-fb-1",
      title: "小区橘猫连续三周准点在快递驿站“监工”，站长无奈为其颁发“名誉保安”工牌",
      summary:
        "一位店主晒出驿站监控：这只橘猫每天早九点准时趴在扫码枪旁盯着取件人，谁拿错包裹它就喵喵提醒，现已成功靠颜值换取每日两根猫条编外工资。",
      punchline: "猫猫：不就是考勤打卡吗，只要管饭我比人类卷多了。",
      tag: "动物整活",
      source: "今日奇闻志",
      url: "https://s.weibo.com/weibo?q=%E6%90%9E%E7%AC%91%E6%96%B0%E9%97%BB",
      publishedAt: todayIso,
      baseLaughs: 342,
      isLive: false,
    },
    {
      id: "fun-fb-2",
      title: "程序员给父母装智能音箱防孤单，结果老两口教会音箱互相“斗嘴”吵了一下午",
      summary:
        "小伙在客厅与卧室各放了一台不同品牌的智能音箱，没想到母亲录了两句自定义问答后，两台设备陷入无限接龙循环，连家里狗都听困了。",
      punchline: "赛博辩论赛首届冠军：客厅小爱 vs 卧室天猫，平局。",
      tag: "科技乐子",
      source: "沙雕日报",
      url: "https://s.weibo.com/weibo?q=%E6%B2%99%E9%9B%95%E6%96%B0%E9%97%BB",
      publishedAt: todayIso,
      baseLaughs: 289,
      isLive: false,
    },
    {
      id: "fun-fb-3",
      title: "男子立誓早起晨跑打卡，结果跑进早餐店连吃两屉小笼包并顺手写了 500 字美食好评",
      summary:
        "运动 App 记录显示其配速在 1.2 公里处突然归零并停留 42 分钟，评论区跑友纷纷表示：“核心没练到，但碳水补充非常科学。”",
      punchline: "自律的尽头，永远是楼下刚出炉的鲜肉小笼包。",
      tag: "人类迷惑行为",
      source: "生活段子社",
      url: "https://s.weibo.com/weibo?q=%E6%90%9E%E7%AC%91%E6%97%A5%E5%B8%B8",
      publishedAt: todayIso,
      baseLaughs: 416,
      isLive: false,
    },
    {
      id: "fun-fb-4",
      title: "大学食堂推出“考试不挂科”谐音套餐，点单暗号过于羞耻导致社恐同学改吃泡面",
      summary:
        "食堂窗口贴出大字菜单：“逢考必过排骨饭”“高数 99 鸡腿堡”，打饭阿姨还要求大声念出菜名才多给一勺卤汁。",
      punchline: "阿姨：想要鸡腿就大声说出你的梦想！同学：算了我还是吃素吧。",
      tag: "校园喜剧",
      source: "高校趣闻",
      url: "https://s.weibo.com/weibo?q=%E9%AB%98%E6%A0%A1%E6%90%9E%E7%AC%91",
      publishedAt: todayIso,
      baseLaughs: 254,
      isLive: false,
    },
    {
      id: "fun-fb-5",
      title: "导航软件提示“前方拥堵建议抄近路”，结果把全城自以为聪明的 400 位司机全导进了同一条小巷",
      summary:
        "现场车主集体摇下车窗面面相觑，其中一位大哥淡定下车开始统计“今天大家都是哪个导航带过来的”。",
      punchline: "大数据的终极哲学：当所有人都在抄近路，近路就成了最远的路。",
      tag: "都市喜剧",
      source: "每日笑料",
      url: "https://s.weibo.com/weibo?q=%E6%90%9E%E7%AC%91%E6%96%B0%E9%97%BB",
      publishedAt: todayIso,
      baseLaughs: 518,
      isLive: false,
    },
  ];
}
