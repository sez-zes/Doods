"""Low-poly parts for the Doods character creator, rendered one layer at a time so they stack.  Then: python pack.py OUT_DIR ../web
Run: python parts.py OUT_DIR [size] [samples] [layer or prefix* ...]      (needs: pip install bpy)

Colours are left open: every tintable surface is pure red (A), green (B) or blue (C). The app reads
    shine = min(R,G,B), colour = (R-shine)*A + (G-shine)*B + (B-shine)*C + shine   (in linear light)
so one picture can take any colour. Whites, blacks and highlights are grey and stay as they are."""
import bpy, bmesh, sys, math, random, fnmatch, os
from mathutils import Vector, Matrix, Euler
from math import sin, cos, pi, sqrt, radians as rad
out = sys.argv[1]; size = int(sys.argv[2]) if len(sys.argv) > 2 else 900; samples = int(sys.argv[3]) if len(sys.argv) > 3 else 64
want = sys.argv[4:] or ['*']
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene

def mat(name, c, rough=.42, coat=.35, bevel=.035, emit=0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .18
    if emit: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = emit
    if bevel:
        v = n.new('ShaderNodeBevel'); v.samples = 6; v.inputs['Radius'].default_value = bevel; l.new(v.outputs[0], b.inputs['Normal'])
    return m
A = mat('A', (1, 0, 0)); A2 = mat('A2', (.72, 0, 0)); A3 = mat('A3', (.5, 0, 0), .5, .2, .02); AS = mat('AS', (1, 0, 0), .3, .6, 0); AF = mat('AF', (1, 0, 0), .8, 0, .02)
B = mat('B', (0, 1, 0)); B2 = mat('B2', (0, .7, 0)); BS = mat('BS', (0, 1, 0), .28, .7, 0)
C = mat('C', (0, 0, 1)); CS = mat('CS', (0, 0, 1), .3, .7, 0); GUM = mat('gum', (0, 0, .10), .7, 0, 0, .5)
INK = mat('ink', (.004, .004, .004), .3, .35, 0); INKF = mat('inkf', (.01, .01, .01), .35, .4, .03); LENS = mat('lens', (.006, .006, .006), .12, 1, .03)
WHITE = mat('white', (1, 1, 1), .3, .6, .015); GREY = mat('grey', (.35, .35, .35)); STEEL = mat('steel', (.55, .55, .55), .25, .8, .02)

def link(o): S.collection.objects.link(o); return o
def mesh(name, V, F, m, mw=None, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], F); me.update(); me.materials.append(m)
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    for p in me.polygons: p.use_smooth = smooth
    o = link(bpy.data.objects.new(name, me))
    if mw: o.matrix_world = mw
    return o
def ball(loc, scale, m, sub=2, jitter=0, rot=(0, 0, 0), smooth=False, shape=None):
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=sub, radius=1); me = bpy.data.meshes.new('ball'); b.to_mesh(me); b.free()
    for v in me.vertices:
        c = v.co.copy()
        if shape: c = Vector(shape(c))
        c *= 1 + random.uniform(-jitter, jitter); c = Vector(p*q for p, q in zip(c, scale)); c.rotate(Euler(rot)); v.co = c + Vector(loc)
    me.materials.append(m)
    for p in me.polygons: p.use_smooth = smooth
    return link(bpy.data.objects.new('ball', me))
def tube(pts, radii, m, sides=6, closed=False, smooth=False, flat=1):
    pts = [Vector(p) for p in pts]; n = len(pts); V, F = [], []
    if not hasattr(radii, '__len__'): radii = [radii]*n
    for i, p in enumerate(pts):
        t = (pts[(i+1) % n if closed else min(i+1, n-1)] - pts[(i-1) % n if closed else max(i-1, 0)]).normalized()
        a = Vector((0, -1, 0)); a = (a - t*a.dot(t)); a = a.normalized() if a.length > .05 else Vector((0, 0, 1)); b = t.cross(a)
        V += [p + (a*cos(2*pi*k/sides)*flat + b*sin(2*pi*k/sides))*radii[i] for k in range(sides)]
    for i in range(n if closed else n-1):
        j = (i+1) % n; F += [(i*sides+k, i*sides+(k+1) % sides, j*sides+(k+1) % sides, j*sides+k) for k in range(sides)]
    if not closed: F += [tuple(range(sides))[::-1], tuple(range((n-1)*sides, n*sides))]
    return mesh('tube', V, F, m, None, smooth)
def line(pts, r, m): return [tube(pts, r, m, 12, smooth=True), ball(pts[0], (r,)*3, m, 3, smooth=True), ball(pts[-1], (r,)*3, m, 3, smooth=True)]
def spike(base, tip, w, d, m, bend=(0, 0, 0), steps=((0, .75), (.38, 1), (.75, .5))):
    """A flat, faceted lock: diamond section, widest just below the root."""
    a, b = Vector(base), Vector(tip); t = (b-a).normalized(); side = t.cross(Vector((0, -1, 0))).normalized(); f = side.cross(t); V = []
    for k, r in steps:
        c = a.lerp(b, k) + Vector(bend)*sin(pi*k); V += [c+side*w*r, c+f*d*r, c-side*w*r, c-f*d*r]
    n = len(steps); V.append(b); F = [(3, 2, 1, 0)]
    for i in range(0, 4*(n-1), 4): F += [(i+k, i+(k+1) % 4, i+4+(k+1) % 4, i+4+k) for k in range(4)]
    F += [(4*n-4+k, 4*n-4+(k+1) % 4, 4*n) for k in range(4)]
    return mesh('spike', V, F, m)
def prism(P, y0, y1, m, mw=None):
    n = len(P); return mesh('prism', [(x, y, z) for y in (y0, y1) for x, z in P], [tuple(range(n)), tuple(range(n, 2*n))] + [(i, (i+1) % n, (i+1) % n+n, i+n) for i in range(n)], m, mw)
def box(sx, sy, sz, m, mw=None, cut=.35):
    c = min(sx, sz)*cut; return prism([(sx-c, sz), (sx, sz-c), (sx, -sz+c), (sx-c, -sz), (-sx+c, -sz), (-sx, -sz+c), (-sx, sz-c), (-sx+c, sz)], -sy, sy, m, mw)
def lathe(prof, N, m, mw=None, wob=None, arc=None, m2=None):
    """Spin (radius, height) points round the upright axis. m2 makes a second tone on every other facet."""
    V = []
    for i, (r, z) in enumerate(prof):
        for k in range(N):
            a = 2*pi*(k + (.5 if i % 2 else 0))/N; x, y, zz = r*cos(a), r*sin(a), z
            if wob: x, y, zz = wob(i, k, a, r, z)
            V.append((x, y, zz))
    F, tone = [], []
    for i in range(len(prof)-1):
        for k in range(N):
            j = (k+1) % N; q = (i*N+k, i*N+j, (i+1)*N+j, (i+1)*N+k)
            F += [(q[0], q[1], q[2]), (q[0], q[2], q[3])] if i % 2 == 0 else [(q[0], q[1], q[3]), (q[1], q[2], q[3])]; tone += [(k+i) % 2]*2
    o = mesh('lathe', V, F, m, mw)
    if m2:
        o.data.materials.append(m2)
        for p, t in zip(o.data.polygons, tone): p.material_index = t
    return o
def boolean(o, cutter, op):
    m = o.modifiers.new('b', 'BOOLEAN'); m.object = cutter; m.operation = op; m.solver = 'EXACT'
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
def place(loc, rot=(0, 0, 0)): return Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4()

# ---- heads: every face shares the same top, so hats and hair fit them all
RX, RY, RZ = 1.02, .92, .97
def face_shape(kind, jaw):
    def f(c):
        x, y, z = c
        if kind == 'square':
            n = 3.4; k = (abs(x)**n + abs(y)**n + abs(z)**n)**(-1/n); q = .55 if z > 0 else .9
            x, y, z = (v*(1-q) + v*k*q for v in (x, y, z)); x *= .97 if z > -.2 else .95
        if z < 0:
            t = min(1, -z)
            if kind == 'pointy': x *= 1 - .52*t**1.5; z *= 1 + .16*t
            if kind == 'chubby': x *= 1 + .30*sin(min(1, t*1.15)*pi)**1.0*.9; z *= .97
            z -= (jaw-1)*max(0, (t-.12)/.88)**.8
        return x, y, z
    return f
def head(kind, jaw, m): random.seed(9); return ball((0, 0, 0), (RX, RY, RZ), m, 3 if kind != 'round' else 3, .008, shape=face_shape(kind, jaw))
JAW = {'0': 1, '1': 1.10, '2': 1.30}
def fy(x, z, r=1.0): return -RY*r*sqrt(max(.04, 1-(x/RX)**2-(z/RZ)**2))   # where the front of the head is

L = {}      # layer name -> (what to build, does the head hide what is behind it)
def part(name, hide=False):
    def deco(f): L[name] = (f, hide); return f
    return deco
for kind in ('round', 'square', 'pointy', 'chubby'):
    for j, k in JAW.items(): L[f'face-{kind}-{j}'] = ((lambda kind=kind, k=k: head(kind, k, A)), False)

# ---- ears
@part('ears-person')
def _():
    for s in (-1, 1): ball((s*1.06, .06, -.02), (.20, .13, .27), A, 2, .02, (0, s*.12, s*-.2)); ball((s*1.09, -.04, -.02), (.11, .08, .17), A3, 2, .02, (0, s*.12, s*-.2))
@part('ears-pointy')
def _():
    for s in (-1, 1): spike((s*.90, .05, -.10), (s*1.72, .12, .48), .25, .11, A, (s*.02, 0, -.06)); spike((s*1.0, -.04, -.06), (s*1.56, .02, .37), .13, .06, A3, (s*.02, 0, -.05))
@part('ears-cat', True)
def _():
    for s in (-1, 1): spike((s*.60, .05, .50), (s*.98, .0, 1.52), .40, .20, A, (s*.05, 0, 0), ((0, 1.05), (.5, .72))); spike((s*.64, -.12, .62), (s*.94, -.10, 1.32), .25, .13, B, (s*.05, 0, 0), ((0, 1.05), (.5, .72)))
@part('ears-bear', True)
def _():
    for s in (-1, 1): ball((s*.76, .05, .86), (.36, .18, .36), A, 2, .02); ball((s*.77, -.09, .87), (.22, .11, .22), B, 2, .02)
@part('ears-bunny', True)
def _():
    for s in (-1, 1):
        r = [.20, .27, .29, .26, .16, .03]; tube([(s*(.38+.05*i), .05, .72+.28*i) for i in range(6)], r, A, 7, flat=.5)
        tube([(s*(.40+.05*i), -.09, .90+.24*i) for i in range(5)], [.10, .16, .17, .14, .03], B, 7, flat=.35)

# ---- noses
@part('nose-button')
def _(): ball((0, -1.02, -.07), (.15, .15, .115), A, 2, .01)
@part('nose-snout', True)
def _(): ball((0, -.62, -.35), (.60, .46, .38), A, 3, .008); prism([(-.14, -.01), (.14, -.01), (.15, -.06), (.05, -.15), (-.05, -.15), (-.15, -.06)], -1.16, -1.0, INKF); ball((-.05, -1.17, -.04), (.035, .012, .018), WHITE, 3, smooth=True)
@part('nose-clown')
def _(): ball((0, -1.04, -.06), (.17, .17, .17), AS, 3, 0)

# ---- eyes and brows
EX, EZ = .36, .17
def lids(kind):
    for s in (-1, 1):
        x, y = s*EX, -1.0; r = (.1, 0, s*.26)
        shine = lambda k=1, dz=.07: (ball((x+.055*k, y-.05, EZ+dz), (.058*k, .02, .08*k), WHITE, 3, 0, (.1, .35, s*.26), True), ball((x-.06*k, y-.05, EZ-.09*k), (.026*k, .014, .032*k), WHITE, 3, 0, r, True))
        if kind == 'big': ball((x, y, EZ), (.17, .05, .22), AS, 4, 0, r, True); shine()
        if kind == 'wide':
            ball((x, y+.01, EZ), (.24, .05, .26), WHITE, 4, 0, r, True); ball((x-s*.02, y-.045, EZ), (.125, .035, .14), AS, 4, 0, r, True); ball((x-s*.02, y-.075, EZ), (.065, .02, .075), INK, 3, 0, r, True); ball((x+.03, y-.1, EZ+.06), (.035, .012, .04), WHITE, 3, 0, r, True)
        if kind in ('sleepy', 'fierce'):
            P = [(.24*cos(a), .25*sin(a)) for a in [2*pi*i/28 for i in range(28)]]
            tilt = 0 if kind == 'sleepy' else s*.42; top = .03 if kind == 'sleepy' else .09
            Q = []
            for px, pz in P: Q.append((px, min(pz, top + (tilt*px))))
            prism([(x+px, EZ+pz) for px, pz in Q], y-.03, y+.04, WHITE)
            ps = [(x-s*.01+.125*cos(a), .14*sin(a)-.02) for a in [2*pi*i/28 for i in range(28)]]
            prism([(px, EZ+min(pz, top+tilt*(px-x))) for px, pz in ps], y-.055, y, AS)
            ps = [(x-s*.01+.062*cos(a), .072*sin(a)-.03) for a in [2*pi*i/28 for i in range(28)]]
            prism([(px, EZ+min(pz, top+tilt*(px-x))) for px, pz in ps], y-.07, y, INK)
            line([(x-.26, y-.06, EZ+top-tilt*.26), (x+.26, y-.06, EZ+top+tilt*.26)], .036, INK)
            ball((x+.03, y-.08, EZ-.02), (.03, .012, .032), WHITE, 3, 0, r, True)
        if kind in ('thin', 'almond'): # pointed at both ends, the outer corner a little higher
            up, low, iris, lash = (.088, .062, .118, .026) if kind == 'thin' else (.155, .125, .132, .027)
            rise = lambda u: .03*u/.24
            lens = lambda u, h: h*max(0, 1-(abs(u)/.24)**2.2) + rise(u)
            U = [.24*i/12 for i in range(-12, 13)]
            prism([(x+s*u, EZ+lens(u, up)) for u in U] + [(x+s*u, EZ+lens(u, -low)) for u in U[::-1][1:-1]], y-.03, y+.04, WHITE)
            for rad, d, m in ((iris, .055, AS), (iris*.5, .07, INK)):
                ps = [(rad*cos(a), rad*sin(a)) for a in [2*pi*i/36 for i in range(36)]]
                prism([(x+s*(u-.01), EZ+max(lens(u, -low), min(lens(u, up), v+.01))) for u, v in ps], y-d, y, m)
            line([(x+s*u, y-.06, EZ+lens(u, up)) for u in U] + [(x+s*.252, y-.05, EZ+.036)], lash, INK)
            line([(x+s*u, y-.045, EZ+lens(u, -low)) for u in U[3:-1]], .012, INK)
            k = .8 if kind == 'thin' else 1; ball((x+.035, y-.08, EZ+(.03 if kind == 'thin' else .055)), (.028*k, .012, .032*k), WHITE, 3, 0, r, True)
        if kind == 'happy': line([(x+.19*cos(a), y-.03, EZ-.07+.19*sin(a)) for a in [pi*i/14 for i in range(15)]], .045, AS)
        if kind == 'dot': ball((x, y, EZ), (.10, .05, .12), AS, 4, 0, r, True); ball((x+.03, y-.05, EZ+.045), (.03, .012, .036), WHITE, 3, 0, r, True)
        if kind == 'shut': line([(x+.19*cos(a), y-.02, EZ+.02-.12*sin(a)) for a in [pi*i/14 for i in range(15)]], .042, INK) # hangs down, or closed eyes look like a grin
