/* 模型年鉴的渲染逻辑：全部是纯函数，返回 HTML 字符串。
   在 Astro 构建时（Node）执行，产物是静态 HTML，运行时零请求。
   数据源：src/data/models.json */
import data from "../data/models.json";
import vendorInfo from "../data/vendors.json";
import { SITE } from "../config";

export interface Model {
  slug: string;
  name: string;
  vendor: string;
  region: string;
  type: string;
  status: string;
  announced: string;
  api: string | null;
  weights: string | null;
  retired: string | null;
  ctx: string;
  params: string;
  open: boolean;
  license: string;
  price: string;
  desc: string;
  src: string;
  url?: string | null;
  verified: boolean;
  sourceTier?: "A" | "B" | "C" | "D";
}

interface Meta {
  title: string;
  volume: number;
  version: string;
  cutoff: string;
}

const DATA = data as unknown as { meta: Meta; models: Model[] };

export const META = DATA.meta;
export const MODELS: Model[] = DATA.models;

/* ===================== 卷信息 ===================== */
export const VOLUME = {
  year: META.volume,
  edition: "第 " + META.version + " 版",
  cut: META.cutoff,
  title: META.title,
  host: SITE.host,
};

const BY_SLUG: Record<string, Model> = {};
MODELS.forEach((m) => {
  BY_SLUG[m.slug] = m;
});

/* ===================== 工具 ===================== */
const CN_MON = ["1 月", "2 月", "3 月", "4 月", "5 月", "6 月", "7 月", "8 月", "9 月", "10 月", "11 月", "12 月"];
const REF = new Date(VOLUME.cut + "T00:00:00");

const daysAgo = (d: string) => (REF.getTime() - new Date(d + "T00:00:00").getTime()) / 86400000;
const isNew = (d: string) => daysAgo(d) >= 0 && daysAgo(d) <= 7;
const mKey = (d: string) => d.slice(0, 7);
const esc = (s: unknown) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/* '2026-12-09' → '12月9日' */
const cnDate = (d: string) => parseInt(d.slice(5, 7), 10) + "月" + parseInt(d.slice(8, 10), 10) + "日";
const stat = (n: number | string, label: string) =>
  '<div class="stat"><b>' + n + "</b><span>" + label + "</span></div>";

const modelUrl = (slug: string) => "/models/" + slug + "/";
const vendorUrl = (v: string) => "/vendors/" + vslug(v) + "/";

/* 厂商 Logo：直引官方品牌图形，本地副本仅作离线兜底；商标归各厂商所有 */
const VENDOR_ICON: Record<string, [string, string]> = {
  OpenAI: ["https://api.iconify.design/logos/openai-icon.svg?color=%2310a37f", "openai"],
  Google: ["https://api.iconify.design/thesvg-color/google.svg", "google"],
  Anthropic: ["https://api.iconify.design/simple-icons/anthropic.svg?color=%23d97757", "anthropic"],
  Meta: ["https://api.iconify.design/simple-icons/meta.svg?color=%230866ff", "meta"],
  阿里: ["https://api.iconify.design/simple-icons/alibabacloud.svg?color=%23ff6a00", "alibaba"],
  DeepSeek: ["https://api.iconify.design/simple-icons/deepseek.svg?color=%234d6bfe", "deepseek"],
  智谱: ["https://www.zhipuai.cn/favicon.png", "zhipu.png"],
  字节跳动: ["https://api.iconify.design/simple-icons/bytedance.svg?color=%23171717", "bytedance"],
  月之暗面: ["https://api.iconify.design/simple-icons/moonshotai.svg?color=%23111827", "moonshot"],
  xAI: ["https://api.iconify.design/logos/grok-icon.svg?color=%23111827", "xai"],
  百度: ["https://api.iconify.design/simple-icons/baidu.svg?color=%232932e1", "baidu"],
  MiniMax: ["https://api.iconify.design/simple-icons/minimax.svg?color=%236c4cf6", "minimax"],
  Mistral: ["https://api.iconify.design/simple-icons/mistralai.svg?color=%23fa500f", "mistral"],
  阶跃星辰: ["https://api.iconify.design/thesvg-color/stepfun.svg", "stepfun"],
  科大讯飞: ["https://api.iconify.design/thesvg-color/iflytekcloud.svg", "iflytek"],
  "Black Forest Labs": ["https://blackforestlabs.ai/favicon.ico", "black-forest-labs"],
  AWS: ["https://aws.amazon.com/favicon.ico", "aws"],
  小米: ["https://api.iconify.design/simple-icons/xiaomi.svg?color=%23ff6900", "xiaomi"],
  腾讯: ["https://api.iconify.design/thesvg-color/tencent.svg", "tencent"],
  蚂蚁数科: ["https://gw.alipayobjects.com/zos/bmw-prod/d7490aea-bbd4-4031-97c4-497ee4d19be3.ico", "antdigital.png"],
  NVIDIA: ["https://api.iconify.design/simple-icons/nvidia.svg?color=%2376b900", "nvidia"],
  微软: ["https://api.iconify.design/logos/microsoft-icon.svg", "microsoft"],
  Cohere: ["https://api.iconify.design/logos/cohere-icon.svg", "cohere"],
  快手: ["https://api.iconify.design/thesvg-color/kuaishou.svg", "kuaishou"],
  商汤: ["https://www.sensetime.com/assets/favicon.ico", "sensetime.ico"],
  昆仑万维: ["https://www.kunlun.com/favicon.ico", "kunlun.ico"],
  华为: ["https://api.iconify.design/thesvg-color/huawei.svg", "huawei"],
  百川智能: ["https://api.iconify.design/thesvg-color/baichuan.svg", "baichuan"],
  零一万物: ["https://www.lingyiwanwu.com/branding/favicon.0fef830a.svg", "01ai.svg"],
  生数科技: ["https://www.shengshu.com/favicon.ico", "shengshu.png"],
  爱诗科技: ["https://cdn.pixverse.ai/media/pixverse/favicon.svg", "aishi.svg"],
  美团: ["https://api.iconify.design/thesvg-color/meituan.svg", "meituan"],
  vivo: ["https://api.iconify.design/thesvg-color/vivo.svg", "vivo"],
  "Stability AI": ["https://stability.ai/favicon.ico", "stability.webp"],
  Runway: ["https://api.iconify.design/thesvg-color/runway.svg", "runway"],
  "Luma AI": ["https://api.iconify.design/thesvg-color/luma.svg", "luma"],
  Midjourney: ["https://commons.wikimedia.org/wiki/Special:FilePath/Midjourney_Emblem.svg", "midjourney"],
  ElevenLabs: ["https://api.iconify.design/thesvg-color/elevenlabs.svg", "elevenlabs"],
  Apple: ["https://www.apple.com/favicon.ico", "apple.ico"],
};

