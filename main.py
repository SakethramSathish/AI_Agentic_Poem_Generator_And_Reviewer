from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Optional, Dict
from langgraph_runner import get_approval_agent
import uvicorn
from dotenv import load_dotenv
import os
import json
import uuid
import asyncio
from datetime import datetime

load_dotenv()

app = FastAPI(title="AI Poetry Generator API")

# Setup CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
HISTORY_FILE = os.path.join(BASE_DIR, "history.json")

def load_history():
    if os.path.exists(HISTORY_FILE):
        with open(HISTORY_FILE, "r", encoding='utf-8') as f:
            try:
                return json.load(f)
            except json.JSONDecodeError:
                return []
    return []

def save_history(history):
    with open(HISTORY_FILE, "w", encoding='utf-8') as f:
        json.dump(history, f, indent=4)

class PoemTopic(BaseModel):
    topic: str

class PoemResponse(BaseModel):
    id: Optional[str] = None
    topic: str
    current_poem: Optional[str] = None
    last_review: Optional[str] = None
    metrics: Optional[Dict[str, int]] = None
    history: List[dict] = []
    paste_url: Optional[str] = None
    error: Optional[str] = None
    timestamp: Optional[str] = None

@app.post("/api/generate", response_model=PoemResponse)
async def generate_poem(data: PoemTopic):
    if not data.topic.strip():
        raise HTTPException(status_code=400, detail="Topic cannot be empty")
    
    try:
        graph = get_approval_agent()
        result = await graph.ainvoke({"topic": data.topic})
        
        response = PoemResponse(
            id=str(uuid.uuid4()),
            topic=result.get("topic", data.topic),
            current_poem=result.get("current_poem"),
            last_review=result.get("last_review"),
            metrics=result.get("metrics"),
            history=result.get("history", []),
            paste_url=result.get("paste_url"),
            error=result.get("error"),
            timestamp=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        )
        
        if response.current_poem and "APPROVED" in (response.last_review or "").upper():
            history = load_history()
            history.append(response.dict())
            save_history(history)
            
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/generate/stream")
async def generate_poem_stream(data: PoemTopic):
    if not data.topic.strip():
        raise HTTPException(status_code=400, detail="Topic cannot be empty")

    async def event_generator():
        final_state = {}
        publish_reached = False
        try:
            graph = get_approval_agent()
            poem_id = str(uuid.uuid4())
            print(f"\n[STREAM] Starting generation: {poem_id}")
            
            async for chunk in graph.astream({"topic": data.topic}):
                for node_name, state_update in chunk.items():
                    if node_name != "__metadata__":
                        final_state.update(state_update)
                    if node_name == "publish":
                        publish_reached = True
                
                yield json.dumps({
                    "id": poem_id,
                    "update": chunk,
                    "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                }) + "\n"
                await asyncio.sleep(0.05)

            # Persist if the graph reached the publish state (which means it's approved)
            print(f"[STREAM] Process ended. Publish reached: {publish_reached}")
            
            if final_state.get("current_poem") and publish_reached:
                print(f"[STREAM] Saving masterpiece to {HISTORY_FILE}...")
                response_obj = PoemResponse(
                    id=poem_id,
                    topic=final_state.get("topic") or data.topic,
                    current_poem=final_state.get("current_poem"),
                    last_review=final_state.get("last_review"),
                    metrics=final_state.get("metrics"),
                    history=final_state.get("history", []),
                    paste_url=final_state.get("paste_url"),
                    error=final_state.get("error"),
                    timestamp=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                )
                history = load_history()
                # Use model_dump for Pydantic v2 compatibility
                history.append(response_obj.model_dump() if hasattr(response_obj, 'model_dump') else response_obj.dict())
                save_history(history)
                print(f"[STREAM] Archive complete for: {response_obj.topic}")
                
                # Signal to frontend that save is complete
                yield json.dumps({
                    "id": poem_id,
                    "status": "ARCHIVED",
                    "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                }) + "\n"
            else:
                print(f"[STREAM] Skipping archive (Not published or empty)")

        except Exception as e:
            print(f"[STREAM] Error: {str(e)}")
            yield json.dumps({"error": str(e)}) + "\n"

    return StreamingResponse(event_generator(), media_type="application/x-ndjson")

@app.get("/api/archives", response_model=List[PoemResponse])
async def get_archives():
    return load_history()[::-1] # Newest first

@app.delete("/api/archives/{poem_id}")
async def delete_poem(poem_id: str):
    history = load_history()
    new_history = [p for p in history if p.get("id") != poem_id]
    
    if len(new_history) == len(history):
        raise HTTPException(status_code=404, detail="Poem not found")
        
    save_history(new_history)
    return {"message": "Poem deleted successfully"}

@app.get("/")
async def health_check():
    return {"status": "online", "message": "AI Poetry Generator API is running"}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
