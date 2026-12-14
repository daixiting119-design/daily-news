import { AestheticPaintingItem } from "../types";

interface PaintingSeed {
  id: string;
  title: string;
  originalTitle: string;
  artist: string;
  year: string;
  museum: string;
  medium: string;
  imageUrl: string;
  sourceUrl: string;
  story: string;
  analysis: string;
}

const PAINTING_SEEDS: PaintingSeed[] = [
  {
    id: "paint-wheatfield-cypresses",
    title: "《麦田与柏树》",
    originalTitle: "Wheat Field with Cypresses",
    artist: "文森特·梵高",
    year: "1889年",
    museum: "纽约大都会艺术博物馆",
    medium: "布面油画",
    imageUrl: "https://images.metmuseum.org/CRDImages/ep/web-large/DP-42549-001.jpg",
    sourceUrl: "https://www.metmuseum.org/art/collection/search/436535",
    story:
      "1889年夏天，梵高在圣雷米疗养院窗外反复凝望普罗旺斯的麦浪与柏树。他在给弟弟提奥的信中写道，柏树“像埃及方尖碑一样庄严”。这幅画并非狂乱中的宣泄，而是他在短暂清醒时对自然生命力最炽热的致敬。",
    analysis:
      "画面以旋涡状的厚涂笔触连接天空与大地：金黄麦穗、墨绿柏树与翻涌的流云形成强烈的节奏共振。梵高用冷暖对撞的蓝、白、金三色，把静止的风写成了看得见的流动能量，让观众感受到蓬勃向上的秩序之美。",
  },
  {
    id: "paint-water-pitcher",
    title: "《持水壶的年轻女子》",
    originalTitle: "Young Woman with a Water Pitcher",
    artist: "约翰内斯·维米尔",
    year: "约1662年",
    museum: "纽约大都会艺术博物馆",
    medium: "布面油画",
    imageUrl: "https://images.metmuseum.org/CRDImages/ep/web-large/DP353257.jpg",
    sourceUrl: "https://www.metmuseum.org/art/collection/search/437881",
    story:
      "在17世纪的荷兰代尔夫特，维米尔极少离开家乡，却用一双对光线近乎苛刻的眼睛记录下寻常家务时刻。画中女子清晨推开彩绘玻璃窗，一手扶窗、一手轻提铜壶，仿佛时间在那一秒悄然凝固。",
    analysis:
      "维米尔是“光影的诗人”。铅白头巾、群青长裙与黄铜水壶在侧逆光下呈现温润的微光过渡，墙壁上悬挂的世界地图暗示大航海时代的开阔视野。整幅作品以克制的几何构图，赋予日常劳动以纪念碑般的静穆尊严。",
  },
  {
    id: "paint-dance-class",
    title: "《舞蹈课》",
    originalTitle: "The Dance Class",
    artist: "埃德加·德加",
    year: "1874年",
    museum: "纽约大都会艺术博物馆",
    medium: "布面油画",
    imageUrl: "https://images.metmuseum.org/CRDImages/ep/web-large/DP-20101-001.jpg",
    sourceUrl: "https://www.metmuseum.org/art/collection/search/438817",
    story:
      "德加经常守在巴黎歌剧院排练厅角落，观察芭蕾舞者台下的疲惫与专注。他曾说：“别人画舞者是为了赞美蝴蝶，我画她们是为了记录肌肉与汗水。”这幅作品正是他历时两年精心推敲的群像结晶。",
    analysis:
      "斜向延伸的木地板拉出极强的纵深感，将视线引向中央拄杖指导的芭蕾大师佩罗。前景背对观众的舞者腰间丝带与远处的纱裙遥相呼应，不对称的抓拍构图打破了传统沙龙画的摆拍僵硬，极具现代摄影般的临场张力。",
  },
  {
    id: "paint-irises",
    title: "《鸢尾花》",
    originalTitle: "Irises",
    artist: "文森特·梵高",
    year: "1890年",
    museum: "纽约大都会艺术博物馆",
    medium: "布面油画",
    imageUrl: "https://images.metmuseum.org/CRDImages/ep/web-large/DP346474.jpg",
    sourceUrl: "https://www.metmuseum.org/art/collection/search/436528",
    story:
      "1890年5月梵高即将离开圣雷米前往奥维尔前，画下了疗养院花园里盛放的紫罗兰色鸢尾花。受日本浮世绘平面构图启发，他省去了天空与地平线，只留下满眼肆意生长的花簇与叶片。",
    analysis:
      "深浅不一的蓝紫花瓣在明黄与粉红背景的映衬下显得格外清冽，黑色轮廓线稳住了奔放的笔触。高饱和度的互补色并未刺眼，反而借由厚涂肌理呈现出丝绒般的柔和质感，流露出艺术家难得的平和与希望。",
  },
  {
    id: "paint-apples-primroses",
    title: "《苹果与报春花静物》",
    originalTitle: "Still Life with Apples and a Pot of Primroses",
    artist: "保罗·塞尚",
    year: "约1890年",
    museum: "纽约大都会艺术博物馆",
    medium: "布面油画",
    imageUrl: "https://images.metmuseum.org/CRDImages/ep/web-large/DT47.jpg",
    sourceUrl: "https://www.metmuseum.org/art/collection/search/435882",
    story:
      "塞尚曾扬言“我要用一颗苹果震惊巴黎”。他画静物时从不急于落笔，往往耗费数周凝视桌上的果蔬，甚至直到苹果腐烂。这件作品奠定了他“现代艺术之父”的美学基石。",
    analysis:
      "仔细观察会发现桌面左右并不对齐，陶盆与水果采用了多视点透视——塞尚放弃了单一焦点的真实感，转而用球体、圆柱等几何体块重建画面的体积与平衡。每一笔色块都像建筑砖石般严丝合缝，开启了通往立体主义的大门。",
  },
  {
    id: "paint-rembrandt-self",
    title: "《1660年自画像》",
    originalTitle: "Self-Portrait",
    artist: "伦勃朗",
    year: "1660年",
    museum: "纽约大都会艺术博物馆",
    medium: "布面油画",
    imageUrl: "https://images.metmuseum.org/CRDImages/ep/web-large/DP-16323-001.jpg",
    sourceUrl: "https://www.metmuseum.org/art/collection/search/437397",
    story:
      "1660年是伦勃朗人生的低谷：他刚刚经历破产、豪宅被拍卖、爱妻早逝。54岁的他在狭小租屋里架起镜子，毫不修饰眼袋与银发，坦然直面岁月剥蚀后的自己。",
    analysis:
      "伦勃朗放弃了年轻时的华丽服饰，只用一束标志性的暖光聚焦于额头与双眸。阴影几乎吞没了大半边脸颊与衣襟，反衬出眼神中既疲惫又不屈的沉思。厚重粗粝的笔触与深沉的褐调，让画布超越了肖像本身，成为人类自省精神的写照。",
  },
  {
    id: "paint-harvesters",
    title: "《收割者》",
    originalTitle: "The Harvesters",
    artist: "老彼得·勃鲁盖尔",
    year: "1565年",
    museum: "纽约大都会艺术博物馆",
    medium: "木板油画",
    imageUrl: "https://images.metmuseum.org/CRDImages/ep/web-large/DP119115.jpg",
    sourceUrl: "https://www.metmuseum.org/art/collection/search/435809",
    story:
      "1565年，安特卫普银行家委托勃鲁盖尔创作一套反映四季月令的组画，《收割者》代表盛夏七八月。在普遍只画圣经与贵族的文艺复兴时期，勃鲁盖尔罕见地把普通农民推上了宏大画卷的主角位置。",
    analysis:
      "高耸的梨树下，劳作半日的农人正摊开面包与水果歇息，远处麦浪一直绵延至雾霭笼罩的港湾。黄金麦田的暖调与远山碧蓝形成辽阔的空间节奏，画中没有任何戏剧化的英雄，却用平凡人的酣睡与耕耘奏响了人与自然共生的田园交响。",
  },
  {
    id: "paint-view-toledo",
    title: "《托莱多风景》",
    originalTitle: "View of Toledo",
    artist: "埃尔·格列柯",
    year: "约1599年",
    museum: "纽约大都会艺术博物馆",
    medium: "布面油画",
    imageUrl: "https://images.metmuseum.org/CRDImages/ep/web-large/DP349564.jpg",
    sourceUrl: "https://www.metmuseum.org/art/collection/search/436575",
    story:
      "生于希腊克里特岛的格列柯定居西班牙古城托莱多后，完全被这座山城的神秘气质征服。这是西方美术史上罕见的早期纯粹风景画之一，格列柯甚至刻意调整了大教堂与城堡的位置，只为服从心象。",
    analysis:
      "电光银白与深邃青灰在暴风雨前的天幕剧烈撕裂，翠绿山坡仿佛被某种超自然力量向上拉扯。强烈的明暗反差和扭曲拉长的建筑轮廓，使古老的西班牙山城呈现出近乎现代表现主义的戏剧张力与宗教般的崇高感。",
  },
  {
    id: "paint-death-socrates",
    title: "《苏格拉底之死》",
    originalTitle: "The Death of Socrates",
    artist: "雅克-路易·大卫",
    year: "1787年",
    museum: "纽约大都会艺术博物馆",
    medium: "布面油画",
    imageUrl: "https://images.metmuseum.org/CRDImages/ep/web-large/DP-13139-001.jpg",
    sourceUrl: "https://www.metmuseum.org/art/collection/search/436105",
    story:
      "公元前399年，70岁的哲学家苏格拉底被雅典法庭判处饮鸩自尽，他拒绝学生安排的越狱，选择以死捍卫城邦法律与真理尊严。大卫在法国大革命前夕画下此作，暗喻理性与气节的力量。",
    analysis:
      "典型的新古典主义浮雕式构图：石壁如舞台幕布般将人物压在前景。周围弟子或掩面痛哭、或沉思低首，唯独中央身着白袍的苏格拉底身躯挺拔、一手指天，另一手坚定伸向毒酒杯。冰冷清晰的轮廓与炽热的情感形成剧烈反差，令人肃然起敬。",
  },
  {
    id: "paint-manet-monet",
    title: "《阿让特伊花园中的莫奈一家》",
    originalTitle: "The Monet Family in Their Garden at Argenteuil",
    artist: "爱德华·马奈",
    year: "1874年",
    museum: "纽约大都会艺术博物馆",
    medium: "布面油画",
    imageUrl: "https://images.metmuseum.org/CRDImages/ep/web-large/DP-25465-001.jpg",
    sourceUrl: "https://www.metmuseum.org/art/collection/search/436965",
    story:
      "1874年夏天，印象派的领军人物马奈专程赴巴黎郊外拜访挚友莫奈。当时莫奈正带着妻子卡米耶与儿子让在自家花园乘凉，马奈支起画架，用最松弛的笔触留住了这段珍贵的同框时光。",
    analysis:
      "马奈并未遵循学院派的细腻刻画，而是用大块面、近乎速写的亮色点染花丛与裙摆。草地上的光斑、公鸡与莫奈手里的水壶都自然融入夏日午后的微风中。整幅画洋溢着无拘无束的自由空气，是印象派户外写生精神的绝佳范本。",
  },
  {
    id: "paint-renoir-seashore",
    title: "《海滨》",
    originalTitle: "By the Seashore",
    artist: "奥古斯特·雷诺阿",
    year: "1883年",
    museum: "纽约大都会艺术博物馆",
    medium: "布面油画",
    imageUrl: "https://images.metmuseum.org/CRDImages/ep/web-large/DP-14936-039.jpg",
    sourceUrl: "https://www.metmuseum.org/art/collection/search/437430",
    story:
      "雷诺阿一生坚信“痛苦会过去，美会留下”。1883年在经历意大利古典艺术之旅后，他的画风从轻盈转向更具结构感。画中女子阿琳娜后来成为了他的妻子，也是他晚年最温柔的灵感缪斯。",
    analysis:
      "前景女子的轮廓明晰温润，珊瑚色脸颊与深蓝披肩相得益彰；背景大海与崖壁则保留了印象派灵动的细碎笔触，营造出空间层次。雷诺阿巧妙地将古典素描的严谨与光色闪烁的愉悦合二为一，传递出恬静明朗的生活幸福感。",
  },
  {
    id: "paint-straw-hat",
    title: "《戴草帽的自画像》",
    originalTitle: "Self-Portrait with a Straw Hat",
    artist: "文森特·梵高",
    year: "1887年",
    museum: "纽约大都会艺术博物馆",
    medium: "纸板油画",
    imageUrl: "https://images.metmuseum.org/CRDImages/ep/web-large/DT1502_cropped2.jpg",
    sourceUrl: "https://www.metmuseum.org/art/collection/search/436532",
    story:
      "1887年定居巴黎的梵高正处于艺术蜕变期。由于穷到请不起模特，他把画布翻过来甚至用硬纸板练习自画像。这幅画背面其实还藏着他早年在荷兰画的另一幅《削土豆的农妇》。",
    analysis:
      "告别荷兰时期的阴郁灰褐，梵高在这里大胆吸收了点彩派与互补色理论：金黄草帽、靛蓝外套与橙红胡须相互激发，短促锐利的排笔围绕面部辐射开来。这双紧锁眉头却炽热如炬的眼睛，宣告了一位色彩大师的真正觉醒。",
  },
  {
    id: "paint-erasmus",
    title: "《鹿特丹的伊拉斯谟》",
    originalTitle: "Erasmus of Rotterdam",
    artist: "小汉斯·霍尔拜因",
    year: "约1532年",
    museum: "纽约大都会艺术博物馆",
    medium: "木板油画",
    imageUrl: "https://images.metmuseum.org/CRDImages/rl/web-large/DP164857.jpg",
    sourceUrl: "https://www.metmuseum.org/art/collection/search/459080",
    story:
      "人文主义大师伊拉斯谟是北方文艺复兴的精神导师，他非常欣赏年轻画家霍尔拜因的才华，不仅请他为《愚人颂》插图，还让这位画家为自己绘制肖像并寄给欧洲各地友人。",
    analysis:
      "这幅袖珍圆形木板画精密如宝石：绿松石般的背景衬托着毛皮大氅与睿智的面庞，人物嘴角那一抹若有若无的微笑既温和又洞悉世事。霍尔拜因用毫厘不爽的线描功力，把知识分子的冷静、敏锐与尊贵凝练在方寸之间。",
  },
  {
    id: "paint-la-berceuse",
    title: "《摇篮曲（鲁林夫人）》",
    originalTitle: "La Berceuse (Augustine Roulin)",
    artist: "文森特·梵高",
    year: "1889年",
    museum: "纽约大都会艺术博物馆",
    medium: "布面油画",
    imageUrl: "https://images.metmuseum.org/CRDImages/ep/web-large/DP-19279-001.jpg",
    sourceUrl: "https://www.metmuseum.org/art/collection/search/437984",
    story:
      "在阿尔勒生活期间，邮差鲁林一家是梵高最温暖的依靠。梵高画下了正在拉动摇篮绳索的鲁林夫人，并希望出海捕鱼的水手看到这幅画时，能想起童年听过的摇篮曲与母亲的慰藉。",
    analysis:
      "繁复华丽的粉红大丽花壁纸与鲁林夫人素雅的翠绿衣裙形成绚丽碰撞，粗黑的轮廓线致敬了民间版画的朴拙。饱满的红色与绿色在梵高手中毫无俗气，反而散发出如圣像画般温暖、笃定的母性庇护感。",
  },
];

export function getDailyPainting(dayOfYear: number): AestheticPaintingItem {
  const index = Math.max(0, dayOfYear - 1) % PAINTING_SEEDS.length;
  const seed = PAINTING_SEEDS[index];
  const totalChars = (seed.story + seed.analysis).length;

  return {
    ...seed,
    totalChars,
  };
}