/* 兜底文件名带扩展名时原样使用，否则按 .svg 处理 */
const iconFile = (f: string) => (f.indexOf(".") > -1 ? f : f + ".svg");

function vmark(v: string): string {
  const x = VENDOR_ICON[v];
  if (!x) return '<span class="vmark vmark-fallback" title="' + esc(v) + '">' + (v || "?").slice(0, 1) + "</span>";
  return (
    '<img class="vmark" src="' +
    x[0] +
    '" alt="" title="' +
    esc(v) +
    '" loading="lazy" onerror="this.onerror=null;this.src=\'/icons/vendors/' +
    iconFile(x[1]) +
    '\'">'
  );
}

/* 模型 / 产品 Logo：与厂商 Logo 分开，只出现在模型名前面。
   同一厂商的不同产品线用各自的品牌图形：阿里模型用千问、谷歌模型用 Gemini / Gemma 等。
   优先直引厂商官网的品牌图形，其余取自公开图标服务；本地副本仅作断网兜底，商标归各厂商所有。 */
const MODEL_ICON: Record<string, [string, string]> = {
  openai: ["https://api.iconify.design/logos/openai-icon.svg", "openai"],
  sora: ["https://api.iconify.design/thesvg-color/sora-openai.svg", "sora"],
  gemini: ["https://api.iconify.design/thesvg-color/gemini.svg", "gemini"],
  gemma: ["https://api.iconify.design/thesvg-color/gemma-google.svg", "gemma"],
  "nano-banana": ["https://api.iconify.design/thesvg-color/nano-banana-google.svg", "nano-banana"],
  palm: ["https://api.iconify.design/thesvg-color/palm-google.svg", "palm"],
  google: ["https://api.iconify.design/thesvg-color/google.svg", "google"],
  claude: ["https://api.iconify.design/logos/claude-icon.svg", "claude"],
  "meta-ai": ["https://api.iconify.design/thesvg-color/metaai.svg", "meta-ai"],
  qwen: ["https://api.iconify.design/thesvg-color/qwen-light.svg", "qwen"],
  deepseek: ["https://api.iconify.design/simple-icons/deepseek.svg?color=%234d6bfe", "deepseek"],
  glm: ["https://www.chatglm.cn/favicon.ico", "glm.ico"],
  kimi: ["https://api.iconify.design/thesvg-color/kimi.svg", "kimi"],
  doubao: ["https://api.iconify.design/thesvg-color/doubao.svg", "doubao"],
  wenxin: ["https://api.iconify.design/thesvg-color/wenxin.svg", "wenxin"],
  spark: ["https://api.iconify.design/thesvg-color/spark.svg", "spark"],
  grok: ["https://api.iconify.design/logos/grok-icon.svg", "grok"],
  minimax: ["https://api.iconify.design/thesvg-color/minimax.svg", "minimax"],
  mistral: ["https://api.iconify.design/thesvg-color/mistral.svg", "mistral"],
  stepfun: ["https://api.iconify.design/thesvg-color/stepfun.svg", "stepfun"],
  flux: ["https://api.iconify.design/thesvg-color/flux-black-forest-labs.svg", "flux"],
  amazon: ["https://api.iconify.design/simple-icons/amazon.svg?color=%2323272e", "amazon"],
  mimo: ["https://mimo.mi.com/favicon.png", "mimo"],
  hunyuan: ["https://cdn-front.hy.tencent.com/logo.svg", "hunyuan"],
  ling: ["https://www.ant-ling.com/favicon.ico", "antling.png"],
  nemotron: ["https://api.iconify.design/simple-icons/nvidia.svg?color=%2376b900", "nemotron"],
  phi: ["https://api.iconify.design/simple-icons/microsoft.svg?color=%2300a4ef", "phi"],
  command: ["https://api.iconify.design/logos/cohere-icon.svg", "command"],
  kling: ["https://api.iconify.design/thesvg-color/kling.svg", "kling"],
  sensetime: ["https://www.sensetime.com/assets/favicon.ico", "sensetime.ico"],
  kunlun: ["https://www.kunlun.com/favicon.ico", "kunlun.ico"],
  huawei: ["https://api.iconify.design/thesvg-color/huawei.svg", "huawei"],
  baichuan: ["https://api.iconify.design/thesvg-color/baichuan.svg", "baichuan"],
  "01ai": ["https://www.lingyiwanwu.com/branding/favicon.0fef830a.svg", "01ai.svg"],
  shengshu: ["https://www.shengshu.com/favicon.ico", "shengshu.png"],
  aishi: ["https://cdn.pixverse.ai/media/pixverse/favicon.svg", "aishi.svg"],
  meituan: ["https://api.iconify.design/thesvg-color/meituan.svg", "meituan"],
  vivo: ["https://api.iconify.design/thesvg-color/vivo.svg", "vivo"],
  stability: ["https://stability.ai/favicon.ico", "stability.webp"],
  runway: ["https://api.iconify.design/thesvg-color/runway.svg", "runway"],
  luma: ["https://api.iconify.design/thesvg-color/luma.svg", "luma"],
  midjourney: ["https://commons.wikimedia.org/wiki/Special:FilePath/Midjourney_Emblem.svg", "midjourney"],
  elevenlabs: ["https://api.iconify.design/thesvg-color/elevenlabs.svg", "elevenlabs"],
  apple: ["https://www.apple.com/favicon.ico", "apple.ico"],
};