for k in ('big', 'wide', 'sleepy', 'fierce', 'dot', 'thin', 'almond', 'happy', 'shut'): L['eyes-'+k] = ((lambda k=k: lids(k)), False)
def brows(tilt):
    for s in (-1, 1): box(.19, .035, .045, A, place((s*EX, -.98, .55), (0, s*tilt, s*.3)), .7)
part('brow-soft')(lambda: brows(.10)); part('brow-fierce')(lambda: brows(-.36))

# ---- mouths: six shapes for each kind of lips
ZC = -.385
def outline(w, up, down, k, n=12):
    a = [-pi/2 + pi*i/n for i in range(n+1)]
    return [(w*sin(t), k*sin(t)**2 + up*cos(t)) for t in a] + [(w*sin(t), k*sin(t)**2 - down*cos(t)) for t in a[::-1][1:-1]]
OPEN = {'ee': (.42, .09, .20, .12), 'eh': (.28, .09, .16, .05), 'ah': (.38, .13, .40, .07), 'oh': (.19, .16, .24, 0)}
def my(x, z=0): return -1.04 + .34*x*x
def mouth(kind, shape, grill=False):
    TOOTH = GRILL if grill else WHITE
    wide = {'cheer': (.40, .03, .32, .13), 'teeth': (.39, .02, .17, .15)}.get(kind)
    if kind == 'grin' and shape == 'rest': w, up, down, k = .46, .05, .20, .16
    elif wide: w, up, down, k = wide
    elif shape in OPEN: w, up, down, k = OPEN[shape]
    else:
        flat = shape == 'mm'; w = .20 if flat else .27
        if kind in ('full', 'tinted'):
            lw, cv = (.32, .05) if kind == 'full' else (.36, .16) # tinted: the same lips, smiling
            r = (.84 if flat else 1) * (1 if kind == 'full' else .74); xs = [i/8 for i in range(-8, 9)]
            up_ = [(x*lw, .11*r*(1-abs(x)**1.7) - (.035*math.exp(-(x/.16)**2)) + cv*x*x) for x in xs]; lo = [(x*lw, -.15*r*(1-x*x)**.8 + cv*x*x) for x in xs]; mid = [(x*lw, cv*x*x*1.0 - .012*cos(x*pi*2)) for x in xs]
            def puff(edge, sgn):
                V, F = [], []; n = len(xs)
                for i in range(n):
                    x0, z0 = mid[i]; x1, z1 = edge[i]
                    for t, d in ((0, .02), (.3, .085), (.65, .08), (1, 0)): V.append((x0, my(x0)-d*(1-abs(xs[i])**3)-.0, ZC+z0+(z1-z0)*t))
                for i in range(n-1): F += [(i*4+j, i*4+j+1, i*4+j+5, i*4+j+4) for j in range(3)]
                mesh('lip', V, F, BS, None, True)
            puff(up_, 1); puff(lo, -1); line([(x, my(x)-.03*(1-abs(x)/(lw+.01)), ZC+z) for x, z in mid], .014, INK); return
        def dimple(x, z, s): # a small crease across the corner of the mouth
            line([(x+s*(.66*t+.75*(.02-.02*(t/.05)**2))*1.0-s*1.32*t, my(x), z+.75*t+.66*(.02-.02*(t/.05)**2)) for t in [.0125*i for i in range(-4, 5)]], .019, INK)
        if kind == 'soft':
            pts = [(x, my(x), ZC-.05+.15*(x/.34)**2) for x in [.34*i/9 for i in range(-9, 10)]]; line(pts, .028, INK); dimple(.335, ZC+.095, 1); dimple(-.335, ZC+.095, -1); return
        if kind == 'smirk':
            pts = [(-.22+.56*t, my(-.22+.56*t), ZC-.045+.02*(1-t)**2+.19*t**2.3) for t in [i/16 for i in range(17)]]; line(pts, .032, INK); dimple(.335, ZC+.14, 1); return
        pts = [(x, my(x), ZC + (0 if flat else .17*(x/w)**2-.04)) for x in [w*i/7 for i in range(-7, 8)]]
        line(pts, .034, INK)
        if kind == 'fangs':
            for s in (-1, 1): spike((s*.13, my(.13)-.02, ZC-.02), (s*.13, my(.13)-.03, ZC-.15), .045, .03, TOOTH)
        if kind == 'buck':
            for s in (-1, 1): box(.06, .03, .07, TOOTH, place((s*.064, my(0)-.02, ZC-.10)), .3)
        return
    P = outline(w, up, down, k); cut = prism([(x, ZC+z) for x, z in P], -1.5, -.4, WHITE)
    zm = ZC + sum(z for _, z in P)/len(P); mesh('gum', [(x*.99, my(x)+.06, ZC+z) for x, z in P] + [(0, my(0)+.06, zm)], [tuple(range(len(P)))] if wide else [(i, (i+1) % len(P), len(P)) for i in range(len(P))], GUM)
    def tooth(x, z, hw, hh): t = box(hw, .025, hh, TOOTH, None, .2); t.data.transform(place((x, my(x)+.035, z), (0, 0, math.atan2(x*.8, 1)))); boolean(t, cut, 'INTERSECT')
    top = lambda x: ZC + k*(x/w)**2 + up*sqrt(max(0, 1-(x/w)**2))
    if wide:
        if grill:
            for i in range(-4, 5): x = i*.105; tooth(x, ZC+k*(x/w)**2+(-.03 if kind == 'cheer' else .01), .0505, .085); (kind == 'teeth') and tooth(x, ZC+k*(x/w)**2-.145, .0505, .068)
        else: # one smooth band of teeth
            xs = [w*i/10 for i in range(-10, 11)]; low = -.115 if kind == 'cheer' else -.4; V = [(x, my(x)+d, ZC+k*(x/w)**2+z) for d in (.012, .055) for x in xs for z in (.2, low)]; m = 42
            F = [f for i in range(20) for f in ((2*i, 2*i+1, 2*i+3, 2*i+2), (m+2*i, m+2*i+2, m+2*i+3, m+2*i+1), (2*i, 2*i+2, m+2*i+2, m+2*i), (2*i+1, m+2*i+1, m+2*i+3, 2*i+3))] + [(0, m, m+1, 1), (40, 41, m+41, m+40)]
            boolean(mesh('teeth', V, F, WHITE), cut, 'INTERSECT')
        if kind == 'cheer': t = ball((0, -.97, ZC-.24), (.27, .055, .15), C, 3, .01); boolean(t, cut, 'INTERSECT')
    elif kind == 'grin':
        rows = {'rest': ((-.075, .3), (-.08, -.3)), 'ee': ((-.01, .3), (-.11, -.3)), 'eh': ((.0, .3),), 'ah': ((.02, .3), (-.32, -.2)), 'oh': ()}[shape]
        for edge, h in rows:
            for i in range(-4, 5): x = i*.125; tooth(x, ZC+edge+h/2+k*(x/w)**2, .0605, abs(h)/2)
    elif shape != 'oh':
        if kind == 'buck':
            for s in (-1, 1): tooth(s*.075, ZC+up-.10, .07, .13)
        else:
            for i in range(-3, 4): x = i*.125; tooth(x, ZC+up*.35+.15+k*(x/w)**2, .0605, .15)
    if kind == 'fangs':
        fx = {'oh': .09, 'eh': .15}.get(shape, .20)
        for s in (-1, 1): spike((s*fx, -1.0, top(fx)+.0), (s*fx, -1.06, top(fx)-.17), .05, .04, TOOTH)
    if shape in ('eh', 'ah', 'oh'): 
        h = {'eh': .09, 'ah': .20, 'oh': .10}[shape]; t = ball((0, -.97, ZC-down+h*.35), (w*.74, .055, h), C, 3, .01); boolean(t, cut, 'INTERSECT')
    bpy.data.objects.remove(cut)
    if kind == 'full':
        n = len(P); R = []
        for i, (x, z) in enumerate(P):
            e = 1-abs(x/w)**4; R.append(.03 + e*(.028 if z > k*(x/w)**2 else .042))
        tube([(x*1.04, my(x)-.01, ZC+z*1.06) for x, z in P], R, BS, 10, True, True)
    else: tube([(x, my(x), ZC+z) for x, z in P], .03, A2, 8, True, True)
for kind in ('smile', 'grin', 'full', 'fangs', 'buck'):
    for s in ('rest', 'mm', 'ee', 'eh', 'ah', 'oh'): L[f'lips-{kind}-{s}'] = ((lambda kind=kind, s=s: mouth(kind, s)), False)

for kind in ('soft', 'cheer', 'teeth', 'smirk', 'tinted'): L[f'lips-{kind}-rest'] = ((lambda kind=kind: mouth(kind, 'rest')), False)
GRILL = mat('grill', (1, 0, 0), .16, 1, .02); GRILL.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = .45
def grill(kind, shape):
    """Only the teeth, in metal. Everything else in the mouth still hides what it would hide."""
    mouth(kind, shape, True)
    for o in S.objects:
        if o.type == 'MESH' and o.data.materials and o.data.materials[0] != GRILL: o.is_holdout = True
for kind, shapes in dict(smile='ee eh ah', full='ee ah', grin='rest ee eh ah', fangs='rest mm ee eh ah oh', buck='rest mm ee eh ah', cheer='rest', teeth='rest').items():
    for s in shapes.split(): L[f'grill-{kind}-{s}'] = ((lambda kind=kind, s=s: grill(kind, s)), False)

# ---- hair, in front of the head and behind it
def scalp(front, back, r=1.06, m=A, jit=.012, part_=None):
    """The hair that lies on the head: a shell, cut along a hairline that drops from the forehead to the ears."""
    o = ball((0, .02, .02), (RX*r, RY*r, RZ*r), m, 3, jit); b = bmesh.new(); b.from_mesh(o.data)
    kill = []
    for f in b.faces:
        c = f.calc_center_median(); t = max(0, min(1, (c.y+.95)/.95)); h = front + (back-front)*t**1.4
        if part_: h += part_(c)
        if c.z < h: kill.append(f)
    bmesh.ops.delete(b, geom=kill, context='FACES'); b.to_mesh(o.data); b.free(); o.modifiers.new('s', 'SOLIDIFY').thickness = .06
def on(x, z, r=1.06): return fy(x, z, r)
@part('hair-spiky', True)
def _():
    scalp(.62, .0)
    for x0, z0, x1, z1, w in ((-.62, .72, -.74, .24, .20), (-.36, .80, -.46, .36, .20), (-.08, .84, -.18, .33, .19), (.18, .84, .10, .28, .20), (.44, .78, .42, .36, .19), (.68, .68, .78, .22, .19)): spike((x0, on(x0, z0*.9), z0), (x1, on(x1, z1)-.08, z1), w, .09, A, (0, -.06, 0))
    for x0, x1, z1, w in ((-.70, -1.18, 1.12, .24), (-.35, -.62, 1.42, .26), (.02, .02, 1.50, .27), (.38, .66, 1.40, .26), (.72, 1.20, 1.08, .24)): spike((x0, -.15, .72), (x1, -.25, z1), w, .17, A, (0, 0, .05))
    for s in (-1, 1): spike((s*.96, -.28, .42), (s*1.05, -.38, -.22), .13, .09, A)
@part('hair-swoop', True)
def _():
    scalp(.60, .0, 1.06)
    for i in (4, 3, 2, 1, 0):
        tube([(-.84+.06*i+t*1.80, -.86+.24*i-.16*sin(pi*t), .56+.10*i*sin(pi*t)**.6+.44*sin(pi*(.08+t*.80))+.08*t) for t in [j/7 for j in range(8)]], [.08, .19, .25, .27, .26, .21, .13, .01], A if i % 2 else A2, 6)
    spike((-.70, -.66, .66), (-1.0, -.55, .10), .17, .10, A, (-.05, -.05, 0))
    for s in (-1, 1): spike((s*.98, -.22, .40), (s*1.04, -.34, -.16), .12, .08, A)
