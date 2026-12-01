# Changelog

## [0.8.3](https://github.com/4matic/trackparse/compare/go/v0.8.2...go/v0.8.3) (2026-12-01)


### Documentation

* changelog links, tracklist fixture counts, the C README's other-languages table and links, pins at 0.8 ([381dd4b](https://github.com/4matic/trackparse/commit/381dd4b17beb5990424e3a1bc836bd79b8f30464))

## [0.8.2](https://github.com/4matic/trackparse/compare/go/v0.8.1...go/v0.8.2) (2026-11-30)


### Bug Fixes

* cutting unbracketed credits is linear in the number of markers (R8.3) ([28b8b99](https://github.com/4matic/trackparse/commit/28b8b99152f0457c9b7deff36d9ffd92b0cff101))
* stripping platform suffixes is linear in the input length (R2.2) ([6acce29](https://github.com/4matic/trackparse/commit/6acce2961cc2aaaaf40e19224a3d7443cf20bb90))
* the tight-dash scan with knownArtists is linear for short names (R6.7) ([53541d5](https://github.com/4matic/trackparse/commit/53541d5406abe95d048e82e678f0663b4979ed86))

## [0.8.1](https://github.com/4matic/trackparse/compare/go/v0.8.0...go/v0.8.1) (2026-11-15)


### Miscellaneous

* **go:** Synchronize trackparse versions

## [0.8.0](https://github.com/4matic/trackparse/compare/go/v0.7.1...go/v0.8.0) (2026-11-15)


### Features

* **go:** R8.7 bullet suffix: Track.Label, JunkKindNote, FormatOptions.OmitLabel ([a8a7704](https://github.com/4matic/trackparse/commit/a8a7704fb92007297ea036f7e96a4a99c59148db))


### Documentation

* C install links and notes point at 0.7.1, the first C release with files ([931c499](https://github.com/4matic/trackparse/commit/931c499ef11d56622f405cabf8e2d1f6fd1f60a3))
* the label field, junk kind note and the format label option in every README; fixture counts ([a6f19dd](https://github.com/4matic/trackparse/commit/a6f19dd4583784288f3ca126be05f5617e4e0637))

## [0.7.1](https://github.com/4matic/trackparse/compare/go/v0.7.0...go/v0.7.1) (2026-11-15)


### Miscellaneous

* **go:** Synchronize trackparse versions

## [0.7.0](https://github.com/4matic/trackparse/compare/go/v0.6.1...go/v0.7.0) (2026-11-15)


### Documentation

* five ports in every README: C install before 0.7.0, splitAnd after a comma or semicolon, test build folders, ceilings, American spelling ([d7b92e7](https://github.com/4matic/trackparse/commit/d7b92e7c976c979944cfbd5b12c4d33ac91b85de))
* the C port on every site page, in the playground code panels and install switch, and in the READMEs ([365e7fd](https://github.com/4matic/trackparse/commit/365e7fdd54c850f8fd8c449819932ea431b957b1))

## [0.6.1](https://github.com/4matic/trackparse/compare/go/v0.6.0...go/v0.6.1) (2026-11-14)


### Documentation

* **go:** link every item to pkg.go.dev and to the site reference and spec rules, point the license at go/LICENSE, and add playground links and the other packages' docs ([4ff469c](https://github.com/4matic/trackparse/commit/4ff469c1a902e41af0efd48b41c0e063037b7434))

## [0.6.0](https://github.com/4matic/trackparse/compare/go/v0.5.1...go/v0.6.0) (2026-11-14)


### Features

* **go:** the Go module: parse, tracklists and edits with options that express every JS value ([9485c29](https://github.com/4matic/trackparse/commit/9485c29efdd5d0a5711dd72b754f58081091b475))


### Documentation

* **go:** a package overview with an example and links, fuller Normalize and Layered comments, the dump command and changelog links in the README ([0f6d168](https://github.com/4matic/trackparse/commit/0f6d168be7fb7993e11c7de1e18c68ac3756f4d8))
* **go:** ApplyEdits keeps unwritten lines byte-identical after invalid UTF-8 is replaced, and EditWarning.Line rounds beyond 2^53 ([e08f322](https://github.com/4matic/trackparse/commit/e08f32278e0f94638129904c6bdb72b21074db0b))
* **go:** README for the Go module, shown on pkg.go.dev ([6d41b4c](https://github.com/4matic/trackparse/commit/6d41b4cc5c58ed8ca15a06e8242d3dc1b0f7ecd3))
* the Go module is described as published, with exact Unicode versions and its own Types cell ([4038ab9](https://github.com/4matic/trackparse/commit/4038ab9961d7c11abb57793fccd6b9e1f5d0d063))
