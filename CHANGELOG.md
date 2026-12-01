# Changelog

The [changelog on the site](https://4matic.github.io/trackparse/project/changelog/) shows every
release in one place. It is built from the changelogs that
[release-please](https://github.com/googleapis/release-please) generates from conventional
commits, one per component:

- [`js/CHANGELOG.md`](js/CHANGELOG.md): the `trackparse` npm package
- [`spec/CHANGELOG.md`](spec/CHANGELOG.md): the specification and shared fixtures
- [`python/CHANGELOG.md`](python/CHANGELOG.md): the `trackparse` PyPI package, from 0.2.0
- [`rust/CHANGELOG.md`](rust/CHANGELOG.md): the `trackparse` crate, from 0.4.0
- [`go/CHANGELOG.md`](go/CHANGELOG.md): the Go module, from 0.6.0
- [`c/CHANGELOG.md`](c/CHANGELOG.md): the C library and C++ header, from 0.7.0

All six are released together with the same version. See
[AGENTS.md → Versioning and release](AGENTS.md#versioning-and-release) and the
[GitHub Releases](https://github.com/4matic/trackparse/releases).
