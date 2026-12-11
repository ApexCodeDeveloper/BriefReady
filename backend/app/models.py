from pydantic import BaseModel, Field
from typing import List, Optional


class ConfirmedRequirement(BaseModel):
    title: str = Field(description="Requirement title")
    description: str = Field(description="Explanation of the requirement")
    source_text: str = Field(description="Original phrase from the request")
    category: str = Field(description="Category: functional, technical, design, timeline, etc.")


class UnclearRequirement(BaseModel):
    title: str = Field(description="Unclear requirement title")
    source_text: str = Field(description="Original phrase from the request")
    reason: str = Field(description="Why clarification is required")


class MissingInformation(BaseModel):
    title: str = Field(description="Missing detail title")
    reason: str = Field(description="Why this information matters")


class VaguePhrase(BaseModel):
    phrase: str = Field(description="The vague phrase detected")
    reason: str = Field(description="Why the phrase is not actionable")
    suggestion: str = Field(description="What additional information is needed")


class ClientQuestion(BaseModel):
    question: str = Field(description="Specific clarification question for the client")
    priority: str = Field(description="high, medium, or low")
    related_to: str = Field(description="What the question relates to")


class SuggestedDeliverable(BaseModel):
    title: str = Field(description="Deliverable title")
    description: str = Field(description="Description of the deliverable")
    status: str = Field(default="needs_confirmation", description="Suggestion status")


class Brief(BaseModel):
    project_overview: str = Field(default="")
    objectives: List[str] = Field(default_factory=list)
    scope: List[str] = Field(default_factory=list)
    functional_requirements: List[str] = Field(default_factory=list)
    technical_constraints: List[str] = Field(default_factory=list)
    timeline: str = Field(default="To be confirmed")
    deliverables: List[str] = Field(default_factory=list)
    open_decisions: List[str] = Field(default_factory=list)


class AnalysisResult(BaseModel):
    project_summary: str = Field(description="Short project summary")
    confirmed_requirements: List[ConfirmedRequirement] = Field(default_factory=list)
    unclear_requirements: List[UnclearRequirement] = Field(default_factory=list)
    missing_information: List[MissingInformation] = Field(default_factory=list)
    vague_phrases: List[VaguePhrase] = Field(default_factory=list)
    client_questions: List[ClientQuestion] = Field(default_factory=list)
    suggested_deliverables: List[SuggestedDeliverable] = Field(default_factory=list)
    brief: Brief = Field(default_factory=Brief)


# Request/Response models for the API
class AnalyzeRequest(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    request_text: str = Field(min_length=1, max_length=10000)
    source_channel: str = Field(default="manual")


class AnalyzeResponse(BaseModel):
    id: str
    title: str
    project_summary: str
    confirmed_requirements: List[ConfirmedRequirement]
    unclear_requirements: List[UnclearRequirement]
    missing_information: List[MissingInformation]
    vague_phrases: List[VaguePhrase]
    client_questions: List[ClientQuestion]
    suggested_deliverables: List[SuggestedDeliverable]
    brief: Brief
    source_channel: str
    created_at: str