function modelIconKey(m: Model): string {
  const s = m.slug;
  if (m.vendor === "OpenAI") return s.indexOf("sora") > -1 ? "sora" : "openai";
  if (m.vendor === "Google") {
    if (s.indexOf("gemini") === 0) return "gemini";
    if (s.indexOf("gemma") === 0) return "gemma";
    if (s.indexOf("nano-banana") === 0) return "nano-banana";
    if (s.indexOf("palm") === 0) return "palm";
    return "google";
  }
  if (m.vendor === "Anthropic") return "claude";
  if (m.vendor === "Meta") return "meta-ai";
  if (m.vendor === "阿里") return "qwen";
  if (m.vendor === "DeepSeek") return "deepseek";
  if (m.vendor === "智谱") return "glm";
  if (m.vendor === "月之暗面") return "kimi";
  if (m.vendor === "字节跳动") return "doubao";
  if (m.vendor === "百度") return "wenxin";
  if (m.vendor === "科大讯飞") return "spark";
  if (m.vendor === "xAI") return "grok";
  if (m.vendor === "MiniMax") return "minimax";
  if (m.vendor === "Mistral") return "mistral";
  if (m.vendor === "阶跃星辰") return "stepfun";
  if (m.vendor === "Black Forest Labs") return "flux";
  if (m.vendor === "AWS") return "amazon";
  if (m.vendor === "小米") return "mimo";
  if (m.vendor === "腾讯") return "hunyuan";
  if (m.vendor === "蚂蚁数科") return "ling";
  if (m.vendor === "NVIDIA") return "nemotron";
  if (m.vendor === "微软") return "phi";
  if (m.vendor === "Cohere") return "command";
  if (m.vendor === "快手") return "kling";
  if (m.vendor === "商汤") return "sensetime";
  if (m.vendor === "昆仑万维") return "kunlun";
  if (m.vendor === "华为") return "huawei";
  if (m.vendor === "百川智能") return "baichuan";
  if (m.vendor === "零一万物") return "01ai";
  if (m.vendor === "生数科技") return "shengshu";
  if (m.vendor === "爱诗科技") return "aishi";
  if (m.vendor === "美团") return "meituan";
  if (m.vendor === "vivo") return "vivo";
  if (m.vendor === "Stability AI") return "stability";
  if (m.vendor === "Runway") return "runway";
  if (m.vendor === "Luma AI") return "luma";
  if (m.vendor === "Midjourney") return "midjourney";
  if (m.vendor === "ElevenLabs") return "elevenlabs";
  if (m.vendor === "Apple") return "apple";
  return "";
}

function mmark(m: Model): string {
  const x = MODEL_ICON[modelIconKey(m)];
  if (!x)
    return (
      '<span class="mmark mmark-fallback" title="' + esc(m.name) + '">' + (m.name || "?").slice(0, 1) + "</span>"
    );
  return (
    '<img class="mmark" src="' +
    x[0] +
    '" alt="" title="' +
    esc(m.name) +
    '" loading="lazy" onerror="this.onerror=null;this.src=\'/icons/models/' +
    iconFile(x[1]) +
    '\'">'
  );
}

/* 厂商专属编年页的固定路由名（与 VENDOR_ICON 的本地兜底文件名保持一致） */
const VENDOR_SLUG: Record<string, string> = {
  OpenAI: "openai",
  Google: "google",
  Anthropic: "anthropic",
  Meta: "meta",
  阿里: "alibaba",
  DeepSeek: "deepseek",
  智谱: "zhipu",
  字节跳动: "bytedance",
  月之暗面: "moonshot",
  xAI: "xai",
  百度: "baidu",
  MiniMax: "minimax",
  Mistral: "mistral",
  阶跃星辰: "stepfun",
  科大讯飞: "iflytek",
  "Black Forest Labs": "black-forest-labs",
  AWS: "aws",
  小米: "xiaomi",
  腾讯: "tencent",
  NVIDIA: "nvidia",
  微软: "microsoft",
  Cohere: "cohere",
  快手: "kuaishou",
  商汤: "sensetime",
  昆仑万维: "kunlun",
  华为: "huawei",
  百川智能: "baichuan",
  零一万物: "01ai",
  生数科技: "shengshu",
  爱诗科技: "aishi",
  美团: "meituan",
  蚂蚁数科: "antdigital",
  vivo: "vivo",
  "Stability AI": "stability",
  Runway: "runway",
  "Luma AI": "luma",
  Midjourney: "midjourney",
  ElevenLabs: "elevenlabs",
  Apple: "apple",
};

export const vslug = (v: string) => VENDOR_SLUG[v] || encodeURIComponent(v);

export const VENDORS: string[] = Array.from(new Set(MODELS.map((m) => m.vendor)));
const BY_VSLUG: Record<string, string> = {};
VENDORS.forEach((v) => {
  BY_VSLUG[vslug(v)] = v;
});

export const vendorBySlug = (slug: string): string | undefined => BY_VSLUG[slug];
export const modelBySlug = (slug: string): Model | undefined => BY_SLUG[slug];
export const modelsOfVendor = (v: string): Model[] =>
  MODELS.filter((m) => m.vendor === v).sort((a, b) => b.announced.localeCompare(a.announced));

