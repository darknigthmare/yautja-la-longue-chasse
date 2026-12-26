"""Décor de The Isles, modelé dans Blender : remplace les volumes simples de `PROP_SHAPES`.

    <python avec bpy> scripts/blender/decor.py <sortie> <feuille> [objets…]"""
import importlib, os, sys
SHEETS = {'vehicules': ('vehicles', 2048), 'rue': ('street', 2048), 'nature': ('country', 2048), 'interieur': ('indoors', 2048), 'perchoirs': ('perches', 2048)}
out, sheet, only = os.path.abspath(sys.argv[1]), sys.argv[2], sys.argv[3:]
sys.argv = [sys.argv[0], '/', out]
import bpy
import kit
module, size = SHEETS[sheet]; props = importlib.import_module(module).PROPS
kit.export({n: props[n] for n in only} if only else props, sheet if not only else 'essai', out, size if not only else 1024, 20 if not only else 8, lattice=sheet == 'perchoirs')
