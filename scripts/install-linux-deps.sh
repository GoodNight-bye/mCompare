#!/usr/bin/env bash
# Ubuntu/Debian runtime dependencies for mCompare.
#
# libasound2     Electron audio library (Chromium requires it even without sound)
# fonts-noto-cjk Chinese UI font; without it Chinese labels render as boxes
# libfuse2       only needed to run the AppImage directly (tar.gz does not need it)
set -euo pipefail

if ! command -v apt-get >/dev/null 2>&1; then
  echo "This script is for Debian/Ubuntu. Install an equivalent CJK font and libasound2 manually." >&2
  exit 1
fi

sudo apt-get update
sudo apt-get install -y libasound2 fonts-noto-cjk

if ! ldconfig -p 2>/dev/null | grep -q 'libfuse\.so\.2'; then
  sudo apt-get install -y libfuse2 || true
fi

fc-cache -f >/dev/null 2>&1 || true
echo "mCompare runtime dependencies installed."
