import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import * as plugin from '../src/index.js'

const root = new URL('..', import.meta.url).pathname
const read = (path: string) => readFileSync(join(root, path), 'utf8')
const manifest = JSON.parse(read('package.json')) as {
  name: string
  version: string
  engines: { dsh: string }
  files: string[]
  exports: Record<string, unknown>
  dsh: { bundle: { patch: string } }
  private?: boolean
  publishConfig?: { access?: string }
}
const patch = read('cordis.patch.yml')

describe('@skillre/dsh-plugin-keynote-mcp entry', () => {
  it('exports the minimal Cordis function-plugin contract', () => {
    expect(plugin.name).toBe('skillre-keynote-mcp')
    expect(plugin.apply).toBeTypeOf('function')
    expect('default' in plugin).toBe(false)
  })

  it('mounts nothing of its own, because the patch owns the MCP server row', () => {
    // A second mount would reserve the `keynote` server name twice and fail the load.
    // The assertion is that apply stays inert; it takes no Config and returns nothing.
    expect(plugin.apply.length).toBe(1)
    expect(plugin.apply({} as never)).toBeUndefined()
  })
})

describe('bundle patch', () => {
  it('inserts the catalog row id that carries this package', () => {
    expect(patch).toMatch(/^\s+- id: skillre-keynote-mcp$/m)
    expect(patch).toMatch(/^\s+name: '@skillre\/dsh-plugin-keynote-mcp'$/m)
  })

  it('declares the MCP server row against the official bridge', () => {
    expect(patch).toMatch(/^\s+- id: skillre-keynote-mcp-server$/m)
    expect(patch).toMatch(/^\s+name: '@deepseek-ai\/dsh-mcp-client'$/m)
  })

  it('uses a server name the tool namespace depends on', () => {
    // Tool names are `mcp__<serverName>__<tool>`; renaming this breaks session history.
    expect(patch).toMatch(/^\s+serverName: keynote$/m)
    expect(patch).toMatch(/^\s+transport: streamable-http$/m)
  })

  it('points at the loopback endpoint Keynote serves itself', () => {
    const url = patch.match(/^\s+url:\s*(.+)$/m)?.[1]?.trim()
    expect(url).toBe('http://127.0.0.1:8866/mcp')
    // A template placeholder would expand to an empty string at load time.
    expect(url).not.toContain('${')
  })

  it('raises the instruction budget above the server instructions it receives', () => {
    // The server sends ~36 KB; the 32,768-byte default rejects the connection.
    const budget = Number(patch.match(/^\s+maxInstructionBytes:\s*(\d+)$/m)?.[1])
    expect(budget).toBeGreaterThan(36 * 1024)
  })

  it('never aborts the harness when Keynote is closed', () => {
    expect(patch).toMatch(/^\s+failOnStartupError: false$/m)
  })

  it('declares no protected management row', () => {
    // A protected row makes the bundle unremovable and costs it the Versions section.
    for (const row of [
      '@deepseek-ai/dsh-plugin-manager',
      '@deepseek-ai/cordis-plugin-loader',
      '@deepseek-ai/dsh-api-gateway',
      '@deepseek-ai/dsh-host-webserver',
    ]) {
      expect(patch).not.toContain(row)
    }
  })
})

describe('publication contract', () => {
  it('is publishable and updatable in place', () => {
    expect(manifest.private).toBeUndefined()
    expect(manifest.publishConfig?.access).toBe('public')
    expect(manifest.version).toMatch(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/)
  })

  it('ships every artifact the manager reads before activating', () => {
    for (const entry of ['lib/', 'cordis.patch.yml', 'locale/*.json', 'icon.svg']) {
      expect(manifest.files).toContain(entry)
    }
    for (const entry of [
      'docs/DETAIL.md',
      'docs/DETAIL.zh.md',
      'docs/preview.svg',
      'docs/preview.zh.svg',
    ]) {
      // `docs` plus the PREVIEW exclusion must cover each detail artifact.
      expect(manifest.files).toContain('docs')
      expect(read(entry).length).toBeGreaterThan(0)
    }
    expect(manifest.files).toContain('!docs/PREVIEW.md')
  })

  it('exposes the locale dictionary through the ESM resolver', () => {
    // Without this export DSH silently swallows ERR_PACKAGE_PATH_NOT_EXPORTED
    // and the card degrades to the bare package name.
    expect(manifest.exports['./locale/*.json']).toBe('./locale/*.json')
  })

  it('declares the bundle patch and the DSH line it was verified against', () => {
    expect(manifest.dsh.bundle.patch).toBe('./cordis.patch.yml')
    expect(manifest.engines.dsh).toBe('>=0.2.2-rc.5 <0.3.0')
  })

  it('keeps the card subtitle to one line inside the 120-character budget', () => {
    for (const lang of ['en', 'zh']) {
      const locale = JSON.parse(read(`locale/${lang}.json`)) as {
        meta: { title: string; description: string; detail: string }
      }
      expect(locale.meta.title.length).toBeGreaterThan(0)
      expect(locale.meta.description.length).toBeLessThanOrEqual(120)
      expect(locale.meta.description).not.toContain('\n')
      expect(locale.meta.detail).toBe(lang === 'en' ? 'docs/DETAIL.md' : 'docs/DETAIL.zh.md')
    }
  })
})

describe('compatibility evidence', () => {
  const evidence = JSON.parse(read('compatibility.json')) as {
    package: string
    verified: Array<{ dsh: string; verifiedAt: string; result: string; checks: string[] }>
  }

  it('names this package', () => {
    expect(evidence.package).toBe(manifest.name)
  })

  it('carries a passed record for a real mount test', () => {
    // The release gate reads verified[0] and requires a real mount, so an empty
    // or non-passing record must fail here rather than at dispatch time.
    expect(evidence.verified.length).toBeGreaterThan(0)
    const newest = evidence.verified[0]!
    expect(newest.result).toBe('passed')
    expect(newest.dsh).toMatch(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/)
    expect(newest.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(newest.checks).toContain('dump-config')
    expect(newest.checks).toContain('bounded-startup')
  })

  it('records a DSH line the declared engine range actually accepts', () => {
    // A record outside engines.dsh would claim support for a runtime the package
    // refuses to mount. Include prereleases: DSH judges ranges that way.
    const [major, minor] = manifest.engines.dsh.match(/>=(\d+)\.(\d+)/)!.slice(1).map(Number)
    const recorded = evidence.verified[0]!.dsh
    expect(Number(recorded.split('.')[0])).toBe(major)
    expect(Number(recorded.split('.')[1])).toBe(minor)
  })
})

describe('developer documentation', () => {
  it('describes the composition-only bundle instead of a blank shell', () => {
    // The README is not the detail page; it must state what the bundle really
    // does so the two rows and the empty apply() are not read as unfinished work.
    for (const doc of ['README.md', 'README.en.md']) {
      const text = read(doc)
      expect(text).toContain('skillre-keynote-mcp-server')
      expect(text).toContain('127.0.0.1:8866')
      expect(text).not.toMatch(/thinnest native Bundle shell|最薄原生 Bundle 工程壳/)
    }
  })

  it('documents the endpoint and instruction budget the patch depends on', () => {
    for (const doc of ['README.md', 'README.en.md']) {
      const text = read(doc)
      // The two values most likely to be "cleaned up" by someone who does not
      // know why they are there.
      expect(text).toContain('maxInstructionBytes')
      expect(text).toContain('failOnStartupError')
    }
  })
})
