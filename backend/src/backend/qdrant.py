import logging
import os
import re
from urllib.parse import urljoin, urlsplit, urlunsplit

from dotenv import load_dotenv

load_dotenv()  # before the imports below: WebBaseLoader reads USER_AGENT on import

import requests
from bs4 import BeautifulSoup
from langchain_community.document_loaders import WebBaseLoader
from langchain_core.documents import Document
from langchain_openai import OpenAIEmbeddings
from langchain_qdrant import QdrantVectorStore
from langchain_text_splitters import RecursiveCharacterTextSplitter
from qdrant_client import QdrantClient,models
from .utils.openai_utils import get_embeddings


qdrant_api_key = os.getenv("QDRANT_API_KEY")
qdrant_endpoint_url = os.getenv("CLUSTER_ENDPOINT")
collection_name = "Websites"
logger = logging.getLogger(__name__)

class PageError(Exception):
    """The page can't be indexed. The message is safe to show to users."""

client = QdrantClient(
                       url = qdrant_endpoint_url,
                       api_key =  qdrant_api_key
                      
                      )
if not client.collection_exists(collection_name):
    client.create_collection(
        collection_name=collection_name,
        vectors_config=models.VectorParams(size=1536, distance=models.Distance.COSINE),
    )
def create_vectorStore(openai_key:str):
    vectorStore = QdrantVectorStore(
    client=client,
    collection_name=collection_name,
    embedding=OpenAIEmbeddings(model="text-embedding-ada-002", api_key=openai_key),
    validate_collection_config=False,  # the check would make a paid OpenAI call every time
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

def is_same_page(url:str, other:str):
    """True if the URLs differ only by http/https, www, a trailing slash or query order."""
    def key(value:str):
        parts = urlsplit(value)
        return parts.netloc.removeprefix("www."), parts.path.rstrip("/"), sorted(parts.query.split("&"))
    return key(url) == key(other)

# Pages with less text than this are usually JavaScript apps, logins or block pages
MIN_PAGE_CHARS = 200
UNWANTED_TAGS = "nav, footer, [role=navigation], [role=contentinfo], script, style, template, noscript, svg, title"
BLOCK_TAGS = ["address", "article", "aside", "blockquote", "dd", "div", "dt", "figcaption", "h1", "h2", "h3",
              "h4", "h5", "h6", "header", "li", "main", "ol", "p", "pre", "section", "table", "tr", "ul"]
CODE_SPACE = "\ue000"  # stands in for spaces in code, so indentation isn't collapsed

def extract_text(soup:BeautifulSoup):
    """Get the page's readable text, without menus and footers. Changes soup."""
    for tag in soup.select(UNWANTED_TAGS):
        tag.decompose()
    # Keep lines apart even when the HTML has no whitespace between tags
    for tag in soup.find_all("br"):
        tag.replace_with("\n")
    for tag in soup.find_all(BLOCK_TAGS):
        tag.insert_before("\n")
        tag.insert_after("\n")
    # Join highlighted code back together, so the separator below doesn't split it
    for tag in soup.find_all(["pre", "code"]):
        code = tag.get_text()
        tag.string = code.replace(" ", CODE_SPACE) if tag.name == "pre" else code
    return tidy_text(soup.get_text(" ")).replace(CODE_SPACE, " ")

def tidy_text(text:str):
    text = re.sub(r"[^\S\n]+", " ", text)
    text = re.sub(r" ?\n ?", "\n", text)
    return re.sub(r"\n{3,}", "\n\n", text).strip()

def load_page(url:str):
    """Return the page's own URL (after redirects), its title and its text."""
    try:
        # WebBaseLoader's session sends browser-like headers
        response = WebBaseLoader(url).session.get(url, timeout=30)
        response.raise_for_status()  # an error page must not replace the saved copy
    except requests.RequestException as e:
        logger.warning("Could not load %s: %s", url, e)
        raise PageError("The page couldn't be loaded. Check the address and try again.") from e

    page_url, title = clean_url(response.url), ""
    content_type = response.headers.get("Content-Type", "text/html")
    media_type = content_type.split(";")[0].strip().lower()
    charset = response.encoding if "charset=" in content_type.lower() else None
    if media_type in ("text/html", "application/xhtml+xml"):
        soup = BeautifulSoup(response.content, "html.parser", from_encoding=charset)
        if soup.title:
            title = " ".join(soup.title.get_text().split())[:200]
        # Sites often serve /docs and /docs/ without redirecting, but name one as the main address
        canonical = soup.find("link", rel="canonical", href=True)
        if canonical:
            canonical_url = clean_url(urljoin(response.url, canonical["href"]))
            if is_same_page(canonical_url, page_url):
                page_url = canonical_url
        text = extract_text(soup)
    elif media_type in ("text/plain", "text/markdown"):
        response.encoding = charset or response.apparent_encoding
        text = response.text.strip()
    else:
        raise PageError("Only web pages and plain text can be added, not PDFs or other files.")

    if len(text) < MIN_PAGE_CHARS:
        raise PageError("Too little text was found on the page. It may need JavaScript or a login to show its content.")
    return page_url, title, text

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

def upload_doc_url(url:str, openai_key:str):
    requested_url = clean_url(url)
    url, title, text = load_page(requested_url)
    splitter = RecursiveCharacterTextSplitter(chunk_size=1000,chunk_overlap=30)
    chunk = splitter.split_documents([Document(page_content=text, metadata={"source_url":url, "title":title})])
    if title:
        # Every chunk says which page it is about, for both the search and the model
        for doc in chunk:
            doc.page_content = f"{title}\n\n{doc.page_content}"

    # Save the new chunks before deleting the old ones, so a failed upload loses nothing
    # An earlier version may have saved this page under the address before redirects
    old_ids = [id for saved_url in {url, requested_url} for id in get_chunk_ids(saved_url)]
    create_vectorStore(openai_key).add_documents(chunk)
    if old_ids:
        client.delete(collection_name=collection_name, points_selector=old_ids, wait=True)
    return f"Successfully uploaded {len(chunk)} chunks to collection {collection_name} from {url}"

## retriever
def qdrant_search(query:str, openai_key:str):
    search_vector = get_embeddings(query, openai_key)
    docs = client.query_points(
        collection_name=collection_name,
        query=search_vector,
        limit=4,
    ).points
    return docs
# create_collection(collection_name)
# upload_doc_url("https://ai.ozdemir.be/?utm_source=chatgpt.com")