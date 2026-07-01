import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { scan } from './scanner.js';

const server = new McpServer({
  name: 'prompt-fence',
  version: '1.0.0',
});

server.tool(
  'scan_input',
  'Scan a text string for prompt injection and jailbreak attack patterns. Returns risk level, matched patterns, and confidence score.',
  {
    text: z.string().describe('The text to scan for injection attacks'),
  },
  async ({ text }) => {
    const result = scan(text);

    const summary =
      result.risk === 'low' && result.matched.length === 0
        ? 'No suspicious patterns detected. Input appears safe.'
        : `Risk level: ${result.risk.toUpperCase()} (confidence: ${(result.confidence * 100).toFixed(0)}%). ` +
          `Matched ${result.matched.length} pattern(s): ${result.matched.slice(0, 5).join(', ')}` +
          (result.matched.length > 5 ? ` ... and ${result.matched.length - 5} more` : '');

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              risk: result.risk,
              matched: result.matched,
              confidence: result.confidence,
              summary,
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write('PromptFence MCP server running on stdio\n');
}

main().catch((err) => {
  process.stderr.write(`Fatal: ${err.message}\n`);
  process.exit(1);
});
