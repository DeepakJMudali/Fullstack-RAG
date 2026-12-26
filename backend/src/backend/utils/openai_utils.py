import os
from openai import OpenAI, AsyncOpenAI
from langchain_core.prompts import  ChatPromptTemplate
from dotenv import load_dotenv
load_dotenv()

client = OpenAI(api_key = os.getenv("OPENAI_API_KEY"))
async_client = AsyncOpenAI(api_key = os.getenv("OPENAI_API_KEY"))

# prompt_template = ChatPromptTemplate.from_messages([("system","""
# Answer  the question based on given context,in a concise manner, in markdown and using bullet points where applicable.
# Context:  {context}"""),
# (
#     "human",
#     """Question:{question}"""
# )
# ])
def get_embeddings(text:str):
    embedings = client.embeddings.create(
        model="text-embedding-ada-002",
        input=text
    )
    return embedings.data[0].embedding