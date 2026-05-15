# LLM Provider Context Files

This directory contains GEMINI.md context files for popular LLM providers. These files provide provider-specific instructions, best practices, and patterns to help AI models work effectively with each provider's API and capabilities.

## Available Providers

- **[openai.md](./openai.md)** - OpenAI (GPT-4, GPT-3.5, GPT-4o)
- **[anthropic.md](./anthropic.md)** - Anthropic (Claude 3.5, Claude 3)
- **[google.md](./google.md)** - Google (Gemini 1.5, Gemini 1.0)
- **[meta.md](./meta.md)** - Meta (Llama 3.1, self-hosted options)
- **[mistral.md](./mistral.md)** - Mistral AI (Mistral Large, Codestral)
- **[cohere.md](./cohere.md)** - Cohere (Command R, Embed, Rerank)
- **[xai.md](./xai.md)** - xAI (Grok, real-time internet access)
- **[perplexity.md](./perplexity.md)** - Perplexity (pplx models with citations)
- **[huggingface.md](./huggingface.md)** - Hugging Face (100,000+ models)

## Shared Resources

- **[shared-patterns.md](./shared-patterns.md)** - Universal best practices and patterns applicable to all providers

## Usage

### With Gemini CLI

The Gemini CLI automatically loads GEMINI.md files from the current directory and parent directories. To use provider-specific context:

1. Copy the relevant provider file to your project directory as `GEMINI.md`
2. Or import it in your main GEMINI.md using the `@file.md` syntax:
   ```markdown
   # My Project
   
   @./agents/providers/openai.md
   
   Project-specific instructions here...
   ```

### With Other AI Tools

These context files can be used with any AI tool that supports context files or system prompts:

1. Copy the provider file content
2. Paste into your AI tool's system prompt or context field
3. Or reference the file in your tool's configuration

## Provider Selection Guide

### Choose OpenAI if:
- You need the most mature ecosystem
- You want strong function calling
- You need multimodal capabilities
- You prefer official SDKs

### Choose Anthropic if:
- You need long context (200K tokens)
- You want strong instruction following
- You need code refactoring/explanation
- You value safety and alignment

### Choose Google if:
- You need massive context (1M tokens)
- You want strong multimodal capabilities
- You need long-form document analysis
- You want to process multiple files

### Choose Meta if:
- You want to self-host for privacy
- You need full control over deployment
- You want to avoid vendor lock-in
- You have hardware resources

### Choose Mistral if:
- You need strong coding (Codestral)
- You want EU-based/GDPR compliant
- You need cost-effective options
- You like open weights

### Choose Cohere if:
- You're building RAG applications
- You need strong embedding models
- You want document reranking
- You need production-ready models

### Choose xAI if:
- You need real-time internet access
- You want current event information
- You need time-sensitive data
- You like X platform integration

### Choose Perplexity if:
- You need citations and sources
- You're doing academic research
- You want fact-checking with sources
- You need transparent information

### Choose Hugging Face if:
- You want to experiment with many models
- You need specialized domain models
- You want open source deployment
- You need custom model fine-tuning

## Context File Structure

Each provider file includes:

- **Model Capabilities**: Available models and their features
- **Best Practices**: Provider-specific recommendations
- **Common Patterns**: Code examples and usage patterns
- **Strengths**: What the provider excels at
- **Limitations**: Known constraints
- **Pricing Notes**: Cost considerations
- **Use Cases**: Ideal scenarios for that provider

## Contributing

To add a new provider:

1. Create a new `[provider].md` file
2. Follow the structure of existing files
3. Include all relevant sections
4. Add to this README
5. Test with actual provider API

## Related Documentation

- [Gemini CLI Memory Documentation](https://docs.gemini-cli.com/memory)
- [NEUROGRID City Documentation](../../README.md)
- [MCP-HUB Brain Protocol](../../AGENTS.md)
