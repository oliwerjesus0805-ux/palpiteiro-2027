#!/bin/sh
# Baixa a Zodiak itálica do Fontshare (gratuita, licença FFL em src/fonts/) para src/fonts/. Uso: npm run fonte
set -e
destino="$(cd "$(dirname "$0")/../src/fonts" && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
curl -fsSL -o "$tmp/zodiak.zip" https://api.fontshare.com/v2/fonts/download/zodiak
unzip -q "$tmp/zodiak.zip" -d "$tmp"
cp "$(find "$tmp" -name Zodiak-VariableItalic.woff2 | head -n 1)" "$destino/"
echo "ok: src/fonts/Zodiak-VariableItalic.woff2"
