#!/usr/bin/env node
/**
 * ModelLog MCP server（本地 stdio，零依赖）
 *
 * 让支持 MCP 的客户端直接查这份模型年鉴数据做分析：页面只保留大众最关心的几项，
 * 更细的角度（未核对清单、参数/上下文排行、价格形态、许可证分布……）都从这里查。
 *
 * 数据源：src/data/models.json（可用环境变量 MODELLOG_DATA 指定别的路径）
 * 站点：默认取 models.json 里的 meta.host（可用环境变量 MODELLOG_SITE 覆盖）
 *
 * 客户端配置（把路径换成本仓库的绝对路径）：
 * {
 *   "mcpServers": {
 *     "modellog": {
 *       "command": "node",
 *       "args": ["/path/to/modellog/mcp/server.mjs"]
 *     }
 *   }
 * }
 *
 * 协议：JSON-RPC 2.0 over stdio，一行一条消息。stdout 只写协议消息，日志一律走 stderr。
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = process.env.MODELLOG_DATA || path.join(HERE, "..", "src", "data", "models.json");

const raw = JSON.parse(readFileSync(DATA_PATH, "utf8"));
const META = raw.meta || {};
const MODELS = Array.isArray(raw.models) ? raw.models : [];
const SITE = (process.env.MODELLOG_SITE || "https://" + (META.host || "www.modellog.cn")).replace(/\/+$/, "");

const log = (...a) => process.stderr.write("[modellog-mcp] " + a.join(" ") + "\n");

/* ===================== 口径工具（与 src/lib/render.ts 保持一致） ===================== */

/* 上下文长度：'128K' / '1M token' / '2M 字' / '1024K' → token 数；未公布返回 null */
function ctxTokens(s) {
  const m = String(s || "").match(/(\d+(?:\.\d+)?)\s*([KM])/i);
  if (!m) return null;
  return parseFloat(m[1]) * (m[2].toUpperCase() === "M" ? 1e6 : 1e3);
}

/* 参数规模：取字符串里最大的一个数，'2.4T（71B 激活）' → 2.4e12；没有数字（未公布）返回 null */
function paramsMax(s) {
  const t = String(s || "");
  let best = null;
  let m;
  const re = /(\d+(?:\.\d+)?)\s*([BT])/g;
  while ((m = re.exec(t))) {
    const v = parseFloat(m[1]) * (m[2].toUpperCase() === "T" ? 1e12 : 1e9);
    if (best === null || v > best) best = v;
  }
  return best;
}

const fmtParams = (v) =>
  v >= 1e12 ? parseFloat((v / 1e12).toFixed(2)) + "T" : parseFloat((v / 1e9).toFixed(1)) + "B";
const fmtCtx = (v) => (v >= 1e6 ? parseFloat((v / 1e6).toFixed(2)) + "M" : parseFloat((v / 1e3).toFixed(0)) + "K");

