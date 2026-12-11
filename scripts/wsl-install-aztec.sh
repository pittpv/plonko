#!/usr/bin/env bash
set -euo pipefail
export NON_INTERACTIVE=1
export NO_NEW_SHELL=1
export VERSION=6.1.0

echo "disk:"
df -h /

major=0
if command -v node >/dev/null 2>&1; then
  major=$(node -v | tr -d v | cut -d. -f1)
fi
if [ "$major" -lt 24 ]; then
  arch=$(uname -m)
  case "$arch" in
    x86_64) pkg=node-v24.16.0-linux-x64.tar.xz ;;
    aarch64) pkg=node-v24.16.0-linux-arm64.tar.xz ;;
    *) echo "unsupported arch: $arch" >&2; exit 1 ;;
  esac
  echo "installing Node 24.16.0 ($pkg)"
  curl -fsSL "https://nodejs.org/dist/v24.16.0/$pkg" -o /tmp/node.tar.xz
  tar -xJf /tmp/node.tar.xz -C /usr/local --strip-components=1
  export PATH="/usr/local/bin:$PATH"
fi
echo "node $(node -v)"

curl -fsSL "https://install.aztec.network/${VERSION}" -o /tmp/aztec-install.sh
bash /tmp/aztec-install.sh

export PATH="$HOME/.aztec/current/bin:$HOME/.aztec/bin:$PATH"
profile="$HOME/.profile"
if [ -f "$profile" ] && ! grep -q '.aztec/current/bin' "$profile"; then
  printf '\nexport PATH="$HOME/.aztec/current/bin:$HOME/.aztec/bin:$PATH"\n' >> "$profile"
fi
echo "aztec $(aztec --version)"
echo "nargo $(aztec-nargo --version)"