/* 厂商名 + Logo 的可点击形态：点了进该厂商的专属编年页 */
function vlink(v: string): string {
  return (
    '<a class="vendor vref" href="' +
    vendorUrl(v) +
    '" title="查看 ' +
    esc(v) +
    ' 的编年">' +
    vmark(v) +
    v +
    "</a>"
  );
}

/* 类型徽章只留文字：图标只可能出现在类型上，其余徽章没有，一排看起来忽高忽低，
   所以统一不带图标（类型文字本身就够认了，也省掉一张类型→图形的对照表） */

const TIER_LABEL: Record<string, string> = { A: "官方来源", B: "媒体整理", C: "平台收录", D: "来源待补" };

function badges(m: Model): string {
  const map: Record<string, string> = { 正式版: "b-ga", 预览版: "b-pv" };
  let h = '<span class="badge b-type">' + m.type + "</span>";
  h += '<span class="badge ' + (map[m.status] || "b-type") + '">' + m.status + "</span>";
  if (m.open) h += '<span class="badge b-open">开源</span>';
  const t = m.sourceTier || "D";
  h +=
    '<span class="badge b-tier t-' +
    t +
    '" title="来源等级：' +
    TIER_LABEL[t] +
    (m.verified ? "（已逐条核实）" : "") +
    '">' +
    TIER_LABEL[t] +
    "</span>";
  // 已核实不再单独占一个徽章：它借用的是来源等级 A 的样式，和「官方来源」撞形；
  // 核实状态仍写在来源徽章的 tooltip 里（见上面的「（已逐条核实）」）。
  return h;
}

/* ===================== 卷首：垂直时间轴 ===================== */
const MODEL_TABS: Array<[string, string]> = [
  ["all", "全部模型"],
  ["language", "语言类模型"],
  ["audio", "声音模型"],
  ["image", "图像模型"],
  ["video", "视频模型"],
  ["open", "开源模型"],
  ["closed", "闭源模型"],
];

/* 分类标签：宽屏收进顶栏的一个下拉菜单，窄屏仍是吸底的可横滑胶囊条 */
export function renderModelTabs(): string {
  return (
    '<div class="model-filter">' +
    '<button class="model-filter-btn" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="model-tabs-panel">' +
    '<span class="model-filter-label">全部模型</span>' +
    '<span class="model-filter-caret" aria-hidden="true"></span>' +
    "</button>" +
    '<div class="model-tabs" id="model-tabs-panel" role="tablist" aria-label="模型分类">' +
    MODEL_TABS.map(
      ([value, label], index) =>
        '<button class="model-tab' +
        (index === 0 ? " on" : "") +
        '" type="button" role="tab" id="model-tab-' +
        value +
        '" data-filter="' +
        value +
        '" aria-controls="model-timeline" aria-selected="' +
        (index === 0) +
        '" tabindex="' +
        (index === 0 ? 0 : -1) +
        '">' +
        label +
        "</button>"
    ).join("") +
    "</div></div>"
  );
}

export function renderTimeline(): string {
  // 按月分组（公告日倒序），用一条连续的竖线串起整卷记录
  const groups: Record<string, Model[]> = {};
  MODELS.forEach((m) => {
    const k = mKey(m.announced);
    (groups[k] = groups[k] || []).push(m);
  });

  const timeline = Object.keys(groups)
    .sort()
    .reverse()
    .map((k) => {
      // 月内同样按公告日倒序，保持与月份分组一致的「最新在上」
      const items = groups[k]
        .slice()
        .sort((a, b) => b.announced.localeCompare(a.announced));
      // 同一天发布的多个模型只在首条标日期，后续留空但保留列宽，模型名仍对齐
      let prevDate = "";
      const rows = items
        .map((m, index) => {
          const fresh = isNew(m.announced);
          const st = m.status === "预览版" ? "st-pv" : "st-ga";
          const sameDay = m.announced === prevDate;
          prevDate = m.announced;
          // 行首 = 何时（固定列，与模型名同一水平线），中部 = 是什么（模型名为主），行末 = 谁（弱信息）
          // 厂商名/Logo 进厂商编年页，模型名进模型详情
          return (
            '<div class="vt-item' +
            (fresh ? " is-new" : "") +
            (sameDay ? " is-dup" : "") +
            (index === 0 ? " is-filter-first" : "") +
            (index === items.length - 1 ? " is-filter-last" : "") +
            '" data-slug="' +
            m.slug +
            '" data-type="' +
            m.type +
            '" data-open="' +
            m.open +
            '">' +
            '<time class="vt-date' +
            (sameDay ? " is-dup" : "") +
            '" datetime="' +
            m.announced +
            '" data-date-label="' +
            cnDate(m.announced) +
            '">' +
            (sameDay ? "" : cnDate(m.announced)) +
            "</time>" +
            '<span class="vt-dot"></span>' +
            '<a class="vt-body" href="' +
            modelUrl(m.slug) +
            '">' +
            '<span class="vt-name">' +
            mmark(m) +
            m.name +
            "</span>" +
            '<span class="vt-status ' +
            st +
            '">' +
            m.status +
            "</span>" +
            (fresh ? '<span class="vt-new">新</span>' : "") +
            "</a>" +
            '<a class="vt-who" href="' +
            vendorUrl(m.vendor) +
            '" title="查看 ' +
            esc(m.vendor) +
            ' 的编年">' +
            vmark(m.vendor) +
            '<span class="vt-vendor">' +
            m.vendor +
            "</span></a>" +
            "</div>"
          );
        })
        .join("");
      return (
        '<div class="vt-month">' +
        '<div class="vt-mhead"><span class="vt-mtag">' +
        "<h2>" +
        k.slice(0, 4) +
        " 年 " +
        CN_MON[parseInt(k.slice(5, 7), 10) - 1] +
        "</h2>" +
        '<span class="vt-count">' +
        items.length +
        " 条</span>" +
        "</span></div>" +
        '<div class="vt-list">' +
        rows +
        "</div>" +
        "</div>"
      );
    })
    .join("");

  return (
    '<section class="wrap cover">' +
    '<h1 class="sr-only">模型年鉴</h1>' +
    '<div class="vt" id="model-timeline" role="tabpanel" aria-labelledby="model-tab-all">' +
    timeline +
    "</div>" +
    footerHTML() +
    "</section>"
  );
}

