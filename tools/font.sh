cat src/*.js index.html > glyphs.txt
python3 - <<'PY2' >>glyphs.txt
for u in range(0x3041,0x3100):print(chr(u),end='')
for a in range(0xb0,0xd0):
 for b in range(0xa1,0xff):print(bytes([a,b]).decode('euc_jp','ignore'),end='')
PY2
pyftsubset fonts/base.ttf --text-file=glyphs.txt --flavor=woff2 --output-file=fonts/jp.woff2
