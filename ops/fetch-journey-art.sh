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

# name|Canva export URL. These are already 900x1200 JPEGs rendered by Canva;
# the resize step below only normalises them.
ITEMS=(
"01-assessment|https://export-download.canva.com/OvNbM/DAHencOvNbM/-1/0/0001-654cad13bef74b2cb514a31cd241b1ba.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAQYCGKMUH7IWBH45X%2F20261223%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20261223T203107Z&X-Amz-Expires=37153&X-Amz-Signature=594a379b5dc2783e238152cf137c8dd5ca4ef89faf7682b22d116257d3366936&X-Amz-SignedHeaders=host%3Bx-amz-expected-bucket-owner&response-expires=Thu%2C%2024%20Dec%202026%2006%3A50%3A20%20GMT"
"02-shortlist|https://export-download.canva.com/0QWdQ/DAHenQ0QWdQ/-1/0/0001-d44848739d4540689a20e78085a8472b.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAQYCGKMUH7IWBH45X%2F20261224%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20261224T031042Z&X-Amz-Expires=13548&X-Amz-Signature=f4993af50198071a4c2098329f5e7b68bd56afbf676d7308b0bad7ce84ed0704&X-Amz-SignedHeaders=host%3Bx-amz-expected-bucket-owner&response-expires=Thu%2C%2024%20Dec%202026%2006%3A56%3A30%20GMT"
"04-funding-visa|https://export-download.canva.com/bvUZs/DAHenSbvUZs/-1/0/0001-c053227d66294621a2978118c316c975.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAQYCGKMUH7IWBH45X%2F20261224%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20261224T010058Z&X-Amz-Expires=20048&X-Amz-Signature=50c00b021286fa44fc09ecc340556f8df48c63767ccb89727d3817b84883b6a0&X-Amz-SignedHeaders=host%3Bx-amz-expected-bucket-owner&response-expires=Thu%2C%2024%20Dec%202026%2006%3A35%3A06%20GMT"
"05-arrival|https://export-download.canva.com/Jt6EM/DAHenWJt6EM/-1/0/0001-46cac28cc73f440d89abb5e8707ed55d.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAQYCGKMUH7IWBH45X%2F20261223%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20261223T224519Z&X-Amz-Expires=27972&X-Amz-Signature=4e01b788ee4766a6717869c1c36356a58335843cf50af96ee75f31740e52af60&X-Amz-SignedHeaders=host%3Bx-amz-expected-bucket-owner&response-expires=Thu%2C%2024%20Dec%202026%2006%3A31%3A31%20GMT"
)

echo "== download =="
ok=1
for item in "${ITEMS[@]}"; do
  name="${item%%|*}"
  url="${item#*|}"
  big="$url"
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
