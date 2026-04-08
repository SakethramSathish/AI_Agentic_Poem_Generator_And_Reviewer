# 🖋️ MuseBot: Agentic AI Poetry Engine

[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![LangGraph](https://img.shields.io/badge/LangGraph-FFDE00?style=for-the-badge&logo=googlegemini&logoColor=black)](https://github.com/langchain-ai/langgraph)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)

**MuseBot** is a production-grade, agentic AI poetry generator that transforms raw prompts into lyrical masterpieces through a recursive peer-review loop. Built with a high-octane **Neo-Brutalist** aesthetic, MuseBot doesn't just generate text—it visualizes the creative struggle of autonomous agents.

![Design Preview](Architecture.png)

## 🚀 Key Features

- **Agentic Orchestration**: Uses a LangGraph-powered loop where a "Creator" agent drafts and a "Critic" agent reviews until the verse reaches a threshold of excellence.
- **Real-Time Process Streaming**: Watch the "Brain" work. See rejected drafts and reviewer critiques in a live, streaming timeline.
- **Poem DNA (Analytics)**: Visualizes the soul of your poem with Radar Charts mapping Structure, Creativity, and Emotional Impact.
- **Persistent Lore**: Approved masterpieces are automatically archived to a local database with full management (View/Delete).
- **Dual Mode**: High-contrast Neo-Brutalist Light and Dark modes.

## 🛠️ Tech Stack

- **Backend**: Python, FastAPI, LangGraph, LangChain.
- **Frontend**: React (Vite), Tailwind CSS v4, Framer Motion, Recharts.
- **AI Engine**: Google Gemini 2.5 Flash / Gemma-4-31b via Google Generative AI.
- **Persistence**: JSON-based local history management.

## 📦 Getting Started

### Prerequisites
- Python 3.9+
- Node.js 18+
- Google Gemini API Key

### Backend Setup
1. Create a `.env` file in the root:
   ```env
   GOOGLE_API_KEY=your_api_key_here
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Start the server:
   ```bash
   python main.py
   ```

### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## 🧠 Agent Architecture

MuseBot employs a cyclic graph architecture:
1. **Generate**: The Artist agent produces a draft based on the topic.
2. **Review**: The Critic agent evaluates the draft and provides numerical metrics.
3. **Loop**: If the Critic rejects the draft, it loops back to Generate with specific feedback.
4. **Publish**: Once approved, the poem is finalized and archived.

---

> [!NOTE]
> MuseBot was designed with a focus on "Creative Transparency," moving away from black-box AI outputs to a visible, iterative process.

License: MIT
