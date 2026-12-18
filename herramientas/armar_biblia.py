import json, glob, re, os, sys
SRC = sys.argv[1]; OUT = sys.argv[2]
NOMBRES = ["Génesis","Éxodo","Levítico","Números","Deuteronomio","Josué","Jueces","Rut","1 Samuel","2 Samuel","1 Reyes","2 Reyes","1 Crónicas","2 Crónicas","Esdras","Nehemías","Ester","Job","Salmos","Proverbios","Eclesiastés","Cantares","Isaías","Jeremías","Lamentaciones","Ezequiel","Daniel","Oseas","Joel","Amós","Abdías","Jonás","Miqueas","Nahúm","Habacuc","Sofonías","Hageo","Zacarías","Malaquías","Mateo","Marcos","Lucas","Juan","Hechos","Romanos","1 Corintios","2 Corintios","Gálatas","Efesios","Filipenses","Colosenses","1 Tesalonicenses","2 Tesalonicenses","1 Timoteo","2 Timoteo","Tito","Filemón","Hebreos","Santiago","1 Pedro","2 Pedro","1 Juan","2 Juan","3 Juan","Judas","Apocalipsis"]
ABREV = ["Gn","Éx","Lv","Nm","Dt","Jos","Jue","Rt","1 S","2 S","1 R","2 R","1 Cr","2 Cr","Esd","Neh","Est","Job","Sal","Pr","Ec","Cnt","Is","Jer","Lm","Ez","Dn","Os","Jl","Am","Abd","Jon","Mi","Nah","Hab","Sof","Hag","Zac","Mal","Mt","Mr","Lc","Jn","Hch","Ro","1 Co","2 Co","Gá","Ef","Fil","Col","1 Ts","2 Ts","1 Ti","2 Ti","Tit","Flm","He","Stg","1 P","2 P","1 Jn","2 Jn","3 Jn","Jud","Ap"]
MAY = 'A-ZÁÉÍÓÚÑÜ'
pat = re.compile(r'(?<![\w])([' + MAY + r']{2,})(?=[\s,;:.]+[a-záéíóúñü¿¡(])')
cambios = []
import collections
FREQ = collections.Counter()
for f in glob.glob(os.path.join(SRC, '*.json')):
    for v in json.load(open(f)):
        for w in re.findall(r'(?<=[a-záéíóúñü,;] )([A-Za-zÁÉÍÓÚÑÜáéíóúñü]+)', v['texto']): FREQ[w] += 1
def arreglar(t, ref):
    m = pat.search(t)
    if not m: return t
    w = m.group(1)
    if w in ('JEHOVÁ', 'JAH'): return t
    antes = t[:m.start()]
    if w == 'DIOS' and antes.strip(): return t
    # solo si es la primera palabra en mayúsculas del versículo y no hay otra antes
    if re.search('[' + MAY + r']{2,}', antes): return t
    inicio = (not antes.strip()) or re.search(r'[.:;?!]\s*$', antes)
    cap = w[0] + w[1:].lower()
    nueva = cap if inicio or FREQ[cap] > FREQ[w.lower()] else w.lower()
    cambios.append((ref, w, nueva))
    return t[:m.start()] + nueva + t[m.end():]
libros = []
for i, f in enumerate(sorted(glob.glob(os.path.join(SRC, '*.json')))):
    cod = os.path.basename(f)[3:6]
    vs = json.load(open(f))
    caps = {}
    for v in vs:
        caps.setdefault(v['cap'], {})[v['vers']] = arreglar(v['texto'].strip(), f'{cod} {v["cap"]}:{v["vers"]}')
    datos = []
    for c in sorted(caps):
        n = max(caps[c]); datos.append([caps[c].get(k, '') for k in range(1, n + 1)])
    json.dump(datos, open(os.path.join(OUT, cod + '.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    libros.append({'c': cod, 'n': NOMBRES[i], 'a': ABREV[i], 'k': len(datos), 't': 'AT' if i < 39 else 'NT'})
json.dump(libros, open(os.path.join(OUT, 'libros.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(libros), 'libros;', len(cambios), 'mayúsculas corregidas')
import random; random.seed(1)
for x in random.sample(cambios, 12): print(x)
