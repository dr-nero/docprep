"""Check 2: the local model emits a valid tool call (orchestrator capability)."""
import datetime
import json
import sys

from common import LLM_MODEL, client

TOOLS = [{
    "type": "function",
    "function": {
        "name": "get_time",
        "description": "Get the current local time.",
        "parameters": {"type": "object", "properties": {}, "required": []},
    },
}]


def main() -> int:
    c = client()
    messages = [{"role": "user", "content": "What time is it right now? Use the tool."}]
    r = c.chat.completions.create(model=LLM_MODEL, messages=messages, tools=TOOLS)
    msg = r.choices[0].message
    if not msg.tool_calls:
        print("FAIL: no tool call returned. Content:", msg.content)
        return 1
    call = msg.tool_calls[0]
    print(f"Tool call: {call.function.name}({call.function.arguments})")
    result = datetime.datetime.now().strftime("%H:%M")
    messages += [msg, {"role": "tool", "tool_call_id": call.id, "content": json.dumps({"time": result})}]
    r2 = c.chat.completions.create(model=LLM_MODEL, messages=messages, tools=TOOLS)
    print("Final answer:", r2.choices[0].message.content)
    print("PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
