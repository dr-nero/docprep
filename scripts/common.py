"""Shared config for the pre-event smoke tests."""
import os

from openai import OpenAI

LLM_BASE_URL = os.getenv("LLM_BASE_URL", "http://localhost:13305/api/v1")
LLM_API_KEY = os.getenv("LLM_API_KEY", "lemonade")
LLM_MODEL = os.getenv("LLM_MODEL", "Bonsai-8B-gguf")
VLM_MODEL = os.getenv("VLM_MODEL", "Gemma-4-E4B-it-GGUF")
WHISPER_URL = os.getenv("WHISPER_URL", "http://localhost:9010")


def client() -> OpenAI:
    return OpenAI(base_url=LLM_BASE_URL, api_key=LLM_API_KEY)
