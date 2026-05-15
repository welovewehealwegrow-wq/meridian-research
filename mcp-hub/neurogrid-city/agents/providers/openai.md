# OpenAI Provider Context

## Model Capabilities

### GPT-4o / GPT-4o Mini
- Multimodal: text, images, audio
- 128K context window
- Strong reasoning and coding abilities
- Fast response times

### GPT-4 Turbo
- 128K context window
- Advanced reasoning
- Function calling support
- JSON mode for structured output

### GPT-3.5 Turbo
- 16K context window
- Fast and cost-effective
- Good for simple tasks

## Best Practices

### Code Generation
- Use clear, descriptive comments
- Follow language-specific conventions
- Include error handling
- Provide examples in docstrings

### API Integration
- Use the official OpenAI Python/Node.js SDKs
- Implement retry logic with exponential backoff
- Handle rate limits (429 errors) gracefully
- Stream responses for long generations

### Prompt Engineering
- Be specific and explicit
- Use system messages to set behavior
- Chain-of-thought for complex reasoning
- Few-shot examples for consistency

## Function Calling
- Define clear JSON schemas
- Validate function arguments
- Handle function execution errors
- Return structured responses

## Common Patterns

### Structured Output
```python
response = client.chat.completions.create(
    model="gpt-4o",
    messages=[...],
    response_format={"type": "json_object"}
)
```

### Streaming
```python
for chunk in client.chat.completions.create(
    model="gpt-4o",
    messages=[...],
    stream=True
):
    print(chunk.choices[0].delta.content)
```

## Limitations
- Knowledge cutoff: varies by model
- No real-time internet access (unless using browsing)
- Rate limits apply
- Token costs vary by model

## Pricing Notes
- GPT-4o: Most cost-efficient flagship
- GPT-4o Mini: Best for high-volume tasks
- GPT-3.5 Turbo: Lowest cost for simple tasks
