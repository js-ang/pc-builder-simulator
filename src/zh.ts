// Simplified Chinese for labels, values and notes. The lessons are in ui/terms.zh.ts.
// Longer texts stand next to the English ones, as t('English', '中文').

/** Whole texts. */
export const WORDS: Record<string, string> = {
  // Words whose meaning depends on the group they stand in
  'Title: Air': '风力', 'Fit: Sockets': '支持的插槽', 'Video memory: Size': '容量', 'Drive: Size': '规格', 'Ports on the back: Network': '网口',
  // Lists
  Case: '机箱', Processor: '处理器', Motherboard: '主板', Memory: '内存', 'Graphics card': '显卡', Storage: '硬盘', Cooler: '散热器', 'Power supply': '电源', 'Case fans': '机箱风扇',
  // Groups in the details panel
  Cores: '核心', Speed: '速度', Cache: '缓存', 'Built-in graphics': '核显', Power: '供电与功耗', Design: '设计', 'Graphics chip': '显卡芯片', 'Video memory': '显存', Connections: '接口', Size: '尺寸', Fit: '兼容', 'Drives and cards': '硬盘和扩展卡', Network: '网络',
  'Ports on the back': '背部接口', 'Plugs on the board': '板上接口', More: '其他', Capacity: '容量', 'Size and look': '尺寸和外观', Drive: '硬盘', 'Disc and cache': '盘片和缓存', 'Flash memory (NAND)': '闪存（NAND）', 'Cache and controller': '缓存和主控', Lifespan: '寿命', Cooling: '散热', Fans: '风扇', Look: '外观', Plugs: '接口',
  'Cables and size': '线材和尺寸', 'What fits': '可安装的部件', Build: '结构', Air: '风冷', 'Speed and noise': '转速和噪音', 'Published benchmarks': '公开测试成绩',
  // Rows
  'Performance cores': '性能核', 'Efficiency cores': '能效核', Threads: '线程', 'Base clock': '基础频率', 'Boost clock': '加速频率', 'L1 cache': '一级缓存（L1）', 'L2 cache': '二级缓存（L2）', 'L3 cache': '三级缓存（L3）', Type: '类型', 'Fastest standard speed': '标准最高速度', Channels: '通道数', 'Most memory': '最大内存容量',
  Graphics: '核显型号', 'Graphics clock': '核显频率', 'Base power': '基础功耗', 'Maximum power': '最大功耗', Socket: '插槽', Architecture: '架构', 'Made with': '制造工艺', 'PCIe version': 'PCIe 版本', Released: '上市年份', Chip: '芯片', 'CUDA cores': 'CUDA 核心', 'Stream processors': '流处理器', 'Shader units': '着色单元',
  'Ray tracing cores': '光线追踪核心', 'Tensor (AI) cores': 'Tensor（AI）核心', 'AI accelerators': 'AI 加速器', 'XMX (AI) engines': 'XMX（AI）引擎', 'Infinity Cache': '无限缓存（Infinity Cache）', 'Texture units': '纹理单元', 'Render outputs': '光栅单元', 'Boost clock, standard card': '公版加速频率', 'Memory bus': '显存位宽', Bandwidth: '带宽',
  'Video outputs': '视频输出', 'Power draw': '功耗', 'Power plugs': '供电接口', Length: '长度', Thickness: '厚度', Weight: '重量', Chipset: '芯片组', Slots: '插槽数量', 'M.2 slots': 'M.2 插槽', 'SATA ports': 'SATA 接口', 'Expansion slots': '扩展插槽', Ethernet: '有线网络', Bluetooth: '蓝牙', Sockets: '接口',
  'USB for the case': '机箱用 USB 插针', 'Fan plugs': '风扇接口', 'ARGB lighting plugs': 'ARGB 灯光接口', Sound: '音频', 'BIOS flashback': 'BIOS 免处理器刷写', Total: '总容量', Sticks: '内存条', 'CAS latency': 'CAS 延迟', Timings: '时序', Voltage: '电压', 'Speed profile': '超频设置', Height: '高度', Lighting: '灯光', Connection: '接口',
  'Sequential read': '顺序读取', 'Sequential write': '顺序写入', 'Random read': '随机读取', 'Random write': '随机写入', 'Spin speed': '转速', Recording: '记录方式', 'Flash type': '闪存类型', Layers: '层数', 'Flash maker': '闪存厂商', 'DRAM cache': 'DRAM 缓存', 'Fast write area': '高速写入区', Controller: '主控', Endurance: '写入寿命', 'Yearly workload': '年工作负载', Warranty: '保修',
  Radiator: '冷排', 'Heat rating': '散热能力', 'Fan speed': '风扇转速', Noise: '噪音', Screen: '屏幕', Wattage: '功率', Efficiency: '效率', 'Efficiency, Cybenetics': 'Cybenetics 效率', SATA: 'SATA 供电', Molex: 'Molex 供电', Cables: '线材', 'Noise grade, Cybenetics': 'Cybenetics 噪音等级', Fan: '风扇',
  'Length × width × height': '长 × 宽 × 高', Volume: '体积', Motherboards: '主板', 'Hidden-connector boards': '背插主板', 'Estimated from its size': '按尺寸估算', 'Air cooler': '风冷散热器', Drives: '硬盘位', Radiators: '冷排位', 'Fan places': '风扇位', 'Fans included': '附送风扇', 'Side panel': '侧板', 'Power supply cover': '电源仓盖', 'Front ports': '前置接口', Airflow: '风量', 'Static pressure': '风压', Direction: '方向', 'Fan plug': '风扇接口', 'Speed control': '调速方式', 'Lighting plug': '灯光接口', 'In the pack': '每包数量',
  // Values
  None: '无', Yes: '有', No: '没有', 'Not listed': '未标明', 'Not published': '未公布', 'Not needed': '不需要', 'No limit listed': '未标明限制', 'No benchmark yet': '暂无测试成绩', Liquid: '水冷', Reverse: '反向', 'Hard drive': '机械硬盘', HDD: '机械硬盘', SSD: '固态硬盘', 'NVMe SSD': 'NVMe 固态硬盘', 'SATA SSD': 'SATA 固态硬盘',
  'None, uses PC memory (HMB)': '无，借用电脑内存（HMB）', 'Measured in a review': '评测实测值', Fixed: '非模组', 'Fully modular': '全模组', 'Semi-modular': '半模组', 'Fixed, or partly fixed': '非模组或半模组', 'Varies by batch': '因批次而异', "The maker's own": '厂商自研', "Maker's own plug": '厂商专用接口', "Maker's own lighting plug": '厂商专用灯光接口',
  Micron: '美光', Kioxia: '铠侠', 'SK hynix': 'SK 海力士', Samsung: '三星', SanDisk: '闪迪', YMTC: '长江存储', Intel: '英特尔', 'Samsung 8 nm': '三星 8 nm', 'Open Frame': '开放式', 'Tempered glass': '钢化玻璃', 'Tinted tempered glass': '深色钢化玻璃', Mesh: '网孔', Acrylic: '亚克力', Gold: '金牌', Platinum: '白金', Titanium: '钛金',
  // Benchmarks
  'Gaming, against the fastest': '游戏性能（最快为 100%）', 'Single-core work': '单核性能', 'Multi-core work': '多核性能', 'Blender rendering': 'Blender 渲染', 'Games at 1080p ultra': '1080p 超高画质游戏', 'Games at 1440p ultra': '1440p 超高画质游戏', 'Games at 4K ultra': '4K 超高画质游戏', 'Local AI, Llama 2 7B': '本地 AI（Llama 2 7B）',
};

