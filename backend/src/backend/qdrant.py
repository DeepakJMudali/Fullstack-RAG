import os
from urllib.parse import urlsplit, urlunsplit

from dotenv import load_dotenv

load_dotenv()  # before the imports below: WebBaseLoader reads USER_AGENT on import

from langchain_community.document_loaders import WebBaseLoader
from langchain_openai import OpenAIEmbeddings
from langchain_qdrant import QdrantVectorStore
from langchain_text_splitters import RecursiveCharacterTextSplitter
from qdrant_client import QdrantClient,models
from .utils.openai_utils import get_embeddings


qdrant_api_key = os.getenv("QDRANT_API_KEY")
qdrant_endpoint_url = os.getenv("CLUSTER_ENDPOINT")
collection_name = "Websites"

client = QdrantClient(
                       url = qdrant_endpoint_url,
                       api_key =  qdrant_api_key
                      
                      )
if not client.collection_exists(collection_name):
    client.create_collection(
        collection_name=collection_name,
        vectors_config=models.VectorParams(size=1536, distance=models.Distance.COSINE),
    )
def create_vectorStore():
    vectorStore = QdrantVectorStore(
    client=client,
    collection_name=collection_name,
    embedding=OpenAIEmbeddings(model="text-embedding-ada-002"),
    )
    return vectorStore

def create_collection(collection_name:str):
    client.create_collection(
        collection_name = collection_name,
        vectors_config= models.VectorParams(size=1536,distance=models.Distance.COSINE),
        
    )
    print(f"collection {collection_name} is succesfully created.")

def clean_url(url:str):
    """Remove tracking tags and #fragments so one page always has the same URL."""
    parts = urlsplit(url.strip())
    query = "&".join(
        param for param in parts.query.split("&")
        if not param.lower().startswith(("utm_", "gclid=", "fbclid="))
    )
    return urlunsplit((parts.scheme.lower(), parts.netloc.lower(), parts.path or "/", query, ""))

def get_chunk_ids(url:str):
    # Qdrant can only filter on source_url if it is indexed. Does nothing if the index exists.
    client.create_payload_index(
        collection_name=collection_name,
        field_name="metadata.source_url",
        field_schema=models.PayloadSchemaType.KEYWORD,
        wait=True,
    )
    url_filter = models.Filter(must=[
        models.FieldCondition(key="metadata.source_url", match=models.MatchValue(value=url))
    ])
    ids, offset = [], None
    while True:
        points, offset = client.scroll(
            collection_name=collection_name,
            scroll_filter=url_filter,
            limit=256,
            offset=offset,
            with_payload=False,
        )
        ids.extend(point.id for point in points)
        if offset is None:
            return ids

def upload_doc_url(url:str):
    url = clean_url(url)
    # raise_for_status: an error page must not replace the saved copy
    loader = WebBaseLoader(url, raise_for_status=True)
    docs = loader.load()
    for doc in docs:
        doc.metadata={"source_url":url}
    splitter = RecursiveCharacterTextSplitter(chunk_size=1000,chunk_overlap=30)
    chunk = splitter.split_documents(docs)
    if not chunk:
        raise ValueError(f"No text found at {url}")

    # Save the new chunks before deleting the old ones, so a failed upload loses nothing
    old_ids = get_chunk_ids(url)
    create_vectorStore().add_documents(chunk)
    if old_ids:
        client.delete(collection_name=collection_name, points_selector=old_ids, wait=True)
    return f"Successfully uploaded {len(docs)} documents to collection {collection_name} from {url}"

## retriever
def qdrant_search(query:str):
    search_vector = get_embeddings(query)
    docs = client.query_points(
        collection_name=collection_name,
        query=search_vector,
        limit=4,
    ).points
    return docs
# create_collection(collection_name)
# upload_doc_url("https://ai.ozdemir.be/?utm_source=chatgpt.com")