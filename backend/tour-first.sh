#!/bin/sh
# Makes content/tour-first.js: a small copy of each photo in images/tour/, so the Tour page can show them all at once.
# Run it after adding or changing a photo there: sh backend/tour-first.sh   (needs cwebp)
set -e
cd "$(dirname "$0")/.."
out=$(mktemp)
echo "/* Made by backend/tour-first.sh: small copies of the Tour page photos, shown until the full ones arrive. */" > "$out"
echo "window.TOUR_FIRST = {" >> "$out"
for f in images/tour/*.jpg; do
  [ "$f" = images/tour/paper.jpg ] && continue
  echo "  \"$f\": \"data:image/webp;base64,$(cwebp -quiet -q 50 -resize 240 0 "$f" -o - | base64 | tr -d '\n')\"," >> "$out"
done
echo "};" >> "$out"
cat "$out" > content/tour-first.js
rm "$out"
