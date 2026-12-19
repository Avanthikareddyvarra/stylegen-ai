# StyleGen AI

Multi-page fashion studio built with React, React Router, Vite, and FastAPI. The current Fabric Design Studio uses curated static recommendations; frontend image generation is paused.

## Run locally

```powershell
cd C:\path\to\i-style-with-ai
Copy-Item backend\.env.example backend\.env
npm install
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

In the first PowerShell window, start the API:

```powershell
cd backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

In a second window, start the React app:

```powershell
cd C:\path\to\i-style-with-ai
npm run dev
```

Open `http://127.0.0.1:5173`.

## AI provider configuration

Set values in `backend/.env`:

- `GEMINI_API_KEY`: enables multimodal analysis and fashion chat.
- `GEMINI_MODEL`: defaults to `gemini-3.5-flash-lite`.
- `COMFYUI_URL`: local ComfyUI server, default `http://127.0.0.1:8188`.
- `COMFYUI_CHECKPOINT`: the SD 1.5 checkpoint filename in ComfyUI's `models/checkpoints` directory.
- `COMFYUI_TIMEOUT_SECONDS`: generation deadline, default 1200 seconds.
- `COMFYUI_POLL_INTERVAL_SECONDS`: status polling interval, default 1 second.

Gemini remains responsible for fashion chat and outfit analysis. The current frontend does not call image-generation endpoints. The backend ComfyUI routes remain in the API, but the frontend image-generation workflow is paused.

### Local image generation (Windows CPU)

The following local ComfyUI instructions apply only if you later choose to resume backend image-generation testing. They are not required to deploy or use the current static Fabric Design Studio.

1. Install ComfyUI using its [Windows portable installation guide](https://docs.comfy.org/installation/comfyui_portable_windows). On a CPU-only setup, use the `advanced\run_cpu.bat` launcher from the extracted NVIDIA portable package; the guide notes that CPU generation is slower.
2. Download a compatible Stable Diffusion 1.5 checkpoint (`.safetensors`) from a source you trust and put it in `ComfyUI\models\checkpoints`. The default filename expected by this project is `v1-5-pruned-emaonly.safetensors`; either use that filename or set `COMFYUI_CHECKPOINT` to the actual filename. Review the model's license before commercial use.
3. Keep ComfyUI running in its command window. From the extracted portable package folder, start it with:

   ```powershell
   .\advanced\run_cpu.bat
   ```

4. Confirm ComfyUI opens at `http://127.0.0.1:8188`, then set the local values in `backend/.env`:

   ```dotenv
   COMFYUI_URL=http://127.0.0.1:8188
   COMFYUI_CHECKPOINT=v1-5-pruned-emaonly.safetensors
   COMFYUI_TIMEOUT_SECONDS=1200
   COMFYUI_POLL_INTERVAL_SECONDS=1
   ```

If re-enabled, the backend is configured to send ComfyUI one 512×512 job at a time. Reference photos are uploaded to the configured ComfyUI server, resized to 512×512, and used for image-to-image generation. Generated PNGs are copied to `backend/uploads` and returned using the existing `/uploads/...` URL format. The health endpoint performs a live check against ComfyUI.

CPU generation may take several minutes on a laptop and uses shared system memory. This configuration deliberately does not enable or claim AMD GPU acceleration. It preserves the reference as an image-to-image starting point, but SD 1.5 cannot guarantee exact preservation of fabric motifs or colour details.

The current Fabric Design Studio uses static recommendations and reference images and does not upload fabric images or invoke image generation. Other Gemini-backed features require `GEMINI_API_KEY`.

Never commit API keys. Keep `backend/.env` local and rotate/revoke any credential that has been shared.

## Routes

- `/` — focused home page and the two category cards
- `/fabric-designer` — static fabric guide, design ideas, colour pairings, and saved favourites
- `/ai-stylist` — full personal styling studio
- `/outfit-analysis` — outfit analysis
- `/accessory-matcher` — multi-image accessory matching
- `/virtual-tryon` — outfit analysis and written virtual outfit suggestions; image generation is paused
- `/fashion-chat` — fashion-only assistant
- `/my-designs` — locally saved design gallery

The production FastAPI server serves the Vite build after `npm run build`. In development, Vite proxies `/api` and `/uploads` to FastAPI.

## Public deployment on Render

This repository includes a Render Blueprint (`render.yaml`) that builds the Vite frontend and runs FastAPI as one web service. The same-origin setup keeps the Gemini key on the server and does not require a separate frontend API URL.

1. Push the project to a GitHub repository. Do not commit `backend/.env`; it is ignored by Git.
2. In Render, choose **New → Blueprint**, connect the repository, and deploy the `stylegen-ai` service defined by `render.yaml`.
3. When prompted, enter `GEMINI_API_KEY` in Render's environment-variable form. You can also add or update it under the service's **Environment** settings. Never put it in React/Vite variables, source files, or chat messages.
4. Open the Render service URL and check `/api/health`. A configured Gemini key is reported as configured; the health check does not make a Gemini request, so test chat or analysis separately.

The current frontend keeps image generation paused. ComfyUI is not hosted by this Blueprint and a Render service cannot reach ComfyUI on your laptop's `127.0.0.1`; image-generation routes should not be considered available in this deployment.

The Gemini-backed API endpoints are publicly callable without sign-in. Render's filesystem is ephemeral, so files written to `backend/uploads` may not survive redeploys or restarts.

The Gemini chat and analysis endpoints have a basic in-process throttle: 10 requests per client address per minute and 50 total AI requests per UTC day. These counters reset on service restart or redeploy and are not a guaranteed billing cap; configure provider-side quotas and budget alerts before sharing the app broadly. The public endpoints still do not require sign-in.

## Test

```powershell
cd c:\Users\avire\OneDrive\Desktop\i-style-with-ai\backend
..\.venv\Scripts\python.exe -m pytest -q
```

## API

- `GET /api/health`
- `POST /api/analyze`
- `POST /api/fabric/analyze` (multipart image)
- `POST /api/fabric/generate` (backend route retained; not called by the current frontend)
- `POST /api/generate` (backend route retained; not called by the current frontend)
- `POST /api/chat`
- `GET /docs`
