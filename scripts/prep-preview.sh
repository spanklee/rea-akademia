#!/bin/sh
# Подготвя статичния преглед (out/ от `npm run build:preview`) за хостинг,
# който не позволява имена с „_“ в началото: _next → nx.
set -e
rm -rf pub && mkdir pub
for f in out/*.html; do
  case "$(basename "$f")" in 404.html|_not-found.html) ;; *) cp "$f" pub/ ;; esac
done
cp -r out/brand pub/brand
cp -r out/_next pub/nx
find pub/nx -name '_*Manifest.js' -delete
find pub -type f \( -name '*.html' -o -name '*.js' -o -name '*.css' \) -exec sed -i -e 's#\./_next/#./nx/#g' -e 's#/_next/static#/nx/static#g' -e 's#"_next/static#"nx/static#g' -e 's#}/_next/#}/nx/#g' {} +
echo "Остатъчни препратки към _next:"; grep -o '.\{20\}_next/.\{20\}' -r pub | head || true
