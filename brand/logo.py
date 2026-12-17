"""ModelLog 标志最终交付物（字标版）。
定稿 = W1：思源宋体 Bold「ModelLog」（Model 墨 / Log 海蓝）+ 字下时间轴（末端琥珀节点＝最新收录）。
标签页图标 = 同一套字形的紧凑版「M + 琥珀句点」。
用法: python logo.py   → 生成全部 SVG / HTML，再用无头 Chrome 截图出 PNG
"""
import os
import wm
from wm import fmt, Mark, w1, w1_mono, w1_ruler, compact, paths, layout, axis, CN_ITEMS, CN_BB, CN_W

INK, MUTED, SEA, AMBER, PAPER = wm.INK, wm.MUTED, wm.SEA, wm.AMBER, wm.PAPER
DARK_TXT, DARK_SEA, DARK_AMBER, DARK_BG = "#fff8e7", "#8fb6c4", "#f2c46a", "#0c1118"
FAV_BLUE = "#46808f"  # 标签页图标用：比品牌蓝亮一档，深色标签页上也看得清

os.chdir(os.path.dirname(os.path.abspath(__file__)))


def write(name, content):
    open(name, "w", encoding="utf-8").write(content)
    print("written", name, len(content), "bytes")


# ---------------------------------------------------------------- 字标
light = w1(INK, SEA, AMBER)
dark = w1(DARK_TXT, DARK_SEA, DARK_AMBER)
mono = w1_mono("currentColor")
ruler = w1_ruler(INK, SEA, AMBER)

write("modellog-wordmark.svg", light.file(comment="主字标：Model 墨 / Log 海蓝 + 字下时间轴，末端琥珀节点＝最新收录"))
write("modellog-wordmark-dark.svg", dark.file(comment="深色底版本"))
write("modellog-wordmark-mono.svg", mono.file(comment="单色版：跟随 currentColor，末端节点放大表示「最新」"))
write("modellog-wordmark-ruler.svg", ruler.file(comment="扩展版：时间轴带年代刻度，用于 ≥64px 的大尺寸"))


# ---------------------------------------------------------------- 字标 + 中文名组合
def lockup(c1, c2, ac, cn_color, line_color):
    m = Mark()
    # 顶栏专用字标：与主字标 w1 同字形，但时间轴弱化（贴近字、细线、小节点），
    # 避免英文因"字 + 完整时间轴"整体偏大，导致与中文视觉重量不等。
    t, bb, _ = layout([
        dict(text="Model", color=c1, tracking=-0.014),
        dict(text="Log", color=c2, tracking=-0.014, gap=0.004),
    ])
    m.add(t, bb)
    x0, y0, x1, y1 = bb
    ay = y1 + 10.0
    nodes = [(0.0, 4.2, False), (0.33, 4.2, False), (0.66, 4.2, False), (1.0, 5.6, True)]
    m.add(axis(x0, x1, ay, c2, ac, lw=2.4, nodes=nodes), (x0, ay - 5.6, x1, ay + 5.6))
    # 中文名：字高与拉丁大写一致，中线对齐到 cap 中心，两者视觉上齐平、大小统一
    CAP = 74.05  # 拉丁大写高（user unit）
    cn_h = CAP
    cy = -CAP / 2
    k = cn_h / (CN_BB[3] - CN_BB[1])
    gap = 26.0
    lx = x1 + gap
    # 分隔线取拉丁大写高度：顶齐 cap line，底齐 baseline
    ly, lh = -CAP, CAP
    m.add(f'<rect x="{fmt(lx)}" y="{fmt(ly)}" width="2.4" height="{fmt(lh)}" fill="{line_color}"/>',
          (lx, ly, lx + 2.4, ly + lh))
    tx = lx + 2.4 + gap
    ty = cy - (CN_BB[1] + CN_BB[3]) / 2 * k
    m.add(f'<g transform="translate({fmt(tx)} {fmt(ty)}) scale({fmt(k)})" fill="{cn_color}">{paths(CN_ITEMS, cn_color)}</g>',
          (tx, cy - cn_h / 2, tx + CN_W * k, cy + cn_h / 2))
    return m


lk = lockup(INK, SEA, AMBER, INK, "rgba(43,38,34,.2)")
lk_d = lockup(DARK_TXT, DARK_SEA, DARK_AMBER, DARK_TXT, "rgba(255,248,231,.22)")
write("modellog-lockup.svg", lk.file(label="ModelLog · 模型年鉴", comment="横版组合：字标 + 模型年鉴"))
write("modellog-lockup-dark.svg", lk_d.file(label="ModelLog · 模型年鉴", comment="横版组合（深色底）"))

