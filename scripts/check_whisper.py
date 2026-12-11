"""Check 4: the local whisper service transcribes audio.

Usage: python check_whisper.py [audio_path]   (default: samples/sample.wav)
Record one on the host with:  arecord -d 5 -f cd samples/sample.wav
"""
import os
import sys

import requests

from common import WHISPER_URL


def main() -> int:
    path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "samples", "sample.wav")
    try:
        print("Health:", requests.get(f"{WHISPER_URL}/health", timeout=5).json())
    except Exception as e:  # noqa: BLE001
        print(f"FAIL: whisper service unreachable at {WHISPER_URL}: {e}")
        return 1
    try:
        f = open(path, "rb")
    except FileNotFoundError:
        print(f"FAIL: {path} not found. Record one on the host: arecord -d 5 -f cd samples/sample.wav")
        return 1
    with f:
        r = requests.post(f"{WHISPER_URL}/transcribe", files={"file": f}, timeout=300)
    r.raise_for_status()
    print("Transcript:", r.json())
    print("PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