/* 价格形态：把五花八门的价格写法归成几类，只看结构，不比单价 */
function priceForm(s) {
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
function licBase(s) {
  const t = String(s || "").split("（")[0].trim();
  if (/^Llama/.test(t)) return "Llama 社区许可";
  return t || "未注明";
}

const CTX_BUCKETS = [
  ["≤ 32K", 0, 32e3],
  ["33K – 128K", 32e3, 128e3],
  ["129K – 256K", 128e3, 256e3],
  ["257K – 512K", 256e3, 512e3],
  ["513K – 1M", 512e3, 1e6],
  ["> 1M", 1e6, Infinity],
];
function ctxBucket(s) {
  const t = ctxTokens(s);
  if (t === null) return "未公布";
  const b = CTX_BUCKETS.filter((x) => t > x[1] && t <= x[2])[0];
  return b ? b[0] : "未公布";
}

const TIER_LABEL = { A: "官方来源", B: "媒体整理", C: "平台收录", D: "来源待补" };

const GROUP_BY = {
  vendor: (m) => m.vendor,
  type: (m) => m.type,
  region: (m) => m.region || "未标注",
  status: (m) => m.status || "未标注",
  year: (m) => m.announced.slice(0, 4),
  month: (m) => m.announced.slice(0, 7),
  open: (m) => (m.open ? "开放权重" : "闭源"),
  verified: (m) => (m.verified ? "已核对" : "未核对"),
  source_tier: (m) => TIER_LABEL[m.sourceTier || "D"],
  license: (m) => licBase(m.license),
  price_form: (m) => priceForm(m.price),
  ctx_bucket: (m) => ctxBucket(m.ctx),
};

/* ===================== 通用 ===================== */

class ArgError extends Error {}
class RpcError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const pct = (n, total) => (total ? Math.round((n / total) * 1000) / 10 : 0);
const modelUrl = (slug) => SITE + "/models/" + slug + "/";
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const FILTER_KEYS = ["vendor", "type", "region", "open", "verified", "source_tier", "date_from", "date_to", "keyword"];

/* 形状对还不算合法日期：2026-13-45 这种要挡掉，否则会静默返回空结果 */
function validDate(s) {
  if (!DATE_RE.test(s)) return false;
  const [y, mo, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

function intArg(args, key, def, min, max) {
  const v = args[key];
  if (v === undefined || v === null) return def;
  if (!Number.isInteger(v) || v < min || v > max) throw new ArgError(key + " 必须是 " + min + "–" + max + " 的整数");
  return v;
}

/* 筛选：各条件之间是「与」关系；vendor / type / region 精确匹配（不区分大小写） */
function filterModels(f) {
  if (!f) return MODELS;
  if (typeof f !== "object" || Array.isArray(f)) throw new ArgError("filters 必须是对象");
  const unknown = Object.keys(f).filter((k) => FILTER_KEYS.indexOf(k) < 0);
  if (unknown.length) throw new ArgError("filters 里有不认识的字段：" + unknown.join("、") + "（可用：" + FILTER_KEYS.join(" / ") + "）");
  const vendor = f.vendor ? String(f.vendor).toLowerCase() : "";
  const type = f.type ? String(f.type).toLowerCase() : "";
  const region = f.region ? String(f.region).toLowerCase() : "";
  const kw = f.keyword ? String(f.keyword).toLowerCase() : "";
  if (f.date_from && !validDate(f.date_from)) throw new ArgError("date_from 不是合法日期（应为 YYYY-MM-DD）：" + f.date_from);
  if (f.date_to && !validDate(f.date_to)) throw new ArgError("date_to 不是合法日期（应为 YYYY-MM-DD）：" + f.date_to);
  if (f.source_tier && !TIER_LABEL[f.source_tier]) throw new ArgError("source_tier 必须是 A / B / C / D");

  return MODELS.filter((m) => {
    if (vendor && String(m.vendor).toLowerCase() !== vendor) return false;
    if (type && String(m.type).toLowerCase() !== type) return false;
    if (region && String(m.region || "").toLowerCase() !== region) return false;
    if (typeof f.open === "boolean" && m.open !== f.open) return false;
    if (typeof f.verified === "boolean" && m.verified !== f.verified) return false;
    if (f.source_tier && (m.sourceTier || "D") !== f.source_tier) return false;
    if (f.date_from && m.announced < f.date_from) return false;
    if (f.date_to && m.announced > f.date_to) return false;
    if (kw) {
      const hay = (m.name + " " + m.vendor + " " + m.desc).toLowerCase();
      if (hay.indexOf(kw) < 0) return false;
    }
    return true;
  });
}

function slim(m) {
  return {
    slug: m.slug,
    name: m.name,
    vendor: m.vendor,
    type: m.type,
    region: m.region,
    status: m.status,
    announced: m.announced,
    open: m.open,
    license: m.license,
    ctx: m.ctx,
    params: m.params,
    price: m.price,
    verified: m.verified,
    source_tier: m.sourceTier || "D",
    url: modelUrl(m.slug),
  };
}

/* ===================== 工具实现 ===================== */

function toolOverview() {
  const byDate = MODELS.slice().sort((a, b) => a.announced.localeCompare(b.announced));
  const first = byDate[0];
  const last = byDate[byDate.length - 1];
  const count = (fn) => MODELS.filter(fn).length;
  const uniq = (fn) => Array.from(new Set(MODELS.map(fn))).sort();
  const open = count((m) => m.open);
  const verified = count((m) => m.verified);
  const cn = count((m) => m.region === "国产");

  return {
    meta: {
      title: META.title,
      volume: META.volume,
      version: META.version,
      cutoff: META.cutoff,
      range: META.range,
      count: MODELS.length,
    },
    site: SITE,
    total_models: MODELS.length,
    vendors: uniq((m) => m.vendor).length,
    months_covered: uniq((m) => m.announced.slice(0, 7)).length,
    date_range: {
      first: first ? { name: first.name, vendor: first.vendor, announced: first.announced, url: modelUrl(first.slug) } : null,
      last: last ? { name: last.name, vendor: last.vendor, announced: last.announced, url: modelUrl(last.slug) } : null,
    },
    open_weights: { count: open, pct: pct(open, MODELS.length) },
    region: { 国产: cn, 海外: MODELS.length - cn },
    verified: { count: verified, pct: pct(verified, MODELS.length) },
    source_tiers: {
      A: count((m) => (m.sourceTier || "D") === "A"),
      B: count((m) => (m.sourceTier || "D") === "B"),
      C: count((m) => (m.sourceTier || "D") === "C"),
      D: count((m) => (m.sourceTier || "D") === "D"),
    },
    facets: {
      vendors: uniq((m) => m.vendor),
      types: uniq((m) => m.type),
      regions: uniq((m) => m.region || "未标注"),
      statuses: uniq((m) => m.status || "未标注"),
    },
    field_notes: META.field_notes || {},
    source_policy: META.source_policy || "",
    tier_policy: META.tierPolicy || "",
  };
}

function toolAggregate(args) {
  const groupBy = args.group_by;
  const fn = GROUP_BY[groupBy];
  if (!fn) throw new ArgError("group_by 必须是 " + Object.keys(GROUP_BY).join(" / "));

  const list = filterModels(args.filters);
  const counts = new Map();
  list.forEach((m) => {
    const k = fn(m);
    counts.set(k, (counts.get(k) || 0) + 1);
  });

  let groups = Array.from(counts, ([key, count]) => ({ key, count, pct: pct(count, list.length) }));
  const order = args.order || (groupBy === "ctx_bucket" ? "bucket" : "desc");
  if (order === "desc") groups.sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
  else if (order === "asc") groups.sort((a, b) => a.count - b.count || a.key.localeCompare(b.key));
  else if (order === "key") groups.sort((a, b) => a.key.localeCompare(b.key));
  else if (order === "bucket") {
    const rank = (k) => {
      const i = CTX_BUCKETS.findIndex((b) => b[0] === k);
      return i < 0 ? CTX_BUCKETS.length : i;
    };
    groups.sort((a, b) => rank(a.key) - rank(b.key));
  } else throw new ArgError("order 必须是 desc / asc / key" + (groupBy === "ctx_bucket" ? " / bucket" : ""));

  const limit = intArg(args, "limit", groups.length, 1, 1000);

  return {
    group_by: groupBy,
    matched: list.length,
    total_models: MODELS.length,
    groups: groups.slice(0, limit),
  };
}

function toolSearchModels(args) {
  const list = filterModels(args.filters);
  const sort = args.sort || "announced_desc";
  const sorted = list.slice();
  if (sort === "announced_desc") sorted.sort((a, b) => b.announced.localeCompare(a.announced) || a.slug.localeCompare(b.slug));
  else if (sort === "announced_asc") sorted.sort((a, b) => a.announced.localeCompare(b.announced) || a.slug.localeCompare(b.slug));
  else if (sort === "name_asc") sorted.sort((a, b) => a.name.localeCompare(b.name) || a.slug.localeCompare(b.slug));
  else throw new ArgError("sort 必须是 announced_desc / announced_asc / name_asc");

  const limit = intArg(args, "limit", 20, 1, 200);
  const offset = intArg(args, "offset", 0, 0, MODELS.length);

  return {
    matched: list.length,
    offset,
    limit,
    has_more: offset + limit < list.length,
    models: sorted.slice(offset, offset + limit).map(slim),
  };
}

function toolGetModel(args) {
  const slug = args.slug ? String(args.slug) : "";
  const name = args.name ? String(args.name).toLowerCase() : "";
  if (!slug && !name) throw new ArgError("需要 slug 或 name 之一");

  let m = slug ? MODELS.find((x) => x.slug === slug) : null;
  if (!m && name) {
    m = MODELS.find((x) => x.name.toLowerCase() === name) || MODELS.find((x) => x.name.toLowerCase().indexOf(name) > -1);
  }
  if (!m) throw new ArgError("没找到这条记录：" + (slug || args.name));

  return Object.assign({}, m, {
    source_tier_label: TIER_LABEL[m.sourceTier || "D"],
    page_url: modelUrl(m.slug),
  });
}

function toolRankModels(args) {
  const by = args.by || "params";
  if (by !== "params" && by !== "ctx") throw new ArgError("by 必须是 params 或 ctx");
  const list = filterModels(args.filters);
  const parse = by === "params" ? paramsMax : ctxTokens;
  const field = by === "params" ? "params" : "ctx";

  const rows = list
    .map((m) => ({ m, v: parse(m[field]) }))
    .filter((x) => x.v !== null)
    .sort((a, b) => b.v - a.v || a.m.name.localeCompare(b.m.name));
  const limit = intArg(args, "limit", 10, 1, 100);

  return {
    by,
    matched: list.length,
    with_value: rows.length,
    unpublished: list.length - rows.length,
    note: "只统计公布了该字段的记录；「未公布」不参与排名，也不做推测。",
    items: rows.slice(0, limit).map((x, i) => ({
      rank: i + 1,
      name: x.m.name,
      slug: x.m.slug,
      vendor: x.m.vendor,
      type: x.m.type,
      announced: x.m.announced,
      value: x.v,
      value_text: by === "params" ? fmtParams(x.v) : fmtCtx(x.v),
      raw: x.m[field],
      open: x.m.open,
      url: modelUrl(x.m.slug),
    })),
  };
}

function toolListVendors(args) {
  const list = filterModels(args.filters);
  const groups = new Map();
  list.forEach((m) => {
    if (!groups.has(m.vendor)) groups.set(m.vendor, []);
    groups.get(m.vendor).push(m);
  });

  const rows = Array.from(groups, ([vendor, items]) => {
    const sorted = items.slice().sort((a, b) => a.announced.localeCompare(b.announced));
    return {
      vendor,
      count: items.length,
      first: sorted[0].announced,
      last: sorted[sorted.length - 1].announced,
      open_count: items.filter((m) => m.open).length,
      region: sorted[0].region || "",
    };
  }).sort((a, b) => b.count - a.count || a.vendor.localeCompare(b.vendor));

  return { matched: list.length, vendors: rows };
}

/* ===================== 工具清单 ===================== */

const FILTERS_SCHEMA = {
  type: "object",
  description: "可选筛选条件，各条件之间是「与」关系；不填就是全部记录",
  properties: {
    vendor: { type: "string", description: "厂商名，精确匹配（不区分大小写）。可用 get_overview 的 facets.vendors 查准确写法" },
    type: { type: "string", description: "模型类型，精确匹配，如 文本 / 多模态 / 图像 / 视频 / 语音 / 智能体" },
    region: { type: "string", description: "国产 或 海外" },
    open: { type: "boolean", description: "是否开放权重" },
    verified: { type: "boolean", description: "是否已对照官方来源逐条核对" },
    source_tier: { type: "string", enum: ["A", "B", "C", "D"], description: "来源等级：A=官方来源 B=媒体整理 C=平台收录 D=来源待补" },
    date_from: { type: "string", description: "宣布日期起（含），YYYY-MM-DD" },
    date_to: { type: "string", description: "宣布日期止（含），YYYY-MM-DD" },
    keyword: { type: "string", description: "在模型名、厂商、简介里做不区分大小写的包含匹配" },
  },
  additionalProperties: false,
};

const TOOLS = [
  {
    name: "get_overview",
    description:
      "这份模型年鉴的整体情况：收录总量、厂商数、覆盖月份、时间范围、开放权重占比、国产/海外、已核对比例、来源等级分布，以及可用的筛选取值（facets）和字段口径说明。分析前先调它。",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    impl: toolOverview,
  },
  {
    name: "aggregate",
    description:
      "按某个维度分组统计条数与占比。可用维度：vendor / type / region / status / year / month / open / verified / source_tier / license / price_form / ctx_bucket。可叠加 filters 先筛子集。",
    inputSchema: {
      type: "object",
      properties: {
        group_by: { type: "string", enum: Object.keys(GROUP_BY), description: "分组维度" },
        filters: FILTERS_SCHEMA,
        order: {
          type: "string",
          enum: ["desc", "asc", "key", "bucket"],
          description: "排序：desc=条数从多到少（默认），asc=从少到多，key=按名称，bucket=上下文分桶的自然顺序（仅 ctx_bucket）",
        },
        limit: { type: "integer", minimum: 1, maximum: 1000, description: "只返回前 N 组，默认全部" },
      },
      required: ["group_by"],
      additionalProperties: false,
    },
    impl: toolAggregate,
  },
  {
    name: "search_models",
    description: "按条件筛出模型列表（返回精简字段）。适合回答「哪些模型……」「列出 2026 年发布的国产开源模型」这类问题。",
    inputSchema: {
      type: "object",
      properties: {
        filters: FILTERS_SCHEMA,
        sort: { type: "string", enum: ["announced_desc", "announced_asc", "name_asc"], description: "默认 announced_desc（最新在前）" },
        limit: { type: "integer", minimum: 1, maximum: 200, description: "默认 20" },
        offset: { type: "integer", minimum: 0, description: "分页偏移，默认 0" },
      },
      additionalProperties: false,
    },
    impl: toolSearchModels,
  },
  {
    name: "get_model",
    description: "取单条模型的完整记录（含简介、来源链接、接口/权重/下线日期等）。用 slug 精确取，或用 name 精确/包含匹配。",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "模型的稳定标识，如 chatgpt-gpt-3-5" },
        name: { type: "string", description: "模型名，先精确匹配，找不到再按包含匹配" },
      },
      additionalProperties: false,
    },
    impl: toolGetModel,
  },
  {
    name: "rank_models",
    description: "按参数规模（params）或上下文长度（ctx）从大到小排名。只统计公布了该字段的记录，「未公布」不参与排名。",
    inputSchema: {
      type: "object",
      properties: {
        by: { type: "string", enum: ["params", "ctx"], description: "默认 params" },
        filters: FILTERS_SCHEMA,
        limit: { type: "integer", minimum: 1, maximum: 100, description: "默认 10" },
      },
      additionalProperties: false,
    },
    impl: toolRankModels,
  },
  {
    name: "list_vendors",
    description: "厂商维度汇总：每家收录多少条、首发与最近日期、开放权重数、地区。可叠加 filters（例如只看开源模型时各家的分布）。",
    inputSchema: {
      type: "object",
      properties: { filters: FILTERS_SCHEMA },
      additionalProperties: false,
    },
    impl: toolListVendors,
  },
];

