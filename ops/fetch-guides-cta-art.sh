#!/usr/bin/env bash
# Fetch the guide card covers and the Ready to Begin backdrop from Canva.
#
# The URLs below are signed exports and expire within hours of being issued.
# Re-run only with fresh URLs; an expired one returns 403 and the script stops.
#
# The server has neither Pillow nor ImageMagick, so the exports are requested
# from Canva at their final size and copied through unchanged.
set -u
cd "$(dirname "$0")/.." || exit 1

RAW=/tmp/guides-cta-art
mkdir -p public/media/guides public/media/cta "$RAW"

# destination path|Canva export URL
ITEMS=(
"public/media/guides/public-vs-private.jpg|https://export-download.canva.com/wSw8g/DAHenjwSw8g/-1/0/0001-72cea72945b24efeb44a9d19c7f270b8.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAQYCGKMUH7IWBH45X%2F20261223%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20261223T125148Z&X-Amz-Expires=68890&X-Amz-Signature=7667fbc1754bcb11d71cb79434a11d75e6aff71a8c317df4cab5d287b9296fa0&X-Amz-SignedHeaders=host%3Bx-amz-expected-bucket-owner&response-expires=Thu%2C%2024%20Dec%202026%2007%3A59%3A58%20GMT"
"public/media/guides/top-10-universities.jpg|https://export-download.canva.com/28uDE/DAHenj28uDE/-1/0/0001-316875270d064dc8a51be544a5588d9e.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAQYCGKMUH7IWBH45X%2F20261224%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20261224T040713Z&X-Amz-Expires=13797&X-Amz-Signature=3aeff42af0a3c3743224bf3a38c60d3b6cc8d08ccc9a552fb8707a2fc2968315&X-Amz-SignedHeaders=host%3Bx-amz-expected-bucket-owner&response-expires=Thu%2C%2024%20Dec%202026%2007%3A57%3A10%20GMT"
"public/media/cta/scenery.jpg|https://export-download.canva.com/8NbIY/DAHenr8NbIY/-1/0/0001-fb9af40b2ccb4f568ca8f128d28ebea4.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAQYCGKMUH7IWBH45X%2F20261223%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20261223T101129Z&X-Amz-Expires=78396&X-Amz-Signature=918989d7c8dae8d19fe054709ae76f7b2592ee161cb07744975a408fb5375748&X-Amz-SignedHeaders=host%3Bx-amz-expected-bucket-owner&response-expires=Thu%2C%2024%20Dec%202026%2007%3A58%3A05%20GMT"
)

echo "== download =="
ok=1
i=0
for item in "${ITEMS[@]}"; do
  dest="${item%%|*}"
  url="${item#*|}"
  i=$((i + 1))
  code=$(curl -sS -L -o "$RAW/$i.jpg" -w '%{http_code}' "$url" || echo 000)
  size=$(stat -c%s "$RAW/$i.jpg" 2>/dev/null || echo 0)
  echo "$dest http=$code bytes=$size"
  [ "$code" = "200" ] && [ "$size" -gt 20000 ] || ok=0
done

if [ "$ok" != "1" ]; then
  echo "STOP: at least one image did not come down. Nothing written."
  exit 1
fi

echo "== place =="
i=0
for item in "${ITEMS[@]}"; do
  dest="${item%%|*}"
  i=$((i + 1))
  cp "$RAW/$i.jpg" "$dest"
  echo "$dest $(stat -c%s "$dest")"
done

rm -rf "$RAW"
echo "== done =="
