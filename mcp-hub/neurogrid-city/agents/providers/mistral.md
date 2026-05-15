# Mistral AI Provider Context

## Model Capabilities

### Mistral Large
- 128K context window
- Strong reasoning and coding
- Multilingual support
- Competitive with GPT-4

### Mistral Medium
- 32K context window
- Good balance of performance/speed
- Strong at following instructions
- Cost-effective

### Mistral Small
- 32K context window
- Fast and lightweight
- Good for simple tasks
- Low latency

### Codestral
- Specialized for code
- 32K context window
- Strong at programming tasks
- Supports 80+ languages

### Mixtral 8x7B
- Mixture of Experts architecture
- 32K context window
- Fast inference
- Good performance/cost ratio

## Best Practices

### Code Generation (Codestral)
- Excellent for code completion
- Strong at refactoring
- Good at debugging
- Provide clear requirements

### General Tasks (Mistral Large)
- Complex reasoning
- Long-form content
- Multilingual tasks
- Analysis and synthesis

### Fast Tasks (Mistral Small)
- Simple classification
- Quick summarization
- High-volume requests
- Low-latency needs

## Common Patterns

### API Usage
```python
from mistralai import Mistral

client = Mistral(api_key="...")
response = client.chat.complete(
    model="mistral-large-latest",
    messages=[...]
)
```

### Codestral for Code
```python
response = client.chat.complete(
    model="codestral-latest",
    messages=[{
        "role": "user",
        "content": "Write a Python function that..."
    }]
)
```

### Prompt Engineering
- Be specific and clear
- Use system messages for persona
- Provide examples for consistency
- Chain-of-thought for complex tasks

## Strengths
- Open weights available for some models
- Strong coding capabilities (Codestral)
- Competitive pricing
- Fast inference (Mixture of Experts)
- Multilingual support
- EU-based (GDPR compliant)

## Limitations
- Knowledge cutoff applies
- No real-time internet access
- Rate limits on API
- Smaller context than some competitors

## Pricing Notes
- Mistral Small: Most cost-effective
- Mistral Medium: Good balance
- Mistral Large: Premium performance
- Codestral: Specialized for code
- Mixtral: Good performance/cost ratio

## Deployment Options
- **API**: Official Mistral API
- **Self-host**: Open weights (Mixtral, Mistral 7B)
- **Cloud**: Azure, AWS, GCP integration
- **Enterprise**: Custom deployment
