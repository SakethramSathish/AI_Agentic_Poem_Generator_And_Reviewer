from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate
from langgraph.graph import StateGraph, END
from utils.pastebin_uploader import upload_to_pastebin
from typing import TypedDict, Optional, List, Dict
from dotenv import load_dotenv
import re
import json

load_dotenv()

class PoemState(TypedDict, total=False):
    topic: str
    current_poem: Optional[str]
    last_review: Optional[str]
    metrics: Optional[Dict[str, int]]
    history: List[dict]
    paste_url: Optional[str]
    error: Optional[str]

def extract_content(response):
    """Robustly extract text from various LLM response formats."""
    # Handle list of chunks (often seen in newer models like Gemma-4)
    if hasattr(response, "content"):
        content = response.content
        if isinstance(content, list):
            # Extract only the 'text' type chunks and join them
            return "\n".join([item["text"] for item in content if isinstance(item, dict) and item.get("type") == "text"]).strip()
        return str(content).strip()
    
    # Fallback for older dictionary formats
    if isinstance(response, dict):
        if "content" in response:
            return str(response["content"]).strip()
        if "text" in response:
            return str(response["text"]).strip()
            
    return str(response).strip()

def parse_metrics(review_text: str) -> Dict[str, int]:
    """Extract metrics from the review text using regex or simple parsing."""
    metrics = {"structure": 5, "creativity": 5, "impact": 5}
    try:
        # Look for [METRICS: S=8, C=7, E=9] or similar patterns
        match = re.search(r"METRICS: S=(\d+), C=(\d+), E=(\d+)", review_text)
        if match:
            metrics["structure"] = int(match.group(1))
            metrics["creativity"] = int(match.group(2))
            metrics["impact"] = int(match.group(3))
    except Exception:
        pass
    return metrics

llm = ChatGoogleGenerativeAI(model="gemma-4-31b-it", temperature=0.7)

def generate_poem(state: PoemState) -> PoemState:
    topic = state["topic"]
    history = state.get("history", [])
    last_review = history[-1]["review"] if history else ""

    # Clearer separation to avoid variable confusion
    prompt_content = f"TOPIC: {topic}\n\n"
    if last_review:
        # Clean the review of curly braces to avoid template errors
        safe_review = last_review.replace("{", "(").replace("}", ")")
        prompt_content += f"PREVIOUS FEEDBACK:\n{safe_review}\n\nPlease revise the poem accordingly."

    prompt_template = ChatPromptTemplate.from_messages([
        ("system", "You are a world-class poetic AI. Only output the poem itself. No thinking logs."),
        ("human", "{content}")
    ])
    chain = prompt_template | llm

    poem = extract_content(chain.invoke({"content": prompt_content}))
    state["current_poem"] = poem
    return state

def review_poem(state: PoemState) -> PoemState:
    poem = state["current_poem"] or ""
    topic = state["topic"]

    # Clean the poem of curly braces to avoid template errors
    safe_poem = poem.replace("{", "(").replace("}", ")")

    prompt_template = ChatPromptTemplate.from_messages([
        ("system", """You are a critical poetry reviewer. 
        Analyze the poem's structure, creativity, and emotional impact.
        
        Output format:
        1. Your critical review text.
        2. Status: APPROVED or REJECTED
        3. A metrics line at the very end exactly like this:
           METRICS: S=[score 1-10], C=[score 1-10], E=[score 1-10]"""),
        ("human", f"Poem:\n{safe_poem}\n\nTopic: {topic}")
    ])
    chain = prompt_template | llm
    review = extract_content(chain.invoke({"poem": safe_poem, "topic": topic}))
    
    state["last_review"] = review
    state["metrics"] = parse_metrics(review)
    
    state.setdefault("history", []).append({
        "poem": poem,
        "review": review,
        "metrics": state["metrics"]
    })
    return state

def check_approval(state: PoemState) -> str:
    review = (state.get("last_review") or "").upper()
    return "approved" if "APPROVED" in review else "retry"

def publish_poem(state: PoemState) -> PoemState:
    try:
        paste_url = upload_to_pastebin(state["current_poem"],
        title=f"Poem on {state['topic']}")
        state["paste_url"] = paste_url
    except Exception as e:
        state["error"] = str(e)
    return state

def build_graph():
    builder = StateGraph(state_schema=PoemState)

    builder.add_node("generate", generate_poem)
    builder.add_node("review", review_poem)
    builder.add_node("publish", publish_poem)

    builder.set_entry_point("generate")
    builder.add_edge("generate", "review")
    builder.add_conditional_edges("review", check_approval, {
        "approved": "publish", 
        "retry": "generate"
    })
    builder.add_edge("publish", END)

    return builder.compile()