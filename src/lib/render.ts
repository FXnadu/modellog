/* 模型年鉴的渲染逻辑：全部是纯函数，返回 HTML 字符串。
   在 Astro 构建时（Node）执行，产物是静态 HTML，运行时零请求。
   数据源：src/data/models.json */
import data from "../data/models.json";
import { SITE } from "../config";

export interface Model {
  no: string;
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
  MODELS.filter((m) => m.vendor === v).sort(
    (a, b) => b.announced.localeCompare(a.announced) || a.no.localeCompare(b.no)
  );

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

/* 类型图标：内联 SVG，随文字颜色走 */
const TYPE_ICON: Record<string, string> = {
  文本: '<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  多模态:
    '<rect x="3" y="4" width="11" height="11" rx="2"/><circle cx="7" cy="8" r="1.5"/><path d="m4 13 3-3 3 3"/><path d="M16 7h5M16 11h5M16 15h5"/>',
  智能体: '<rect x="5" y="7" width="14" height="12" rx="3"/><path d="M12 3v4M9 13h.01M15 13h.01M9.5 16.5h5"/>',
  图像: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m4 17 5-5 4 4 3-3 4 4"/>',
  视频: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
  音频: '<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10v4"/>',
};

function typeIcon(t: string): string {
  return '<svg class="ti" viewBox="0 0 24 24" aria-hidden="true">' + (TYPE_ICON[t] || TYPE_ICON["文本"]) + "</svg>";
}

const TIER_LABEL: Record<string, string> = { A: "官方来源", B: "媒体整理", C: "平台收录", D: "来源待补" };

function badges(m: Model): string {
  const map: Record<string, string> = { 正式版: "b-ga", 预览版: "b-pv" };
  let h = '<span class="badge b-type">' + typeIcon(m.type) + m.type + "</span>";
  h += '<span class="badge ' + (map[m.status] || "b-type") + '">' + m.status + "</span>";
  if (m.open) h += '<span class="badge b-open">开源</span>';
  if (isNew(m.announced)) h += '<span class="badge b-new">新收录</span>';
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
  if (m.verified) h += '<span class="badge b-tier t-A" title="已对照官方来源逐条核实">已核实</span>';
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

/* 分类标签：并入顶栏，与品牌、导航同处一行 */
export function renderModelTabs(): string {
  return (
    '<div class="model-tabs" role="tablist" aria-label="模型分类">' +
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
    "</div>"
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
        .sort((a, b) => b.announced.localeCompare(a.announced) || a.no.localeCompare(b.no));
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
    '<div class="legend">' +
    '<span class="lg-ga"><i></i>正式版：已经完全开放</span>' +
    '<span class="lg-pv"><i></i>预览版：已能用，但还在试用</span>' +
    '<span class="lg-new"><i></i>最近 7 天新收录</span>' +
    "</div>" +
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

/* ===================== 分析页：从多个角度看本卷 ===================== */
const countBy = (list: Model[], fn: (m: Model) => string): Record<string, number> => {
  const o: Record<string, number> = {};
  list.forEach((m) => {
    const k = fn(m);
    o[k] = (o[k] || 0) + 1;
  });
  return o;
};
const mlink = (m: Model) => '<a href="' + modelUrl(m.slug) + '">' + mmark(m) + esc(m.name) + "</a>";

/* 上下文长度：'128K' / '1M token' / '2M 字' / '1024K' → token 数；未公布返回 null */
function ctxTokens(s: string): number | null {
  const m = String(s || "").match(/(\d+(?:\.\d+)?)\s*([KM])/i);
  if (!m) return null;
  return parseFloat(m[1]) * (m[2].toUpperCase() === "M" ? 1e6 : 1e3);
}
/* 参数规模：取字符串里最大的一个数，'2.4T（71B 激活）' → 2.4e12；没有数字（未公布）返回 null */
function paramsMax(s: string): number | null {
  const t = String(s || "");
  let best: number | null = null;
  let m: RegExpExecArray | null;
  const re = /(\d+(?:\.\d+)?)\s*([BT])/g;
  while ((m = re.exec(t))) {
    const v = parseFloat(m[1]) * (m[2].toUpperCase() === "T" ? 1e12 : 1e9);
    if (best === null || v > best) best = v;
  }
  return best;
}
const fmtParams = (v: number) =>
  v >= 1e12 ? parseFloat((v / 1e12).toFixed(2)) + "T" : parseFloat((v / 1e9).toFixed(1)) + "B";

/* 价格形态：把五花八门的价格写法归成几类，只看结构，不比单价 */
function priceForm(s: string): string {
  const t = String(s || "").trim();
  if (!t || t === "—" || t.indexOf("未公布") > -1) return "未公布";
  if (t.indexOf("免费") === 0) return "免费";
  if (t === "低价接口" || t === "极低价接口") return "低价接口";
  if (t.indexOf("订阅") > -1 || t.indexOf("套餐") > -1) return "订阅制";
  if (/^[$¥]/.test(t) || t.indexOf("每百万") > -1 || t.indexOf("千 tokens") > -1) return "明确标价";
  if (
    t.indexOf("按量") > -1 ||
    t.indexOf("按张") > -1 ||
    t.indexOf("按秒") > -1 ||
    t.indexOf("按时长") > -1 ||
    t.indexOf("按生成") > -1
  )
    return "按量计费";
  if (t.indexOf("自部署") > -1) return "可自部署";
  return "其他";
}

/* 许可证归并：去掉括号里的补充说明，Llama 各版本合并成一项 */
function licBase(s: string): string {
  const t = String(s || "").split("（")[0].trim();
  if (/^Llama/.test(t)) return "Llama 社区许可";
  return t || "未注明";
}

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
  const unverified = MODELS.filter((m) => !m.verified).sort((a, b) => b.announced.localeCompare(a.announced));
  const byDate = MODELS.slice().sort((a, b) => a.announced.localeCompare(b.announced) || a.no.localeCompare(b.no));
  const earliest = byDate[0];
  const latest = byDate[byDate.length - 1];

  /* ---------- I 时间节奏 ---------- */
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

  /* ---------- II 厂商格局 ---------- */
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

  /* ---------- III 类型结构 ---------- */
  const typeCount = countBy(MODELS, (m) => m.type);
  const types = Object.keys(typeCount).sort((a, b) => typeCount[b] - typeCount[a]);

  /* ---------- IV 开放与许可 ---------- */
  const licCount = countBy(opens, (m) => licBase(m.license));
  const licTop = Object.keys(licCount).sort((a, b) => licCount[b] - licCount[a])[0];
  /* 开放权重模型里公布了参数规模的那些，按参数量从大到小排列，用于开源参数排行 */
  const openWithParams = opens
    .map((m) => ({ m: m, v: paramsMax(m.params) }))
    .filter((x): x is { m: Model; v: number } => x.v !== null)
    .sort((a, b) => b.v - a.v || a.m.name.localeCompare(b.m.name));
  const openParamTop = openWithParams.slice(0, 10);

  /* ---------- V 规格与价格 ---------- */
  const CTX_BUCKETS: Array<[string, number, number]> = [
    ["≤ 32K", 0, 32e3],
    ["33K – 128K", 32e3, 128e3],
    ["129K – 256K", 128e3, 256e3],
    ["257K – 512K", 256e3, 512e3],
    ["513K – 1M", 512e3, 1e6],
    ["> 1M", 1e6, Infinity],
  ];
  const ctxCount: Record<string, number> = {};
  CTX_BUCKETS.forEach((b) => {
    ctxCount[b[0]] = 0;
  });
  ctxCount["未公布"] = 0;
  MODELS.forEach((m) => {
    const t = ctxTokens(m.ctx);
    const b = t === null ? null : CTX_BUCKETS.filter((x) => t > x[1] && t <= x[2])[0];
    ctxCount[b ? b[0] : "未公布"]++;
  });
  const ctxKnown = total - ctxCount["未公布"];
  const ctx1M = ctxCount["513K – 1M"] + ctxCount["> 1M"];
  const withParams = MODELS.map((m) => ({ m: m, v: paramsMax(m.params) }))
    .filter((x): x is { m: Model; v: number } => x.v !== null)
    .sort((a, b) => b.v - a.v);
  const priceCount = countBy(MODELS, (m) => priceForm(m.price));

  /* ---------- VI 来源与核实 ---------- */
  const tierCount: Record<string, number> = {
    官方来源: MODELS.filter((m) => m.sourceTier === "A").length,
    媒体整理: MODELS.filter((m) => m.sourceTier === "B").length,
    平台收录: MODELS.filter((m) => m.sourceTier === "C").length,
    来源待补: MODELS.filter((m) => m.sourceTier === "D").length,
  };
  const verifyCount: Record<string, number> = { 已核对: verified, 未核对: total - verified };

  /* ---------- VII 本卷之最 ---------- */
  const ctxBest = MODELS.map((m) => ({ m: m, v: ctxTokens(m.ctx) }))
    .filter((x): x is { m: Model; v: number } => x.v !== null)
    .sort((a, b) => b.v - a.v)[0];
  const paramBest = withParams[0];
  const facts: Array<[string, string, string, string | null] | null> = [
    ["最早收录", earliest.name, earliest.announced + " · " + earliest.vendor, modelUrl(earliest.slug)],
    ["最新收录", latest.name, latest.announced + " · " + latest.vendor, modelUrl(latest.slug)],
    ctxBest ? ["上下文最长", ctxBest.m.name, ctxBest.m.ctx, modelUrl(ctxBest.m.slug)] : null,
    paramBest ? ["参数规模最大", paramBest.m.name, paramBest.m.params, modelUrl(paramBest.m.slug)] : null,
    ["发布最密集的月份", monthLabel(peakMonth), monthCount[peakMonth] + " 条", null],
    ["收录最多的厂商", vRows[0].v, vRows[0].n + " 个模型", vendorUrl(vRows[0].v)],
  ];
  const factsHTML = facts
    .filter((f): f is [string, string, string, string | null] => f !== null)
    .map(
      (f) =>
        '<div class="an-fact"><i>' +
        f[0] +
        "</i><b>" +
        (f[3] ? '<a href="' + f[3] + '">' + esc(f[1]) + "</a>" : esc(f[1])) +
        "</b><span>" +
        esc(f[2]) +
        "</span></div>"
    )
    .join("");

  /* ---------- 表格 ---------- */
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

  const typeMatrix =
    '<div class="an-scroll"><table class="an-table"><thead><tr>' +
    "<th>类型</th><th>国产</th><th>海外</th><th>合计</th></tr></thead><tbody>" +
    types
      .map((t) => {
        const rows = MODELS.filter((m) => m.type === t);
        const a = rows.filter((m) => m.region === "国产").length;
        return (
          "<tr><td>" +
          t +
          '</td><td class="num" data-label="国产">' +
          a +
          '</td><td class="num" data-label="海外">' +
          (rows.length - a) +
          '</td><td class="num" data-label="合计">' +
          rows.length +
          "</td></tr>"
        );
      })
      .join("") +
    "</tbody></table></div>";

  const paramTop =
    '<ol class="an-rank">' +
    withParams
      .slice(0, 5)
      .map(
        (x) =>
          "<li><b>" +
          fmtParams(x.v) +
          "</b>" +
          '<a href="' +
          modelUrl(x.m.slug) +
          '">' +
          mmark(x.m) +
          esc(x.m.name) +
          "</a>" +
          "<span>" +
          esc(x.m.vendor) +
          " · " +
          esc(x.m.params) +
          "</span></li>"
      )
      .join("") +
    "</ol>";

  const unvHTML = unverified.length
    ? '<div class="an-chips">' +
      unverified
        .map(
          (m) =>
            '<a class="vchip" href="' +
            modelUrl(m.slug) +
            '">' +
            mmark(m) +
            esc(m.name) +
            '<span class="vchip-sub">' +
            esc(m.vendor) +
            "</span></a>"
        )
        .join("") +
      "</div>"
    : '<p class="an-note">全部记录都已逐条核对。</p>';

  return (
    '<section class="wrap cover an">' +
    '<h1 class="page-title">数据分析</h1>' +
    '<p class="page-sub">同一批模型，换 8 个角度切开看：什么时候发得最密、谁在发、发的是什么、开放到什么程度、规格和价格落在哪一档、数据靠不靠谱。下面所有数字都由这 ' +
    total +
    " 条记录现场算出来，数据截止 " +
    VOLUME.cut +
    "。</p>" +
    '<div class="stat-row">' +
    stat(total, "个模型") +
    stat(VENDORS.length, "家公司") +
    stat(months.length, "个月") +
    stat(opens.length, "个开放权重") +
    stat(cn + " / " + (total - cn), "国产 / 海外") +
    stat(pct(verified) + "%", "已逐条核对") +
    "</div>" +
    /* I */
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
    /* II */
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
    /* III */
    '<div class="an-sec">' +
    '<div class="sec-h"><span class="num">3</span><h2>发的是什么类型</h2><span class="ln"></span></div>' +
    '<p class="an-note">最大的一类是<b>' +
    types[0] +
    "</b>（" +
    typeCount[types[0]] +
    " 条，" +
    pct(typeCount[types[0]]) +
    "%），其次是" +
    types[1] +
    "（" +
    typeCount[types[1]] +
    " 条）。国产与海外在类型上的侧重并不相同，右表是交叉分布。</p>" +
    '<div class="an-cols">' +
    '<div class="an-card"><h3>按类型</h3>' +
    barsHTML(typeCount, total) +
    "</div>" +
    '<div class="an-card"><h3>类型 × 地区</h3>' +
    typeMatrix +
    "</div>" +
    "</div>" +
    "</div>" +
    /* IV */
    '<div class="an-sec">' +
    '<div class="sec-h"><span class="num">4</span><h2>有多少是开源的</h2><span class="ln"></span></div>' +
    '<p class="an-note">开放权重 <b>' +
    opens.length +
    "</b> 条，占全部 <b>" +
    pct(opens.length) +
    "%</b>；其余为闭源或未开放权重。开放模型里 <b>" +
    licTop +
    "</b> 最多（" +
    licCount[licTop] +
    " 条）。</p>" +
    '<div class="an-cols">' +
    '<div class="an-card"><h3>按权重</h3>' +
    barsHTML({ 开放权重: opens.length, 闭源: total - opens.length }, total, ["开放权重"]) +
    "</div>" +
    '<div class="an-card"><h3>开源模型用的许可证</h3>' +
    barsHTML(licCount, opens.length) +
    "</div>" +
    "</div>" +
    (openWithParams.length
      ? '<div class="an-card" style="margin-top:16px"><h3>开放权重模型参数排行</h3>' +
        '<p class="an-note">' +
        opens.length +
        " 个开放权重模型里，有 <b>" +
        openWithParams.length +
        "</b> 个公布了参数规模，下面按参数量从大到小取前十。</p>" +
        '<ol class="an-rank">' +
        openParamTop
          .map(
            (x) =>
              "<li><b>" +
              fmtParams(x.v) +
              "</b>" +
              '<a href="' +
              modelUrl(x.m.slug) +
              '">' +
              mmark(x.m) +
              esc(x.m.name) +
              "</a>" +
              "<span>" +
              esc(x.m.vendor) +
              " · " +
              esc(x.m.license) +
              "</span></li>"
          )
          .join("") +
        "</ol></div>"
      : "") +
    "</div>" +
    /* V */
    '<div class="an-sec">' +
    '<div class="sec-h"><span class="num">5</span><h2>规格和价格</h2><span class="ln"></span></div>' +
    '<p class="an-note">上下文已公布的有 <b>' +
    ctxKnown +
    "</b> 条，其中 1M 及以上 <b>" +
    ctx1M +
    "</b> 条；参数规模只有 <b>" +
    withParams.length +
    "</b> 条公布，其余一律记「未公布」，不做推测。价格一栏口径太杂，这里只按计费形态归类，不比单价。</p>" +
    '<div class="an-cols">' +
    '<div class="an-card"><h3>上下文长度</h3>' +
    barsHTML(ctxCount, total, { keep: true }) +
    "</div>" +
    '<div class="an-card"><h3>价格形态</h3>' +
    barsHTML(priceCount, total) +
    "</div>" +
    "</div>" +
    '<div class="an-card" style="margin-top:16px"><h3>参数规模最大的 5 个</h3>' +
    paramTop +
    "</div>" +
    "</div>" +
    /* VI */
    '<div class="an-sec">' +
    '<div class="sec-h"><span class="num">6</span><h2>数据靠不靠谱</h2><span class="ln"></span></div>' +
    '<p class="an-note">全部 <b>' +
    total +
    "</b> 条都来自官方来源；其中 <b>" +
    verified +
    "</b> 条已对照官方来源逐条核对，<b>" +
    (total - verified) +
    "</b> 条还没核对，字段可能不准，引用前请自己再查一遍。</p>" +
    '<div class="an-cols">' +
    '<div class="an-card"><h3>来源等级</h3>' +
    barsHTML(tierCount, total, { accent: ["官方来源"], dropZero: true }) +
    '<h3 style="margin-top:18px">核对进度</h3>' +
    barsHTML(verifyCount, total, ["已核对"]) +
    "</div>" +
    '<div class="an-card"><h3>还没核对的记录</h3>' +
    unvHTML +
    "</div>" +
    "</div>" +
    "</div>" +
    /* VII */
    '<div class="an-sec">' +
    '<div class="sec-h"><span class="num">7</span><h2>几个第一名</h2><span class="ln"></span></div>' +
    '<div class="an-facts">' +
    factsHTML +
    "</div>" +
    "</div>" +
    /* VIII */
    '<div class="rules">' +
    '<div class="sec-h"><span class="num">8</span><h2>收录规则</h2><span class="ln"></span></div>' +
    "<ol>" +
    "<li><b>收什么</b>：官方正式宣布过、已经能用（正式版或能调用的预览版）的通用模型。开源和闭源一视同仁。</li>" +
    "<li><b>不收什么</b>：只是预告还没发布的、纯研究演示的、靠传闻或泄露来的。这里是档案，只收已经发布、能查证的。</li>" +
    "<li><b>日期怎么算</b>：排序只看官方宣布的那一天。接口开放、权重开源、下线这些日子另外单独记，不混在一起。</li>" +
    "<li><b>查不到怎么办</b>：一律写「未公布」，不猜、不用第三方估算补。宁可空着，也不要写错。</li>" +
    "<li><b>编号规则</b>：按发布时间从早到晚编号（三位数），编号固定不变，方便引用。</li>" +
    "<li><b>来源分级</b>：每条都标了来源等级——官方来源 / 媒体整理 / 平台收录 / 来源待补。「已核对」表示已对照官方原文逐条检查过；没核对的字段可能不准，引用前请自己再查一遍。</li>" +
    "<li><b>图标说明</b>：公司名前的 Logo 表示公司，模型名前的 Logo 表示模型或产品线，两者分开（例如阿里公司用阿里云标识，千问模型用千问标识）。优先直接引用厂商官网的品牌图形，其余取自公开图标服务，商标归各公司所有；断网时改用本地备份。类型小图标是本页面自己画的。</li>" +
    "</ol>" +
    "</div>" +
    footerHTML() +
    "</section>"
  );
}

function chronicleHTML(list: Model[]): string {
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
            '<div class="chead"><span class="no">编号 ' +
            m.no +
            "</span><h3>" +
            mmark(m) +
            m.name +
            "</h3>" +
            badges(m) +
            "</div>" +
            '<div class="cmeta">' +
            vlink(m.vendor) +
            '<span class="dot"></span><span class="vendor">' +
            m.region +
            "</span></div>" +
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
export function renderVendor(slug: string): string {
  const v = vendorBySlug(slug);
  if (!v) return "";
  const list = modelsOfVendor(v);
  const newest = list[0].announced;
  const oldest = list[list.length - 1].announced;
  const region = list[0].region || "";
  const opens = list.filter((m) => m.open).length;

  // 顶部厂商切换条：当前厂商高亮，其余直接跳到各自的编年页
  const chips = VENDORS.slice()
    .sort((a, b) => a.localeCompare(b))
    .map(
      (x) =>
        '<a class="vchip' +
        (x === v ? " on" : "") +
        '" href="' +
        vendorUrl(x) +
        '">' +
        vmark(x) +
        "<span>" +
        x +
        "</span></a>"
    )
    .join("");

  return (
    '<section class="wrap vpage">' +
    '<a class="back" href="/"><span>←</span><span>返回时间轴</span></a>' +
    '<div class="vpage-head">' +
    '<div class="vpage-logo">' +
    vmark(v) +
    "</div>" +
    '<div class="vpage-meta">' +
    '<div class="dno">公司编年</div>' +
    "<h1>" +
    v +
    "</h1>" +
    "<p>收录 <b>" +
    list.length +
    "</b> 个模型" +
    (region ? " · " + region : "") +
    " · " +
    oldest +
    " 至 " +
    newest +
    " · 开放权重 " +
    opens +
    " 个</p>" +
    "</div>" +
    "</div>" +
    '<div class="vchip-row">' +
    chips +
    "</div>" +
    '<div class="vpage-list">' +
    chronicleHTML(list) +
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

  const citation =
    "模型年鉴，编号 " +
    m.no +
    "「" +
    m.name +
    "」，" +
    SITE.name +
    "，" +
    VOLUME.cut +
    "。" +
    SITE.url +
    "/models/" +
    m.slug +
    "/";

  return (
    '<section class="wrap detail">' +
    '<a class="back" href="/"><span>←</span><span>返回时间轴</span></a>' +
    '<div class="dhead">' +
    '<div class="dno">编号 ' +
    m.no +
    "</div>" +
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
    '<div class="cite">' +
    '<div class="ch"><span>引用格式</span><button type="button" id="copyBtn">复制</button></div>' +
    '<p id="citeText">' +
    citation +
    "</p>" +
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
  const note =
    t === "A"
      ? "厂商官方一手来源"
      : t === "B"
        ? "媒体 / 第三方整理，非厂商公告"
        : t === "C"
          ? "第三方托管平台上架记录，非厂商公告"
          : "尚未找到可引用来源，字段待核实";
  const label = '<span class="src-tier t-' + t + '">' + TIER_LABEL[t] + "</span>";
  const link = m.url
    ? '<a href="' + m.url + '" target="_blank" rel="noopener">' + esc(m.src) + "</a>"
    : esc(m.src);
  return '<p class="srcbox">' + label + "来源：" + link + '<br><span class="src-note">' + note + "。</span></p>";
}

/* ===================== 页脚 ===================== */
export function footerHTML(): string {
  return (
    "<footer>" +
    '<div class="fnote">' +
    "这是一份公开资料整理，数据截止 " +
    VOLUME.cut +
    "。每条都标了来源等级，还没逐条核对的仅供参考。<br>" +
    "查不到的字段一律写「未公布」，不猜；引用前请自己再核对一遍来源。" +
    "</div>" +
    '<div class="fvol">' +
    SITE.host +
    " · 数据截止 " +
    VOLUME.cut +
    "</div>" +
    "</footer>"
  );
}
