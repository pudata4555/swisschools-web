#!/usr/bin/env bash
# Fetch the application-journey artwork from Canva and write it into
# public/media/journey at the size the card needs.
#
# The URLs below are signed and expire a few hours after they were issued.
# Re-run only with fresh URLs; an expired one returns 403 and the script stops.
set -u
cd "$(dirname "$0")/.." || exit 1

OUT=public/media/journey
RAW=/tmp/journey-art
mkdir -p "$OUT" "$RAW"

# name|thumbnail URL as Canva issued it. The script asks the same signed
# endpoint for the full 1760x2336 rendition.
ITEMS=(
"01-assessment|https://media.canva.com/v2/image-resize/format:PNG/height:200/quality:100/uri:ifs%3A%2F%2FM%2F1b253e42-8c9a-41e9-9d55-6193e0a4de24/watermark:F/width:150?csig=AAAAAAAAAAAAAAAAAAAAAMyqloB3SodMUUm6GUxfyhJrFvp0LT0pKJlwKj0JYoeT&exp=1798103760&nc=T&osig=AAAAAAAAAAAAAAAAAAAAAMHc1wXulL_R2R1WCHV0gPZnL30dsrLYz9Z0Lej7zp51&signer=media-rpc&token=AAIAAU0AJDFiMjUzZTQyLThjOWEtNDFlOS05ZDU1LTYxOTNlMGE0ZGUyNAAAAAABoqdV_IDAO4dY_qiGUPe8aCERSBMeNRKzpihqvpJzYbrgZp0VYQ&x-canva-quality=thumbnail"
"02-shortlist|https://media.canva.com/v2/image-resize/format:PNG/height:200/quality:100/uri:ifs%3A%2F%2FM%2F014cef46-4cc5-4296-8858-228afcc94253/watermark:F/width:150?csig=AAAAAAAAAAAAAAAAAAAAAL5o5i5SAbiCYtDbNasHi1LLGidOp39Y3bf1fuYlLOMF&exp=1798102496&nc=T&osig=AAAAAAAAAAAAAAAAAAAAAAV0PkhnIJ7xrXasz4SfBn41j3w418iitJeknkBUgr_k&signer=media-rpc&token=AAIAAU0AJDAxNGNlZjQ2LTRjYzUtNDI5Ni04ODU4LTIyOGFmY2M5NDI1MwAAAAABoqdCswDrbscSwfLYHnNYz3CpCrjDaloFumK4R5KN-AqiR8mp1w&x-canva-quality=thumbnail"
"04-funding-visa|https://media.canva.com/v2/image-resize/format:PNG/height:200/quality:100/uri:ifs%3A%2F%2FM%2Fb7e45262-d302-422c-8fef-bd4eeeb87612/watermark:F/width:150?csig=AAAAAAAAAAAAAAAAAAAAAOnk5u8lrHXgptqpEwa6QTh_B-0U0N5IMcpDWWGekdGR&exp=1798102455&nc=T&osig=AAAAAAAAAAAAAAAAAAAAANVWshaoc4jbXp-dfWsZ1DvBQfPpb4_zafkYdKBc4Sz1&signer=media-rpc&token=AAIAAU0AJGI3ZTQ1MjYyLWQzMDItNDIyYy04ZmVmLWJkNGVlZWI4NzYxMgAAAAABoqdCEtjtM9D2CapgKz1K0N4Lr4hS1f3hxqvSsyRxsPnE84_upA&x-canva-quality=thumbnail"
"05-arrival|https://media.canva.com/v2/image-resize/format:PNG/height:200/quality:100/uri:ifs%3A%2F%2FM%2Fdc3adf70-4470-4cd7-a1d6-41861a26b322/watermark:F/width:150?csig=AAAAAAAAAAAAAAAAAAAAALdRhJMQL2tQfObMFmMQhFMbw8tT1phhUslGH-GIExM2&exp=1798103354&nc=T&osig=AAAAAAAAAAAAAAAAAAAAAD3DK-Wsslg2Ya7YEHFEmXVYOXUlVU25Zh7wDnIivPZy&signer=media-rpc&token=AAIAAU0AJGRjM2FkZjcwLTQ0NzAtNGNkNy1hMWQ2LTQxODYxYTI2YjMyMgAAAAABoqdPypBU1Kb2qICmKSQ6-yEQv_2RMdN8byMe0O0HtviZFGC0cg&x-canva-quality=thumbnail"
)

echo "== download =="
ok=1
for item in "${ITEMS[@]}"; do
  name="${item%%|*}"
  url="${item#*|}"
  big="${url/height:200/height:2336}"
  big="${big/width:150/width:1760}"
  big="${big/&x-canva-quality=thumbnail/}"
  code=$(curl -sS -L -o "$RAW/$name.png" -w '%{http_code}' "$big" || echo 000)
  size=$(stat -c%s "$RAW/$name.png" 2>/dev/null || echo 0)
  echo "$name http=$code bytes=$size"
  [ "$code" = "200" ] && [ "$size" -gt 60000 ] || ok=0
done

if [ "$ok" != "1" ]; then
  echo "STOP: at least one image did not come down at full size. Nothing written."
  exit 1
fi

echo "== resize to 900x1200 =="
if python3 -c 'import PIL' 2>/dev/null; then
  python3 - "$RAW" "$OUT" <<'PY'
import sys, os
from PIL import Image
raw, out = sys.argv[1], sys.argv[2]
for name in ("01-assessment","02-shortlist","04-funding-visa","05-arrival"):
    im = Image.open(os.path.join(raw, name + ".png")).convert("RGB")
    w, h = im.size
    # centre-crop to exactly 3:4, then down to the card's size
    tw = min(w, int(h * 3 / 4)); th = min(h, int(w * 4 / 3))
    im = im.crop(((w - tw) // 2, (h - th) // 2, (w - tw) // 2 + tw, (h - th) // 2 + th))
    im = im.resize((900, 1200), Image.LANCZOS)
    p = os.path.join(out, name + ".jpg")
    im.save(p, quality=82, optimize=True, progressive=True)
    print(name, os.path.getsize(p))
PY
elif command -v convert >/dev/null; then
  for name in 01-assessment 02-shortlist 04-funding-visa 05-arrival; do
    convert "$RAW/$name.png" -resize 900x1200^ -gravity center -extent 900x1200 \
      -quality 82 -interlace Plane "$OUT/$name.jpg"
    echo "$name $(stat -c%s "$OUT/$name.jpg")"
  done
else
  echo "STOP: neither python3+Pillow nor ImageMagick is available."
  exit 1
fi

# The first stage used to carry a third-party graphic; it is replaced above.
rm -f "$OUT/01-profile-assessment.jpg"
rm -rf "$RAW"
echo "== done =="
ls -l "$OUT"
