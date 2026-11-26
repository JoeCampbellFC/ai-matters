import { describe, expect, it } from 'vitest'
import { buildImanageWorkspaceUrl } from './imanageUrl'

describe('buildImanageWorkspaceUrl', () => {
  it('builds a web UI link from the MCP endpoint origin and the workspace id', () => {
    expect(buildImanageWorkspaceUrl('https://tenant.cloudimanage.com/mcp/work', 'ACME!123772')).toBe(
      'https://tenant.cloudimanage.com/work/web/r/libraries/ACTIVE/workspaces/ACME!123772',
    )
  })

  it('returns undefined when the MCP endpoint is not yet known', () => {
    expect(buildImanageWorkspaceUrl(undefined, 'ACME!123772')).toBeUndefined()
  })

  it('returns undefined when the workspace id has no library prefix', () => {
    expect(buildImanageWorkspaceUrl('https://tenant.cloudimanage.com/mcp/work', '123772')).toBeUndefined()
  })

  it('returns undefined when the MCP endpoint is not a valid URL', () => {
    expect(buildImanageWorkspaceUrl('not-a-url', 'ACME!123772')).toBeUndefined()
  })
})
