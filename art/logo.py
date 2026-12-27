"""The Doods logo ideas, built with the same shapes, materials and lights as the 3D-look characters.
Run: python logo.py OUT_DIR [size] [samples] [idea ...]      (needs: pip install bpy, and parts.py beside this file)"""
import sys, os
ARGS = sys.argv[4:]; sys.argv[4:] = ['none']
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'parts.py')).read()
exec(src)      # shapes, materials, camera and lights; 'none' renders no parts
def rgb(h): return tuple(((v/255+.055)/1.055)**2.4 if v > 10 else v/3294.6 for v in bytes.fromhex(h))
def skin(h, n='skin'): return mat(n, rgb(h), .4, .4, .03)
MOUTH = mat('mouth', rgb('5a1030'), .6, 0, 0); TONGUE = mat('tongue', rgb('ff6f7d'), .4, .4, .02)

def squash(n, w):  # a rounded box shape
    def f(c):
        x, y, z = c; k = (abs(x)**n + abs(y)**n + abs(z)**n)**(-1/n); return x*(1-w)+x*k*w, y, z*(1-w)+z*k*w
    return f
def eyes(x=.42, z=.24, w=.19, h=.28, y=-.98):
    for s in (-1, 1):
        r = (.08, 0, s*.2); ball((s*x, y, z), (w, .07, h), INK, 5, 0, r, True)
        ball((s*x+.06, y-.075, z+.11), (.066, .02, .086), WHITE, 3, 0, (.1, .3, s*.2), True)
def grin(w=.46, d=.46, z=-.20, y=-1.0, bow=.06):
    P = [(w*cos(a), (-d*sin(a) if a else 0)) for a in [pi*i/28 for i in range(29)]]
    top = [(w*(i/10), -bow*(1-(i/10)**2)) for i in range(-9, 10)]
    P = [(x, z+v) for x, v in P + top]
    prism(P, y-.03, y+.2, MOUTH)
    t = ball((0, y+.02, z-d*.98), (w*.62, .09, d*.52), TONGUE, 4, 0, smooth=True); boolean(t, prism(P, y-.2, y+.4, MOUTH), 'INTERSECT')
    for o in [o for o in S.objects if o.name.startswith('prism')][-1:]: bpy.data.objects.remove(o)

def bubble(talks=True):
    m = skin('ffb81f'); random.seed(4)
    b = ball((0, 0, .10), (1.24, .92, 1.02), m, 3, .006, shape=squash(3.4, .8))
    t = spike((-.40, -.10, -.48), (-1.0, -.24, -1.36), .50, .44, m, (.05, 0, -.03), ((0, 1.1), (.45, .80))); boolean(b, t, 'UNION'); bpy.data.objects.remove(t)
    if talks: eyes(.45, .38, .20, .29); grin(.48, .47, -.08)
    else: eyes(.42, .12, .25, .38)
def cans():
    random.seed(9); ball((0, 0, 0), (1.0, .92, .98), skin('ffc02e'), 3, .010); eyes(.37, .16, .18, .27); grin(.40, .40, -.25)
    band = skin('6b4be0', 'band'); pad = skin('4a2fb0', 'pad')
    tube([(1.12*cos(a), 0, .06+1.16*sin(a)) for a in [pi*i/12 for i in range(13)]], .13, band, 6)
    for s in (-1, 1): ball((s*1.12, -.06, -.02), (.24, .36, .40), band, 2, .01); ball((s*.99, -.08, -.02), (.13, .40, .44), pad, 2, .01)
# 'quiet' is the logo in use: desktop/icons, made with 'tauri icon'.
IDEAS = {'bubble': (bubble, (0, -.12), 2.66), 'quiet': (lambda: bubble(False), (0, -.12), 2.66), 'headphones': (cans, (0, .14), 2.85)}
for name, (make, mid, span) in IDEAS.items():
    if ARGS and name not in ARGS: continue
    for o in list(S.objects):
        if o not in fixed: bpy.data.objects.remove(o)
    make()
    turn = Matrix.Rotation(rad(5), 4, 'Y') @ Matrix.Rotation(rad(-9), 4, 'Z')
    for o in S.objects:
        if o not in fixed: o.matrix_world = turn @ o.matrix_world
    target = Vector((mid[0], 0, mid[1])); cam.location = target + Vector((0, -11*cos(el), 11*sin(el)))
    cam.rotation_euler = (target-cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 36*11/span
    S.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
