#!/usr/bin/env bash
# Atualiza somente os caminhos do catálogo, preservando outros projetos do Pages.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
git fetch origin refs/heads/gh-pages
previous=$(git rev-parse --verify 'FETCH_HEAD^{commit}')
source_commit=$(git rev-parse --verify 'HEAD^{commit}')
paths=(index.html acervo-2026.html korino-2027 stickers_data.js stickers_data.json thumbnails outputs .nojekyll README.md)
for item in "${paths[@]}"; do
  git cat-file -e "$source_commit:$item"
done
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
export GIT_INDEX_FILE="$stage/index"
git read-tree "$previous"
git restore --source="$source_commit" --staged -- "${paths[@]}"
tree=$(git write-tree)
if [ "$tree" = "$(git rev-parse "$previous^{tree}")" ]; then
  echo "O catálogo já está atualizado."
  exit 0
fi
commit=$(git commit-tree "$tree" -p "$previous" -m "deploy: atualizar coleção de adesivos da KeyCore")
git push origin "$commit:refs/heads/gh-pages"
echo "Publicação enviada para https://keycoresh.github.io/stickers-keycore/"
