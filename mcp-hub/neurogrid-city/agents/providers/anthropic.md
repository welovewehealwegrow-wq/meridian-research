# Anthropic Provider Context

## Model Capabilities

### Claude 3.5 Sonnet
- 200K context window
- Exceptional coding and reasoning
- Strong at following complex instructions
- Multimodal (text, images)

### Claude 3 Opus
- 200K context window
- Best for complex reasoning
- Strong creative writing
- Nuanced understanding

### Claude 3 Haiku
- 200K context window
- Fast and cost-effective
- Good for summarization and extraction

## Best Practices

### Code Generation
- Claude excels at understanding existing codebases
- Provide context about project structure
- Use artifacts for code blocks
- Request specific file formats when needed

### Long Context
- Leverage 200K context window effectively
- Provide full files when relevant
- Use for codebase analysis
- Great for documentation generation

### Prompt Engineering
- Use XML tags for structure: `<thinking>`, `<output>`
- Be explicit about output format
- Use system messages for persona
- Chain-of-thought works well

## Artifacts
- Use for code blocks, markdown, JSON
- Claude creates separate artifact windows
- Great for multi-file generation
- Supports preview and copy

## Common Patterns

### XML-Tagged Prompts
```
<task>
Write a function that...
</task>

<constraints>
- Use Python
- Include error handling
- Add docstrings
</constraints>

<output_format>
Provide code in a code block
</output_format>
```

### Long Context Analysis
```
Here is the entire project structure:
[paste full file tree]

Analyze this codebase and...
```

## Strengths
- Excellent at following complex instructions
- Strong at code refactoring and explanation
- Very safe and aligned
- Great at nuanced understanding

## Limitations
- No real-time internet access
- Knowledge cutoff applies
- Rate limits on API
- No function calling (use tools instead)

## Pricing Notes
- Claude 3.5 Sonnet: Best balance of performance/cost
- Claude 3 Haiku: Most cost-effective for simple tasks
- Claude 3 Opus: Premium for complex reasoning