/* ===================== 公司列表页：已收录公司一览 ===================== */
export function renderCompanies(): string {
  // 每家公司一行：Logo + 名称 + 地区 + 收录数量，按数量从多到少
  const rows = VENDORS.map((v) => {
    const list = MODELS.filter((m) => m.vendor === v);
    return { v: v, n: list.length, region: list[0].region || "" };
  }).sort((a, b) => b.n - a.n || a.v.localeCompare(b.v));

  return (
    '<section class="wrap cover">' +
    '<h1 class="page-title">已收录公司</h1>' +
    '<p class="page-sub">本卷共收录 ' +
    VENDORS.length +
    " 家公司、" +
    MODELS.length +
    " 个模型，按收录数量从多到少排列。点任意一行，看这家公司发过哪些模型。</p>" +
    '<ul class="co-list">' +
    rows
      .map(
        (r) =>
          '<li><a class="co-row" href="' +
          vendorUrl(r.v) +
          '">' +
          vmark(r.v) +
          '<span class="co-name">' +
          esc(r.v) +
          "</span>" +
          '<span class="co-region">' +
          esc(r.region) +
          "</span>" +
          '<span class="co-n"><b>' +
          r.n +
          "</b> 个模型</span>" +
          "</a></li>"
      )
      .join("") +
    "</ul>" +
    footerHTML() +
    "</section>"
  );
}

/* ===================== 分析页：只留大众最关心的三个角度，更细的分析走 MCP 接口 ===================== */
const countBy = (list: Model[], fn: (m: Model) => string): Record<string, number> => {
  const o: Record<string, number> = {};
  list.forEach((m) => {
    const k = fn(m);
    o[k] = (o[k] || 0) + 1;
  });
  return o;
};
const mlink = (m: Model) => '<a href="' + modelUrl(m.slug) + '">' + mmark(m) + esc(m.name) + "</a>";

interface BarsOptions {
  keep?: boolean;
  accent?: string[];
  link?: (k: string) => string;
  dropZero?: boolean;
}

/* 横向条形图：opts.keep 保持给定顺序，opts.accent 高亮若干项，opts.link 把标签变成链接，opts.dropZero 隐藏 0 条 */
function barsHTML(obj: Record<string, number>, total: number, opts?: BarsOptions | string[]): string {
  const o: BarsOptions = Array.isArray(opts) ? { accent: opts } : opts || {};
  let keys = o.keep ? Object.keys(obj) : Object.keys(obj).sort((a, b) => obj[b] - obj[a] || a.localeCompare(b));
  if (o.dropZero) keys = keys.filter((k) => obj[k] > 0);
  return keys
    .map((k) => {
      const p = total ? Math.max(1, Math.round((obj[k] / total) * 100)) : 0;
      const cls = o.accent && o.accent.indexOf(k) > -1 ? " a" : "";
      const label = o.link ? '<a href="' + o.link(k) + '">' + esc(k) + "</a>" : esc(k);
      return (
        '<div class="brow"><span class="bl">' +
        label +
        "</span>" +
        '<span class="bt"><span class="bf' +
        cls +
        '" style="width:' +
        p +
        '%"></span></span>' +
        '<span class="bn">' +
        obj[k] +
        "</span></div>"
      );
    })
    .join("");
}

