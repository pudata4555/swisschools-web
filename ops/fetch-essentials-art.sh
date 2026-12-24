#!/usr/bin/env bash
# Fetch the Essentials section artwork from Canva and write it into
# public/media/essentials.
#
# The URLs below are signed exports and expire within hours of being issued.
# Re-run only with fresh URLs; an expired one returns 403 and the script stops.
set -u
cd "$(dirname "$0")/.." || exit 1

OUT=public/media/essentials
RAW=/tmp/essentials-art
mkdir -p "$OUT" "$RAW"

# name|Canva export URL. The four panel images are 800x450 (16:9); the backdrop
# is 1920x1080 and sits pinned behind the stacking panels.
ITEMS=(
"masters|https://export-download.canva.com/lBUmc/DAHenSlBUmc/-1/0/0001-bb744a7abb4241bf8baca95da94457a8.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAQYCGKMUH7IWBH45X%2F20261223%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20261223T125325Z&X-Amz-Expires=64237&X-Amz-Signature=4424333cda60d602edb204c2f05df1720f71d1bbdb994d6a66c3538b7211c65a&X-Amz-SignedHeaders=host%3Bx-amz-expected-bucket-owner&response-expires=Thu%2C%2024%20Dec%202026%2006%3A44%3A02%20GMT"
"bachelors|https://export-download.canva.com/FE8bY/DAHenQFE8bY/-1/0/0001-0b18e554c5214b73b800f9763eb81e82.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAQYCGKMUH7IWBH45X%2F20261224%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20261224T011348Z&X-Amz-Expires=21767&X-Amz-Signature=b3b69dad4782a6436fd00f12210631a4529e16ca41180b11587593fd24183e25&X-Amz-SignedHeaders=host%3Bx-amz-expected-bucket-owner&response-expires=Thu%2C%2024%20Dec%202026%2007%3A16%3A35%20GMT"
"doctoral|https://export-download.canva.com/sz9wg/DAHenbsz9wg/-1/0/0001-ab105633ffc447ca894cdbe295cb2374.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAQYCGKMUH7IWBH45X%2F20261223%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20261223T180606Z&X-Amz-Expires=46082&X-Amz-Signature=95b6c2d4fe2611389602463c1248f6149ed644b0d64f53a526ec04f073f39188&X-Amz-SignedHeaders=host%3Bx-amz-expected-bucket-owner&response-expires=Thu%2C%2024%20Dec%202026%2006%3A54%3A08%20GMT"
"institutions|https://export-download.canva.com/D5VPw/DAHenbD5VPw/-1/0/0001-f1f1e1a266124924846fdb452a621d5c.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAQYCGKMUH7IWBH45X%2F20261223%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20261223T151513Z&X-Amz-Expires=57702&X-Amz-Signature=5dd038876c1483814fbd0daf43fbe59afb390846586801b5d23f0b9a6cfe5477&X-Amz-SignedHeaders=host%3Bx-amz-expected-bucket-owner&response-expires=Thu%2C%2024%20Dec%202026%2007%3A16%3A55%20GMT"
"backdrop|https://export-download.canva.com/uGQVs/DAHenTuGQVs/-1/0/0001-497d64a573754099a1bfa407c2a088a3.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAQYCGKMUH7IWBH45X%2F20261223%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20261223T141749Z&X-Amz-Expires=62260&X-Amz-Signature=bd1e0e23afd0a8cb475e00106d97625e54059cf8221a7570beeb5b57b7cde7d5&X-Amz-SignedHeaders=host%3Bx-amz-expected-bucket-owner&response-expires=Thu%2C%2024%20Dec%202026%2007%3A35%3A29%20GMT"
)

echo "== download =="
ok=1
for item in "${ITEMS[@]}"; do
  name="${item%%|*}"
  url="${item#*|}"
  code=$(curl -sS -L -o "$RAW/$name.jpg" -w '%{http_code}' "$url" || echo 000)
  size=$(stat -c%s "$RAW/$name.jpg" 2>/dev/null || echo 0)
  echo "$name http=$code bytes=$size"
  [ "$code" = "200" ] && [ "$size" -gt 20000 ] || ok=0
done

if [ "$ok" != "1" ]; then
  echo "STOP: at least one image did not come down. Nothing written."
  exit 1
fi

echo "== normalise =="
if python3 -c 'import PIL' 2>/dev/null; then
  python3 - "$RAW" "$OUT" <<'PY'
import sys, os
from PIL import Image
raw, out = sys.argv[1], sys.argv[2]
sizes = {"masters": (800, 450), "bachelors": (800, 450), "doctoral": (800, 450),
         "institutions": (800, 450), "backdrop": (1920, 1080)}
for name, (tw, th) in sizes.items():
    im = Image.open(os.path.join(raw, name + ".jpg")).convert("RGB")
    w, h = im.size
    # centre-crop to the target ratio, then resize
    r = tw / th
    cw, ch = min(w, int(h * r)), min(h, int(w / r))
    im = im.crop(((w - cw) // 2, (h - ch) // 2, (w - cw) // 2 + cw, (h - ch) // 2 + ch))
    im = im.resize((tw, th), Image.LANCZOS)
    p = os.path.join(out, name + ".jpg")
    im.save(p, quality=82, optimize=True, progressive=True)
    print(name, os.path.getsize(p))
PY
elif command -v convert >/dev/null; then
  for spec in masters:800x450 bachelors:800x450 doctoral:800x450 \
              institutions:800x450 backdrop:1920x1080; do
    name="${spec%%:*}"; dim="${spec#*:}"
    convert "$RAW/$name.jpg" -resize "$dim^" -gravity center -extent "$dim" \
      -quality 82 -interlace Plane "$OUT/$name.jpg"
    echo "$name $(stat -c%s "$OUT/$name.jpg")"
  done
else
  # Canva already exported at the target sizes, so placing them as they are is
  # correct; only the recompression is skipped.
  echo "no image tooling: copying the exports unchanged"
  cp "$RAW"/*.jpg "$OUT"/
  ls -l "$OUT"
fi

rm -rf "$RAW"
echo "== done =="
ls -l "$OUT"
