#!/usr/bin/env bash
# Cut a poster frame out of the hero clip, so the banner shows a still
# immediately instead of a blank field while the video loads.
#
# The frame is taken a second in, not at 0s: the very first frame of this clip
# is a dark fade-in and makes a poor still.
set -u
cd "$(dirname "$0")/.." || exit 1

SRC=public/media/bannerVideo.mp4
OUT=public/media/hero-poster.jpg

[ -f "$SRC" ] || { echo "STOP: $SRC not found."; exit 1; }
echo "source: $SRC $(stat -c%s "$SRC") bytes"

if command -v ffmpeg >/dev/null; then
  ffmpeg -loglevel error -y -ss 1 -i "$SRC" -frames:v 1 -vf scale=1600:-2 -q:v 4 "$OUT" \
    && echo "poster: $OUT $(stat -c%s "$OUT") bytes" \
    || { echo "STOP: ffmpeg could not read a frame."; exit 1; }
else
  echo "STOP: ffmpeg is not installed on this server."
  echo "Install it, or take a still from the clip by hand and save it as $OUT."
  exit 1
fi
