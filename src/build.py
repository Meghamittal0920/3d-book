"""Bundle the pop-up book into ONE html file that opens straight from disk (no server needed).

ES modules cannot import each other from file://, so each kit module is wrapped in a function scope and its exports
returned as an object; the scene's imports become destructuring of those objects. three.js loads from the CDN.
Run:  python build.py   (writes ../Shinobi Pop-Up Book.html)
"""
import json, re, pathlib

SRC = pathlib.Path(__file__).parent
OUT = SRC.parent / 'Shinobi Pop-Up Book.html'
MODS = ['paper-motion.js', 'paperkit-2d.js', 'paperkit-3d.js', 'paper-sound.js']   # dependency order
var = lambda f: '__M_' + re.sub(r'\W', '_', f[:-3])
IMPORT_RE = re.compile(r"^import\s*\{([^}]*)\}\s*from\s*'(?:\./|papercraft/lib/)([\w-]+\.js)';\s*$", re.M)


def destructure(m):
    names = []
    for part in m.group(1).split(','):
        part = part.strip()
        if not part:
            continue
        a = re.split(r'\s+as\s+', part)
        names.append(a[0] if len(a) == 1 else f'{a[0]}: {a[1]}')
    return f"const {{ {', '.join(names)} }} = {var(m.group(2))};"


def wrap(name, code):
    code = re.sub(r"^import \* as THREE from 'three';\s*$", '', code, flags=re.M)
    code = IMPORT_RE.sub(destructure, code)
    exports = re.findall(r'^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+(\w+)', code, re.M)
    for grp in re.findall(r'^export\s*\{([^}]*)\};?\s*$', code, re.M):
        exports += [x.strip() for x in grp.split(',') if x.strip()]
    code = re.sub(r'^export\s*\{[^}]*\};?\s*$', '', code, flags=re.M)
    code = re.sub(r'^export\s+(?=(?:async\s+)?(?:function|const|let|class))', '', code, flags=re.M)
    uniq = list(dict.fromkeys(exports))
    return f"const {var(name)} = (() => {{\n{code}\nreturn {{ {', '.join(uniq)} }};\n}})();\n"


bundle = ''.join(wrap(f, (SRC / 'lib' / f).read_text(encoding='utf-8')) for f in MODS)
scene = (SRC / 'scene.js').read_text(encoding='utf-8')
scene = re.sub(r"^import \* as THREE from 'three';\s*$", '', scene, flags=re.M)
scene = IMPORT_RE.sub(destructure, scene)
atlas = (SRC / 'atlas.js').read_text(encoding='utf-8')
html = (SRC / 'page.html').read_text(encoding='utf-8')
script = "import * as THREE from 'three';\n" + atlas + '\n' + bundle + '\n' + scene
html = html.replace('/*BUNDLE*/', script)
OUT.write_text(html, encoding='utf-8')
print('wrote', OUT, f'{OUT.stat().st_size / 1e6:.2f} MB')
