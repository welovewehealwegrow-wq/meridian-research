# Perplexity Provider Context

## Model Capabilities

### pplx-7b-online
- 7B parameters
- Real-time internet access
- Fast and cost-effective
- Good for simple queries

### pplx-70b-online
- 70B parameters
- Real-time internet access
- Strong reasoning
- Good for complex tasks

### pplx-7b-chat
- 7B parameters
- No internet access
- Fast and lightweight
- Good for general chat

### pplx-70b-chat
- 70B parameters
- No internet access
- Strong reasoning
- Good for complex tasks

## Best Practices

### Real-Time Research
- Use -online models for current information
- Excellent for fact-checking
- Good for research and citations
- Provides sources for answers

### General Tasks
- Use -chat models for offline tasks
- Faster and cheaper
- Good for coding and analysis
- No internet dependency

### Citation and Sources
- Perplexity provides citations
- Always check sources
- Good for academic research
- Transparent about information sources

## Common Patterns

### API Usage
```python
from openai import OpenAI

client = OpenAI(
    base_url="https://api.perplexity.ai",
    api_key="..."
)

response = client.chat.completions.create(
    model="pplx-70b-online",
    messages=[...]
)
```

### Real-Time Research
```
What are the latest AI research papers?
[Provides current papers with citations]

Current status of quantum computing?
[Accesses latest information with sources]
```

### Offline Tasks
```
Explain this code snippet
[Uses -chat model, no internet needed]

Summarize this document
[Processes locally, faster and cheaper]
```

## Strengths
- Real-time internet access
- Provides citations and sources
- Good for research and fact-checking
- Transparent about information sources
- Competitive pricing
- Fast response times

## Limitations
- Knowledge cutoff for -chat models
- Rate limits on API
- Smaller model ecosystem
- Fewer advanced features than some competitors

## Pricing Notes
- pplx-7b-online: Most cost-effective for real-time
- pplx-7b-chat: Cheapest for offline tasks
- pplx-70b-online: Premium for complex real-time tasks
- pplx-70b-chat: Premium for complex offline tasks
- Pay-per-token pricing

## Unique Features
- **Citations**: Provides sources for all answers
- **Real-Time Access**: Live internet for -online models
- **Research Focus**: Optimized for research tasks
- **Source Transparency**: Shows where information comes from
- **Academic Friendly**: Good for scholarly research

## Use Cases
- Academic research with citations
- Fact-checking current information
- Market research and analysis
- News and current events
- Literature review
- Competitive analysis
