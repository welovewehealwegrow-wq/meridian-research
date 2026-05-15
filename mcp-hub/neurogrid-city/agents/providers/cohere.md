# Cohere Provider Context

## Model Capabilities

### Command R+
- 128K context window
- Strong reasoning and coding
- Excellent at RAG (Retrieval Augmented Generation)
- Good at following complex instructions

### Command R
- 128K context window
- Good balance of performance/cost
- Strong at document analysis
- Efficient for production

### Command Light
- 4K context window
- Fast and lightweight
- Good for simple tasks
- Low latency

### Embed (v3)
- Text embedding model
- 1024 dimensions
- Strong semantic search
- Multilingual support

### Rerank (v3)
- Document reranking
- Improves RAG quality
- Fast inference
- Good for search results

## Best Practices

### RAG Applications
- Use Command R+ for retrieval-augmented generation
- Combine with Embed for semantic search
- Use Rerank to improve relevance
- Excellent for knowledge bases

### Document Analysis
- Leverage 128K context window
- Process long documents
- Extract structured information
- Summarize complex content

### Production Deployment
- Command R for cost-effective production
- Command Light for high-volume simple tasks
- Use Embed for semantic search
- Use Rerank for result refinement

## Common Patterns

### RAG Pipeline
```python
# Embed documents
embeddings = co.embed(
    texts=documents,
    model="embed-english-v3.0"
)

# Search
results = vector_search(query, embeddings)

# Rerank
reranked = co.rerank(
    query=query,
    documents=results,
    model="rerank-v3.0"
)

# Generate
response = co.chat(
    message=query,
    documents=reranked,
    model="command-r-plus"
)
```

### Chat with Documents
```python
response = co.chat(
    message="What does this document say about...",
    documents=[{"text": document_content}],
    model="command-r-plus"
)
```

### Prompt Engineering
- Use clear system messages
- Provide context in documents
- Be specific about output format
- Chain-of-thought for complex tasks

## Strengths
- Excellent at RAG applications
- Strong document analysis
- Good at following instructions
- Production-ready models
- Competitive pricing
- Strong embedding models

## Limitations
- Knowledge cutoff applies
- No real-time internet access
- Rate limits on API
- Smaller model ecosystem than some competitors

## Pricing Notes
- Command Light: Most cost-effective
- Command R: Good for production
- Command R+: Premium for complex tasks
- Embed/Rerank: Priced per API call
- Volume discounts available

## Use Cases
- Knowledge bases and Q&A
- Document analysis and extraction
- Semantic search
- Chat with documents
- Content recommendation
