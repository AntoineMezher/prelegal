---
name: openrouter-free
description: Use this to write code that calls an LLM through OpenRouter's free model router (openrouter/free) with the OpenAI Python SDK, for text responses or Structured Outputs.
---

# Calling an LLM via OpenRouter (free router)

These instructions let you write code that calls an LLM through OpenRouter, using the `openrouter/free` model. That model routes each request to an available free model.
This is the same approach as the working `pm` project (`backend/app/ai.py`).

## Setup

The OPENROUTER_API_KEY must be set in the .env file in the project root and loaded as an environment variable. Never print, log or commit it.

The uv project must include openai and pydantic:
`uv add openai pydantic`

## Limits to design for

- The free router is rate-limited (roughly 50 requests a day on a $0 balance), and the underlying model can change between calls.
- Keep prompts short, and handle errors and empty responses with a clear message to the user.
- Always set `max_tokens`, so that a runaway model fails fast.

## Code snippets

### Imports, constants and client

```python
import os
from openai import OpenAI
from pydantic import BaseModel

MODEL = "openrouter/free"
MAX_TOKENS = 16000

def client() -> OpenAI:
    return OpenAI(base_url="https://openrouter.ai/api/v1", api_key=os.environ["OPENROUTER_API_KEY"])
```

### Text response

```python
response = client().chat.completions.create(model=MODEL, messages=messages, max_tokens=MAX_TOKENS)
result = response.choices[0].message.content
```

### Structured Outputs response

```python
class MyResponse(BaseModel):
    reply: str

response = client().chat.completions.parse(
    model=MODEL,
    messages=messages,
    response_format=MyResponse,
    max_tokens=MAX_TOKENS,
    # Only route to models that support structured outputs
    extra_body={"provider": {"require_parameters": True}},
)
result_as_object = response.choices[0].message.parsed
```