export function renderAnalysis(): string {
  const total = MODELS.length;
  const pct = (n: number) => Math.round((n / total) * 100);
  const months = Array.from(new Set(MODELS.map((m) => mKey(m.announced))));
  const opens = MODELS.filter((m) => m.open);
  const cn = MODELS.filter((m) => m.region === "国产").length;
  const verified = MODELS.filter((m) => m.verified).length;
  const byDate = MODELS.slice().sort((a, b) => a.announced.localeCompare(b.announced));
  const earliest = byDate[0];
  const latest = byDate[byDate.length - 1];

  /* ---------- 1 时间节奏 ---------- */
  const yearCount = countBy(MODELS, (m) => m.announced.slice(0, 4));
  const years = Object.keys(yearCount).sort();
  const peakYear = years.slice().sort((a, b) => yearCount[b] - yearCount[a])[0];
  const monthCount = countBy(MODELS, (m) => mKey(m.announced));
  const topMonths = Object.keys(monthCount)
    .sort((a, b) => monthCount[b] - monthCount[a] || b.localeCompare(a))
    .slice(0, 8);
  const monthLabel = (k: string) => k.slice(0, 4) + " 年 " + CN_MON[parseInt(k.slice(5, 7), 10) - 1];
  const topMonthObj: Record<string, number> = {};
  topMonths.forEach((k) => {
    topMonthObj[monthLabel(k)] = monthCount[k];
  });
  const peakMonth = topMonths[0];

  /* ---------- 2 厂商格局 ---------- */
  const vGroups: Record<string, Model[]> = {};
  MODELS.forEach((m) => {
    (vGroups[m.vendor] = vGroups[m.vendor] || []).push(m);
  });
  const vRows = Object.keys(vGroups)
    .map((v) => {
      const items = vGroups[v].slice().sort((a, b) => a.announced.localeCompare(b.announced));
      return {
        v: v,
        n: items.length,
        first: items[0].announced,
        last: items[items.length - 1].announced,
        open: items.filter((m) => m.open).length,
        region: items[0].region || "",
      };
    })
    .sort((a, b) => b.n - a.n || a.v.localeCompare(b.v));
  const top3 = vRows.slice(0, 3);
  const top3Sum = top3.reduce((s, r) => s + r.n, 0);
  const cnVendors = vRows.filter((r) => r.region === "国产");
  const cnVendorSum = cnVendors.reduce((s, r) => s + r.n, 0);

  /* ---------- 3 来源与核实 ---------- */
  const tierCount: Record<string, number> = {
    官方来源: MODELS.filter((m) => m.sourceTier === "A").length,
    媒体整理: MODELS.filter((m) => m.sourceTier === "B").length,
    平台收录: MODELS.filter((m) => m.sourceTier === "C").length,
    来源待补: MODELS.filter((m) => m.sourceTier === "D").length,
  };
  const verifyCount: Record<string, number> = { 已核对: verified, 未核对: total - verified };
  const tierText = Object.keys(tierCount)
    .filter((k) => tierCount[k] > 0)
    .map((k) => k + " <b>" + tierCount[k] + "</b> 条")
    .join("、");

  /* ---------- 厂商表格 ---------- */
  const vTable =
    '<div class="an-scroll"><table class="an-table"><thead><tr>' +
    "<th>厂商</th><th>收录</th><th>首发</th><th>最近</th><th>开放权重</th><th>地区</th>" +
    "</tr></thead><tbody>" +
    vRows
      .map(
        (r) =>
          "<tr><td>" +
          vlink(r.v) +
          '</td><td class="num" data-label="收录">' +
          r.n +
          '</td><td class="num" data-label="首发">' +
          r.first +
          '</td><td class="num" data-label="最近">' +
          r.last +
          '</td><td class="num" data-label="开放权重">' +
          r.open +
          '</td><td data-label="地区">' +
          r.region +
          "</td></tr>"
      )
      .join("") +
    "</tbody></table></div>";

  return (
    '<section class="wrap cover an">' +
    '<h1 class="page-title">数据分析</h1>' +
    '<p class="page-sub">数据截止 ' + VOLUME.cut + "。</p>" +
    '<div class="stat-row">' +
    stat(total, "个模型") +
    stat(VENDORS.length, "家公司") +
    stat(months.length, "个月") +
    stat(opens.length, "个开放权重") +
    stat(cn + " / " + (total - cn), "国产 / 海外") +
    stat(pct(verified) + "%", "已逐条核对") +
    "</div>" +
    /* 1 */
    '<div class="an-sec">' +
    '<div class="sec-h"><span class="num">1</span><h2>什么时候发得最多</h2><span class="ln"></span></div>' +
    '<p class="an-note">最早收录的是 ' +
    mlink(earliest) +
    "（" +
    earliest.announced +
    "），最晚收录的是 " +
    mlink(latest) +
    "（" +
    latest.announced +
    "）。发布量逐年抬升，<b>" +
    peakYear +
    " 年</b>最密集，共 <b>" +
    yearCount[peakYear] +
    "</b> 条，占全部 <b>" +
    pct(yearCount[peakYear]) +
    "%</b>；单月峰值出现在 " +
    monthLabel(peakMonth) +
    "（" +
    monthCount[peakMonth] +
    " 条）。</p>" +
    '<div class="an-cols">' +
    '<div class="an-card"><h3>每年发了多少</h3>' +
    barsHTML(yearCount, total, { keep: true, accent: [peakYear] }) +
    "</div>" +
    '<div class="an-card"><h3>发得最多的 8 个月</h3>' +
    barsHTML(topMonthObj, total) +
    "</div>" +
    "</div>" +
    "</div>" +
    /* 2 */
    '<div class="an-sec">' +
    '<div class="sec-h"><span class="num">2</span><h2>谁发得最多</h2><span class="ln"></span></div>' +
    '<p class="an-note"><b>' +
    top3
      .map((r) => r.v)
      .join("、") +
    "</b> 三家合计 <b>" +
    top3Sum +
    "</b> 条，占全部 <b>" +
    pct(top3Sum) +
    "%</b>；国产公司 " +
    cnVendors.length +
    " 家共 <b>" +
    cnVendorSum +
    "</b> 条。点厂商名可进它的编年页。</p>" +
    '<div class="an-card">' +
    vTable +
    "</div>" +
    "</div>" +
    /* 3 */
    '<div class="an-sec">' +
    '<div class="sec-h"><span class="num">3</span><h2>数据靠不靠谱</h2><span class="ln"></span></div>' +
    '<p class="an-note">全部 <b>' +
    total +
    "</b> 条的来源构成：" +
    tierText +
    "。其中 <b>" +
    verified +
    "</b> 条已对照官方来源逐条核对，<b>" +
    (total - verified) +
    "</b> 条还没核对，字段可能不准，引用前请自己再查一遍。</p>" +
    '<div class="an-card">' +
    "<h3>来源等级</h3>" +
    barsHTML(tierCount, total, { accent: ["官方来源"], dropZero: true }) +
    '<h3 style="margin-top:18px">核对进度</h3>' +
    barsHTML(verifyCount, total, ["已核对"]) +
    "</div>" +
    "</div>" +
    '<p class="an-note">更细的分析（未核对清单、参数与上下文排行、价格形态等）不放在页面上，可以用 MCP 接口直接查这份数据。</p>' +
    /* 4 */
    '<div class="rules">' +
    '<div class="sec-h"><span class="num">4</span><h2>收录规则</h2><span class="ln"></span></div>' +
    "<ol>" +
    "<li><b>收什么</b>：官方正式宣布过、已经能用（正式版或能调用的预览版）的通用模型。开源和闭源一视同仁。</li>" +
    "<li><b>不收什么</b>：只是预告还没发布的、纯研究演示的、靠传闻或泄露来的。这里是档案，只收已经发布、能查证的。</li>" +
    "<li><b>日期怎么算</b>：排序只看官方宣布的那一天。接口开放、权重开源、下线这些日子另外单独记，不混在一起。</li>" +
    "<li><b>查不到怎么办</b>：一律写「未公布」，不猜、不用第三方估算补。宁可空着，也不要写错。</li>" +
    "<li><b>来源分级</b>：每条都标了来源等级——官方来源 / 媒体整理 / 平台收录 / 来源待补。已对照官方原文逐条核实过的，会在来源徽标的悬停提示里注明；没核实的字段可能不准，引用前请自己再查一遍。</li>" +
    "<li><b>图标说明</b>：公司名前的 Logo 表示公司，模型名前的 Logo 表示模型或产品线，两者分开（例如阿里公司用阿里云标识，千问模型用千问标识）。优先直接引用厂商官网的品牌图形，其余取自公开图标服务，商标归各公司所有；断网时改用本地备份。类型小图标是本页面自己画的。</li>" +
    "</ol>" +
    "</div>" +
    footerHTML() +
    "</section>"
  );
}

