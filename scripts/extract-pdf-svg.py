"""Извлича векторните илюстрации от PDF страници като нормализирани SVG файлове."""
import sys, os, json
import pymupdf

pdf, outdir = sys.argv[1], sys.argv[2]
os.makedirs(outdir, exist_ok=True)
doc = pymupdf.open(pdf)


def col(c):
    if c is None:
        return "none"
    return "#%02x%02x%02x" % tuple(round(v * 255) for v in c[:3])


def path_d(items):
    d = []
    cur = None
    for it in items:
        op = it[0]
        if op == "l":
            p1, p2 = it[1], it[2]
            if cur is None or abs(cur.x - p1.x) > .01 or abs(cur.y - p1.y) > .01:
                d.append(f"M{p1.x:.2f} {p1.y:.2f}")
            d.append(f"L{p2.x:.2f} {p2.y:.2f}")
            cur = p2
        elif op == "c":
            p1, c1, c2, p2 = it[1:5]
            if cur is None or abs(cur.x - p1.x) > .01 or abs(cur.y - p1.y) > .01:
                d.append(f"M{p1.x:.2f} {p1.y:.2f}")
            d.append(f"C{c1.x:.2f} {c1.y:.2f} {c2.x:.2f} {c2.y:.2f} {p2.x:.2f} {p2.y:.2f}")
            cur = p2
        elif op == "re":
            r = it[1]
            d.append(f"M{r.x0:.2f} {r.y0:.2f}H{r.x1:.2f}V{r.y1:.2f}H{r.x0:.2f}Z")
            cur = None
        elif op == "qu":
            q = it[1]
            d.append(f"M{q.ul.x:.2f} {q.ul.y:.2f}L{q.ur.x:.2f} {q.ur.y:.2f}L{q.lr.x:.2f} {q.lr.y:.2f}L{q.ll.x:.2f} {q.ll.y:.2f}Z")
            cur = None
    return "".join(d)


def to_svg(draws, rect, pad=4):
    x0, y0 = rect.x0 - pad, rect.y0 - pad
    w, h = rect.width + 2 * pad, rect.height + 2 * pad
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.1f} {y0:.1f} {w:.1f} {h:.1f}" fill="none">']
    for dr in draws:
        d = path_d(dr["items"])
        if dr.get("closePath"):
            d += "Z"
        a = [f'd="{d}"']
        t = dr["type"]
        if "f" in t and dr.get("fill") is not None:
            a.append(f'fill="{col(dr["fill"])}"')
            if dr.get("fill_opacity", 1) not in (None, 1):
                a.append(f'fill-opacity="{dr["fill_opacity"]:.2f}"')
            if dr.get("even_odd"):
                a.append('fill-rule="evenodd"')
        if "s" in t and dr.get("color") is not None:
            a.append(f'stroke="{col(dr["color"])}" stroke-width="{dr.get("width") or 1:.2f}"')
            if dr.get("stroke_opacity", 1) not in (None, 1):
                a.append(f'stroke-opacity="{dr["stroke_opacity"]:.2f}"')
            dash = dr.get("dashes")
            if dash and dash.strip() not in ("[] 0", "[] 0.0"):
                arr = dash.split("]")[0].strip("[ ").replace(" ", ",")
                if arr:
                    a.append(f'stroke-dasharray="{arr}"')
            if dr.get("lineCap"):
                lc = dr["lineCap"][0] if isinstance(dr["lineCap"], (list, tuple)) else dr["lineCap"]
                a.append('stroke-linecap="%s"' % {0: "butt", 1: "round", 2: "square"}.get(lc, "butt"))
        out.append(f'<path {" ".join(a)}/>')
    out.append("</svg>")
    return "\n".join(out)


manifest = []
pages = [int(p) for p in sys.argv[3].split(",")]
for pno in pages:
    page = doc[pno - 1]
    W = page.rect.width
    draws = page.get_drawings()
    keep = []
    for dr in draws:
        r = dr["rect"]
        # фонове, разделителни линии и много широки ленти — пропускаме
        if pno >= 6 and r.width > W * 0.6:
            continue
        if pno >= 6 and r.width < 22 and r.height < 22:
            continue
        if r.width < 0.5 and r.height < 0.5:
            continue
        if r.width * r.height < 4 and (r.width < 2 or r.height < 2) and max(r.width, r.height) < 40:
            continue
        keep.append(dr)
    # клъстеризиране по припокриване (с отстъп)
    groups = []
    for dr in keep:
        r = pymupdf.Rect(dr["rect"])
        rr = pymupdf.Rect(r.x0 - 18, r.y0 - 18, r.x1 + 18, r.y1 + 18)
        hit = [g for g in groups if g["rect"].intersects(rr)]
        if hit:
            g0 = hit[0]
            for g in hit[1:]:
                g0["items"] += g["items"]
                g0["rect"] |= g["rect"]
                groups.remove(g)
            g0["items"].append(dr)
            g0["rect"] |= r
        else:
            groups.append({"rect": r, "items": [dr]})
    # повторно сливане докато е стабилно
    changed = True
    while changed:
        changed = False
        for i, a in enumerate(groups):
            for b in groups[i + 1:]:
                ra = pymupdf.Rect(a["rect"].x0 - 18, a["rect"].y0 - 18, a["rect"].x1 + 18, a["rect"].y1 + 18)
                if ra.intersects(b["rect"]):
                    a["items"] += b["items"]
                    a["rect"] |= b["rect"]
                    groups.remove(b)
                    changed = True
                    break
            if changed:
                break
    k = 0
    for g in groups:
        r = g["rect"]
        if r.width < 60 or r.height < 60 or len(g["items"]) < 2:
            continue
        k += 1
        g["items"].sort(key=lambda d: d.get("seqno", 0))
        name = f"p{pno:02d}-{k}"
        with open(os.path.join(outdir, name + ".svg"), "w") as f:
            f.write(to_svg(g["items"], r))
        manifest.append({"name": name, "page": pno, "x": round(r.x0), "y": round(r.y0), "w": round(r.width), "h": round(r.height), "n": len(g["items"])})

print(json.dumps(manifest, ensure_ascii=False, indent=0))

# Регион за логото (стр. 6, горе)
if len(sys.argv) > 4:
    x0, y0, x1, y1 = map(float, sys.argv[4].split(","))
    page = doc[5]
    R = pymupdf.Rect(x0, y0, x1, y1)
    sel = [d for d in page.get_drawings() if R.contains(pymupdf.Rect(d["rect"]))]
    rr = pymupdf.Rect(sel[0]["rect"])
    for d in sel: rr |= d["rect"]
    open(os.path.join(outdir, "logo.svg"), "w").write(to_svg(sel, rr, 1))
    print("logo", len(sel), rr)
