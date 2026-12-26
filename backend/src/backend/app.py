from fastapi import Depends, FastAPI
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from .protection import check_rate_limit, require_indexing_key
from .qdrant import upload_doc_url
from .rag import get_answer_and_docs
app = FastAPI(
    title="RAG API",
    description="A simple RAG API",
    version="0.1"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

class Message(BaseModel):
    message : str = Field(max_length=2000)

@app.post("/chat", description="chat with the RAG APi using this end point.")
def chat(message:Message):
    check_rate_limit()
    response = get_answer_and_docs(message.message)
    response_content = {
        "question":message.message,
        "answer" : response["answer"],
        "documents":[doc.dict() for doc in response["context"]]
    }
    return JSONResponse(content = {"content":response_content},status_code=200)

@app.post("/indexing",description="index a website through this endpoint",dependencies=[Depends(require_indexing_key)])
def indexing(url:str):
    try:
        response = upload_doc_url(url)
        return JSONResponse(content={"response":response},status_code=200)
    except Exception as e:
        return JSONResponse(content={"error":str(e)},status_code=500)
