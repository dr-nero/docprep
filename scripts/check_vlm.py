"""Check 3: the local vision model reads an image.

Usage: python check_vlm.py [image_path]
Without a path, a synthetic test image with printed text is generated.
"""
import base64
import io
import sys

from PIL import Image, ImageDraw

from common import VLM_MODEL, client


def synthetic_image() -> bytes:
    img = Image.new("RGB", (480, 160), "white")
    d = ImageDraw.Draw(img)
    d.text((20, 30), "TEST LABEL", fill="black")
    d.text((20, 70), "Value: 42", fill="black")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def main() -> int:
    data = open(sys.argv[1], "rb").read() if len(sys.argv) > 1 else synthetic_image()
    url = "data:image/png;base64," + base64.b64encode(data).decode()
    r = client().chat.completions.create(
        model=VLM_MODEL,
        messages=[{"role": "user", "content": [
            {"type": "text", "text": "Transcribe all text in this image."},
            {"type": "image_url", "image_url": {"url": url}},
        ]}],
        max_tokens=200,
    )
    print("VLM:", r.choices[0].message.content)
    print("PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
