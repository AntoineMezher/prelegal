# Prelegal Project

## Overview

This is a SaaS product that lets users draft legal agreements based on templates in the templates directory.
The user can carry out an AI chat to establish which document they want and how to fill in the fields.
The available documents are covered in the catalog.json file in the project root, included here:

@catalog.json

The initial implementation is a front-end-only prototype (the Mutual NDA creator).

## Development process

When instructed to build a feature:
1. Use your Atlassian tools to read the feature instructions from Jira (project key PREL).
2. Develop the feature. Do not skip any step of the feature-dev 7-step process, including the quality review.
3. Thoroughly test the feature with unit tests and integration tests, and fix any issues. Report exactly which tests you ran.
4. Submit a PR using your GitHub tools. Do not merge it and do not push to main: I review and merge.

## AI design

When writing code to make calls to LLMs, use your openrouter-free skill: the OpenAI Python SDK pointed at OpenRouter, with the `openrouter/free` model. Use Structured Outputs so that you can interpret the results and populate fields in the legal document.

There is an OPENROUTER_API_KEY in the .env file in the project root.

## Technical design

The entire project should be packaged into a Docker container.  
The backend should be in backend/ and be a uv project, using FastAPI.  
The frontend should be in frontend/  
The database should use SQLite and be created from scratch each time the Docker container is brought up, allowing for a users table with sign up and sign in.  
Consider statically building the frontend and serving it via FastAPI, if that will work.  
There should be scripts in scripts/ for:  
```bash
# Windows (my machine: Windows 11 on ARM, PowerShell)
scripts/start-windows.ps1
scripts/stop-windows.ps1

# Mac
scripts/start-mac.sh
scripts/stop-mac.sh

# Linux
scripts/start-linux.sh
scripts/stop-linux.sh
```
Backend available at http://localhost:8000

## Color Scheme
- Accent Yellow: `#ecad0a`
- Blue Primary: `#209dd7`
- Purple Secondary: `#753991` (submit buttons)
- Dark Navy: `#032147` (headings)
- Gray Text: `#888888`
