import httpx
from app.core.config import settings


FASHION_SYSTEM = """You are StyleGen AI, a fashion-only multimodal stylist. Answer only about clothing,
accessories, fabrics, styling, makeup, hair, body proportions, and fashion visualization.
Return valid JSON when the caller requests JSON. Never invent an uploaded or generated image.
"""


async def analyze_images(
    prompt: str,
    images: list[dict],
    response_mime_type: str | None = None,
) -> dict:
    if not settings.gemini_api_key:
        return {"provider_available": False, "message": "Gemini API key is not configured."}

    parts = [{"text": prompt}]
    for image in images:
        data_url = image.get("data_url")
        if data_url and data_url.startswith("data:"):
            header, encoded = data_url.split(",", 1)
            mime_type = header.split(";")[0].replace("data:", "")
            parts.insert(0, {"inline_data": {"mime_type": mime_type, "data": encoded}})

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent"
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            generation_config = {"temperature": 0.75, "maxOutputTokens": 6000}
            if response_mime_type:
                generation_config["responseMimeType"] = response_mime_type
            response = await client.post(url, headers={"x-goog-api-key": settings.gemini_api_key}, json={
                "systemInstruction": {"parts": [{"text": FASHION_SYSTEM}]},
                "contents": [{"role": "user", "parts": parts}],
                "generationConfig": generation_config,
            })
    except httpx.TimeoutException as exc:
        raise RuntimeError("Gemini vision analysis timed out. Please try again.") from exc
    except httpx.RequestError as exc:
        raise RuntimeError("Gemini vision analysis could not reach the provider.") from exc
    if response.status_code >= 400:
        try:
            detail = response.json().get("error", {}).get("message", "Gemini request failed")
        except ValueError:
            detail = "Gemini returned an invalid error response."
        raise RuntimeError(detail)

    try:
        text = response.json()["candidates"][0]["content"]["parts"][0]["text"]
    except (ValueError, KeyError, IndexError, TypeError) as exc:
        raise RuntimeError("Gemini returned no usable fashion analysis.") from exc
    import json
    import re
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip(), flags=re.I)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        return {"provider_available": True, "text": text}


async def analyze_fabric_image(data_url: str) -> dict:
    prompt = """Inspect only the fabric visible in the supplied photograph. Do not infer a fibre composition
or exact material that cannot be established visually; qualify uncertain material as "appearance suggests".
Return ONLY valid JSON with exactly these fields:
{
 "fabric_type": "visual identification with uncertainty stated",
 "primary_colour": "plain language colour",
 "secondary_colours": ["visible colours"],
 "pattern": "visible print or weave pattern",
 "texture": "visible surface texture",
 "characteristics": "visible drape, weight, sheen and weave; state what cannot be judged from a still image",
 "suitable_garments": ["garments suitable based on visible drape/pattern"],
 "styling_suitability": "brief occasions and styling guidance",
 "description": "exactly 6 or 7 concise sentences; observations only, uncertainty explicit",
 "palette": [{"name":"colour name","hex":"#RRGGBB","role":"primary|secondary|complementary|contrast"}],
 "confidence_note": "what is and is not visually verifiable"
}
Use the actual image as the sole source of visual facts. If image quality prevents a determination, say so."""
    result = await analyze_images(
        prompt,
        [{"data_url": data_url}],
        response_mime_type="application/json",
    )
    if result.get("provider_available") is False:
        raise RuntimeError(result["message"])
    if "text" in result:
        import json
        import re
        cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", result["text"].strip(), flags=re.I)
        try:
            result = json.loads(cleaned)
        except json.JSONDecodeError as exc:
            raise RuntimeError("The vision model did not return valid structured fabric analysis.") from exc
    required = (
        "fabric_type", "primary_colour", "secondary_colours", "pattern", "texture",
        "characteristics", "suitable_garments", "styling_suitability", "description",
        "palette", "confidence_note",
    )
    if any(field not in result for field in required):
        raise RuntimeError("The vision model returned incomplete fabric analysis.")
    return result


async def chat(message: str, history: list[dict], images: list[dict]) -> str:
    prompt = "\n".join([f"{item.get('role', 'user')}: {item.get('content', '')}" for item in history])
    prompt += f"\nuser: {message}"
    result = await analyze_images(prompt, images)
    return result.get("text") or result.get("message") or "I could not generate a fashion response."
