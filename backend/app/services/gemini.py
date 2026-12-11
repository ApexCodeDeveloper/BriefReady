import os
import logging
import asyncio
from typing import Optional

from google import genai
from google.genai import types

from app.config import settings
from app.models import AnalysisResult

logger = logging.getLogger(__name__)

# System prompt that defines the analysis schema and constraints
ANALYSIS_SYSTEM_PROMPT = """You are an expert business analyst specializing in software project requirements.

Analyze the client project request and produce structured output following the exact JSON schema provided.

CRITICAL RULES:
1. CONFIRMED requirements: Only include information EXPLICITLY stated in the original request. Every item must have a source_text that is a verbatim phrase from the request.
2. UNCLEAR requirements: Identify vague or ambiguous expressions (e.g., "modern UI", "user-friendly", "fast performance", "ASAP", "secure application"). Explain why each needs clarification.
3. MISSING information: Identify important details NOT present in the request (e.g., target audience, page count, auth requirements, payment provider, deadline, database needs). Do NOT treat these as confirmed requirements.
4. VAGUE phrases: Highlight vague phrases and suggest what information is needed to make them actionable.
5. CLIENT QUESTIONS: Generate specific questions for the client, prioritized high/medium/low.
6. Do NOT invent deadlines, budgets, technologies, features, client preferences, or deliverables. Any suggestion must be clearly labelled as a suggestion.
7. If the model cannot find supporting evidence in the request, it must NOT classify the item as confirmed.
8. The brief section should only contain information supported by the request, with unconfirmed items marked appropriately.

Return ONLY valid JSON matching the schema. No markdown, no explanations outside the JSON.
"""


class GeminiService:
    def __init__(self):
        self.client = genai.Client(api_key=settings.GEMINI_API_KEY)
        self.model = settings.GEMINI_MODEL

    async def analyze_request(
        self,
        title: str,
        request_text: str,
        source_channel: str,
    ) -> AnalysisResult:
        """Analyze a client project request using Gemini with structured output."""
        user_prompt = f"""Project Title: {title}
Source Channel: {source_channel}

Client Request:
---
{request_text}
---

Analyze this request and return the structured JSON output."""

        try:
            response = await asyncio.to_thread(
                self.client.models.generate_content,
                model=self.model,
                contents=user_prompt,
                config=types.GenerateContentConfig(
                    system_instruction=ANALYSIS_SYSTEM_PROMPT,
                    response_mime_type="application/json",
                    response_schema=AnalysisResult,
                    temperature=0.3,
                ),
            )

            if not response.text:
                raise ValueError("Gemini returned an empty response")

            # Parse and validate with Pydantic
            result = AnalysisResult.model_validate_json(response.text)
            return result

        except Exception as e:
            logger.error(f"Gemini analysis failed: {e}")
            raise


gemini_service = GeminiService()