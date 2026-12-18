"""Main application entry point."""
# ruff: noqa: I001

import os

from contextlib import asynccontextmanager

from dotenv import load_dotenv

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app.schemas import ItemCreate, ItemResponse, MessageCreate, MessageResponse
from app.settings import get_settings
from app.users import auth_router, register_router


load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler."""
    yield


settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    description="A Python API built with Better Fullstack",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("CORS_ORIGIN") or "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/auth/jwt", tags=["auth"])
app.include_router(register_router, prefix="/auth", tags=["auth"])

@app.get("/")
async def root():
    """Root endpoint."""
    return {"message": "Welcome to p2p_ethio!"}


@app.get("/health")
async def health():
    """Health check endpoint."""
    return {"status": "healthy"}


# In-memory storage for demo (replace with database in production)
_items: dict[int, ItemResponse] = {}
_next_id = 1


@app.post("/items", response_model=ItemResponse, status_code=201)
async def create_item(item: ItemCreate):
    """Create a new item with validated data."""
    global _next_id
    item_response = ItemResponse(
        id=_next_id,
        name=item.name,
        description=item.description,
        price=item.price,
        quantity=item.quantity,
    )
    _items[_next_id] = item_response
    _next_id += 1
    return item_response


@app.get("/items", response_model=list[ItemResponse])
async def list_items():
    """List all items."""
    return list(_items.values())


@app.get("/items/{item_id}", response_model=ItemResponse)
async def get_item(item_id: int):
    """Get an item by ID."""
    if item_id not in _items:
        raise HTTPException(status_code=404, detail="Item not found")
    return _items[item_id]


@app.post("/contact", response_model=MessageResponse)
async def send_message(message: MessageCreate):
    """Send a contact message with validated email."""
    # In a real app, this would send an email or store the message
    return MessageResponse(
        success=True,
        message=f"Message received from {message.email}",
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", "8000")),
        reload=True,
    )
