# Google Gemini Provider Context

## Model Capabilities

### Gemini 1.5 Pro
- 1M token context window (largest available)
- Multimodal: text, images, audio, video, code
- Strong reasoning and coding
- Excellent at long-context analysis

### Gemini 1.5 Flash
- 1M token context window
- Fast and cost-effective
- Good for high-volume tasks
- Multimodal support

### Gemini 1.0 Pro
- Standard context window
- Good for general tasks
- Cost-effective option

## Best Practices

### Long Context
- Leverage 1M token window for massive inputs
- Upload entire codebases
- Analyze long documents
- Process multiple files simultaneously

### Multimodal
- Provide images for visual tasks
- Use video analysis capabilities
- Combine text and visual inputs
- Great for UI/UX feedback

### Code Generation
- Strong at multiple languages
- Good at understanding existing code
- Provide clear requirements
- Use for code review and refactoring

## Context Files (GEMINI.md)
- This system uses hierarchical context files
- Global: ~/.gemini/GEMINI.md
- Workspace: project root
- JIT: directory-specific when accessed
- Supports @file.md imports

## Common Patterns

### Massive Context Analysis
```
Upload entire project:
- All source files
- Documentation
- Configuration files

Ask for comprehensive analysis
```

### Multimodal Prompting
```
Here's a screenshot of the UI:
[image upload]

Analyze the design and suggest improvements
```

### Context File Usage
```
# Main GEMINI.md

@./coding-standards.md
@./project-architecture.md

Project-specific instructions here
```

## Strengths
- Largest context window (1M tokens)
- Excellent multimodal capabilities
- Strong at long-form analysis
- Good at following complex instructions

## Limitations
- Knowledge cutoff applies
- No real-time internet (unless using tools)
- Rate limits on API
- Some safety restrictions

## Pricing Notes
- Gemini 1.5 Flash: Most cost-effective for high volume
- Gemini 1.5 Pro: Best for complex long-context tasks
- Context window size doesn't affect pricing
