# Meta (Llama) Provider Context

## Model Capabilities

### Llama 3.1 405B
- 128K context window
- Open weights (self-hostable)
- Strong reasoning capabilities
- Multilingual support

### Llama 3.1 70B
- 128K context window
- Good balance of performance/cost
- Strong coding abilities
- Efficient inference

### Llama 3.1 8B
- 128K context window
- Fast and lightweight
- Good for simple tasks
- Can run on consumer hardware

## Best Practices

### Self-Hosting
- Can run locally with vLLM, Ollama, or llama.cpp
- Full control over data privacy
- No API costs after hardware
- Custom fine-tuning possible

### Code Generation
- Strong at Python, JavaScript, Rust
- Good at following coding standards
- Provide clear requirements
- Include examples in prompts

### Deployment Options
- **Ollama**: Easy local setup
- **vLLM**: Production-ready serving
- **llama.cpp**: CPU inference
- **Together AI**: Managed API

## Common Patterns

### Ollama Usage
```bash
# Pull model
ollama pull llama3.1:70b

# Run locally
ollama run llama3.1:70b

# API usage
curl http://localhost:11434/api/generate \
  -d '{"model": "llama3.1:70b", "prompt": "..."}'
```

### vLLM Serving
```python
from vllm import LLM, SamplingParams

llm = LLM(model="meta-llama/Llama-3.1-70B")
outputs = llm.generate(["Hello world"])
```

### Prompt Engineering
- Use clear system messages
- Provide few-shot examples
- Chain-of-thought for complex tasks
- Be explicit about output format

## Strengths
- Open weights (full control)
- Can run locally (privacy)
- No vendor lock-in
- Strong community support
- Multilingual capabilities

## Limitations
- Requires significant hardware for large models
- No official hosted API (use third-party)
- Knowledge cutoff applies
- No built-in tools/function calling

## Deployment Options
- **Local**: Ollama, llama.cpp (free, hardware required)
- **Cloud**: AWS, GCP, Azure (pay for compute)
- **Managed**: Together AI, Replicate, Fireworks (pay per token)
- **Enterprise**: Custom deployment

## Hardware Requirements
- 8B: 16GB RAM (CPU), 8GB VRAM (GPU)
- 70B: 128GB RAM (CPU), 40GB VRAM (GPU)
- 405B: 512GB+ RAM, multi-GPU required
