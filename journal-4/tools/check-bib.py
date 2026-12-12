"""Checks that every \\cite key of the paper is defined exactly once across the .bib files.

Usage (from journal-4/): python tools/check-bib.py
"""
import glob
import re

BIBS = ["references.bib", "sample-ceur.bib"]

tex = "".join(open(f, encoding="utf8").read() for f in glob.glob("sections/*.tex") + ["main.tex"])
cites = set()
for group in re.findall(r"\\cite[pt]?\*?(?:\[[^\]]*\])?\{([^}]*)\}", tex):
    cites |= {c.strip() for c in group.split(",") if c.strip()}

keys = {}
for f in BIBS:
    for k in re.findall(r"@\w+\s*\{\s*([^,\s]+)\s*,", open(f, encoding="utf8").read()):
        keys.setdefault(k, []).append(f)

print("cited:", len(cites), "defined:", len(keys))
print("undefined:", sorted(cites - set(keys)))
print("defined twice:", sorted(k for k, v in keys.items() if len(v) > 1))
print("defined in references.bib but never cited:", sorted(k for k, v in keys.items() if "references.bib" in v and k not in cites))
