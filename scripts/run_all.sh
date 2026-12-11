#!/bin/sh
# Run all smoke tests; continue on failure and summarize.
cd "$(dirname "$0")"
status=0
for s in check_lemonade check_toolcall check_vlm check_whisper; do
  echo "=== $s ==="
  python "$s.py" || { echo ">>> $s FAILED"; status=1; }
done
exit $status
