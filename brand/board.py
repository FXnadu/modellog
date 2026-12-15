"""生成最终总览板 final.html。用法: python board.py
"""
import make as M
import build as B
from build import fmt

MARK = M.mark()
MARK_LINES = M.mark(lines=True)
MARK_MONO = M.mark_mono("#2b2622")

sizes = "".join(
    f'<figure><svg width="{s}" height="{s}" viewBox="0 0 64 64">{MARK}</svg>{s}</figure>'
    for s in (128, 64, 48, 32, 24, 20, 16)
)
sizes_lines = "".join(
    f'<figure><svg width="{s}" height="{s}" viewBox="0 0 64 64">{MARK_LINES}</svg>{s}</figure>'
    for s in (128, 64, 48, 32)
)

html = f"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>ModelLog Logo · 最终稿</title>
<style>
  :root {{
    --paper:#f7f4ed; --card:#fffdf7; --ink:#2b2622; --text:#4d463e; --muted:#7a7166;
    --line:rgba(43,38,34,.13); --brand:#3a6f80; --brand-ink:#2c5a69; --amber:#e9a93e;
    --d-bg:#0c1118; --d-card:#141c26; --d-ink:#fff8e7; --d-text:#d6cfc1; --d-muted:#98a1ad;
    --d-line:rgba(255,248,231,.15); --d-brand:#8fb6c4;
  }}
  *{{box-sizing:border-box;margin:0;padding:0}}
  body{{background:var(--paper);color:var(--text);font-family:"Inter",-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif;font-size:14px;line-height:1.75;padding:38px 42px 64px}}
  h1{{font-size:22px;color:var(--ink);font-weight:700}}
  .lead{{color:var(--muted);margin-top:2px;max-width:920px}}
  h2{{font-size:14px;color:var(--ink);font-weight:700;margin:32px 0 12px}}
  .panel{{border:1px solid var(--line);border-radius:14px;background:var(--card);padding:22px}}
  .panel.paper{{background:var(--paper)}}
  .panel.dark{{background:var(--d-bg);border-color:var(--d-line)}}
  .tag{{font-size:12px;color:var(--muted);margin-bottom:16px}}
  .dark .tag{{color:var(--d-muted)}}
  .grid2{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}}
  .grid4{{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}}
  .row{{display:flex;align-items:center;gap:26px;flex-wrap:wrap}}
  .sizes{{display:flex;align-items:flex-end;gap:20px;margin-top:22px;flex-wrap:wrap}}
  .sizes figure{{text-align:center;font-size:11px;color:var(--muted)}}
  .dark .sizes figure{{color:var(--d-muted)}}
  .sizes svg{{display:block;margin:0 auto 6px}}
  .lockimg{{display:block;height:64px}}
  .var{{border:1px solid var(--line);border-radius:12px;padding:18px;text-align:center;background:var(--card)}}
  .var.paper{{background:var(--paper)}}
  .var.dark{{background:var(--d-bg);border-color:var(--d-line)}}
  .var p{{font-size:12px;color:var(--muted);margin-top:12px}}
  .var.dark p{{color:var(--d-muted)}}
  .hd{{display:flex;align-items:center;gap:10px;height:60px;padding:0 18px;border:1px solid var(--line);border-radius:12px;background:var(--paper)}}
  .dark .hd{{background:var(--d-bg);border-color:var(--d-line)}}
  .hd .nm{{font-size:17px;font-weight:700;color:var(--ink)}}
  .hd .en{{font-size:12px;color:var(--muted)}}
  .dark .hd .nm{{color:var(--d-ink)}} .dark .hd .en{{color:var(--d-muted)}}
  .hd .sp{{flex:1}}
  .hd .nv{{font-size:13px;color:var(--text);padding:6px 12px;border-radius:8px}}
  .hd .nv.on{{background:var(--brand);color:#fff;font-weight:600}}
  .dark .hd .nv{{color:var(--d-text)}} .dark .hd .nv.on{{background:var(--d-brand);color:var(--d-bg)}}
  .ft{{display:flex;align-items:flex-start;gap:10px;font-size:13px;color:var(--muted);line-height:1.9}}
  .sw{{display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}}
  .sw div{{font-size:11.5px;color:var(--muted)}}
  .sw i{{display:block;width:46px;height:28px;border-radius:6px;border:1px solid var(--line);margin-bottom:5px}}
  .note{{font-size:13px;color:var(--muted);margin-top:12px;max-width:920px}}
  code{{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;background:rgba(43,38,34,.06);padding:1px 5px;border-radius:4px}}
  table{{border-collapse:collapse;width:100%;font-size:13px}}
  td,th{{text-align:left;padding:7px 10px;border-bottom:1px solid var(--line);vertical-align:top}}
  th{{color:var(--muted);font-weight:500;font-size:12px}}
</style>
</head>
<body>
<h1>ModelLog · 模型年鉴 — Logo 最终稿</h1>
<p class="lead">图形 = 一本摊开的年鉴（供长期查阅）+ 一条贯穿的时间轴（记录模型发布日期）+ 末端琥珀节点（最新收录）。与「模型年鉴」这个名字对得上，也像互联网时光机那样是个档案机构的徽标。</p>

<h2>主标</h2>
<div class="grid2">
  <div class="panel paper">
    <div class="tag">浅色 · 纸底</div>
    <div class="row">
      <svg width="150" height="150" viewBox="0 0 64 64">{MARK}</svg>
      <img class="lockimg" src="modellog-lockup.svg" alt="模型年鉴 ModelLog" />
    </div>
    <div class="sizes">{sizes}</div>
  </div>
  <div class="panel dark">
    <div class="tag">深色 · 暮色（同一份图形，不换色）</div>
    <div class="row">
      <svg width="150" height="150" viewBox="0 0 64 64">{MARK}</svg>
      <img class="lockimg" src="modellog-lockup-dark.svg" alt="模型年鉴 ModelLog" />
    </div>
    <div class="sizes">{sizes}</div>
  </div>
</div>

<h2>顶栏实景（26px）</h2>
<div class="grid2">
  <div class="panel">
    <div class="hd">
      <svg width="26" height="26" viewBox="0 0 64 64">{MARK}</svg>
      <span class="nm">模型年鉴</span><span class="en">ModelLog</span>
      <span class="sp"></span>
      <span class="nv on">时间轴</span><span class="nv">公司</span><span class="nv">数据分析</span>
    </div>
  </div>
  <div class="panel dark">
    <div class="hd">
      <svg width="26" height="26" viewBox="0 0 64 64">{MARK}</svg>
      <span class="nm">模型年鉴</span><span class="en">ModelLog</span>
      <span class="sp"></span>
      <span class="nv on">时间轴</span><span class="nv">公司</span><span class="nv">数据分析</span>
    </div>
  </div>
</div>

<h2>变体</h2>
<div class="grid4">
  <div class="var paper">
    <svg width="96" height="96" viewBox="0 0 64 64">{MARK}</svg>
    <p>主标（16px 起可用）<br /><code>modellog-mark.svg</code></p>
  </div>
  <div class="var paper">
    <svg width="96" height="96" viewBox="0 0 64 64">{MARK_LINES}</svg>
    <p>扩展版：加条目线示意「信息」，≥48px 用<br /><code>modellog-mark-lines.svg</code></p>
  </div>
  <div class="var paper">
    <svg width="96" height="96" viewBox="0 0 64 64">{MARK_MONO}</svg>
    <p>单色版：跟随文字色，时间轴挖空<br /><code>modellog-mark-mono.svg</code></p>
  </div>
  <div class="var dark">
    <svg width="96" height="96" viewBox="0 0 64 64">{MARK}</svg>
    <p>深色底：同一份图形</p>
  </div>
</div>
<div class="panel" style="margin-top:14px">
  <div class="tag">扩展版尺寸阶梯（128 / 64 / 48 / 32）——32px 以下条目线会糊，所以小尺寸用主标</div>
  <div class="sizes" style="margin-top:0">{sizes_lines}</div>
</div>

<h2>页脚实景（单色 18px）+ 配色</h2>
<div class="grid2">
  <div class="panel">
    <div class="ft">
      <svg width="18" height="18" viewBox="0 0 64 64" style="color:#7a7166;margin-top:4px;flex:0 0 auto">{M.mark_mono("#7a7166")}</svg>
      <div>这是一份公开资料整理，数据截止 2026-12-14。每条都标了来源等级，还没逐条核对的仅供参考。</div>
    </div>
    <div class="sw">
      <div><i style="background:#3a6f80"></i>海蓝 #3a6f80</div>
      <div><i style="background:#2c5a69"></i>封皮 #2c5a69</div>
      <div><i style="background:#fffdf7"></i>纸白 #fffdf7</div>
      <div><i style="background:#f2c46a"></i>琥珀 #f2c46a</div>
      <div><i style="background:#f7f4ed"></i>沙纸 #f7f4ed</div>
      <div><i style="background:#2b2622"></i>墨 #2b2622</div>
    </div>
  </div>
  <div class="panel dark">
    <div class="ft" style="color:#98a1ad">
      <svg width="18" height="18" viewBox="0 0 64 64" style="color:#98a1ad;margin-top:4px;flex:0 0 auto">{M.mark_mono("#98a1ad")}</svg>
      <div>这是一份公开资料整理，数据截止 2026-12-14。每条都标了来源等级，还没逐条核对的仅供参考。</div>
    </div>
    <div class="sw">
      <div style="color:#98a1ad"><i style="background:#0c1118;border-color:rgba(255,248,231,.15)"></i>夜底 #0c1118</div>
      <div style="color:#98a1ad"><i style="background:#8fb6c4;border-color:rgba(255,248,231,.15)"></i>暮色海蓝 #8fb6c4</div>
      <div style="color:#98a1ad"><i style="background:#fff8e7;border-color:rgba(255,248,231,.15)"></i>暖白 #fff8e7</div>
    </div>
  </div>
</div>

<h2>交付文件</h2>
<div class="panel">
  <table>
    <tr><th>文件</th><th>用途</th></tr>
    <tr><td><code>modellog-mark.svg</code></td><td>主标：favicon、顶栏、头像，16px 起可用</td></tr>
    <tr><td><code>modellog-mark-lines.svg</code></td><td>扩展版：加条目线，≥48px 的大尺寸场合（分享图、封面）</td></tr>
    <tr><td><code>modellog-mark-mono.svg</code></td><td>单色版：跟随 <code>currentColor</code>，打印/水印/页脚</td></tr>
    <tr><td><code>modellog-lockup.svg</code> / <code>-dark.svg</code></td><td>横版组合：图形 + 模型年鉴（宋体轮廓）+ MODELLOG</td></tr>
    <tr><td><code>favicon.svg</code></td><td>直接替换 <code>public/favicon.svg</code>（透明底，深浅标签页都清晰）</td></tr>
    <tr><td><code>apple-touch-icon.png</code></td><td>180×180，纸底满铺</td></tr>
    <tr><td><code>og.png</code></td><td>1200×630 社交卡片（站点目前没有 og:image）</td></tr>
  </table>
</div>
</body>
</html>"""
open("final.html", "w", encoding="utf-8").write(html)
print("written final.html")
