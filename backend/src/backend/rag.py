import os
from langchain_openai import ChatOpenAI
from langchain_core.prompts.chat import ChatPromptTemplate
from langchain_classic.chains.combine_documents import create_stuff_documents_chain
from langchain_classic.chains.retrieval import create_retrieval_chain
from dotenv import load_dotenv
load_dotenv()
from .qdrant import create_vectorStore


model = ChatOpenAI(
    model="gpt-4o-mini",
    openai_api_key=os.getenv("OPENAI_API_KEY"),
    temperature=0
)

prompt = ChatPromptTemplate.from_messages([("system","""
Answer the  question based on given context, in a concise  manner and using bullet points when applicable
Context : {context},
"""),

(
    "human",
    """
    Question: {input}
    """
)

])

retriever = create_vectorStore().as_retriever(search_kwargs={"k":4})

def create_chain():
    document_chain =  create_stuff_documents_chain(model,prompt)
    retriever_chain = create_retrieval_chain(retriever,document_chain)
    return retriever_chain

def get_answer_and_docs(question:str):
    chain = create_chain()
    response = chain.invoke({"input":question})
    context= response["context"]
    answer = response["answer"]
    return {"answer":answer,"context":context}

