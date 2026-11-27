"""Governed retrieval on Azure: the same four gates as the in-browser demo (ai.html).

  1 Redact   mask phone, email, card and postcode before anything reads the question
  2 Filter   security trimming in Azure AI Search on the caller's Entra ID groups
  3 Retrieve hybrid (keyword + vector) search with semantic ranking; every answer cites its source
  4 Guard    weak evidence -> no model call, "I don't know", routed to a person

Auth is Entra ID end to end (DefaultAzureCredential, managed identity in production): no keys in code.
Deployed as an Azure AI Foundry project; the same flow works as a Semantic Kernel or LangChain chain.

    pip install azure-identity azure-search-documents openai
    python azure/ai/answer.py "How do I report a bereavement?" --groups chatbot
"""
import argparse, os, re

from azure.identity import DefaultAzureCredential, get_bearer_token_provider
from azure.search.documents import SearchClient
from azure.search.documents.models import VectorizableTextQuery
from openai import AzureOpenAI

SEARCH = os.environ.get("SEARCH_ENDPOINT", "https://<search>.search.windows.net")
AOAI = os.environ.get("AOAI_ENDPOINT", "https://<aoai>.openai.azure.com")
MIN_RERANKER_SCORE = 2.0          # semantic reranker scores run 0-4; below this the evidence is too weak

PII = [(r"[^@\s]+@[^@\s]+\.[a-z]{2,}", "[email]"), (r"(?:\+44|0)7\d{3}\s?\d{6}", "[phone]"),
       (r"\b(?:\d[ -]?){13,16}\b", "[card]"), (r"\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b", "[postcode]")]


def redact(text: str) -> str:
    for pattern, label in PII:
        text = re.sub(pattern, label, text, flags=re.I)
    return text


def answer(question: str, groups: list[str]) -> dict:
    cred = DefaultAzureCredential()
    q = redact(question)                                                       # 1
    search = SearchClient(SEARCH, "nexus-policies", cred)
    group_filter = " or ".join(f"access_groups/any(g: g eq '{g}')" for g in groups)
    hits = list(search.search(                                                 # 2 + 3
        search_text=q, filter=group_filter, top=3,
        vector_queries=[VectorizableTextQuery(text=q, k_nearest_neighbors=10, fields="content_vector")],
        query_type="semantic", semantic_configuration_name="default",
        select=["id", "title", "content", "source_url"]))
    if not hits or hits[0]["@search.reranker_score"] < MIN_RERANKER_SCORE:    # 4
        return {"answer": "I don't know. I've passed this to a colleague.", "routed_to_person": True, "question": q}

    llm = AzureOpenAI(azure_endpoint=AOAI, api_version="2024-10-21",
                      azure_ad_token_provider=get_bearer_token_provider(cred, "https://cognitiveservices.azure.com/.default"))
    sources = "\n\n".join(f"[{h['id']}] {h['title']}\n{h['content']}" for h in hits)
    reply = llm.chat.completions.create(model="gpt-4o-mini", temperature=0, messages=[
        {"role": "system", "content": "Answer only from the sources. Cite the source id in brackets. "
                                      "If the sources do not answer the question, say you don't know."},
        {"role": "user", "content": f"Sources:\n{sources}\n\nQuestion: {q}"}])
    return {"answer": reply.choices[0].message.content, "citations": [h["source_url"] for h in hits], "question": q}


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("question"); p.add_argument("--groups", nargs="+", default=["chatbot"])
    a = p.parse_args()
    print(answer(a.question, a.groups))