function chronicleHTML(list: Model[], opts: { hideVendor?: boolean } = {}): string {
  if (!list.length) return emptyHTML();
  const groups: Record<string, Model[]> = {};
  list.forEach((m) => {
    const k = mKey(m.announced);
    (groups[k] = groups[k] || []).push(m);
  });

  return Object.keys(groups)
    .sort()
    .reverse()
    .map((k) => {
      const items = groups[k];
      const hasNew = items.some((m) => isNew(m.announced));
      let h =
        '<div class="month"><span class="mlabel">' +
        k.slice(0, 4) +
        " 年 " +
        CN_MON[parseInt(k.slice(5, 7), 10) - 1] +
        '</span><span class="mcount">' +
        items.length +
        " 条</span>" +
        (hasNew ? '<span class="mnew">本周新增</span>' : "") +
        '<span class="mline"></span></div>';

      h += items
        .map((m) => {
          const d = m.announced.slice(8, 10).replace(/^0/, "");
          return (
            '<div class="row">' +
            '<div class="rdate"><span class="d">' +
            d +
            '</span><span class="m">' +
            CN_MON[parseInt(m.announced.slice(5, 7), 10) - 1] +
            '</span></div>' +
            '<div class="rbody"><div class="card" data-slug="' +
            m.slug +
            '">' +
            '<div class="chead"><h3>' +
            mmark(m) +
            m.name +
            "</h3>" +
            badges(m) +
            "</div>" +
            (opts.hideVendor
              ? ""
              : '<div class="cmeta">' +
                vlink(m.vendor) +
                '<span class="dot"></span><span class="vendor">' +
                m.region +
                "</span></div>") +
            '<p class="desc">' +
            m.desc +
            "</p>" +
            '<div class="specs">' +
            "<span><i>上下文</i>" +
            m.ctx +
            "</span>" +
            "<span><i>参数</i>" +
            m.params +
            "</span>" +
            "<span><i>权重</i>" +
            (m.open ? "开放" : "闭源") +
            "</span>" +
            "<span><i>价格</i>" +
            m.price +
            "</span>" +
            "</div>" +
            "</div></div>" +
            "</div>"
          );
        })
        .join("");
      return h;
    })
    .join("");
}

function emptyHTML(): string {
  return (
    '<div class="empty"><p>这里暂时没有记录。</p>' + '<a class="back" href="/">回到时间轴</a></div>'
  );
}

/* ===================== 厂商专属编年页 ===================== */
export interface VendorInfo {
  hq?: string;
  founded?: string;
  site?: string;
  docs?: string;
  intro?: string;
}

const VENDOR_INFO = vendorInfo as unknown as Record<string, VendorInfo>;

/* 公司身份信息按 models.json 里的 vendor 名索引；没填就返回空对象，调用方逐项判空 */
function infoOf(v: string): VendorInfo {
  return VENDOR_INFO[v] || VENDOR_INFO[vslug(v)] || {};
}

/* "1M" / "128K" / "未公布" → 可比较的数值；解析不出来算 -1 */
function ctxSize(s: string): number {
  const m = /([\d.]+)\s*([MK])?/i.exec(s || "");
  if (!m) return -1;
  const n = parseFloat(m[1]);
  if (!isFinite(n)) return -1;
  if (!m[2]) return n;
  return m[2].toUpperCase() === "M" ? n * 1e6 : n * 1e3;
}

/* 数值原样显示，去掉原字段里的补充说明（如 “10M（Scout）”） */
function ctxLabel(s: string): string {
  const m = /([\d.]+)\s*([MK])?/i.exec(s || "");
  if (!m) return s;
  return m[1] + (m[2] ? m[2].toUpperCase() : "");
}

const ym = (d: string) => d.slice(0, 4) + "." + d.slice(5, 7);

const statCell = (label: string, value: string, wide = false) =>
  '<div class="vstat' +
  (wide ? " vstat--wide" : "") +
  '"><dt>' +
  label +
  "</dt><dd>" +
  value +
  "</dd></div>";

/* 统计条：全部来自模型字段的确定性聚合，不依赖当前时间，数据不动这里就不会变 */
function vendorStats(list: Model[]): string {
  const cells: string[] = [];
  cells.push(statCell("收录", list.length + " 个模型"));

  const first = list[list.length - 1].announced;
  const last = list[0].announced;
  cells.push(statCell("跨度", ym(first) + (ym(first) === ym(last) ? "" : " – " + ym(last))));

  const opens = list.filter((m) => m.open).length;
  const closed = list.length - opens;
  const weights = [opens ? "开放 " + opens : "", closed ? "闭源 " + closed : ""].filter(Boolean);
  if (weights.length) cells.push(statCell("权重", weights.join(" · ")));

  const ctxTop = list.reduce(
    (best, m) => (ctxSize(m.ctx) > ctxSize(best.ctx) ? m : best),
    list[0]
  );
  if (ctxSize(ctxTop.ctx) > 0) cells.push(statCell("最大上下文", ctxLabel(ctxTop.ctx)));

  /* 类型分布逐项容易占满半行，单独占一行，读起来更像一条“能力构成” */
  const byType: Record<string, number> = {};
  list.forEach((m) => {
    byType[m.type] = (byType[m.type] || 0) + 1;
  });
  const types = Object.keys(byType).sort((a, b) => byType[b] - byType[a]);
  if (types.length) {
    cells.push(statCell("类型", types.map((t) => t + " " + byType[t]).join(" · "), true));
  }

  return '<dl class="vstats">' + cells.join("") + "</dl>";
}

