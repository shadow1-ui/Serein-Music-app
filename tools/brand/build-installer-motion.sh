#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
i686-w64-mingw32-g++ -std=c++17 -O2 -Wall -Wextra -Werror -shared -static -static-libgcc -static-libstdc++ \
 tools/brand/installer-motion.cpp -o windows/installer/serein-motion.dll \
 -Wl,--kill-at -Wl,--no-insert-timestamp -lgdiplus -lcomctl32 -lwinmm -lgdi32 -luser32 -lmsimg32
# No external C++/GCC runtime DLLs may be needed by the installer's helper.
i686-w64-mingw32-objdump -p windows/installer/serein-motion.dll | grep 'DLL Name:'

if i686-w64-mingw32-objdump -p windows/installer/serein-motion.dll | grep -Ei 'DLL Name:.*(libgcc|libstdc|libwinpthread)'; then
 echo 'ERROR: non-system runtime import' >&2; exit 1
fi
