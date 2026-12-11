"""Check 1: Lemonade is reachable, list models, time one chat completion."""
import sys
import time

from common import LLM_BASE_URL, LLM_MODEL, client


def main() -> int:
    c = client()
    print(f"Lemonade at {LLM_BASE_URL}")
    try:
        models = [m.id for m in c.models.list().data]
    except Exception as e:  # noqa: BLE001
        print(f"FAIL: cannot reach Lemonade: {e}")
        return 1
    print("Models:", ", ".join(models) or "(none)")
    if LLM_MODEL not in models:
        print(f"WARN: LLM_MODEL={LLM_MODEL} not in list; pull it with lemonade-server")

    t0 = time.time()
    r = c.chat.completions.create(
        model=LLM_MODEL,
        messages=[{"role": "user", "content": "Reply with one short sentence: hello from a local model."}],
        max_tokens=64,
    )
    dt = time.time() - t0
    toks = r.usage.completion_tokens if r.usage else 0
    print("Reply:", r.choices[0].message.content.strip())
    print(f"Latency {dt:.2f}s, {toks} tokens" + (f", {toks / dt:.1f} tok/s" if toks else ""))
    print("PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
