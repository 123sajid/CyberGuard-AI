from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine
import models
from routers import auth, logs, chat, dashboard, scanner

# Create all DB tables on startup
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="CyberGuard AI",
    description="AI-Powered Security Operations Platform — threat analysis, risk scoring & AI copilot",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS — allow Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers
app.include_router(auth.router)
app.include_router(logs.router)
app.include_router(chat.router)
app.include_router(dashboard.router)
app.include_router(scanner.router)


@app.get("/", tags=["Root"])
def root():
    return {
        "name": "CyberGuard AI API",
        "version": "1.0.0",
        "status": "operational",
        "docs": "/docs",
    }