@part('hair-curly', True)
def _():
    random.seed(3); scalp(.62, .05)
    for i in range(9): a = pi*(i/8); ball((1.0*cos(a), -.42, .42+.62*sin(a)), (.27,)*3, A, 2, .05)
    for x, z in ((-.62, .62), (-.32, .74), (0, .70), (.32, .75), (.62, .62)): ball((x, on(x, z)+.02, z+.06), (.235,)*3, A, 2, .05)
    for x, z in ((-.5, 1.0), (-.17, 1.12), (.17, 1.10), (.5, 1.0)): ball((x, -.35, z), (.28,)*3, A, 2, .05)
@part('hairback-curly')
def _():
    random.seed(4)
    for r, n, z0 in ((1.12, 13, .30), (.75, 7, .45)):
        for i in range(n): a = -.32 + (pi+.64)*(i/(n-1)); ball((r*cos(a), .35, z0+.98*sin(a)*(r/1.12)), (.36,)*3, A, 2, .05)
@part('hair-curlhat', True)
def _():
    random.seed(5)
    for s in (-1, 1):
        for x, y, z, r in ((.95, -.35, .34, .24), (1.02, -.30, .08, .22), (.70, -.66, .52, .22), (.36, -.84, .56, .21)): ball((s*x, y, z), (r,)*3, A, 2, .05)
    ball((0, -.90, .57), (.21,)*3, A, 2, .05)
@part('hairback-curlhat')
def _():
    random.seed(6)
    for s in (-1, 1):
        for x, z, r in ((1.12, .30, .30), (1.20, .02, .30), (1.12, -.26, .28)): ball((s*x, .25, z), (r,)*3, A, 2, .05)
@part('hair-long', True)
def _():
    scalp(.60, .1, 1.07, part_=lambda c: .22*max(0, 1-abs(c.x)/.5) if c.y < 0 else 0)
    for s in (-1, 1):
        spike((s*.04, -.62, .92), (s*.90, -.62, .10), .24, .11, A, (s*.10, -.22, .16)); spike((s*.62, -.60, .62), (s*1.08, -.42, -.72), .19, .12, A, (s*.13, -.05, 0)); spike((s*.95, -.30, .35), (s*1.0, -.36, -1.12), .20, .14, A, (s*.16, 0, 0))
@part('hairback-long')
def _():
    ball((0, .25, .05), (1.20, .75, 1.10), A, 3, .012)
    for x, z in ((-1.02, -1.20), (-.72, -1.32), (-.38, -1.38), (0, -1.40), (.38, -1.38), (.72, -1.32), (1.02, -1.20)): spike((x*.98, .35, .15), (x*1.06, .3, z), .28, .24, A, (x*.10, 0, 0))
