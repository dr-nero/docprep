"""Settings, all from environment variables so the same code runs on any machine."""
import json
import os

# OpenAI-compatible endpoint of the local model server. Lemonade's default is port 13305.
BASE_URL = os.environ.get("DOCPREP_LLM_BASE_URL", "http://localhost:13305/api/v1").rstrip("/")
# Model name as the server lists it. Empty = use the first model the server reports.
MODEL = os.environ.get("DOCPREP_MODEL", "")
# Extra fields merged into every chat request, e.g. to switch thinking off for a given model.
EXTRA_BODY = json.loads(os.environ.get("DOCPREP_EXTRA_BODY", "{}"))
# Send uploaded images to the model's vision input. Off = images are answered with the sample result.
VISION = os.environ.get("DOCPREP_VISION", "1") == "1"
# If reading an image fails (or VISION is off), use the bundled synthetic lab text instead of an error.
IMAGE_SAMPLE_FALLBACK = os.environ.get("DOCPREP_IMAGE_SAMPLE_FALLBACK", "1") == "1"
TIMEOUT_S = float(os.environ.get("DOCPREP_TIMEOUT_S", "120"))
