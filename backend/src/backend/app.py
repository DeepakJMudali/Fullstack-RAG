import logging

import openai
from fastapi import Depends, FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from .protection import check_rate_limit, require_indexing_key, require_openai_key
from .qdrant import PageError, upload_doc_url
from .rag import get_answer_and_docs

logger = logging.getLogger(__name__)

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

# Problems with the visitor's OpenAI account. OpenAI's own message is not passed on
# because it can include part of the key.
OPENAI_KEY_ERRORS = (openai.AuthenticationError, openai.PermissionDeniedError, openai.RateLimitError)

def openai_key_error(request:Request, error:Exception):
    if isinstance(error, openai.RateLimitError):
        return JSONResponse(content={"detail":"Your OpenAI account is out of credit or has reached its rate limit."},status_code=402)
    return JSONResponse(content={"detail":"OpenAI didn't accept your key. Check it and try again."},status_code=403)

for error_type in OPENAI_KEY_ERRORS:
    app.add_exception_handler(error_type, openai_key_error)

class Message(BaseModel):
    message : str = Field(max_length=2000)

@app.post("/chat", description="chat with the RAG APi using this end point.")
def chat(message:Message, openai_key:str = Depends(require_openai_key)):
    check_rate_limit()
    response = get_answer_and_docs(message.message, openai_key)
    response_content = {
        "question":message.message,
        "answer" : response["answer"],
        "documents":[doc.dict() for doc in response["context"]]
    }
    return JSONResponse(content = {"content":response_content},status_code=200)

@app.post("/indexing",description="index a website through this endpoint",dependencies=[Depends(require_indexing_key)])
def indexing(url:str, openai_key:str = Depends(require_openai_key)):
    try:
        response = upload_doc_url(url, openai_key)
        return JSONResponse(content={"response":response},status_code=200)
    except PageError as e:
        return JSONResponse(content={"error":str(e)},status_code=500)
    except OPENAI_KEY_ERRORS:
        raise  # handled by openai_key_error
    except Exception:
        logger.exception("Indexing failed for %s", url)
        return JSONResponse(content={"error":"Something went wrong while saving the page. Please try again later."},status_code=500)