# ---------------------------------------------------------------- 标签页图标
fav = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="ModelLog">\n'
    "  <title>ModelLog</title>\n"
    "  <!-- 标签页图标：字标的紧凑版，M + 琥珀句点（最新收录） -->\n"
    f"  {compact(FAV_BLUE, AMBER, letters='M', wght=900, mode='dot')}\n"
    "</svg>\n"
)
write("favicon.svg", fav)

# ---------------------------------------------------------------- 应用图标（180，纸底满铺）
icon = f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="UTF-8"/><title>icon</title>
<style>*{{box-sizing:border-box;margin:0;padding:0}}html,body{{width:180px;height:180px;overflow:hidden;background:{PAPER}}}
svg{{display:block;width:180px;height:180px}}</style></head><body>
<svg viewBox="0 0 64 64" aria-hidden="true">{compact(SEA, AMBER, letters="M", wght=900, mode="dot", pad=11)}</svg>
</body></html>"""
write("icon.html", icon)

# ---------------------------------------------------------------- OG 卡片
og = f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="UTF-8"/><title>ModelLog</title>
<style>
*{{box-sizing:border-box;margin:0;padding:0}}
html,body{{width:1200px;height:630px;overflow:hidden}}
body{{background:{PAPER};color:#4d463e;font-family:"Inter",-apple-system,"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif;padding:78px 86px 0;position:relative}}
.top{{display:flex;align-items:center;gap:30px}}
.nm{{font-size:30px;font-weight:700;color:{INK};letter-spacing:.12em;margin-top:2px}}
.desc{{text-wrap:balance;margin-top:58px;font-size:36px;line-height:1.7;color:#4d463e;max-width:1030px}}
.desc b{{color:{INK};font-weight:600}}
.axis{{position:absolute;left:86px;right:86px;bottom:72px;height:40px}}
.axis .ln{{position:absolute;left:0;right:0;top:11px;height:2px;background:rgba(43,38,34,.16)}}
.axis i{{position:absolute;top:5px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:{PAPER};border:2.5px solid #7a7166}}
.axis i.on{{background:{SEA};border-color:{SEA}}}
.axis i.new{{background:{AMBER};border-color:{AMBER}}}
.axis span{{position:absolute;top:26px;font-size:16px;color:#7a7166;font-variant-numeric:tabular-nums}}
</style></head><body>
<div class="top">
  {light.svg(132)}
  <div class="nm">模型年鉴</div>
</div>
<p class="desc">2022 年底以来公开宣布过的<b>人工智能模型档案</b>，按发布时间排成一条时间轴，每条都标注来源。</p>
<div class="axis"><div class="ln"></div>
  <i style="left:0%"></i><i style="left:16%"></i><i style="left:33%"></i><i style="left:49%"></i>
  <i class="on" style="left:66%"></i><i class="on" style="left:83%"></i><i class="new" style="left:100%"></i>
  <span style="left:0">2022</span><span style="right:0">2026</span>
</div>
</body></html>"""
write("og.html", og)

# ---------------------------------------------------------------- 总览板
def chip(name, color):
    return (f'<div class="chip"><span class="sw" style="background:{color}"></span>'
            f'<b>{name}</b><i>{color}</i></div>')


tab_fav = (
    f'<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 64 64">'
    f'{compact(FAV_BLUE, AMBER, letters="M", wght=900, mode="dot")}</svg>'
)

