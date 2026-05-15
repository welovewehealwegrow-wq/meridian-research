# Shared LLM Provider Patterns

## Universal Best Practices

### Prompt Engineering
- **Be Specific**: Clear, explicit instructions work better than vague requests
- **Provide Context**: Give relevant background information
- **Use Examples**: Few-shot learning improves consistency
- **Chain of Thought**: For complex tasks, ask the model to think step-by-step
- **Define Output Format**: Specify JSON, markdown, code blocks, etc.

### Code Generation
- **Language Specification**: Always specify the programming language
- **Include Requirements**: List what the code should do
- **Add Constraints**: Performance, security, style requirements
- **Request Tests**: Ask for unit tests or examples
- **Error Handling**: Request proper error handling

### API Integration
- **Retry Logic**: Implement exponential backoff for rate limits
- **Error Handling**: Catch and handle API errors gracefully
- **Streaming**: Use streaming for long responses
- **Validation**: Validate model outputs before use
- **Cost Monitoring**: Track token usage and costs

## Common Response Patterns

### Structured Output
```python
# Ask for JSON
"Provide your response in JSON format with these keys: ..."

# Ask for specific format
"Output as a markdown table with columns: ..."
```

### Code Blocks
```python
# Request code in blocks
"Provide the code in a ```python code block```"

# Multiple files
"Create separate code blocks for each file"
```

### Step-by-Step Reasoning
```
"Think step-by-step:
1. First, analyze the problem
2. Then, propose solutions
3. Finally, implement the best one"
```

## Error Handling

### Rate Limits
- Implement exponential backoff
- Queue requests when limits are hit
- Use multiple API keys if available
- Monitor usage metrics

### Invalid Responses
- Validate JSON structure
- Check for required fields
- Handle parsing errors
- Retry with clearer prompts

### Timeout Handling
- Set appropriate timeouts
- Implement graceful degradation
- Cache responses when possible
- Use fallback models

## Cost Optimization

### Model Selection
- Use smaller models for simple tasks
- Reserve large models for complex reasoning
- Consider context window needs
- Evaluate cost vs. performance

### Token Management
- Minimize prompt length
- Use efficient prompting
- Cache common responses
- Batch similar requests

### Monitoring
- Track token usage per task
- Set budget alerts
- Analyze cost per outcome
- Optimize based on data

## Security Considerations

### API Keys
- Never hardcode API keys
- Use environment variables
- Rotate keys regularly
- Use key management services

### Data Privacy
- Don't send sensitive data
- Anonymize when possible
- Review data retention policies
- Use compliant providers

### Input Validation
- Sanitize user inputs
- Limit prompt length
- Filter malicious content
- Monitor for abuse

## Testing Strategies

### Unit Testing
- Test with known inputs/outputs
- Validate response formats
- Check edge cases
- Monitor performance

### Integration Testing
- Test with real API calls
- Verify error handling
- Check rate limit handling
- Validate cost tracking

### A/B Testing
- Compare different models
- Test prompt variations
- Measure quality metrics
- Optimize for cost/quality

## Performance Optimization

### Caching
- Cache common responses
- Use semantic caching
- Invalidate appropriately
- Monitor cache hit rates

### Parallel Processing
- Process multiple requests concurrently
- Use async I/O
- Batch similar requests
- Load balance across endpoints

### Latency Reduction
- Use faster models when appropriate
- Optimize prompt length
- Use streaming for perceived speed
- Pre-compute common responses

## Monitoring and Observability

### Metrics to Track
- Request latency
- Token usage
- Error rates
- Cost per request
- Quality scores

### Logging
- Log all API calls
- Include request/response samples
- Track errors with context
- Monitor for anomalies

### Alerting
- Set up cost alerts
- Alert on error spikes
- Monitor rate limit breaches
- Track quality degradation

## Migration Strategies

### Provider Migration
- Test with new provider first
- Compare response quality
- Evaluate cost differences
- Plan fallback strategy

### Model Migration
- Validate new model outputs
- Test with existing prompts
- Monitor performance
- Roll back if needed

### Feature Migration
- Identify feature gaps
- Implement workarounds
- Plan timeline
- Communicate changes
