"""The LLM call: OpenRouter's free model router through the OpenAI SDK, with Structured Outputs."""

import os

from openai import OpenAI, OpenAIError
from pydantic import BaseModel, ValidationError

MODEL = "openrouter/free"
MAX_TOKENS = 16000


class FieldUpdate(BaseModel):
    name: str
    value: str


class PartyUpdate(BaseModel):
    party: int
    company: str | None
    name: str | None
    title: str | None
    notice_address: str | None


class AssistantTurn(BaseModel):
    """What the model returns each turn: its reply plus anything it learned for the document."""

    reply: str
    document_id: str | None
    field_updates: list[FieldUpdate]
    party_updates: list[PartyUpdate]


class AIUnavailable(Exception):
    pass


def complete(messages: list[dict[str, str]]) -> AssistantTurn:
    client = OpenAI(base_url="https://openrouter.ai/api/v1", api_key=os.environ["OPENROUTER_API_KEY"])
    try:
        response = client.chat.completions.parse(
            model=MODEL,
            messages=messages,
            response_format=AssistantTurn,
            max_tokens=MAX_TOKENS,
            # Only route to models that support structured outputs.
            extra_body={"provider": {"require_parameters": True}},
        )
    except (OpenAIError, ValidationError) as error:
        raise AIUnavailable(str(error)) from error
    parsed = response.choices[0].message.parsed
    if parsed is None:
        raise AIUnavailable("The model returned no structured response")
    return parsed