board = f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="UTF-8"/><title>ModelLog 标志总览</title>
<style>
*{{box-sizing:border-box;margin:0;padding:0}}
body{{background:#e9e5dc;font-family:"Inter","PingFang SC","Microsoft YaHei",sans-serif;color:{INK};padding:28px 30px 36px}}
h1{{font-size:20px}}
.lead{{font-size:13px;color:{MUTED};margin:6px 0 20px}}
.grid{{display:grid;grid-template-columns:1fr 1fr;gap:16px}}
.card{{background:{PAPER};border-radius:10px;padding:22px 26px 20px;box-shadow:0 1px 2px rgba(0,0,0,.08)}}
.card.dark{{background:{DARK_BG};color:{DARK_TXT}}}
.tag{{font-size:12px;color:{MUTED};letter-spacing:.03em;margin-bottom:10px}}
.card.dark .tag{{color:#98a1ad}}
.big{{display:flex;align-items:center;min-height:120px}}
svg{{display:block}}
.row{{display:flex;align-items:flex-end;gap:28px;margin:14px 0 2px;flex-wrap:wrap}}
.st{{display:inline-flex;flex-direction:column;gap:6px;align-items:flex-start}}
.st i{{font-style:normal;font-size:10px;opacity:.55}}
.full{{grid-column:1 / -1}}
.vars{{display:grid;grid-template-columns:1fr 1fr;gap:16px}}
.var{{border:1px solid rgba(43,38,34,.12);border-radius:8px;padding:18px 20px}}
.var .t{{font-size:12px;color:{MUTED};margin-bottom:12px}}
.hdr{{display:flex;align-items:center;justify-content:space-between;margin-top:14px;padding:12px 18px;border-radius:8px;border:1px solid rgba(43,38,34,.14);background:#fffdf7}}
.hdr .b{{display:inline-flex;align-items:center;gap:12px}}
.nav{{font-size:13px;color:{MUTED}}}
.tabs{{display:flex;gap:6px;margin-top:6px}}
.tab{{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:8px 8px 0 0;background:#fff;font-size:12px;color:#3c4043;box-shadow:0 1px 2px rgba(0,0,0,.12)}}
.tabbar{{background:#dee1e6;padding:8px 10px 0;border-radius:10px;margin-top:4px}}
.chips{{display:flex;gap:18px;flex-wrap:wrap;margin-top:6px}}
.chip{{display:flex;align-items:center;gap:8px;font-size:12px}}
.chip .sw{{width:26px;height:26px;border-radius:6px;border:1px solid rgba(43,38,34,.14)}}
.chip i{{font-style:normal;color:{MUTED}}}
.note{{font-size:12px;color:{MUTED};line-height:1.7;margin-top:12px}}
code{{font-family:ui-monospace,Consolas,monospace;font-size:11px;background:rgba(43,38,34,.06);padding:1px 5px;border-radius:4px}}
</style></head><body>
<h1>ModelLog 标志总览（字标版）</h1>
<p class="lead">名字即标志：思源宋体 Bold「ModelLog」+ 字下时间轴，末端琥珀节点＝最新收录</p>
<div class="grid">
  <div class="card"><div class="tag">主字标 · 浅色底</div><div class="big">{light.svg(104)}</div></div>
  <div class="card dark"><div class="tag">主字标 · 深色底</div><div class="big">{dark.svg(104)}</div></div>

  <div class="card full">
    <div class="tag">尺寸阶梯（36 / 26 / 19 / 14 px 高）</div>
    <div class="row">{"".join(f'<span class="st">{light.svg(h)}<i>{h}px</i></span>' for h in (36, 26, 19, 14))}</div>
    <div class="tag" style="margin-top:22px">顶栏实景（字标 26px + 模型年鉴）</div>
    <div class="hdr"><span class="b">{light.svg(26)}<span style="width:1px;height:20px;background:rgba(43,38,34,.2)"></span>{wm.cn_svg(16, MUTED)}</span><span class="nav">首页　公司　分析</span></div>
    <div class="tag" style="margin-top:22px">浏览器标签页实景（16px 图标）</div>
    <div class="tabbar"><div class="tabs"><span class="tab">{tab_fav}ModelLog — 模型年鉴</span></div></div>
  </div>

  <div class="card full">
    <div class="tag">变体</div>
    <div class="vars">
      <div class="var"><div class="t">扩展版：时间轴带年代刻度（≥64px 用）</div>{ruler.svg(78)}</div>
      <div class="var"><div class="t">单色版：跟随 currentColor，末端节点放大</div><span style="color:{INK}">{mono.svg(78)}</span></div>
      <div class="var"><div class="t">横版组合：字标 + 模型年鉴</div>{lk.svg(64)}</div>
      <div class="var" style="background:{DARK_BG};border-color:rgba(255,248,231,.14)"><div class="t" style="color:#98a1ad">横版组合（深色底）</div>{lk_d.svg(64)}</div>
    </div>
    <div class="tag" style="margin-top:22px">配色</div>
    <div class="chips">
      {chip("墨", INK)}{chip("海蓝", SEA)}{chip("琥珀", AMBER)}{chip("暖沙纸", PAPER)}{chip("图标蓝", FAV_BLUE)}
    </div>
    <p class="note">标签页图标用比品牌蓝亮一档的 <code>#46808f</code>，否则在深色标签页上偏暗；正文与字标仍用品牌蓝 <code>#3a6f80</code>。</p>
  </div>
</div>
</body></html>"""
write("final.html", board)
print("done")
