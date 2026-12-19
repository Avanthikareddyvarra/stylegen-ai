from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class ImageInput(BaseModel):
    data_url: Optional[str] = None
    description: Optional[str] = None


class AnalyzeRequest(BaseModel):
    feature: Literal["fabric", "stylist", "matcher", "tryon", "chat"]
    prompt: str = ""
    images: List[ImageInput] = Field(default_factory=list)
    body_type: Optional[str] = None
    season: Optional[str] = None
    occasion: Optional[str] = None
    style_vibe: Optional[str] = None


class GenerateRequest(BaseModel):
    prompt: str
    source_images: List[ImageInput] = Field(default_factory=list)
    count: int = Field(default=1, ge=1, le=1)


class ChatRequest(BaseModel):
    message: str
    history: List[dict] = Field(default_factory=list)
    images: List[ImageInput] = Field(default_factory=list)


class SavedDesign(BaseModel):
    title: str
    data: dict
    image_url: Optional[str] = None


class FabricAnalysis(BaseModel):
    fabric_type: str
    primary_colour: str
    secondary_colours: List[str]
    pattern: str
    texture: str
    characteristics: str
    suitable_garments: List[str]
    styling_suitability: str
    description: str
    palette: List[dict]
    confidence_note: str
