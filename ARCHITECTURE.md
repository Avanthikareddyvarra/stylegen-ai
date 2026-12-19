# StyleGen AI — System Architecture

## Runtime Architecture

- **Frontend:** React + React Router with a Vite build, a persistent category navigation shell, separate feature routes, and a responsive cream/ivory design system.
- **Backend:** FastAPI REST API with modular routers and service abstractions.
- **Fashion understanding:** Google Gemini multimodal model for uploaded-image analysis, natural-language fashion chat, and structured styling output.
- **Image generation:** OpenAI Images API behind `/api/fabric/generate` (reference-image editing) and `/api/generate`; missing configuration or provider failure is shown explicitly and does not fabricate an image.
- **Storage:** SQLite/PostgreSQL via SQLAlchemy for later persistence; uploaded/generated files use `/uploads` in development and cloud object storage in production.
- **Authentication:** planned JWT/session integration with password hashing; the first implementation phase exposes public analysis endpoints only.

## Repository Structure

```text
stylegen-ai/
├── index.html                 # Main responsive frontend
├── style.css                  # Design system
├── app.js                     # Existing client behavior and local dress-finder guide
├── images/                    # Fashion reference assets
├── backend/
│   ├── requirements.txt
│   ├── .env.example
│   ├── app/
│   │   ├── main.py
│   │   ├── core/config.py
│   │   ├── db/database.py
│   │   ├── models/schemas.py
│   │   ├── routers/
│   │   │   ├── analyze.py
│   │   │   ├── generation.py
│   │   │   └── chat.py
│   │   └── services/
│   │       ├── gemini_service.py
│   │       └── image_service.py
│   ├── uploads/
│   └── tests/
├── ARCHITECTURE.md
├── ROADMAP.md
└── README.md
```

## API Flow

1. Browser uploads a fabric image as multipart form data.
2. `/api/fabric/analyze` sends that image to Gemini vision and validates its structured observations.
3. The frontend shows the analysis, confidence notes, detected palette, and garment ideas.
4. `/api/fabric/generate` receives the original fabric again with each garment/accessory prompt.
5. The image service posts the original file to the provider's image-edit endpoint for each variation.
6. Generated files are saved under `backend/uploads`; failures are shown and retryable, with no placeholder presented as generated output.

## Recommended AI Models

- **Vision/text:** Gemini 2.5 Flash (current multimodal default; configurable in environment).
- **Image generation:** OpenAI `gpt-image-1` as the primary documented provider.
- **Alternative:** FLUX or Imagen models can be added through the image service interface without changing routers.

## Security and Production Controls

- Keep provider keys server-side.
- Use signed URLs or private buckets for uploaded user images.
- Add authentication, rate limiting, moderation, MIME validation, decompression limits, and async job queues before public deployment.
