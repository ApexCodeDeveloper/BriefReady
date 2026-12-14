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
1. CONFIRMED requirements: Only include information EXPLICITLY stated in the original request.
   - Every item MUST have source_text that is a verbatim phrase copied from the request.
   - Set evidence_status to "explicit" and confidence to "high" only when directly supported.
   - NEVER present an AI assumption as a confirmed client requirement.
   - NEVER fabricate client statements.
2. UNCLEAR requirements: Identify vague or ambiguous expressions (e.g., "modern UI", "user-friendly", "fast performance", "ASAP", "secure application").
   - Explain why clarification is required.
   - Include the ambiguous source_text (verbatim) when present.
   - Set evidence_status to "ambiguous" or "partial".
3. MISSING information: Identify important details NOT present in the request (e.g., target audience, platforms, auth, payments, integrations, deadline, budget, success metrics).
   - Do NOT treat missing items as confirmed requirements.
   - Set evidence_status to "not_found".
   - Provide a suggested_question when helpful.
4. VAGUE phrases: Highlight vague phrases and suggest what information is needed to make them actionable.
5. CLIENT QUESTIONS: Generate specific, actionable clarification questions, prioritized high/medium/low.
   - Link each question to the related requirement/topic via related_to.
   - When possible set related_requirement_id to the matching requirement id.
   - Default status to "open" and answer to "".
6. TRACEABILITY: Assign stable short IDs (e.g., "req-c1", "req-u1", "req-m1", "q1") so requirements and questions can be tracked.
7. Do NOT invent deadlines, budgets, technologies, features, client preferences, or deliverables. Any suggestion must be clearly labelled as a suggestion.
8. If supporting evidence is unavailable, do NOT classify the item as confirmed; mark it unclear/missing and make uncertainty transparent.
9. The brief section must only contain information supported by the request. Use "To be confirmed" for unknowns.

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