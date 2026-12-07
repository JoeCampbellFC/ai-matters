export class NotConnectedError extends Error {
  constructor(message = 'Not connected to iManage Work.') {
    super(message)
    this.name = 'NotConnectedError'
  }
}

export class AuthRequiredError extends Error {
  constructor(message = 'iManage authentication is required.') {
    super(message)
    this.name = 'AuthRequiredError'
  }
}

export class PermissionDeniedError extends Error {
  constructor(message = 'The authenticated user or client is not permitted to use this tool.') {
    super(message)
    this.name = 'PermissionDeniedError'
  }
}

export class ToolUnavailableError extends Error {
  constructor(toolName: string) {
    super(
      `The "${toolName}" tool is not available for this MCP connection. An administrator may need to enable it in iManage Control Center.`,
    )
    this.name = 'ToolUnavailableError'
  }
}

export class UnsupportedSearchInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UnsupportedSearchInputError'
  }
}

export class McpToolError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'McpToolError'
  }
}

/**
 * Converts a thrown MCP tool-call failure into a short, user-facing summary
 * -- never the raw error. Observed live: the MCP SDK's own response
 * validation (or the server's own internal validation, surfaced as the
 * error message) can reject with a JSON-serialized array of Zod-style
 * issues (`[{ code, path, message }, ...]`), which would otherwise dump a
 * large illegible blob straight into the activity feed or an error toast.
 */
export function summarizeToolError(error: unknown): string {
  const message = (error instanceof Error ? error.message : String(error)).trim()
  if (message.startsWith('[') || message.startsWith('{')) {
    try {
      const parsed: unknown = JSON.parse(message)
      const issues = Array.isArray(parsed) ? parsed : [parsed]
      const first = issues[0] as { path?: unknown[]; message?: string } | undefined
      if (first?.message) {
        const path = Array.isArray(first.path) && first.path.length > 0 ? ` (at ${first.path.join('.')})` : ''
        return `${first.message}${path}`
      }
    } catch {
      // Not actually JSON -- fall through to plain-text truncation below.
    }
  }
  return message.length > 200 ? `${message.slice(0, 200)}…` : message
}