export function renderVendor(slug: string): string {
  const v = vendorBySlug(slug);
  if (!v) return "";
  const list = modelsOfVendor(v);
  const info = infoOf(v);

  const eyebrow = [
    info.hq,
    info.founded ? info.founded + " 年" : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const links = [
    info.site ? { href: info.site, label: "官网" } : null,
    info.docs ? { href: info.docs, label: "模型文档" } : null,
  ].filter(Boolean) as { href: string; label: string }[];

  return (
    '<section class="wrap vpage">' +
    '<div class="vpage-inner">' +
    '<a class="back" href="/"><span>←</span><span>返回时间轴</span></a>' +
    '<div class="vpage-head">' +
    '<div class="vpage-logo">' +
    vmark(v) +
    "</div>" +
    '<div class="vpage-meta">' +
    (eyebrow ? '<div class="dno">' + eyebrow + "</div>" : "") +
    "<h1>" +
    v +
    "</h1>" +
    (info.intro ? '<p class="vpage-quote">' + info.intro + "</p>" : "") +
    (links.length
      ? '<div class="vpage-links">' +
        links
          .map(
            (l) =>
              '<a href="' +
              l.href +
              '" target="_blank" rel="noopener">' +
              l.label +
              "<span>↗</span></a>"
          )
          .join("") +
        "</div>"
      : "") +
    "</div>" +
    "</div>" +
    vendorStats(list) +
    '<div class="vpage-list">' +
    chronicleHTML(list, { hideVendor: true }) +
    "</div>" +
    "</div>" +
    footerHTML() +
    "</section>"
  );
}

/* ===================== 详情页 ===================== */
export function renderDetail(slug: string): string {
  const m = modelBySlug(slug);
  if (!m) return "";

  const dline = (label: string, date: string | null, on: boolean) =>
    date
      ? '<div class="ditem' + (on ? " on" : "") + '"><b>' + date + "</b><span>" + label + "</span></div>"
      : '<div class="ditem none"><b>未公布</b><span>' + label + "</span></div>";

  return (
    '<section class="wrap detail">' +
    '<a class="back" href="/"><span>←</span><span>返回时间轴</span></a>' +
    '<div class="dhead">' +
    "<h1>" +
    mmark(m) +
    esc(m.name) +
    "</h1>" +
    '<div class="dmeta">' +
    badges(m) +
    vlink(m.vendor) +
    '<span class="dot"></span><span class="vendor">' +
    m.region +
    "</span>" +
    "</div>" +
    "</div>" +
    '<div class="dbody">' +
    '<div class="dl">' +
    '<p class="label">时间轴</p>' +
    '<div class="dates">' +
    dline("官方公告", m.announced, true) +
    dline("接口开放", m.api, false) +
    dline("权重开源", m.weights, false) +
    dline("下线", m.retired, false) +
    "</div>" +
    '<p class="label">收录信息</p>' +
    "<p>数据核对日期：" +
    VOLUME.cut +
    "</p>" +
    "</div>" +
    '<div class="dmain">' +
    '<p class="prose">' +
    m.desc +
    "</p>" +
    '<div class="fieldset">' +
    '<div class="frow"><span class="fk">厂商</span><span class="fv">' +
    m.vendor +
    "</span></div>" +
    '<div class="frow"><span class="fk">类型</span><span class="fv">' +
    m.type +
    "</span></div>" +
    '<div class="frow"><span class="fk">上下文</span><span class="fv">' +
    m.ctx +
    "</span></div>" +
    '<div class="frow"><span class="fk">参数规模</span><span class="fv">' +
    m.params +
    "</span></div>" +
    '<div class="frow"><span class="fk">权重</span><span class="fv">' +
    (m.open ? "开放（" + m.license + "）" : "闭源") +
    "</span></div>" +
    '<div class="frow"><span class="fk">价格</span><span class="fv">' +
    m.price +
    "</span></div>" +
    '<div class="frow"><span class="fk">状态</span><span class="fv">' +
    m.status +
    "</span></div>" +
    "</div>" +
    srcHTML(m) +
    "</div>" +
    "</div>" +
    footerHTML() +
    "</section>"
  );
}

/* ===================== 来源 ===================== */
function srcHTML(m: Model): string {
  const t = m.sourceTier || "D";
  // A 档徽章已写明「官方来源」，不再重复说明；其余档位保留提示
  const note =
    t === "B"
      ? "媒体 / 第三方整理，非厂商公告"
      : t === "C"
        ? "第三方托管平台上架记录，非厂商公告"
        : t === "D"
          ? "尚未找到可引用来源，字段待核实"
          : "";
  const label = '<span class="src-tier t-' + t + '">' + TIER_LABEL[t] + "</span>";
  const link = m.url
    ? '<a href="' + m.url + '" target="_blank" rel="noopener">' + esc(m.src) + "</a>"
    : esc(m.src);
  const noteHTML = note
    ? '<br><span class="src-note">' + note + "。</span>"
    : "";
  return '<p class="srcbox">' + label + "来源：" + link + noteHTML + "</p>";
}

/* ===================== 页脚 ===================== */
export function footerHTML(): string {
  return (
    "<footer>" +
    '<div class="fvol">' + SITE.host + "</div>" +
    '<div class="flinks"><a href="/about/">关于与反馈</a></div>' +
    "</footer>"
  );
}
