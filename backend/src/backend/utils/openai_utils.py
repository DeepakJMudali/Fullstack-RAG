from openai import OpenAI
from langchain_core.prompts import  ChatPromptTemplate
from dotenv import load_dotenv
load_dotenv()

# prompt_template = ChatPromptTemplate.from_messages([("system","""
# Answer  the question based on given context,in a concise manner, in markdown and using bullet points where applicable.
# Context:  {context}"""),
# (
#     "human",
#     """Question:{question}"""
# )
# ])
def get_embeddings(text:str, openai_key:str):
    embedings = OpenAI(api_key=openai_key).embeddings.create(
        model="text-embedding-ada-002",
        input=text
    )
    return embedings.data[0].embedding