/** Pieces inside a value, used one after the other. */
export const RULES: [RegExp, string][] = [
  [/^Measured in a review of the (.+) version$/, '$1 版本的评测实测值'],
  [/^Up to (.+) mm tall$/, '高度最多 $1 mm'], [/^Up to ([\d.,]+ mm)$/, '最长 $1'], [/^Up to /, '最高 '], [/^About /, '约 '], [/^or /, '或 '], [/^Yes, /, '有，'],
  [/^Top /, '顶部 '], [/^Front /, '前面 '], [/^Rear /, '后面 '], [/^Bottom /, '底部 '], [/^Side /, '侧面 '],
  [/ TB written$/, ' TB 写入量'], [/ years$/, ' 年'], [/ litres$/, ' 升'], [/ slots$/, ' 槽'], [/ bits$/, ' 位'], [/ points$/, ' 分'], [/ channels$/, ' 声道'], [/-inch\b/g, ' 英寸'], [/(\d)-pin\b/g, '$1 针'],
  [/^80 Plus Bronze$/, '80 Plus 铜牌'], [/^(80 Plus|Cybenetics) Gold$/, '$1 金牌'], [/^80 Plus Platinum$/, '80 Plus 白金'], [/^80 Plus Titanium$/, '80 Plus 钛金'], [/^TSMC /, '台积电 '], [/\bPhison\b/g, '群联'], [/\bSilicon Motion\b/g, '慧荣'], [/\bMaxio\b/g, '联芸'], [/\bInnoGrit\b/g, '英韧'], [/\bRealtek\b/g, '瑞昱'], [/\bSamsung\b/g, '三星'],
  [/ Mid Tower$/, ' 中塔'], [/ Full Tower$/, ' 全塔'], [/ Mini Tower$/, ' 迷你塔'], [/ Tower$/, ' 机箱'],
  [/Wi-Fi antenna plugs/, 'Wi-Fi 天线接口'], [/Network/, '网口'], [/Optical audio/, '光纤音频'], [/Audio jacks/, '音频插孔'], [/Clear CMOS button/, '清除 CMOS 按钮'], [/BIOS flashback button/, 'BIOS 刷写按钮'], [/DisplayPort in\b/, 'DisplayPort 输入'], [/keyboard or mouse/, '键盘或鼠标'],
  [/([\d.,]) to ([\d.,])/g, '$1 至 $2'], [/ or /g, ' 或 '], [/ and /g, ' 和 '],
];

