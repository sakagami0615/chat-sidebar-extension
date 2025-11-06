from typing import List, Optional, Iterator
import logging
import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from openai import OpenAI
from pydantic import BaseModel
from dotenv import load_dotenv

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Load variables from .env if present
load_dotenv()

# Configuration constants
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
DEFAULT_MODEL = "gpt-4o-mini"
# Lower temperature for more deterministic, focused responses
DEFAULT_TEMPERATURE = 0.3
SSE_DONE_MARKER = "[DONE]"

app = FastAPI(title="chat-sidebar-extension-backend", version="0.1.0")

# CORS configuration - WARNING: allow_origins=["*"] is permissive and suitable for development only
# In production, replace with specific origins (e.g., ["chrome-extension://YOUR_EXTENSION_ID"])
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # TODO: Replace with specific origins in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: List[Message]
    model: Optional[str] = DEFAULT_MODEL


@app.get("/health")
def health():
    """Health check endpoint."""
    return {"status": "ok"}


@app.post("/chat")
def chat(req: ChatRequest):
    """
    Stream chat completions using Server-Sent Events (SSE).
    Returns incremental response chunks as they arrive from OpenAI.
    """
    if not OPENAI_API_KEY:
        logger.error("OPENAI_API_KEY is not configured")
        raise HTTPException(status_code=500, detail="OPENAI_API_KEY is not set")

    if not req.messages:
        raise HTTPException(status_code=400, detail="messages cannot be empty")

    def event_stream() -> Iterator[str]:
        """Generate Server-Sent Events stream from OpenAI chat completion."""
        try:
            client = OpenAI(api_key=OPENAI_API_KEY)
            stream = client.chat.completions.create(
                model=req.model,
                messages=[{"role": m.role, "content": m.content} for m in req.messages],
                temperature=DEFAULT_TEMPERATURE,
                stream=True,
            )
            for chunk in stream:
                content_chunk = chunk.choices[0].delta.content or ""
                if content_chunk:
                    yield f"data: {content_chunk}\n\n"
            yield f"data: {SSE_DONE_MARKER}\n\n"
        except Exception as error:
            logger.error(f"Chat streaming error: {error}", exc_info=True)
            # Send error via SSE then stop
            yield f"event: error\ndata: {str(error)}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")
