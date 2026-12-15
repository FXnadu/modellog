"""把系统里的思源宋体/思源黑体字形导出成 SVG path（OFL 字体，可用于 logo）。
用法: python glyphs.py "模型年鉴" 700 NotoSerifSC-VF.ttf 100
输出: 每个字的 d、advance、总宽（单位: em 归一化后再乘字号）
"""
import sys, json
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

FONTS = {
    "serif": r"C:/Windows/Fonts/NotoSerifSC-VF.ttf",
    "sans": r"C:/Windows/Fonts/NotoSansSC-VF.ttf",
}


def load(kind, wght):
    f = TTFont(FONTS[kind])
    if "fvar" in f:
        f = instancer.instantiateVariableFont(f, {"wght": wght})
    return f


def text_paths(text, kind="serif", wght=700, size=100, tracking=0.0):
    f = load(kind, wght)
    upm = f["head"].unitsPerEm
    cmap = f.getBestCmap()
    gs = f.getGlyphSet()
    hmtx = f["hmtx"]
    s = size / upm
    x = 0.0
    out = []
    for ch in text:
        gname = cmap.get(ord(ch))
        if gname is None:
            raise SystemExit("缺字: " + ch)
        pen = SVGPathPen(gs, ntos=lambda v: ("%.2f" % v).rstrip("0").rstrip("."))
        # 字体 y 轴向上，翻转成 SVG 的向下
        tpen = TransformPen(pen, (s, 0, 0, -s, x, 0))
        gs[gname].draw(tpen)
        adv = hmtx[gname][0] * s
        out.append({"ch": ch, "d": pen.getCommands(), "x": round(x, 2), "adv": round(adv, 2)})
        x += adv + tracking * size
    return {"size": size, "width": round(x - tracking * size, 2), "glyphs": out}


if __name__ == "__main__":
    text = sys.argv[1]
    wght = int(sys.argv[2]) if len(sys.argv) > 2 else 700
    kind = sys.argv[3] if len(sys.argv) > 3 else "serif"
    size = float(sys.argv[4]) if len(sys.argv) > 4 else 100
    tracking = float(sys.argv[5]) if len(sys.argv) > 5 else 0.0
    print(json.dumps(text_paths(text, kind, wght, size, tracking), ensure_ascii=False))
