#!/usr/bin/env bash
# Render all Mermaid sources in docs/diagrams to SVG + PNG in dark and light
# token themes. Agent C owns the .mmd sources; this script is shared infra.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIAGRAMS="$ROOT/docs/diagrams"
TOKENS="$ROOT/packages/design-tokens/mermaid"
MMDC="$ROOT/node_modules/.bin/mmdc"

shopt -s nullglob
sources=("$DIAGRAMS"/*.mmd)
if [ ${#sources[@]} -eq 0 ]; then
  echo "[diagrams] no .mmd sources yet in docs/diagrams — nothing to render."
  exit 0
fi

for src in "${sources[@]}"; do
  base="$(basename "$src" .mmd)"
  for theme in dark light; do
    for fmt in svg png; do
      out="$DIAGRAMS/rendered/$base.$theme.$fmt"
      mkdir -p "$DIAGRAMS/rendered"
      bg="$([ "$theme" = dark ] && echo '#0A1628' || echo '#FFFFFF')"
      "$MMDC" -i "$src" -o "$out" -c "$TOKENS/$theme.json" -b "$bg" \
        $([ "$fmt" = png ] && echo "--scale 3") >/dev/null
      echo "[diagrams] rendered $out"
    done
  done
done
echo "[diagrams] done: ${#sources[@]} sources × 2 themes × 2 formats."
