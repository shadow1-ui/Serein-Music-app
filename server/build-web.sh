#!/bin/bash
# Serein web version: copies the shared web UI into public/ (served by the same Cloudflare Worker that runs the API)
# deploy: npx wrangler d1 create pulse  → put the id into wrangler.toml → npx wrangler d1 execute pulse --remote --file schema.sql
#         ./build-web.sh && npx wrangler deploy      (Google sign-in: npx wrangler secret put GOOGLE_ID / GOOGLE_SECRET)
set -e
cd "$(dirname "$0")"
rm -rf public && mkdir public
cp -r ../web/* public/
rm -f "public/Start-Serein.bat" "public/Start-PULSE.bat" public/server.ps1 public/start-mac-linux.sh "public/КАК ЗАПУСТИТЬ.txt"
printf "window.PULSE_WEB = true;\nwindow.PULSE_API = '';\nwindow.PULSE_DISCORD_APP_ID = '1564268187745394718';\n" > public/config.js
find public -maxdepth 1 -name "*.txt" -delete
cp icon-192.png public/icon-192.png
cp pages/*.html public/
cat > public/manifest.webmanifest <<'M'
{"name":"Serein","short_name":"Serein","start_url":"/","display":"standalone","background_color":"#07080a","theme_color":"#07080a","icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"brand/icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"}]}
M
sed -i 's#<link rel="icon"#<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-192.png"><link rel="icon"#' public/index.html
echo "web build ready: $(du -sh public | cut -f1)"
