// Concise original Chinese summaries of cited cultural traditions, not scoring rules.
export const SOURCES = {
  iowa: {
    name: "Iowa State University · Flowers and Their Meanings",
    url: "https://yardandgarden.extension.iastate.edu/how-to/flowers-and-their-meanings-language-flowers",
  },
  almanac: {
    name: "The Old Farmer’s Almanac · Language of Flowers",
    url: "https://www.almanac.com/flower-meanings-language-flowers",
  },
  interflora: {
    name: "Interflora · Flower Meanings",
    url: "https://www.interflora.co.uk/blog/flower-guides/flower-meanings",
  },
};
function t(slug) {
  return {
    name: `Teleflora · ${slug}`,
    url: `https://www.teleflora.com/meaning-of-flowers/${slug}`,
  };
}
const rows = {
  F01: [
    ["恒久的爱"],
    "Almanac以 Baby’s breath 记录；“点缀”是花艺用途，不是花语。",
    ["almanac"],
  ],
  F02: [
    [],
    "尤加利常作叶材。“清新、衬叶”在本作指观感和用途；本次来源未给出足够一致的专属花语。",
    [],
  ],
  F03: [
    ["逆境中的耐心与坚韧"],
    "按 Chamomile 条目整理；不是把“给自己”当成传统花语。",
    ["almanac"],
  ],
  F04: [
    ["纯真", "忠贞的爱"],
    "Daisy 的传统象征；不同雏菊类切花的商品名可能有差异。",
    ["iowa", "almanac"],
  ],
  F05: [
    ["不忘的爱", "母爱"],
    "粉色康乃馨的资料同时有“不忘”与母爱传统。",
    ["iowa", t("carnation")],
  ],
  F06: [
    ["敬爱", "快乐与希望"],
    "传统矮生向日葵与现代赠花语境略有不同。",
    ["almanac", "interflora", t("sunflower")],
  ],
  F07: [
    ["纯洁", "敬意", "新的开始"],
    "白玫瑰并非唯一的道歉用花；具体赠送场合仍要看收花人的习惯。",
    ["almanac"],
  ],
  F08: [
    [],
    "本次来源没有将“香槟色玫瑰”单列为统一花语。可参考玫瑰的一般爱意象征，不把“克制的心意”当成知识结论。",
    ["interflora"],
  ],
  F09: [["爱情", "热烈的爱意"], "红玫瑰的常见象征。", ["iowa", "almanac"]],
  F10: [
    ["欣赏与感谢"],
    "对应 Lisianthus（洋桔梗），本作旧版简称“桔梗”，现更正，避免与 Platycodon 混淆。",
    [t("lisianthus"), "interflora"],
  ],
  F11: [
    ["真挚的爱", "记忆与不忘"],
    "对应 Forget-me-not（勿忘草）。“勿忘我”在切花市场可能也指补血草属，不能混为同一种。",
    ["iowa", "almanac"],
  ],
  F12: [
    ["信念", "希望", "智慧"],
    "Iris 的传统象征，不能把游戏里的“冷”直接当作真实花语。",
    ["iowa", "almanac"],
  ],
  F13: [
    ["感谢理解", "真挚情感"],
    "现代赠花常取感谢之意；部分旧花语表也记载冷淡等负面含义，文化语境不同。",
    ["interflora", "iowa"],
  ],
  F14: [
    ["幸福归来", "甜美", "谦逊"],
    "铃兰 Lily-of-the-valley 的传统含义。",
    ["iowa", "almanac"],
  ],
  F15: [
    ["笑容如阳光", "快乐"],
    "采用 Almanac 的黄郁金香条目；其他时代的黄色花语可能不同。",
    ["almanac", "interflora"],
  ],
  F16: [["爱意告白"], "红郁金香的传统象征。", ["almanac"]],
  F17: [
    ["纯洁", "庄重"],
    "以白百合条目为依据；其他颜色百合不能直接照搬。",
    ["iowa", "almanac"],
  ],
  F18: [
    ["快乐", "开朗"],
    "按 Gerbera（非洲菊）现代赠花语境整理。",
    ["interflora"],
  ],
  F19: [
    ["幸福生活", "美满婚姻"],
    "Peony 芍药类的通用象征，未声称仅粉色独有。",
    ["iowa", t("peony")],
  ],
  F20: [
    ["积极", "慷慨"],
    "按 Delphinium 通用意义整理，不作为蓝色品种独有结论。",
    ["interflora", t("delphinium")],
  ],
  F21: [
    ["长久的美", "幸福生活"],
    "中文切花“紫罗兰”指 Stock，不能套用 Violet（堇菜）的花语。",
    [t("stock"), "interflora"],
  ],
  F22: [
    ["力量", "优雅"],
    "金鱼草 Snapdragon 的现代赠花象征；旧式花语也有欺瞒等异说。",
    ["interflora", "almanac"],
  ],
  F23: [
    ["纯真", "友谊"],
    "Freesia 小苍兰的一般象征，并非黄色独有。",
    [t("freesia")],
  ],
  F24: [
    [],
    "风铃草不应直接套用 Bluebell 或 Canterbury bells 的全部说法。本次未取得可明确对应本作名称的一致资料。",
    [],
  ],
  F25: [["美丽"], "Calla lily 的传统象征。", ["iowa", "almanac"]],
  F26: [
    ["魅力", "被你吸引"],
    "洋牡丹即 Ranunculus；“给自己”只是本作订单标签。",
    [t("ranunculus"), "interflora"],
  ],
  F27: [
    [],
    "“火焰兰”与其他兰科植物不能仅凭中文名共用一套专属花语；本次暂不作确定结论。",
    [],
  ],
  F28: [[], "银叶菊以银灰叶色参与配花；不编造专属花语。", []],
  F29: [
    [],
    "蕾丝花是容易涵盖不同伞形科植物的商品名，本次不将 Queen Anne’s lace 的说法直接指定给全部蕾丝花。",
    [],
  ],
  F30: [
    [],
    "红豆果枝的“祝福、团聚”是游戏表达标签，不能据此认定为统一传统花语。",
    [],
  ],
  F31: [
    ["好品味"],
    "Almanac 此条具体指单瓣大丽花；不是所有品种的唯一象征。",
    ["almanac"],
  ],
  F32: [
    ["青春的喜悦", "旧日爱意"],
    "丁香在两份来源中的侧重点不同，分别保留。",
    ["almanac", "iowa"],
  ],
  F33: [
    ["爱", "美丽", "优雅"],
    "按 Orchid 兰花通用象征整理，不声称蝴蝶兰某花色独有。",
    ["iowa", t("orchid")],
  ],
  F34: [
    ["期待"],
    "采用 Teleflora 的现代赠花解释；传统表也有“被遗弃”的异说。",
    [t("anemone"), "almanac"],
  ],
  F35: [["正直", "力量"], "Gladiolus 剑兰条目的常见象征。", ["almanac"]],
  F36: [["自豪"], "Amaryllis 朱顶红的传统含义。", ["iowa", "almanac"]],
  F37: [[], "火鹤花的具体赠花象征本次尚未充分核实；“热烈爱意”为游戏标签。", []],
  F38: [[], "天堂鸟的具体赠花象征本次尚未充分核实，不把颜色观感当成花语。", []],
  F39: [
    [],
    "英文 Marigold 可能指不同植物，本次不把通用条目的负面花语直接指定给金盏花。",
    ["almanac"],
  ],
  F40: [[], "波斯菊本次尚未取得足够明确的逐条花语依据。", []],
  F41: [
    ["单身的幸福"],
    "Almanac 的 Bachelor’s button 条目；属于特定传统语境。",
    ["almanac"],
  ],
  F42: [
    ["细腻的快乐", "告别与致谢"],
    "两份来源分别强调愉悦与离别后的感谢。",
    [t("sweetpea"), "almanac"],
  ],
  F43: [
    ["友谊", "忠诚的情谊"],
    "六出花 Alstroemeria 的常见象征。",
    [t("alstroemeria"), "interflora"],
  ],
  F44: [["爱", "精巧"], "Aster 紫苑类的通用条目。", ["iowa", "almanac"]],
  F45: [
    ["恒常与坚定"],
    "本作是蓝色风信子，对应来源中 Blue hyacinth 的条目。",
    ["iowa", "almanac"],
  ],
  F46: [
    ["敬意", "新的开始"],
    "传统水仙花语与现代赠花解释并列，不称唯一标准。",
    ["iowa", "interflora"],
  ],
  F47: [["思念你"], "对应粉色山茶的传统条目。", ["almanac"]],
  F48: [
    ["你很可爱", "含蓄的爱"],
    "Gardenia 栀子花的传统条目。",
    ["iowa", "almanac"],
  ],
  F49: [
    ["不信任"],
    "这是所查 Victorian 花语表的记载，不等于今天赠送薰衣草就表达不信任；香气观感与传统花语是两回事。",
    ["almanac"],
  ],
  F50: [["纪念", "记忆"], "Rosemary 迷迭香的传统象征。", ["almanac"]],
  F51: [
    ["美德"],
    "Mint 的传统条目；本作把“清新”列为游戏观感标签。",
    ["almanac"],
  ],
  F52: [
    ["智慧"],
    "Sage 鼠尾草属的传统通用条目；不据此作具体品种或颜色的独占结论。",
    ["almanac"],
  ],
  F53: [["鼓励", "好运"], "Goldenrod 一枝黄花的传统条目。", ["almanac"]],
  F54: [["思念远方朋友", "长久情谊"], "Zinnia 百日菊的传统象征。", ["almanac"]],
  F55: [
    ["纪念与不忘"],
    "参考 Statice / Limonium 补血草属切花的通用象征，未声称是所有“情人草”商品的专属含义。",
    [t("statice")],
  ],
  F56: [["多样性", "勇气"], "Protea 帝王花的常见象征。", [t("protea")]],
  F57: [[], "落新妇本次未找到足够一致的花语依据；仍可按花形和色彩搭配。", []],
  F58: [
    [],
    "千日红本次未取得足够可靠的逐条依据，不从名称推导“永恒”作为事实。",
    [],
  ],
  F59: [[], "金槌花本次未取得足够可靠的专属花语依据。", []],
  F60: [[], "文竹的花艺用途与所谓“竹”的象征不能混用，暂不作专属花语结论。", []],
};
export function knowledgeFor(id) {
  const [meanings, note, refs] = rows[id] || [
    [],
    "暂未核实该花材的文化花语。",
    [],
  ];
  return {
    meanings,
    note,
    sources: refs.map((x) => (typeof x === "string" ? SOURCES[x] : x)),
    checked: "2026-11-27",
  };
}
