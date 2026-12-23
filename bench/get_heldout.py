"""Held-out test sentences for the scanning benchmark: NPS Chat Corpus (Forsyth & Martell 2007),
via NLTK's data mirror. Keeps posts tagged Statement/whQuestion/ynQuestion/Emphasis, letters only, 3-12 words."""
import io, re, sys, urllib.request, zipfile, random
URL = "https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/corpora/nps_chat.zip"
z = zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(URL).read()))
out = []
for n in sorted(z.namelist()):
    if not n.endswith(".xml"): continue
    for cls, txt in re.findall(r'<Post class="(\w+)"[^>]*>([^<]*)<', z.read(n).decode("utf-8", "replace")):
        if cls not in ("Statement", "whQuestion", "ynQuestion", "Emphasis"): continue
        t = re.sub(r"\s+", " ", txt.lower().replace("'", "")).strip()
        if "user" in t or not re.fullmatch(r"[a-z' ]+", t): continue
        if 3 <= len(t.split()) <= 12: out.append(t)
random.Random(0).shuffle(out)
n = int(sys.argv[2]) if len(sys.argv) > 2 else 500
open(sys.argv[1] if len(sys.argv) > 1 else "heldout.txt", "w").write("\n".join(out[:n]) + "\n")
print(len(out), "eligible;", min(n, len(out)), "written")