def fade_mat(lo, hi):
    """Hair (A) at the top running out into skin (B) at the bottom."""
    m = mat('fade', (1, 0, 0), .55, .1, .02); n, l = m.node_tree.nodes, m.node_tree.links
    g, x, k, c = n.new('ShaderNodeNewGeometry'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeMapRange'), n.new('ShaderNodeValToRGB')
    k.inputs['From Min'].default_value = lo; k.inputs['From Max'].default_value = hi
    c.color_ramp.elements[0].color = (0, 1, 0, 1); c.color_ramp.elements[1].color = (1, 0, 0, 1)
    l.new(g.outputs['Position'], x.inputs[0]); l.new(x.outputs['Z'], k.inputs['Value']); l.new(k.outputs[0], c.inputs[0])
    l.new(c.outputs[0], next(q for q in n if q.type == 'BSDF_PRINCIPLED').inputs['Base Color']); return m
@part('hairside-broccoli', True)
@part('hairside-mushroom', True)
def _():
    # short sides that fade out in front of the ears
    o = ball((0, .02, .02), (RX*1.03, RY*1.03, RZ*1.03), fade_mat(-.10, .34), 4, 0); b = bmesh.new(); b.from_mesh(o.data)
    bmesh.ops.delete(b, geom=[f for f in b.faces if (lambda c: c.z < -.16 or c.y < -.70 + .5*max(0, .12-c.z))(f.calc_center_median())], context='FACES'); b.to_mesh(o.data); b.free()
@part('hair-curtains', True)
def _():
    # parted in the middle: wavy locks fall to both sides and flick at the ends
    scalp(.70, .02, 1.05, part_=lambda c: .20*max(0, 1-abs(c.x)/.4) if c.y < 0 else 0)
    tube([(0, -.72, .86), (0, -.45, 1.0), (0, 0, 1.12), (0, .4, 1.1)], .13, A2, 6)
    # where each lock starts, swells, passes the temple and ends; then its width and how it waves
    locks = [([(.02, .10, 1.13), (.50, .05, 1.24), (1.02, .0, .82), (1.17, -.05, .30), (1.12, -.10, -.08), (1.30, -.14, -.30)], .25, .030, 0, A2),
             ([(.02, -.15, 1.12), (.46, -.25, 1.22), (.98, -.32, .78), (1.13, -.36, .26), (1.05, -.40, -.06), (1.20, -.44, -.22)], .25, .035, 2, A),
             ([(.02, -.42, 1.06), (.40, -.60, 1.13), (.86, -.66, .74), (1.03, -.66, .28), (.94, -.66, .02), (1.07, -.70, -.13)], .24, .035, 4, A2),
             ([(.02, -.66, .97), (.30, -.93, 1.00), (.66, -.99, .66), (.84, -.93, .32), (.80, -.92, .12), (.66, -.98, .05)], .21, .025, 1, A)]
    for s in (-1, 1):
        for P, w, a, ph, m in locks:
            if s < 0: P = [(x*(.97 if 0 < i < 5 else 1), y, z+(.03 if i > 3 else 0)) for i, (x, y, z) in enumerate(P)]
            n = 15; pts = list(zip(*[[v for _, v in smooth_line([(k, c[d]) for k, c in enumerate(P)], n)] for d in range(3)]))
            pts = [(s*(x + a*sin(i*1.05+ph)), y, z + a*.7*cos(i*1.05+ph)) for i, (x, y, z) in enumerate(pts)]
            tube(pts, [w*(.42, .60, .78, .92, 1, 1, .98, .94, .90, .84, .76, .64, .48, .28, .03)[i] for i in range(n)], m, 6, flat=.6)
        # loose strands on top of the locks
        for a_, b_, w, bend in (((.10, -.80, 1.10), (.80, -.98, .52), .075, (.14, -.08, .16)), ((.12, -.52, 1.24), (1.06, -.70, .46), .075, (.16, -.06, .20)), ((.60, -.70, 1.02), (1.24, -.62, .14), .07, (.12, -.05, .10))):
            spike((s*a_[0], a_[1], a_[2]), (s*b_[0], b_[1], b_[2]), w, .06, A, (s*bend[0], bend[1], bend[2]), ((0, .3), (.2, .8), (.4, 1), (.6, .95), (.8, .6)))
@part('hair-shortcurtains', True)
def _():
    # the same middle part, cut above the ears and closer to the head
    scalp(.70, .12, 1.05, part_=lambda c: .20*max(0, 1-abs(c.x)/.4) if c.y < 0 else 0)
    tube([(0, -.72, .86), (0, -.45, .98), (0, 0, 1.08), (0, .4, 1.06)], .12, A2, 6)
    locks = [([(.02, .10, 1.08), (.46, .05, 1.17), (.90, .0, .84), (1.04, -.05, .48), (1.12, -.10, .24)], .22, .022, 0, A2),
             ([(.02, -.15, 1.07), (.42, -.25, 1.15), (.86, -.32, .80), (1.00, -.38, .46), (1.08, -.44, .24)], .22, .025, 2, A),
             ([(.02, -.42, 1.02), (.37, -.60, 1.07), (.75, -.68, .76), (.90, -.70, .48), (.98, -.72, .29)], .21, .025, 4, A2),
             ([(.02, -.66, .95), (.27, -.92, .97), (.55, -.98, .74), (.70, -.94, .54), (.80, -.92, .40)], .18, .02, 1, A)]
    for s in (-1, 1):
        for P, w, a, ph, m in locks:
            if s < 0: P = [(x*(.97 if 0 < i < 4 else 1), y, z+(.03 if i > 2 else 0)) for i, (x, y, z) in enumerate(P)]
            n = 13; pts = list(zip(*[[v for _, v in smooth_line([(k, c[d]) for k, c in enumerate(P)], n)] for d in range(3)]))
            pts = [(s*(x + a*sin(i*1.05+ph)), y, z + a*.7*cos(i*1.05+ph)) for i, (x, y, z) in enumerate(pts)]
            tube(pts, [w*(.42, .62, .82, .96, 1, 1, .97, .92, .85, .74, .58, .36, .03)[i] for i in range(n)], m, 6, flat=.6)
        for a_, b_, w, bend in (((.10, -.80, 1.06), (.72, -.98, .56), .065, (.12, -.08, .13)), ((.12, -.52, 1.18), (.98, -.72, .50), .065, (.13, -.06, .17))):
            spike((s*a_[0], a_[1], a_[2]), (s*b_[0], b_[1], b_[2]), w, .055, A, (s*bend[0], bend[1], bend[2]), ((0, .3), (.2, .8), (.4, 1), (.6, .95), (.8, .6)))
@part('hairback-curtains')
def _():
    ball((0, .25, .10), (1.12, .70, .95), A2, 3, .012)
    for s in (-1, 1): # the longer hair at the neck, turning outwards
        for P, w in (([(.86, .1, .1), (1.02, .06, -.32), (.98, .02, -.56), (1.16, 0, -.72)], .20), ([(.66, .1, -.1), (.86, .06, -.55), (.80, .02, -.80), (.95, 0, -.98)], .19), ([(.40, .12, -.3), (.62, .08, -.75), (.56, .04, -.95), (.68, .02, -1.12)], .17)):
            pts = list(zip(*[[v for _, v in smooth_line([(k, c[d]) for k, c in enumerate(P)], 9)] for d in range(3)]))
            tube([(s*x, y, z) for x, y, z in pts], [w*(1, 1, 1, .95, .88, .76, .58, .34, .03)[i] for i in range(9)], A, 6, flat=.6)
@part('hair-broccoli', True)
def _():
    # a heap of loose ringlets on top, tumbling over the forehead
    random.seed(21); ball((0, .02, .62), (1.02, .94, .76), A3, 3, .04, shape=lambda c: (c.x, c.y, c.z if c.z > 0 else c.z*.35))
    def curl(c, out_, r, th, m, spin):
        c, out_ = Vector(c), Vector(out_).normalized(); u = out_.cross(Vector((0, 0, 1))); u = u.normalized() if u.length > .1 else Vector((1, 0, 0)); v = out_.cross(u)
        n = 13; pts = []; rr = []
        for i in range(n):
            t = i/(n-1); a = spin + t*2*pi*.86; q = r*(1.25-.95*t**1.3); pts.append(c + (u*cos(a) + v*sin(a))*q + out_*(.16*sin(pi*t*.8))); rr.append(th*(.45 + 1.1*t if t < .5 else 1.0 - 1.75*(t-.5)))
        tube(pts, rr, m, 6)
    k = 0
    for el_, n, r in ((6, 17, .18), (24, 16, .20), (43, 13, .205), (63, 8, .205), (86, 3, .20)):
        for i in range(n):
            e = rad(el_ + random.uniform(-5, 5)); a = 2*pi*(i + .5*(k % 2) + random.uniform(-.2, .2))/n; o = (cos(a)*cos(e), sin(a)*cos(e), sin(e)); front = max(0, -sin(a))
            c = (o[0]*1.06, o[1]*(.98+.06*front), .60 + o[2]*.80 - (.12*front if el_ < 20 else 0) + random.uniform(-.04, .04))
            curl(c, (o[0], o[1]-.35, o[2]+.1), r*random.uniform(.88, 1.15), .118, A if (i+k) % 3 else A2, random.uniform(0, 6.28))
        k += 1
@part('hair-mushroom', True)
def _():
    # a wide, soft dome of strands that swirl out from the crown and end in a choppy fringe
    random.seed(11); N = 46; prof = [(.10, 1.33), (.42, 1.29), (.72, 1.16), (.96, .95), (1.11, .72), (1.15, .55), (1.09, 0)]; V, F = [(0, .05, 1.34)], []
    for j, (r, z) in enumerate(prof):
        for i in range(N):
            a = 2*pi*i/N + .5*(1-j/6)**2; x, y = cos(a), sin(a); tooth = i % 4; ridge = (.045 if i % 2 else -.02)*min(1, j/3)
            if j == 6: z = .47 + .10*abs(x)**3 + (.16 if y > 0 else 0) + (-.13, -.02, .05, -.03)[tooth] + random.uniform(-.03, .03)
            V.append(((r+ridge)*x, (r+ridge)*y*.96, z))
    F += [(0, 1+i, 1+(i+1) % N) for i in range(N)]
    for j in range(6):
        for i in range(N): p, q = 1+j*N+i, 1+j*N+(i+1) % N; F += [(p, p+N, q+N), (p, q+N, q)]
    o = mesh('cap', V, F, A); o.data.materials.append(A2); o.modifiers.new('s', 'SOLIDIFY').thickness = -.05
    for q in o.data.polygons: q.material_index = 1 if q.index >= N and ((q.index-N)//4) % 2 else 0
@part('hair-buns', True)
def _():
    scalp(.60, .0, 1.06)
    for x0, z0, x1, z1, w in ((-.50, .78, -.66, .36, .20), (-.22, .84, -.30, .40, .20), (.06, .86, .02, .42, .20), (.32, .84, .34, .40, .20), (.56, .76, .70, .36, .19)): spike((x0, on(x0, z0*.9), z0), (x1, on(x1, z1)-.06, z1), w, .08, A, (0, -.05, 0))
    for s in (-1, 1): spike((s*.96, -.28, .42), (s*1.0, -.40, -.42), .11, .08, A, (s*.06, 0, 0))
@part('hairback-buns')
def _():
    for s in (-1, 1): ball((s*.80, .0, 1.12), (.40, .36, .40), A, 2, .03); tube([(s*.62+.23*cos(a)*.78, .0-.2*sin(a), .84+s*.23*cos(a)*-.62) for a in [2*pi*i/12 for i in range(12)]], .065, B, 6, True)
@part('hair-mohawk', True)
def _():
    for i in range(7):
        a = rad(-28 + i*20); y, z = -cos(a+.35)*.88, sin(a+.35)*.95
        if z < .35: continue
        spike((0, y*.92, z*.95), (.03*(-1)**i, y*1.15-.12, z*1.0+.78-.10*abs(i-3)), .20, .26, A if i % 2 else A2, (0, -.05, 0), ((0, .8), (.35, 1), (.72, .62)))
@part('hairback-mohawk')
def _():
    for x, z, w in ((-.17, 1.55, .2), (.17, 1.55, .2), (0, 1.78, .24)): spike((x*.6, .2, .7), (x*1.3, .25, z), w, .2, A2)
# ---- longer hair and tied hair: strands laid from a parting, over the head and down the sides
def path(P, n): return list(zip(*[[v for _, v in smooth_line([(k, c[d]) for k, c in enumerate(P)], n)] for d in range(3)]))
def strand(P, w, m, n=16, wave=0, turns=2, ph=0, flat=.6, root=.45, tip=.05, sides=6):
    """One lock: thin at the parting, full on the way down, closing to a point. wave and turns make it ripple."""
    pts = [(x + wave*min(1, 2*i/n)*sin(2*pi*turns*i/(n-1)+ph), y - wave*.5*min(1, 2*i/n)*cos(2*pi*turns*i/(n-1)+ph), z) for i, (x, y, z) in enumerate(path(P, n))]
    R = [w*(root + (1-root)*min(1, t/.3) if t < .55 else tip + (1-tip)*(1-((t-.55)/.45)**3.2)) for t in [i/(n-1) for i in range(n)]]
    return tube(pts, R, m, sides, flat=flat)
def parting(px, m=A2):
    scalp(.80, .02, 1.05, part_=lambda c: .10*max(0, 1-abs(c.x-px)/.4) if c.y < 0 else 0)
    tube([(px, -.70, .84-.12*abs(px)), (px*.9, -.45, .97-.08*abs(px)), (px*.6, 0, 1.07), (0, .4, 1.05)], .14, m, 6)
def drape(px, ends, w=.23, wave=.03, turns=2, sides=(-1, 1), lift=0, flat=.6):
    """Hair falling to both sides of a parting. ends(side, row) gives the points below the temple; row 0 is the back one, 3 frames the face."""
    rows = [(.10, 1.09, .50, 1.14, .96, .78, 1.10), (-.15, 1.08, .46, 1.12, .92, .74, 1.07), (-.42, 1.02, .40, 1.05, .83, .71, 1.0), (-.66, .95, .30, .96, .65, .66, .88)]
    for s in sides:
        for j, (y, z0, x1, z1, x2, z2, x3) in enumerate(rows):
            e = ends(s, j)
            if e is None: continue
            reach = 1 - s*px*.35; lean = (y-.02, y-.12, y-.20, y-.24) if j < 3 else (y, y-.27, y-.33, y-.28)
            P = [(px+s*.02, lean[0], z0-.10*abs(px)), (px+s*x1*reach, lean[1], z1+lift), (s*x2, lean[2], z2+lift*.5), (s*x3, lean[3], .28)] + [(s*x, y+dy, z) for x, dy, z in e]
            strand(P, w*(1, 1, .96, .82)[j], (A2, A, A2, A)[j], 18, wave*(1 if s > 0 else -1), turns, j*1.7, flat)
def nape(xs, z, w=.32, wave=0, turns=2, r=(1.14, .72, 1.04), m=A2):
    """The hair behind the head, hanging to z: a solid curtain with rounded locks over it, so the ends read as one soft edge."""
    ball((0, .25, .08), r, m, 3, .012); lo, hi = min(xs), max(xs); n = 9; X = [lo+(hi-lo)*i/(n-1) for i in range(n)]
    prism([(lo, .1)] + [(x, z(x)*.88) for x in X] + [(hi, .1)], .30, .52, m)
    for i, x in enumerate(X):
        pts = path([(x*.92, .28, .3), (x*1.02, .26, -.35), (x*1.03, .24, z(x)*.7), (x*.97, .22, z(x)-(.05 if i % 2 else 0))], 14)
        strand_ = [(px + wave*sin(2*pi*turns*k/13+i*2.1), y - .05*(i % 2), q) for k, (px, y, q) in enumerate(pts)]
        tube(strand_, [w*(.78 if k < 11 else (.70, .52, .22)[k-11]) for k in range(14)], (A2, A)[i % 2], 8, flat=.6)
def bangs(xs, z, w=.19, y=0):
    for i, x in enumerate(xs): spike((x*.86, on(x*.86, .74), .84), (x, on(x*.95, z(x))-.07, z(x)), w, .085, (A, A2)[i % 2], (0, -.07, .02), ((0, .8), (.45, 1), (.85, .8)))
def braid(P, w, n, m2=None):
    """Three strands seen as plump leaves that lean in turn to each side."""
    pts = path(P, n+1)
    for i in range(n):
        a, b = Vector(pts[i]), Vector(pts[i+1]); k = w*(1 - .45*(i/(n-1))**1.6); d = (b-a).normalized(); side = d.cross(Vector((0, -1, 0))).normalized()
        for s in (-1, 1):
            c = a + d*(.5*k*(s > 0)); ball(c + side*s*k*.42, (k*.62, k*.55, k*.92), A if s > 0 else A2, 2, .02, (0, math.atan2(-d.x, -d.z) + s*.62, 0))
    return Vector(pts[-1])
def tie(c, r, th=.06, tilt=0): tube([(c[0]+r*cos(a)*cos(tilt), c[1]-r*.8*sin(a), c[2]+r*cos(a)*sin(tilt)) for a in [2*pi*i/14 for i in range(14)]], th, B, 6, True)
def tuft(c, d, w, h): # what is left below the tie
    for k in (-1, 0, 1): spike(c, (c[0]+k*w*.8+d*h, c[1], c[2]-h*(1-.12*abs(k))), w*.55, w*.5, A if k else A2)
BACK = (-.98, -.66, -.33, 0, .33, .66, .98)

@part('hair-waves', True)
def _():
    parting(0); drape(0, lambda s, j: [(1.20, -.1, -.30), (1.06, -.1, -.82), (1.16, -.1, -1.32)] if j == 0 else [(1.16, -.12, -.25), (1.00, -.14, -.70), (1.08, -.14, -1.18)] if j == 1 else [(1.08, -.16, -.15), (.98, -.16, -.55), (1.08, -.18, -.92)] if j == 2 else [(1.02, -.1, .02), (1.00, -.04, -.22), (1.16, -.02, -.42)], .235, .055, 2.2)
part('hairback-waves')(lambda: nape(BACK, lambda x: -1.46+.06*x*x, .33, .06, 1.5))
@part('hair-sidecurls', True)
def _():
    # parted on one side, with most of the curls falling forward over one shoulder
    parting(-.34)
    def ends(s, j):
        if s < 0: return [(1.20, 0, -.22), (1.10, 0, -.62), (1.18, 0, -.98)] if j == 0 else [(1.17, -.05, -.18), (1.08, -.08, -.50), (1.16, -.08, -.80)] if j == 1 else [(1.12, -.06, .02), (1.10, -.04, -.26), (1.22, 0, -.44)] if j == 2 else None
        return [[(1.24, 0, -.25), (1.18, -.05, -.85), (1.00, -.05, -1.44)], [(1.20, -.1, -.22), (1.08, -.15, -.80), (.78, -.18, -1.40)], [(1.20, -.16, -.12), (1.08, -.2, -.66), (.78, -.22, -1.12)], [(1.06, -.1, .02), (1.08, -.1, -.36), (.98, -.12, -.72)]][j]
    drape(-.34, ends, .25, .085, 3.2, lift=.05)
    for x, y, z, w, ph in ((1.18, -.55, .30, .10, 0), (1.26, -.35, -.10, .10, 2), (-1.20, -.45, .28, .10, 1)): strand([(x*.72, y-.15, z+.62), (x, y, z), (x*1.06, y, z-.45), (x*.98, y, z-.85)], w, A, 20, .09, 2.6, ph)
part('hairback-sidecurls')(lambda: nape((-.98, -.64, -.30, .05, .40, .74, 1.08), lambda x: -1.28-.16*max(0, x), .33, .09, 2.4, (1.14, .74, 1.04)))
@part('hair-fringe', True)
def _():
    scalp(.55, .02, 1.06)
    for s in (-1, 1):
        for P, w, m in (([(.10, -.1, 1.12), (.76, -.1, .96), (1.10, -.18, .35), (1.13, -.22, -.45), (1.05, -.24, -1.42)], .25, A2), ([(.10, -.35, 1.10), (.72, -.48, .94), (1.04, -.52, .35), (1.04, -.50, -.40), (1.01, -.50, -1.18)], .23, A)): strand([(s*x, y, z) for x, y, z in P], w, m, 14, tip=.28)
    bangs((-.74, -.50, -.25, 0, .25, .50, .74), lambda x: .40-.10*x*x)
part('hairback-fringe')(lambda: nape(BACK, lambda x: -1.38, .33))
@part('hair-bob', True)
def _():
    parting(-.22); drape(-.22, lambda s, j: [[(1.22, 0, -.20), (1.16, -.02, -.56), (.92, -.05, -.80)], [(1.18, -.05, -.16), (1.12, -.1, -.50), (.86, -.16, -.72)], [(1.10, -.1, -.05), (1.06, -.14, -.36), (.88, -.18, -.58)], None if s < 0 else [(.98, -.06, .10), (1.02, -.02, -.12), (.98, 0, -.30)]][j], .25, .015, 1)
part('hairback-bob')(lambda: nape((-.86, -.52, -.18, .18, .52, .86), lambda x: -.84+.05*x*x, .30, r=(1.17, .72, 1.0)))
@part('hair-pixie', True)
def _():
    scalp(.66, .10, 1.06)
    for i, (x1, z1, x2, z2, y) in enumerate(((-.30, 1.10, -.86, .52, -.30), (-.40, 1.02, -.84, .34, -.55), (.40, 1.24, 1.02, .62, -.10), (.36, 1.18, .98, .40, -.38), (.30, 1.08, .84, .30, -.66), (.18, .98, .58, .34, -.86))):
        s = 1 if x1 > 0 else -1; strand([(-.36+s*.04, y, .98), (x1, y-.10, z1), ((x1+x2)*.58, y-.14, (z1+z2)*.54), (x2, y-.10 if i < 5 else -.98, z2)], .22, A2 if i % 2 else A, 12, 0, 1, 0, .6)
    for s in (-1, 1):
        for x, y, z0, x1, z1 in ((.97, -.34, .46, 1.02, -.20), (1.0, -.14, .44, 1.10, -.08)): spike((s*x, y, z0), (s*x1, y-.06, z1), .13, .08, A if y > -.2 else A2, (s*.05, 0, 0))
@part('hairback-pixie')
def _():
    ball((0, .22, .18), (1.09, .74, 1.02), A2, 3, .012)
    for x, z in ((-.80, -.56), (-.5, -.72), (.5, -.72), (.80, -.56)): spike((x, .25, .1), (x*1.12, .22, z), .20, .14, A)
def slick(px=0, frame=True):
    """Hair combed back tight, with a loose lock on each side of the face."""
    scalp(.66, .0, 1.05)
    for i in range(13):
        a = pi*(i+.5)/13; x = cos(a); strand([(x*.93, -.56+.18*abs(x), .30+.42*sin(a)), (x*.92, -.42, .52+.50*sin(a)), (x*.62, -.12, .86+.32*sin(a)), (x*.20, .12, 1.14)], .17, A if i % 2 else A2, 10, flat=.45, root=.7, tip=.4)
    if frame:
        for s in (-1, 1): strand([(s*.46, -.84, .74), (s*.86, -.84, .50), (s*1.0, -.74, .05), (s*.94, -.76, -.36), (s*1.04, -.74, -.62)], .085, A, 14, .03, 1.2, s)
@part('hair-ponytail', True)
def _(): slick()
@part('hairback-ponytail')
def _():
    ball((0, .2, .10), (1.05, .74, 1.0), A2, 3, .01)
    for i, (dx, dz, w) in enumerate(((.06, .08, .28), (-.10, -.05, .27), (.12, .02, .24), (.0, -.14, .23))): strand([(.08, .2, 1.16), (.36+dx, .2, 1.62+dz), (.86+dx, .22, 1.38+dz), (1.06+dx, .22, .62), (1.0+dx, .22, -.25), (1.14+dx, .22, -.92-dz)], w, A if i % 2 else A2, 18, .035, 1.6, i, .7, .6)
    tie((.13, .12, 1.24), .20, .085, -.35)
@part('hair-sidebraid', True)
def _():
    parting(-.30)
    drape(-.30, lambda s, j: ([(1.10, 0, -.05), (.98, .05, -.35)] if j < 2 else [(1.02, 0, .02), (.98, .08, -.24)] if j == 2 else None) if s < 0 else [[(1.22, -.1, -.10), (1.12, -.28, -.42)], [(1.18, -.15, -.08), (1.06, -.35, -.42)], [(1.06, -.1, -.02), (1.02, -.2, -.40)], [(.98, -.05, .08), (1.06, -.05, -.24)]][j], .25, .02, 1)
    end = braid([(1.12, -.62, -.34), (1.14, -.72, -.58), (1.02, -.78, -.86), (.90, -.78, -1.14)], .25, 7); tie(end, .10, .055); tuft(end, -.10, .13, .26)
part('hairback-sidebraid')(lambda: nape((-.6, -.2, .2, .6), lambda x: -.62-.1*x, .30, r=(1.10, .72, 1.02)))
@part('hair-topbun', True)
def _(): slick()
@part('hairback-topbun')
def _():
    ball((0, .2, .10), (1.05, .74, 1.0), A2, 3, .01); ball((0, .1, 1.54), (.46, .42, .40), A2, 3, .01)
    for i in range(5): a = 2*pi*i/5+.4; strand([(.40*cos(a+k*.55)*(1-k*.13), -.02-.09*k, 1.54+.36*sin(a+k*.55)*(1-k*.13)) for k in range(6)], .19, A if i % 2 else A2, 14, flat=.8, root=.6, tip=.3, sides=8)
    for x, z in ((-.50, 1.80), (.50, 1.88)): strand([(x*.5, .0, 1.70), (x*.9, -.02, z+.04), (x*1.15, -.05, z-.06)], .05, A, 8)
    tie((0, .08, 1.20), .27, .07)
@part('hair-gajra', True)
def _():
    parting(-.26); drape(-.26, lambda s, j: [[(1.08, .05, -.05), (.95, .2, -.32)], [(1.08, .02, -.05), (.98, .15, -.32)], [(1.0, .02, .02), (1.02, .12, -.24)], None][j], .24, .01, 1)
    strand([(-.10, -.92, .84), (.42, -1.0, .72), (.80, -.92, .42), (.93, -.86, .05)], .15, A, 12)
    strand([(-.80, -.80, .42), (-.98, -.76, .05), (-.92, -.78, -.34), (-1.0, -.76, -.56)], .07, A, 12, .03, 1.2)
@part('hairback-gajra')
def _():
    ball((0, .2, .10), (1.06, .74, 1.0), A2, 3, .01); c = (.96, .10, -.56); ball(c, (.36, .32, .35), A2, 2, .02)
    for i in range(7): a = 2*pi*i/7; strand([(c[0]+.27*cos(a), -.12, c[2]+.27*sin(a)), (c[0]+.29*cos(a+.8), -.24, c[2]+.29*sin(a+.8)), (c[0]+.16*cos(a+1.7), -.32, c[2]+.16*sin(a+1.7)), (c[0], -.34, c[2])], .13, A if i % 2 else A2, 8, flat=.7, root=.6)
    random.seed(8)
    for i in range(11):
        a = 2*pi*i/11; x, z = c[0]+.42*cos(a), c[2]+.42*sin(a)
        for k in range(5): b = 2*pi*k/5+i; ball((x+.062*cos(b), -.20, z+.062*sin(b)), (.058, .035, .058), WHITE, 2, .03)
        ball((x, -.24, z), (.03,)*3, GREY, 2)
@part('hair-halfup', True)
def _():
    scalp(.66, .0, 1.05)
    for i in range(11):
        a = pi*(i+.5)/11; x = cos(a); strand([(x*.90, -.60+.2*abs(x), .34+.40*sin(a)), (x*.86, -.42, .56+.48*sin(a)), (x*.56, -.12, .92+.28*sin(a)), (x*.18, .12, 1.18)], .20, A if i % 2 else A2, 10, flat=.45, root=.7, tip=.4)
    for s in (-1, 1):
        for P, w, m in (([(.92, -.05, .52), (1.14, -.1, .15), (1.16, -.12, -.45), (1.04, -.14, -.92), (1.14, -.14, -1.34)], .25, A2), ([(.90, -.34, .46), (1.06, -.38, .10), (1.06, -.38, -.40), (.96, -.40, -.78), (1.05, -.40, -1.14)], .20, A), ([(.44, -.84, .74), (.84, -.84, .48), (.98, -.76, .05), (.93, -.76, -.34), (1.04, -.74, -.60)], .085, A)): strand([(s*x, y, z) for x, y, z in P], w, m, 16, s*.045, 1.8, w*9)
@part('hairback-halfup')
def _():
    nape(BACK, lambda x: -1.44+.06*x*x, .33, .05, 1.5); tie((0, .1, 1.24), .17, .07); ball((0, .1, 1.52), (.34, .30, .30), A, 2, .04)
    for i in range(4): a = 2*pi*i/4+.3; strand([(.29*cos(a+k*.6)*(1-k*.14), -.02-.07*k, 1.52+.27*sin(a+k*.6)*(1-k*.14)) for k in range(6)], .15, A if i % 2 else A2, 12, flat=.8, root=.6, tip=.3, sides=8)
def coils(seed, spots, r, m=(A, A2)):
    random.seed(seed)
    for i, (x, y, z) in enumerate(spots): ball((x, y, z), (r*random.uniform(.9, 1.12),)*3, m[i % 2], 2, .05, (random.random()*3, random.random()*3, 0))
@part('hair-afro', True)
def _():
    scalp(.62, .05); S_ = []
    for ring_, (r, y, n) in enumerate(((1.0, -.50, 13), (1.12, -.30, 14))): S_ += [(r*cos(a), y, .34+r*.74*sin(a)) for a in [-.12 + (pi+.24)*i/(n-1) for i in range(n)]]
    S_ += [(x, on(x, .72)+.0, .70+.05*(i % 2)) for i, x in enumerate((-.66, -.44, -.22, 0, .22, .44, .66))] + [(x, -.62+.1*abs(x), z) for z, X in ((.98, (-.62, -.31, 0, .31, .62)), (1.22, (-.7, -.42, -.14, .14, .42, .7)), (1.44, (-.45, -.15, .15, .45))) for x in X]
    coils(3, S_, .215)
@part('hairback-afro')
def _():
    ball((0, .3, .50), (1.18, .7, 1.12), A2, 3, .03); S_ = []
    for r, n in ((1.18, 21), (.92, 15)): S_ += [(r*cos(a), .2-(.2 if r < 1 else 0), .50+r*.95*sin(a)) for a in [-.62 + (pi+1.24)*i/(n-1) for i in range(n)]]
    coils(4, S_, .235)


# ---- facial hair
@part('beard-moustache')
def _():
    for s in (-1, 1): spike((s*.02, -1.10, -.17), (s*.44, -1.02, -.13), .085, .07, A, (0, -.02, -.07), ((0, .85), (.35, 1.1), (.72, .7)))
def beard_mesh(outer, hole, thick, rows=6, comb=.028):
    """A beard that runs all the way round the mouth, combed outwards from it. outer: its edge, once round."""
    n = len(outer); cx, cz, rx, rt, rb = hole; V, F = [], []
    for i, (x, z) in enumerate(outer):
        t = math.atan2((z-cz)/.8, x-cx); hx, hz = cx + rx*cos(t), cz + (rt if sin(t) > 0 else rb)*sin(t)
        for j in range(rows):
            u = j/(rows-1); px, pz = hx+(x-hx)*u, hz+(z-hz)*u
            full = min(1, sqrt((x-hx)**2+(z-hz)**2)/.42); lift = thick*full*sin(pi*min(1, .12+u*.88))**.6 + comb*full*(-1)**i*(.3 + 1.1*u if j else .3)
            hang = 1.12 if pz > -.3 else 1.75; r2 = (px/1.10)**2 + (pz/hang)**2; V.append((px, -RY*sqrt(max(.10, 1-r2))-.05-lift, pz))
    for i in range(n):
        k = (i+1) % n
        for j in range(rows-1): F += [(i*rows+j, k*rows+j, k*rows+j+1), (i*rows+j, k*rows+j+1, i*rows+j+1)]
    o = mesh('beard', V, F, A); o.data.materials.append(A2)
    for q in o.data.polygons: q.material_index = 1 if (q.index//(2*(rows-1))) % 2 else 0
def smooth_line(P, n):
    """n points along a soft curve through P."""
    out_ = []
    for i in range(n):
        t = i/(n-1)*(len(P)-1); k = min(int(t), len(P)-2); f = t-k; p0, p1, p2, p3 = (P[max(0, min(len(P)-1, k+d))] for d in (-1, 0, 1, 2))
        out_.append(tuple(.5*(2*p1[d] + (p2[d]-p0[d])*f + (2*p0[d]-5*p1[d]+4*p2[d]-p3[d])*f*f + (3*p1[d]-p0[d]-3*p2[d]+p3[d])*f**3) for d in (0, 1)))
    return out_
def around(top, low):
    """Mirror the right half (top middle to the side, side to the bottom middle) into a whole edge."""
    half = top + low[1:]; return half + [(-x, z) for x, z in half[::-1][1:-1]]
@part('beard-full')
def _():
    top = smooth_line([(0, -.20), (.22, -.14), (.48, -.13), (.70, -.06), (.84, .10), (.93, .30)], 13)
    low = smooth_line([(.93, .30), (1.04, .10), (1.09, -.25), (1.02, -.62), (.80, -.98), (.44, -1.22), (0, -1.36)], 17)
    beard_mesh(around(top, [(x, z - (.10 if i % 2 and i > 5 else 0)) for i, (x, z) in enumerate(low)]), (0, -.41, .345, .115, .15), .24, 7, .035)
@part('beard-goatee')
def _():
    top = smooth_line([(0, -.225), (.20, -.17), (.40, -.19), (.52, -.32)], 8); low = smooth_line([(.52, -.32), (.54, -.52), (.46, -.80), (.26, -1.02), (0, -1.14)], 10)
    beard_mesh(around(top, low), (0, -.41, .36, .115, .16), .12, 5, .018)
@part('beard-tuft')
def _():
    for x, z, w in ((-.15, -.98, .13), (.15, -.98, .13), (0, -1.16, .17)): spike((x, -.90, -.60), (x*.7, -.98, z), w, .11, A if x else A2)

# ---- headgear
@part('hat-cap', True)
def _():
    M = place((0, .02, .60), (rad(-3), rad(4), rad(34))); prof = [(.05, .90), (.42, .85), (.78, .66), (1.02, .36), (1.12, .10), (1.12, -.03), (1.06, -.05)]
    lathe(prof, 16, A, M, m2=None); ball((0, 0, .91), (.10, .10, .06), B, 2).matrix_world = M
    V, F = [], []; n = 12
    for lay in (0, 1):
        for i in range(n+1):
            a = pi*(i/n); x = cos(a)
            V += [(x*1.02, -.62*sin(a)-.42, .03-lay*.08), (x*.98, -1.55*sin(a)-.42, (.03-.04*sin(a)-.10*x*x*sin(a))-lay*.08)]
    m = 2*(n+1)
    for i in range(n): p = i*2; F += [(p, p+1, p+3, p+2), (m+p, m+p+2, m+p+3, m+p+1), (p+1, m+p+1, m+p+3, p+3)]
    mesh('bill', V, F, B, M); 
    prism([(.20*cos(a), .20*sin(a)+.40) for a in [2*pi*i/8+pi/8 for i in range(8)]], -1.08, -.7, WHITE, M)
@part('hat-beanie', True)
def _():
    M = place((0, .03, .50), (rad(-4), 0, 0)); lathe([(.05, 1.02), (.40, .95), (.80, .72), (1.05, .36), (1.10, .05)], 18, A, M, m2=A2)
    N = 22; V, F = [], []
    for r, z in ((1.08, .20), (1.17, .16), (1.19, -.12), (1.10, -.17)):
        for k in range(N*2): a = pi*k/N; q = r+(.035 if k % 2 else -.02); V.append((q*cos(a), q*.96*sin(a), z))
    for i in range(3): F += [(i*2*N+k, i*2*N+(k+1) % (2*N), (i+1)*2*N+(k+1) % (2*N), (i+1)*2*N+k) for k in range(2*N)]
    mesh('cuff', V, F, B, M); random.seed(2); ball((0, 0, 1.17), (.27,)*3, WHITE, 2, .09).matrix_world = M
@part('hat-straw', True)
def _():
    random.seed(5)
    def wob(i, k, a, r, z):
        if i in (6, 7, 8): z += .15*cos(2*a)*((r-.97)/.6)**1.3 + random.uniform(-.012, .012)
        if i in (7, 8): r *= 1 + [0, -.03, .015, 0, -.045, .01][k % 6]
        return r*cos(a), r*sin(a), z
    M = place((0, .02, .60), (rad(-1), rad(-6), 0)); lathe([(.0, .84), (.44, .80), (.78, .64), (.95, .37), (1.0, .22), (1.02, .02), (1.30, -.02), (1.62, -.03), (1.60, -.085), (1.0, -.06)], 18, A, M, wob, m2=A2)
    lathe([(.98, .33), (1.05, .32), (1.08, .02), (1.0, .0)], 18, B, M)
@part('hat-wizard', True)
def _():
    M = place((0, .02, .60), (rad(-2), rad(-5), 0))
    def bend(i, k, a, r, z): return r*cos(a) + .30*max(0, (z-.7)/1.0)**2, r*sin(a)*.98, z - .10*max(0, (z-.9)/.8)
    lathe([(.0, 1.95), (.20, 1.62), (.42, 1.22), (.66, .80), (.90, .36), (1.02, .04), (1.32, -.03), (1.62, -.10), (1.60, -.15), (1.0, -.06)], 14, A, M, bend, m2=A2)
    lathe([(.95, .32), (1.03, .30), (1.09, .04), (1.0, .02)], 18, B, M); box(.17, .05, .16, B, M @ place((0, -1.09, .17)), .25); box(.10, .05, .09, INKF, M @ place((0, -1.115, .17)), .2)
    for x, y, z, r in ((-.36, -.62, .74, .15), (.30, -.44, 1.08, .11), (.44, -.72, .56, .09)):
        prism([((r if i % 2 == 0 else r*.45)*sin(pi*i/5), (r if i % 2 == 0 else r*.45)*cos(pi*i/5)) for i in range(10)], -.14, .1, B, M @ place((x, y, z), (.35, 0, x*.8)))
@part('hat-crown', True)
def _():
    M = place((.0, 0, .74), (rad(-3), rad(6), 0)); N = 24; V, F = [], []; R = .80
    top = lambda k: .62 if k % 4 == 0 else (.36 if k % 2 else .20)
    for rr in (R, R-.08):
        for k in range(N): a = 2*pi*k/N - pi/2; V += [(rr*cos(a), rr*sin(a), 0), (rr*1.10*cos(a), rr*1.10*sin(a), top(k))]
    m = 2*N
    for k in range(N): j = (k+1) % N; F += [(2*k, 2*j, 2*j+1, 2*k+1), (m+2*k, m+2*k+1, m+2*j+1, m+2*j), (2*k+1, 2*j+1, m+2*j+1, m+2*k+1), (2*k, m+2*k, m+2*j, 2*j)]
    mesh('crown', V, F, AS, M); lathe([(R+.0, .14), (R+.06, .13), (R+.06, .0), (R, -.02)], 24, A2, M)
    for k in range(0, N, 4): a = 2*pi*k/N - pi/2; ball((R*1.11*cos(a), R*1.11*sin(a), .67), (.075,)*3, WHITE, 2, 0).matrix_world = M
    for k in (-3, -1, 1, 3): a = -pi/2 + k*.28; ball((R*1.08*cos(a), R*1.08*sin(a), .16), (.075, .05, .075), BS if k % 3 else CS, 1).matrix_world = M
@part('hat-headphones', True)
def _():
    P = [(1.15*cos(a), .02, .10+1.05*sin(a)) for a in [pi*i/20 for i in range(21)]]; tube(P, .10, A, 6, flat=1.7); tube([(x*.93, y, .10+(z-.10)*.93) for x, y, z in P[3:-3]], .07, INKF, 6, flat=1.7)
    for s in (-1, 1): lathe([(.0, .18), (.20, .18), (.29, .10), (.32, -.02), (.30, -.06)], 12, A, place((s*1.16, -.06, -.02), (0, s*pi/2, 0)) ); lathe([(.31, .0), (.36, -.06), (.36, -.17), (.27, -.21)], 12, INKF, place((s*1.18, -.06, -.02), (0, s*pi/2, 0))); ball((s*1.27, -.40, -.02), (.05, .02, .13), B, 2)
    tube([(-1.22, -.30, -.16), (-1.18, -.72, -.34), (-.86, -1.05, -.48), (-.62, -1.12, -.48)], .035, INKF, 8, smooth=True); ball((-.56, -1.14, -.47), (.11, .08, .075), INKF, 2)
@part('hat-retro', True)
def _():
    P = [(1.12*cos(a), .0, .06+1.09*sin(a)) for a in [pi*(.02+.96*i/28) for i in range(29)]]
    for y in (-.05, .07): tube([(x, y+p*.0, z) for p, (x, _, z) in enumerate(P)], .024, STEEL, 8, smooth=True)
    for s in (-1, 1):
        box(.035, .075, .17, INKF, place((s*1.13, .0, .20)), .3); tube([(s*1.14, -.0, .20), (s*1.19, -.06, .02)], .028, STEEL, 8, smooth=True)
        lathe([(.0, .13), (.19, .13), (.275, .08), (.29, .0), (.25, -.06)], 16, A, place((s*1.07, -.12, -.03), (0, s*pi/2, s*-.35)))
        lathe([(.0, .165), (.10, .165), (.125, .13), (.125, .08)], 16, INKF, place((s*1.07, -.12, -.03), (0, s*pi/2, s*-.35)))
    tube([(-1.12, -.16, -.26), (-1.13, -.2, -.52), (-1.05, -.2, -.80), (-1.10, -.2, -1.02)], .018, INKF, 8, smooth=True)
@part('hat-horns', True)
def _():
    for s in (-1, 1): tube([(s*.52, -.30, .74), (s*.70, -.34, .96), (s*.88, -.36, 1.16), (s*.94, -.36, 1.40), (s*.84, -.36, 1.66)], [.22, .20, .155, .10, .01], A, 7); tube([(s*.52, -.30, .74), (s*.585, -.315, .82)], [.25, .235], B, 7)

# ---- turbans: cloth bands laid round the head, one over the other
def band(pts, outs, h, th, m, taper=None, stripe=None, shear=0):
    """A folded strip of cloth. pts: its middle, outs: which way faces out, h: half height, th: half thickness. stripe: colours in turn along it."""
    V, F, n = [], [], len(pts); sec = ((-1, .15), (-.72, .9), (.0, 1.15), (.72, .9), (1, .15), (0, -.8)); k = len(sec); last = Vector((0, 0, 1))
    for i in range(n):
        p, o = Vector(pts[i]), Vector(outs[i]).normalized(); t = (Vector(pts[min(i+1, n-1)])-Vector(pts[max(i-1, 0)])).normalized(); up = t.cross(o).normalized()
        if up.dot(last) < 0: up = -up
        last = up; s = taper[i] if taper else 1; V += [p + up*u*h*s + o*v*th + t*u*shear for u, v in sec]
    F = [(i*k+j, i*k+(j+1) % k, i*k+k+(j+1) % k, i*k+k+j) for i in range(n-1) for j in range(k)] + [tuple(range(k)), tuple(range((n-1)*k, n*k))]
    o = mesh('band', V, F, m)
    if stripe:
        for x in stripe: o.data.materials.append(x)
        for q in o.data.polygons: q.material_index = 1 + (q.index//k // 2) % len(stripe)
    return o
def rise(u, side, peak, p, skew=0, left=None): s = left if left is not None and u < 0 else side; return s + (peak-s)*(1-abs(u)**p) + skew*u
def wrap(side, peak, w, d, h, th, m, p=2., skew=0, n=16, wob=0, reach=1.75, left=None, stripe=None, shear=0):
    """From behind one ear, over the forehead (peak) and back behind the other. p: 1 is a sharp point, 2+ is round. left: its height on the other side."""
    P, O = [], []
    for i in range(n+1):
        u = -1 + 2*i/n; a = u*reach; z = rise(u, side, peak, p, skew, left) + (random.uniform(-wob, wob) if wob else 0); g = 1 + (random.uniform(-wob, wob)*.5 if wob else 0)
        P.append((w*g*sin(a), .04-d*g*cos(a), z)); O.append((sin(a)/w, -cos(a)/d, .30))
    return band(P, O, h, th, m, None, stripe, shear)
def crown(loc, scale, m, sub=3, jit=.008): # rounded on top, nearly flat below, so it never hangs over the face
    random.seed(3); return ball(loc, scale, m, sub, jit, shape=lambda c: (c.x, c.y, c.z if c.z > 0 else c.z*.12))
def liner(side, peak, m, p=2., skew=0, left=None, r=1.045, n=40, rows=7):
    """The cloth that hugs the head under the first turn, so no gap shows above the ears."""
    V = []
    for k in range(n):
        a = -pi + 2*pi*k/n; z0 = rise(max(-1, min(1, a/1.75)), side, peak, p, skew, left)/(RZ*r)
        for q in range(rows): t = math.asin(max(-.9, min(.95, z0))); t += (pi/2-.02-t)*q/(rows-1); V.append((RX*r*cos(t)*sin(a), .02-RY*r*cos(t)*cos(a), .02+RZ*r*sin(t)))
    return mesh('liner', V, [(k*rows+q, (k+1) % n*rows+q, (k+1) % n*rows+q+1, k*rows+q+1) for k in range(n) for q in range(rows-1)], m)
def fan(at, r, spread, m, edge_, n=15, lean=0, y=.1, pleat=.07, inner=.12):
    """A starched, pleated fan that stands up from at."""
    V, F = [], []
    for i in range(n+1):
        a = rad(lean) + rad(spread)*(i/n-.5); q = -pleat if i % 2 else pleat; R = r*(1-.10*abs(i/n-.5)**2*4)
        for f in (inner, .86, 1): V.append((at[0]+sin(a)*R*f, y+q*f, at[1]+cos(a)*R*f))
    o = mesh('fan', V, [(i*3+j, i*3+3+j, i*3+4+j, i*3+1+j) for i in range(n) for j in range(2)], m); o.data.materials.append(edge_)
    for q in o.data.polygons: q.material_index = q.index % 2
    o.modifiers.new('s', 'SOLIDIFY').thickness = .035
def tail(P, w, m, edge_=None): # a loose end hanging down behind
    pts = list(zip(*[[v for _, v in smooth_line([(k, c[d]) for k, c in enumerate(P)], 9)] for d in range(3)]))
    band(pts, [(.2, -1, 0)]*9, w, .05, m, [.7, .8, .9, .95, 1, 1.03, 1.06, 1.1, 1.12])
    if edge_: x, y, z = pts[-1]; box(w*1.14, .07, .06, edge_, place((x, y-.01, z+.02), (0, 0, 0)), .2)

class Dome: # the shape a tied turban makes: full at the temples, closing over the top, pushed out at the front into the nok
    def __init__(self, w=1.15, d=1.12, z0=.45, H=1.55, nok=.10, full=2.3): self.__dict__.update(w=w, d=d, z0=z0, H=H, nok=nok, full=full)
    def at(self, a, z):
        k = max(.0, 1-max(0, (z-self.z0)/self.H)**self.full)**.5; f = self.nok*max(0, 1-abs(a)/1.1)**2*min(1, k*1.6)
        return Vector((self.w*k*sin(a), .06-(self.d*k+f)*cos(a), z))
    def out(self, a, z):
        e = .01; u = self.at(a+e, z)-self.at(a-e, z); v = self.at(a, z+e)-self.at(a, z-e); return u.cross(v).normalized() if u.length*v.length > 1e-9 else Vector((0, 0, 1))
def larr(D, line, h, th, m, m2, n=20, reach=1.72, span=(-1, 1), stripe=None):
    """One pressed fold. line(u): how high its lower edge runs, h(u): how tall it is. The lower edge stands proud, the upper one goes under the next fold."""
    V, F = [], []; us = sorted({span[0]+(span[1]-span[0])*i/n for i in range(n+1)} | ({0} if span[0] < 0 < span[1] else set())); k = 5
    for u in us:
        a, z = u*reach, line(u)
        for f, t in ((.10, -.02), (0, th*.55), (.05, th), (.55, th*.62), (1, .0)): q = z+h(u)*f; V.append(D.at(a, q)+D.out(a, q)*t)
    F = [(i*k+j, i*k+k+j, i*k+k+j+1, i*k+j+1) for i in range(len(us)-1) for j in range(k-1)]
    o = mesh('larr', V, F, m); o.data.materials.append(m2)
    for x in stripe or (): o.data.materials.append(x)
    for q in o.data.polygons:
        i, j = divmod(q.index, k-1); q.material_index = 1 if j < 2 else 2+(i//2) % len(stripe) if stripe else 0
    return o
def filled(D, m, low=.75, r=.985): # what is under the folds, and the cloth on top
    V = []; N, R = 32, 12
    for j in range(R):
        z = low+(D.z0+D.H*.998-low)*(1-(1-j/(R-1))**1.6)
        for k in range(N): a = -pi+2*pi*k/N; q = D.at(a, z); V.append((q.x*r, .06+(q.y-.06)*r, z))
    return mesh('filled', V, [(j*N+k, j*N+(k+1) % N, j*N+N+(k+1) % N, j*N+N+k) for j in range(R-1) for k in range(N)]+[tuple(range((R-1)*N, R*N))], m)
class Pagg:
    """The Punjabi turban as it really sits: wider than the head and over the ears. Every fold starts at a knot high on the forehead and fans out from there,
    bending down to the ears; the two sides leave a steep, pointed gap over the face. x > 0 is the wearer's left, where the folds are pressed."""
    def __init__(self, w=1.44, up=1.14, down=1.42, zc=.72, knot=1.40, tip=-54, last=36, d=1.24, nok=.06, bow=.17, full=2.35, low=2.1, lean=0):
        self.__dict__.update(w=w, up=up, down=down, zc=zc, knot=knot, tip=tip, last=last, d=d, nok=nok, bow=bow, full=full, low=low, lean=lean) # full, low: how square it is above and below its widest line
    def rim(self, th):
        c, n = cos(rad(th)), sin(rad(th)); e = 2/(self.full if n > 0 else self.low); return self.w*abs(c)**e, self.zc+(self.up if n > 0 else -self.down)*abs(n)**e
    def at(self, s, t, lift=0):
        """s: 0 is the edge over the face, .72 the last fold, 1 straight up over the top. t: 0 at the knot, 1 at the outline (a little more goes round behind)."""
        f, g = min(1, s/.72), max(0, (s-.72)/.28); th = self.tip+(self.last-self.tip)*f**.85 if not g else self.last+(90-self.last)*g
        (x1, z1), (x0, z0), q = self.rim(min(th, 89.9)), (.015, self.knot), min(t, 1); a = math.degrees(math.atan2(z1-z0, x1-x0))
        a += self.bow*160*(.25+.75*sin(pi*f/1.5)) if not g else self.bow*160*.90*(1-g); L = .55*math.hypot(x1-x0, z1-z0)
        x = (1-q)**2*x0+2*q*(1-q)*(x0+L*cos(rad(a)))+q*q*x1; z = (1-q)**2*z0+2*q*(1-q)*(z0+L*sin(rad(a)))+q*q*z1
        b = max(0, min(1, (z-self.zc)/.9+.5)); e = self.low+(self.full-self.low)*b*b*(3-2*b); r = min(1, (abs(x)/self.w)**e+abs((z-self.zc)/(self.up if z > self.zc else self.down))**e); front = (1-r)**.5
        p = Vector((x, -.10-(self.d-.10)*front-self.nok*max(0, 1-math.hypot(x, z-self.knot)/.7)**2, z))+Vector((x/self.w**2, -.9*max(.12, front), (z-self.zc)/1.4)).normalized()*lift
        if t > 1: k = 1-(t-1)*.5; p = Vector((x*k, p.y+(t-1)*2.2, self.zc+(z-self.zc)*k))
        return p
    def tilt(self, p): p.x += self.lean*max(0, p.z-self.knot); return p
def pagg_side(T, sgn, folds, lift, soft=0, stripe=None, n=18):
    """One side. folds: how many pressed folds. soft: 0 for pressed folds, else wrinkles, and how far they run before they fade (1 is all the way)."""
    prof = ((0, 0, 1), (.30, 1, 0), (.7, .7, 0)) if soft else ((0, 0, 1), (.08, .70, 0), (.30, 1, 0), (.68, .85, 0), (.95, .35, 1)); rows = []
    for i in range(folds):
        k, far = (random.uniform(.5, 1.2), soft*random.uniform(.6, 1.2)) if soft else (1, 9); j = random.uniform(-.25, .25) if soft and i else 0
        rows += [((i+f+j*(1-f))/folds*.72, h*k, dark*far*(.5 if soft < 1 else 1), far) for f, h, dark in prof]
    rows += [(.72, .5, 0, 9)]+[(s, .85, 0, 9) for s in (.75, .80, .87, .94, 1)]; ts = [i/n for i in range(n+1)]+[1.06, 1.14]; k = len(ts); V = []
    for s, h, _, far in rows:
        for t in ts: p = T.at(s, t, lift*h*min(1, .18+t*2.2)*max(0, min(1, (far-t)*3+.15))+.02); p.x *= sgn; V.append(T.tilt(p))
    o = mesh('side', V, [(a*k+b, a*k+b+1, a*k+k+b+1, a*k+k+b) for a in range(len(rows)-1) for b in range(k-1)], A)
    for x in (A2 if soft else A3, *(stripe or ())): o.data.materials.append(x)
    for q in o.data.polygons: a, b = divmod(q.index, k-1); q.material_index = 1 if ts[b] < rows[a][2] else 2+b % len(stripe) if stripe else 0
    o.modifiers.new('s', 'SOLIDIFY').thickness = .05
def pagg_knot(T, w=.20, folds=4, lift=.07): # the gathered strip that runs from the knot over the top
    V, n, c = [], 9, folds*3+1
    for i in range(n):
        t = i/(n-1)*1.12; p = T.tilt(T.at(1, t))
        for j in range(c): u = 2*j/(c-1)-1; q = lift*(1 if j % 3 else .35)*(1-abs(u)**6*.8); V.append((p.x+u*w*(.20+.80*min(1, t)**.9), p.y-q-.07*(1-abs(u)**4), p.z+q*.5+.05*(1-abs(u)**4)*min(1, t)))
    o = mesh('knot', V, [(i*c+j, i*c+j+1, i*c+c+j+1, i*c+c+j) for i in range(n-1) for j in range(c-1)], A); o.data.materials.append(A3)
    for q in o.data.polygons: q.material_index = int(q.index % (c-1) % 3 == 0)
    ball((.015, T.at(1, 0).y-.05, T.knot), (.055, .07, .10), A, 2, 0)
def pagg_under(T): # the cloth underneath, which shows as a small triangle
    low = min(.90, T.knot-.42); P = [p for p in (T.at(0, t/40) for t in range(41)) if p.z > low]; V = [(s*(p.x+.05), -.62-.45*(p.z-.8), p.z) for p in P for s in (-1, 1)]
    mesh('under', V, [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(len(P)-1)], B)
def pagg(T, folds=8, lift=.085, other=(11, .05, .6), stripe=None, w=.20):
    """folds: on the wearer's left. other: folds, lift and softness on the other side."""
    random.seed(4); pagg_side(T, 1, folds, lift, stripe=stripe); pagg_side(T, -1, *other, stripe=stripe); pagg_knot(T, w); pagg_under(T)

@part('hat-patiala', True)
def _(): pagg(Pagg()) # wide and round: eight crisp folds on the wearer's left, the other side smooth with fine gathers at the knot
@part('hat-morni', True)
def _(): pagg(Pagg(w=1.52, up=.90, down=1.70, zc=1.02, knot=1.46, tip=-56, last=40, nok=.14, full=3.1, low=1.75, bow=.16), 6, .095, (9, .065, .7), w=.17) # broadest at its flat top and tapering to the ears, with a few wide folds
@part('hat-wattan', True)
def _():
    # round, and covered in fine long wrinkles on both sides instead of pressed folds
    T = Pagg(w=1.40, up=1.20, zc=.70, knot=1.36, nok=.02, full=2.1, bow=.19, last=50); random.seed(9)
    for s in (1, -1): pagg_side(T, s, 15, .060, 1.8)
    pagg_knot(T, .24, 5, .06); pagg_under(T)
@part('hat-amritsari', True)
def _(): pagg(Pagg(w=1.50, up=1.02, knot=1.32, bow=.15, full=2.7), 5, .10, (5, .10), w=.24) # broad, flat folds pressed on both sides
@part('hat-ukstyle', True)
def _(): pagg(Pagg(w=1.24, up=1.02, down=1.30, zc=.66, knot=1.26, bow=.15, d=1.14, nok=.10), 7, .065, (9, .04, .5), w=.14) # small, tight and neat
@part('hat-printed', True)
def _(): pagg(Pagg(), stripe=[A, A, A, B, C, B]) # a striped cloth: the stripes cross the folds
@part('hat-groom', True)
def _():
    # a wedding pagg with a jewelled brooch, a plume and pearls
    T = Pagg(); pagg(T); z = T.knot+.10; y = T.at(1, .2).y-.16
    ball((0, y, z), (.19, .07, .22), B, 2, 0); ball((0, y-.06, z), (.10, .05, .13), CS, 2, 0)
    for k in range(9): a = 2*pi*k/9; ball((.21*sin(a), y-.02, z+.24*cos(a)), (.038,)*3, WHITE, 1, 0)
    for x, h in ((-.17, .46), (.17, .46), (0, .62)): tube([(x*.3, y+.02, z+.2), (x*.8, y+.02, z+h*.6+.1), (x*1.5+.03, y+.08, z+h+.16)], [.03, .09, .01], B if x else WHITE, 6, flat=.45)
    for s in (-1, 1):
        for i in range(1, 17): p = T.at(.30+.06*i/16, i/16, .12); ball((s*p.x, p.y-.02, p.z), (.040,)*3, WHITE, 1, 0)
@part('hat-turla', True)
def _():
    # the bhangra dancer's turban: a starched fan on top and the other end hanging down
    fan((.20, 1.62), .95, 104, A, B, 16, 10, .10, .075)
    tail([(-1.10, .35, .60), (-1.36, .30, .10), (-1.44, .22, -.50), (-1.40, .16, -1.14)], .24, A2, B); pagg(Pagg(w=1.38, up=1.04))
@part('hat-parna', True)
def _():
    # one short checked cloth, tied fast, with its end left loose at the side
    tail([(.92, -.10, .55), (1.22, -.05, .50), (1.36, -.02, .16), (1.40, -.02, -.22)], .15, A, B)
    D = Dome(1.16, 1.08, .42, 1.12, .02, 2.6); filled(D, A2, .85); liner(.10, .68, A2, 2.2)
    for i in range(4): larr(D, lambda u: (.02+.20*i)+(.62+.05*i)*(1-abs(u)**1.9)+(-1)**i*.10*u, lambda u: .44, .10, A, A2, 40, stripe=([A, B, A, A], [A, A, B, A])[i % 2])
    for x, z in ((1.12, .42), (1.16, .62)): ball((x, -.10, z), (.15, .16, .13), A, 2, .015)
@part('hat-dumalla', True)
def _():
    # tall and round, wound in crossing turns, with a plain steel ring
    crown((0, .10, 1.05), (1.0, .92, 1.12), A2); liner(.10, .66, A2, 1.8)
    for i in range(8, -1, -1):
        k = i/8; w = 1.15*sqrt(max(.1, 1-(k*.86)**2.6)); wrap(.16+.195*i, .82+.152*i, w, w*.92, .125, .08, A if i % 2 == 0 else A2, 1.7, .085*(-1)**i)
    M = place((0, -.06, 1.32), (rad(6), 0, 0)); lathe([(1.05, .075), (1.17, .0), (1.05, -.075), (1.0, 0)], 28, STEEL, M)
@part('hat-safa', True)
def _():
    # Rajasthan: big, soft rolls in bright waves of colour, with a long tail
    tail([(.80, .35, .75), (1.24, .30, .25), (1.32, .24, -.45), (1.26, .18, -1.24)], .24, A, B)
    crown((0, .12, 1.0), (1.10, .98, .66), A); liner(.10, .66, A, 2.2)
    turns = ([A, B, C], [B, C, A], [C, A, B])
    for i in range(4, -1, -1): wrap(.22+.215*i, .82+.155*i, 1.20+.05*sin(pi*(i+1)/6)*1.5-.07*max(0, i-2), 1.10-.03*i, .155, .15, A, 2.2, .07, 30, stripe=turns[i % 3], shear=.13)
@part('hat-pheta', True)
def _():
    # Maharashtra: neat slanting folds, gold edges, a fan standing at the side
    fan((-.42, 1.22), 1.0, 84, A, B, 12, -14, .10, .07)
    tail([(.80, .35, .70), (1.18, .30, .25), (1.26, .24, -.25), (1.22, .18, -.85)], .21, A2, B)
    crown((0, .12, .98), (1.06, .98, .62), A2); liner(.10, .68, A2, 2.2, 0, -.02)
    for i in (5, 4, 3, 2, 1, 0): wrap(.34+.17*i, .90+.105*i, 1.13-.03*max(0, i-3), 1.07-.03*i, .12, .085, A if i % 2 == 0 else A2, 2.0, left=.06+.17*i)
    wrap(.23, .79, 1.17, 1.11, .032, .05, B, 2.0, left=-.05); wrap(.76, 1.13, 1.20, 1.11, .032, .05, B, 2.0, left=.48)
@part('hat-mysore', True)
def _():
    # Mysore: smooth silk with crossing gold bands and a jewel at the front
    crown((0, .12, .98), (1.06, .98, .58), A); liner(.08, .66, A, 2.3)
    for i in (3, 2, 1, 0): wrap(.20+.21*i, .80+.15*i, 1.12, 1.06-.03*i, .15, .07, A if i % 2 else A2, 2.2)
    wrap(1.02, 1.00, 1.18, 1.11, .055, .055, B, 2.2, left=.24); wrap(.24, 1.00, 1.18, 1.11, .055, .055, B, 2.2, left=1.02); wrap(.08, .68, 1.12, 1.07, .035, .045, B, 2.2)
    ball((0, -1.17, .98), (.19, .08, .23), B, 2, 0); ball((0, -1.24, .98), (.105, .06, .135), CS, 2, 0); tube([(0, -1.14, 1.18), (.03, -1.12, 1.45), (.12, -1.08, 1.68)], [.05, .10, .01], B, 6, flat=.5)
@part('hat-tuareg', True)
def _():
    # the Sahara: one long indigo cloth in loose turns, and its veil pulled down under the chin
    random.seed(12); crown((0, .12, .96), (1.08, .98, .64), A2, 2, .03); liner(.08, .66, A2, 2.4)
    for side, peak, skew, m in ((.98, 1.22, .10, A2), (.74, 1.12, -.14, A), (.48, .97, .13, A2), (.22, .82, -.08, A)): wrap(side, peak, 1.17, 1.08, .20, .13, m, 2.4, skew, 14, .03)
    for x, z, h, y, m in ((1.12, -1.17, .13, .86, A2), (1.18, -1.02, .14, 1.02, A)):
        P = [(x*sin(a), -y*max(0, cos(a))**.8+.10, z*cos(a)**1.15 + .30*(1-cos(a)) if cos(a) > 0 else .3) for a in [rad(-90+180*i/16) for i in range(17)]]
        band(P, [(px*.6, -1, .15) for px, _, _ in P], h, .11, m)
@part('hat-afghan', True)
def _():
    # Afghanistan: wide and loosely wound round a small cap, one end over the shoulder
    random.seed(15); tail([(.75, .35, .70), (1.20, .28, .25), (1.24, .18, -.45), (1.10, .06, -1.25)], .25, A)
    crown((0, .10, .92), (.72, .70, .66), B, 2, .01); crown((0, .10, .86), (1.06, .96, .40), A2, 2, .02); liner(.06, .66, A2, 2.4)
    for side, peak, skew, w, m in ((.92, 1.20, .12, 1.12, A2), (.72, 1.06, -.20, 1.24, A), (.46, .95, .18, 1.28, A2), (.20, .82, -.08, 1.19, A)): wrap(side, peak, w, w*.90, .175, .16, m, 2.5, skew, 16, .02)
@part('hat-ottoman', True)
def _():
    # the Ottoman court: a huge white bulb of cloth round a tall red cap
    liner(.20, .64, A2, 2.4); M = place((0, .06, .44), (rad(-3), 0, 0)); lathe([(.0, 1.72), (.20, 1.68), (.38, 1.42), (.52, 1.0), (.60, .6)], 14, B, M)
    N = 22; prof = [(.55, 1.12), (.95, 1.06), (1.28, .82), (1.38, .50), (1.26, .20), (1.05, .02), (.95, .0)]; V, F = [], []
    for j, (r, z) in enumerate(prof):
        for k in range(N*2): a = pi*k/N + .30*(j/6); q = r + (.055 if k % 2 else -.035); V.append((q*cos(a), q*.90*sin(a), z + (.20*max(0, -sin(a))**2 if j > 3 else 0)))
    m = 2*N; F = [(j*m+k, j*m+(k+1) % m, j*m+m+(k+1) % m, j*m+m+k) for j in range(len(prof)-1) for k in range(m)]; mesh('bulb', V, F, A, M)
    ball((0, -1.20, .92), (.13, .07, .16), CS, 2, 0); tube([(0, -1.18, 1.04), (-.02, -1.18, 1.36), (.10, -1.14, 1.72)], [.05, .12, .01], WHITE, 6, flat=.4)
@part('hat-gele', True)
def _():
    # the Yoruba head tie: stiff, shiny cloth pleated into a wide fan
    for s, lean, r, y in ((1, 44, 1.42, .16), (-1, -40, 1.22, .22)): fan((s*.10, .78), r, 98, A, B, 11, lean, y, .085, .1)
    fan((.12, .86), 1.12, 120, A2, A, 13, 12, -.02, .07, .1)
    crown((0, .10, .90), (1.06, .96, .40), A2); liner(.14, .70, A2, 2.0, 0, -.02)
    for i, m in ((3, A2), (2, A), (1, A2), (0, A)): wrap(.40+.17*i, .92+.10*i, 1.12, 1.07, .125, .085, m, 2.2, left=.08+.17*i)
    wrap(.29, .81, 1.16, 1.12, .03, .05, B, 2.2, left=-.03)

# ---- eyewear
def rims(P, m, r=.04):
    for s in (-1, 1): tube([(s*(EX+.02)+x*s, -1.13, EZ+z) for x, z in P], r, m, 8, True, True)
BARE = False # under a turban the arms have nowhere to go, so every pair also comes without them
def arms(m, x=.66, z=.18):
    if BARE: return
    for s in (-1, 1): tube([(s*x, -1.10, EZ+z), (s*.92, -.86, EZ+z), (s*1.10, -.25, EZ+z*.8)], .04, m, 6)
ring = lambda rx, rz, n: [(rx*cos(2*pi*i/n), rz*sin(2*pi*i/n)) for i in range(n)]
@part('eyewear-round', True)
def _(): rims(ring(.31, .31, 24), AS, .042); arms(AS, .68, .08); tube([(-.09, -1.13, EZ+.08), (0, -1.16, EZ+.13), (.09, -1.13, EZ+.08)], .036, AS, 8, smooth=True)
def rounded(w, h, c, low=1): # a rectangle with round corners, a little narrower at the bottom if low < 1
    return [((sx*(w-c)+c*cos(a))*(low if sz < 0 else 1), sz*(h-c)+c*sin(a)) for sx, sz, q in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for a in [pi/2*(q+i/5) for i in range(6)]]
@part('eyewear-slim', True)
def _(): rims(rounded(.315, .135, .05, .95), AS, .028); arms(AS, .69, .07); tube([(-.08, -1.13, EZ+.05), (0, -1.16, EZ+.075), (.08, -1.13, EZ+.05)], .024, AS, 8, smooth=True)
@part('eyewear-square', True)
def _(): rims(rounded(.31, .27, .08, .94), AS, .042); arms(AS, .69, .13); tube([(-.08, -1.13, EZ+.09), (0, -1.16, EZ+.12), (.08, -1.13, EZ+.09)], .036, AS, 8, smooth=True)
@part('eyewear-shades', True)
def _():
    P = [(-.31, .17), (.33, .20), (.35, .06), (.24, -.22), (-.12, -.24), (-.29, -.08)]
    for s in (-1, 1): prism([(s*(EX+.02)+x*s, EZ+z) for x, z in P], -1.16, -1.08, LENS); prism([(s*(EX+.02)+x*s*1.0, EZ+z) for x, z in ((-.40, .21), (.38, .25), (.38, .14), (-.40, .11))], -1.19, -1.05, A)
    arms(A, .70, .19)
@part('eyewear-hearts', True)
def _():
    P = [(.021*16*sin(t)**3, .021*(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))+.02) for t in [2*pi*i/32 for i in range(32)]]
    for s in (-1, 1): prism([(s*(EX+.03)+x*.86, EZ+z*.86) for x, z in P], -1.14, -1.09, CS)
    for s in (-1, 1): tube([(s*(EX+.03)+x, -1.13, EZ+z) for x, z in P], .045, AS, 8, True, True)
    arms(AS, .68, .12); tube([(-.08, -1.13, EZ+.08), (.08, -1.13, EZ+.08)], .036, AS, 8, smooth=True)
@part('eyewear-goggles', True)
def _():
    V, F = [], []; xs = [i/8 for i in range(-8, 9)]
    def band(top, bot, y, th, m, X=.86):
        V, F = [], []
        for x in xs: a = x*X; yy = y+.62*a*a; V += [(a, yy, EZ+top(x)), (a, yy, EZ+bot(x)), (a, yy+th, EZ+top(x)), (a, yy+th, EZ+bot(x))]
        for i in range(len(xs)-1): p = i*4; F += [(p, p+1, p+5, p+4), (p, p+4, p+6, p+2), (p+1, p+3, p+7, p+5)]
        F += [(0, 2, 3, 1), (len(V)-4, len(V)-3, len(V)-1, len(V)-2)]; mesh('band', V, F, m)
    edge = lambda x: (1-abs(x)**5)
    band(lambda x: .20+.15*edge(x), lambda x: -.10-.22*edge(x)+.13*math.exp(-(x/.13)**2), -1.15, .14, A); band(lambda x: .14+.13*edge(x), lambda x: -.05-.19*edge(x)+.12*math.exp(-(x/.15)**2), -1.20, .1, BS, .77)
    for s in () if BARE else (-1, 1): tube([(s*.84, -.72, EZ+.05), (s*1.06, -.3, EZ+.06), (s*1.09, .1, EZ+.06)], .12, INKF, 6, flat=.3)
def bare(make):
    def _():
        global BARE
        BARE = True; make(); BARE = False
    return _
for k in ('round', 'slim', 'square', 'shades', 'hearts', 'goggles'): L[f'eyewear-{k}-bare'] = (bare(L[f'eyewear-{k}'][0]), True)
@part('eyewear-patch', True)
def _():
    prism([(EX+x, EZ+z) for x, z in ((-.25, .22), (.27, .22), (.27, -.02), (.12, -.27), (-.08, -.27), (-.25, -.04))], -1.15, -1.06, A)
    P = []
    for i in range(15): t = i/14; x = .99 - 1.58*t; z = -.02 + .98*t if False else EZ+.02+(x-EX)*-.50; P.append((x, fy(x*.98, z*.98)-.05, z))
    tube(P, .035, A2, 6)

# ---- extras
def aid(x, z, r):
    M = place((x, -.99, z), (0, r, x*.7)); box(.19, .025, .07, A, M, .8); box(.07, .034, .062, A2, M, .2)
part('extra-plaster')(lambda: aid(.64, -.13, .45))
@part('extra-freckles')
def _():
    for s in (-1, 1):
        for x, z in ((.46, -.18), (.58, -.13), (.70, -.18), (.52, -.27), (.65, -.28)): ball((s*x, -1.0, z), (.026, .012, .024), A, 2, smooth=True)
@part('extra-blush')
def _():
    for s in (-1, 1): ball((s*.62, -.98, -.21), (.17, .03, .095), AF, 3, 0, (0, 0, s*.4), True)
@part('extra-earrings')
def _():
    for s in (-1, 1): tube([(s*1.10+.115*cos(a), -.12, -.40+.125*sin(a)) for a in [2*pi*i/20 for i in range(20)]], .032, AS, 8, True, True)
@part('extra-scar')
def _():
    line([(-.50, -1.0, .52), (-.44, -1.05, .1), (-.40, -1.02, -.26)], .026, A)
    for z in (.45, -.08, -.20): x = -.44; line([(x-.09, -1.04, z+.02), (x+.10, -1.04, z-.02)], .02, A)

@part('extra-piercing')
def _():
    ball((1.21, -.14, .10), (.045,)*3, AS, 3, smooth=True); ball((1.245, -.13, -.02), (.038,)*3, AS, 3, smooth=True)
    tube([(1.14+.085*cos(a), -.17, -.27+.10*sin(a)) for a in [2*pi*i/20 for i in range(20)]], .026, AS, 8, True, True)
@part('extra-nosering')
def _():
    tube([(.10+.058*cos(a), -1.17-.02*sin(a), -.115+.062*sin(a)) for a in [rad(150+i*15) for i in range(17)]], .02, AS, 8, smooth=True); ball((.05, -1.18, -.085), (.026,)*3, AS, 3, smooth=True)
@part('extra-cigarette')
def _():
    a, d = Vector((.17, -1.06, ZC+.045)), Vector((.40, -.32, -.07)); at = lambda t: a + d*t
    tube([at(0), at(.30)], .052, A, 12, smooth=True, flat=1); tube([at(.30), at(.33)], .054, B, 12); tube([at(.33), at(.92)], .052, WHITE, 12)
    tube([at(.92), at(1.0)], .053, GREY, 9); ball(at(.985), (.045, .045, .045), CS, 2, .06)

@part('extra-lashes')
def _(): # drawn under the eyes, so they only show where they stick out
    for s in (-1, 1):
        for (x0, z0), (x1, z1) in (((.06, .14), (.17, .31)), ((.10, .10), (.255, .245)), ((.12, .05), (.31, .155))): spike((s*(EX+x0), -1.0, EZ+z0), (s*(EX+x1), -1.02, EZ+z1), .034, .02, INK, (s*.012, 0, -.012))
@part('extra-lashesshut')
def _():
    for s in (-1, 1):
        for a in (-25, -52, -80): a = rad(a); spike((s*(EX+.19*cos(a)), -1.02, EZ+.02+.12*sin(a)), (s*(EX+.29*cos(a)+.04), -1.03, EZ+.01+.23*sin(a)), .026, .018, INK)
@part('extra-bindi')
def _(): ball((0, -.945, .47), (.062, .03, .068), AS, 3, smooth=True)
@part('extra-jhumka')
def _():
    for s in (-1, 1):
        x, y = s*1.14, -.20; ball((x, y, -.27), (.07,)*3, AS, 3, smooth=True); ball((x, y-.06, -.27), (.03,)*3, CS, 2, smooth=True)
        lathe([(.02, .10), (.07, .09), (.125, .03), (.15, -.06), (.155, -.10), (.02, -.10)], 12, A, place((x, y, -.45)))
        tube([(x+.155*cos(a), y+.155*sin(a), -.545) for a in [2*pi*i/18 for i in range(18)]], .02, AS, 6, True, True)
        for i in range(8): a = 2*pi*(i+.5)/8; ball((x+.135*cos(a), y+.135*sin(a), -.60), (.032, .032, .04), AS, 2, smooth=True)
@part('extra-bow')
def _():
    M = place((.62, -.86, .98), (0, .42, .25)); c = [ball((s*.21, 0, .0), (.21, .10, .17), A, 2, .02, (0, s*.12, 0), shape=lambda v, s=s: (v.x, v.y, v.z*(.55 + .55*max(0, .3+s*v.x)))) for s in (-1, 1)]
    c += [spike((s*.03, .02, -.02), (s*.20, .02, -.34), .09, .04, A2, (0, 0, 0), ((0, .5), (.6, 1), (.9, .95))) for s in (-1, 1)] + [box(.065, .11, .08, A2, None, .4)]
    for o in c: o.data.transform(M)
@part('extra-flower')
def _():
    M = place((-.80, -.90, .64), (.1, -.1, -.45)); c = [ball((.15*cos(a), 0, .15*sin(a)), (.125, .05, .10), A if i % 2 else A2, 2, .02, (0, -a, 0)) for i, a in enumerate([2*pi*i/6 for i in range(6)])] + [ball((0, -.05, 0), (.085, .05, .085), B, 2, .03)]
    for o in c: o.data.transform(M)

# ---- camera and lights
cam = link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))); S.camera = cam
el = rad(9); target = Vector((0, 0, .68)); cam.location = target + Vector((0, -11*cos(el), 11*sin(el)))
cam.rotation_euler = (target-cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 36*11/4.5
def area(loc, w, power):
    d = bpy.data.lights.new('a', 'AREA'); d.size = w; d.energy = power; o = link(bpy.data.objects.new('a', d))
    o.location = loc; o.rotation_euler = (Vector((0, 0, 0))-o.location).to_track_quat('-Z', 'Y').to_euler()
area((-3.2, -5, 4.2), 2.6, 330); area((4.5, -4, .5), 4, 150); area((-3.5, 3.5, 2.5), 2.6, 150); area((3.5, 3.2, 3), 2.6, 140); area((0, -5, -3), 4, 70)
S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; bg = S.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.68, .68, .68, 1); bg.inputs[1].default_value = .45
S.render.engine = 'CYCLES'; S.cycles.samples = samples; S.cycles.use_denoising = True; S.cycles.device = 'CPU'; S.cycles.max_bounces = 4
S.render.film_transparent = True; S.render.resolution_x = S.render.resolution_y = size; S.view_settings.view_transform = 'Standard'; S.render.use_persistent_data = False
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
fixed = set(S.objects)

for name, (make, hide) in L.items():
    if not any(fnmatch.fnmatch(name, w) for w in want): continue
    for o in list(S.objects):
        if o not in fixed: bpy.data.objects.remove(o)
    random.seed(7); make()
    if not name.startswith('face'):
        h = head('round', 1, GREY); h.is_holdout = hide; h.visible_camera = hide; h.scale = (.6,)*3 if name.startswith('hairback') else (.985,)*3
    S.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
