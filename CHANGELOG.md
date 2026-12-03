# Changelog

## 0.2.0

### Minor Changes

- 98f1bb6: Document the bundle as what it actually is: a composition-only bundle that mounts the Keynote MCP
  server row. The README previously described a blank engineering shell with a no-op entry, which
  misread the deliberate empty `apply()` as unfinished work; it now states the two rows, the
  `127.0.0.1:8866` endpoint, the `maxInstructionBytes` and `failOnStartupError` rationale, and the
  npm-registry-only update channel.
  
  Record the first real mount evidence in `compatibility.json` (DSH `0.2.3-alpha.3`, isolated profile,
  packed tarball, `dump-config` + bounded startup), and add tests that fail if that evidence is
  emptied or if the developer docs regress to the shell description.

This file is maintained by Changesets. The generated project shell has not been released.