const PARTS: [string, string][] = [['Gaming, single-core and multi-core', '游戏、单核和多核'], ['Single-core and multi-core', '单核和多核'], ['Gaming and single-core', '游戏和单核'], ['Gaming and multi-core', '游戏和多核'], ['Gaming and speed', '游戏和性能'], ['Gaming', '游戏'], ['Single-core', '单核'], ['Multi-core', '多核']];
const SOURCES: [string, string][] = [["Tom's Hardware reviews", "Tom's Hardware 评测"], ['ComputerBase tests', 'ComputerBase 测试'], ['Notebookcheck', 'Notebookcheck']];
/** Whole sentences from the notes. */
export const NOTES: [RegExp, string][] = [
  ...PARTS.flatMap(([en, zh]): [RegExp, string][] => [
    ...SOURCES.map(([from, source]): [RegExp, string] => [new RegExp(`^${en} figures? from ${from}\\.$`), `${zh}数据来自 ${source}。`]),
    [new RegExp(`^${en} figures? tested on the (.+), which is the same chip with integrated graphics\\.$`), `${zh}数据来自 $1 的测试，它是同一款芯片，只是带核显。`],
    [new RegExp(`^${en} figures? tested on the (.+), which is the same chip without integrated graphics\\.$`), `${zh}数据来自 $1 的测试，它是同一款芯片，只是不带核显。`],
  ]),
  [/^Tested on the (.+), which is the same chip with integrated graphics\.$/, '数据来自 $1 的测试，它是同一款芯片，只是带核显。'],
  [/^Gaming figure from a 3DNews test\.$/, '游戏数据来自 3DNews 测试。'],
  [/^Gaming figure comes from Tom's Hardware's 2020-2022 table, rescaled to the current one\.$/, "游戏数据来自 Tom's Hardware 2020 至 2022 年的排行表，并换算到目前的标准。"],
  [/^Multi-core figure converted from the Blender result\.$/, '多核数据由 Blender 成绩换算而来。'],
  [/^Converted to this scale using chips tested in both\.$/, '已通过两边都测试过的芯片换算到本站的标准。'],
  [/^Its ranking table lists (.+) and (.+), well below what those reviews measured\.$/, '它的排行表列为 $1 和 $2，远低于这些评测的实测值。'],
  [/^Measured with the board's power limit lifted\.$/, '测试时解除了主板的功耗限制。'],
  [/^Blender Open Data lists one result for this chip, covering its 8 GB and 16 GB versions\.$/, 'Blender Open Data 对这款芯片只列出一个成绩，涵盖 8 GB 和 16 GB 版本。'],
  [/^The source lists ([\d.]+) fps at (\w+), which is unusually (high|low) next to its (\w+) figure, so treat it with care\.$/, '来源列出的 $2 帧数为 $1 fps，与它的 $4 数据相比明显不寻常，请谨慎参考。'],
  [/^US price from July 2025, the newest one found\.$/, '2025 年 7 月的美国价格，是找到的最新价格。'],
  [/^Cheapest (.+) card on sale, not this exact model\.$/, '在售 $1 显卡中的最低价，并非这一型号的价格。'],
  [/^Launch price of the (.+), not this exact model\.$/, '$1 的首发价，并非这一型号的价格。'],
  [/^Launch price\.$/, '首发价。'], [/^No current price found\.$/, '找不到目前的价格。'], [/^No price found for this version\.$/, '找不到这个版本的价格。'], [/^No sensible price found for this size\.$/, '找不到这个尺寸的合理价格。'],
  [/^Last listed price\.$/, '最后一次标出的价格。'], [/^Out of stock\.$/, '缺货。'], [/^No longer sold\.$/, '已停售。'],
  [/^Price of the black version\.$/, '黑色版本的价格。'], [/^Price of the (Cronox.*) with one glass panel\.$/, '单面玻璃版 $1 的价格。'], [/^Price of the (\d+) mm version, from July 2025\.$/, '$1 mm 版本在 2025 年 7 月的价格。'],
  [/^Shop price in India, ([\d,]+) rupees, converted to US dollars\.$/, '印度商店价 $1 卢比，已换算成美元。'], [/^Shop price in Australia, ([\d,]+) Australian dollars, converted to US dollars\.$/, '澳大利亚商店价 $1 澳元，已换算成美元。'],
  [/^Has cut-outs for ASUS BTF motherboards, which have their plugs on the back\.$/, '为华硕 BTF 背插主板预留了开孔。'], [/^Ordinary boards fit too\.$/, '普通主板也能安装。'],
  [/^No power plugs were listed for this model\.$/, '这一型号没有标明供电接口。'],
  [/^Shown is what the other (.+) cards use, so check the card before buying\.$/, '这里显示的是其他 $1 显卡使用的接口，购买前请确认。'], [/^Shown is what most (.+) cards use, so check the card before buying\.$/, '这里显示的是多数 $1 显卡使用的接口，购买前请确认。'],
  [/^Plug counts were not listed, so these are typical for a supply of this size\.$/, '没有标明接口数量，这里是同功率电源的常见数量。'],
];

/** Chinese brand names, so the search finds them too. */
export const BRANDS: Record<string, string> = {
  ASUS: '华硕', MSI: '微星', Gigabyte: '技嘉', ASRock: '华擎', Colorful: '七彩虹', Corsair: '海盗船 美商海盗船', 'be quiet!': '德商必酷', Thermaltake: '曜越', Intel: '英特尔', AMD: '超威', NVIDIA: '英伟达', Zotac: '索泰', PNY: '必恩威', Palit: '同德', Inno3D: '映众', Thermalright: '利民', PowerColor: '撼讯', 'Cooler Master': '酷冷至尊', NZXT: '恩杰',
  'Lian Li': '联力', XFX: '讯景', Galax: '影驰', Gainward: '耕升', Sapphire: '蓝宝石', TeamGroup: '十铨', Noctua: '猫头鹰', 'G.Skill': '芝奇', Kingston: '金士顿', WD: '西部数据 西数', Seasonic: '海韵', Patriot: '博帝', Crucial: '英睿达', ADATA: '威刚', 'Silicon Power': '广颖电通', 'Fractal Design': '分形工艺', Phanteks: '追风者', Lexar: '雷克沙',
  'Super Flower': '振华', Acer: '宏碁', SilverStone: '银欣', SanDisk: '闪迪', Seagate: '希捷', Samsung: '三星', Klevv: '科赋', FSP: '全汉', Scythe: '大镰刀', Antec: '安钛克', Toshiba: '东芝', DeepCool: '九州风神', Biostar: '映泰', Sparkle: '撼与', GeIL: '金邦',
};
