# Santa Biblia en la app

Texto: Santa Biblia Reina-Valera 1909 (dominio público), con la ortografía actualizada
por el proyecto RomuloCSR/reina-valera-1909-ortografia-actualizada (CC0), que parte del
archivo de eBible.org. En la app solo se pasaron a minúscula las primeras palabras que
venían en MAYÚSCULAS por la letra capitular de la edición impresa (ej. «EN el principio»);
JEHOVÁ y JAH se dejan como en la Biblia.

- datos/libros.json: libros (c = código, n = nombre, a = abreviatura, k = capítulos, t = AT/NT)
- datos/XXX.json: un libro; lista de capítulos, cada uno una lista de versículos.
- Script que los generó: herramientas/armar_biblia.py