const TOOL_IMPL = {};
TOOLS.forEach((t) => {
  TOOL_IMPL[t.name] = t.impl;
});

/* ===================== JSON-RPC ===================== */

const SUPPORTED_PROTOCOLS = ["2025-06-18", "2025-03-26", "2024-11-05"];

function dispatch(method, params) {
  switch (method) {
    case "initialize":
      return {
        protocolVersion: SUPPORTED_PROTOCOLS.indexOf(params.protocolVersion) > -1 ? params.protocolVersion : SUPPORTED_PROTOCOLS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "modellog", version: META.version || "0.1.0" },
      };
    case "ping":
      return {};
    case "tools/list":
      return {
        tools: TOOLS.map((t) => ({
          name: t.name,
          description: t.description,
          inputSchema: t.inputSchema,
        })),
      };
    case "tools/call": {
      const name = params.name;
      const impl = TOOL_IMPL[name];
      if (!impl) throw new RpcError(-32602, "未知工具：" + name);
      try {
        const out = impl(params.arguments || {});
        return { content: [{ type: "text", text: JSON.stringify(out, null, 2) }] };
      } catch (e) {
        if (e instanceof ArgError) return { content: [{ type: "text", text: "参数错误：" + e.message }], isError: true };
        throw e;
      }
    }
    case "resources/list":
      return { resources: [] };
    case "prompts/list":
      return { prompts: [] };
    default:
      throw new RpcError(-32601, "未实现的方法：" + method);
  }
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

function handleLine(line) {
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
    return;
  }
  const id = msg.id;
  const method = msg.method;
  if (typeof method !== "string") return;
  /* 通知（没有 id）不需要回复 */
  if (id === undefined || id === null) return;

  try {
    send({ jsonrpc: "2.0", id, result: dispatch(method, msg.params || {}) });
  } catch (e) {
    if (e instanceof RpcError) send({ jsonrpc: "2.0", id, error: { code: e.code, message: e.message } });
    else {
      log("内部错误：", e && e.stack ? e.stack : String(e));
      send({ jsonrpc: "2.0", id, error: { code: -32603, message: e && e.message ? e.message : String(e) } });
    }
  }
}

let buf = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buf += chunk;
  let i;
  while ((i = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, i).trim();
    buf = buf.slice(i + 1);
    if (line) handleLine(line);
  }
});
process.stdin.on("end", () => process.exit(0));

log("已加载 " + MODELS.length + " 条记录，数据文件 " + DATA_PATH);
