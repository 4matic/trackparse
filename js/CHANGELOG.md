# Changelog

## [0.8.3](https://github.com/4matic/trackparse/compare/js-v0.8.2...js-v0.8.3) (2026-12-01)


### Documentation

* changelog links, tracklist fixture counts, the C README's other-languages table and links, pins at 0.8 ([381dd4b](https://github.com/4matic/trackparse/commit/381dd4b17beb5990424e3a1bc836bd79b8f30464))

## [0.8.2](https://github.com/4matic/trackparse/compare/js-v0.8.1...js-v0.8.2) (2026-11-30)


### Bug Fixes

* cutting unbracketed credits is linear in the number of markers (R8.3) ([28b8b99](https://github.com/4matic/trackparse/commit/28b8b99152f0457c9b7deff36d9ffd92b0cff101))
* deduplicating artists is near-linear in JS and Python (R9.2) ([be126b1](https://github.com/4matic/trackparse/commit/be126b157d2faab814e6a94985fad8b90682f5fc))
* stripping platform suffixes is linear in the input length (R2.2) ([6acce29](https://github.com/4matic/trackparse/commit/6acce2961cc2aaaaf40e19224a3d7443cf20bb90))
* the tight-dash scan with knownArtists is linear for short names (R6.7) ([53541d5](https://github.com/4matic/trackparse/commit/53541d5406abe95d048e82e678f0663b4979ed86))

## [0.8.1](https://github.com/4matic/trackparse/compare/js-v0.8.0...js-v0.8.1) (2026-11-15)


### Miscellaneous

* **js:** Synchronize trackparse versions

## [0.8.0](https://github.com/4matic/trackparse/compare/js-v0.7.1...js-v0.8.0) (2026-11-15)


### Features

* **js:** R8.7 bullet suffix: label field, junk kind note, format label option ([6f575b4](https://github.com/4matic/trackparse/commit/6f575b40530fab9dae4ee6aad6aa099104108d6b))


### Documentation

* C install links and notes point at 0.7.1, the first C release with files ([931c499](https://github.com/4matic/trackparse/commit/931c499ef11d56622f405cabf8e2d1f6fd1f60a3))
* the label field, junk kind note and the format label option in every README; fixture counts ([a6f19dd](https://github.com/4matic/trackparse/commit/a6f19dd4583784288f3ca126be05f5617e4e0637))

## [0.7.1](https://github.com/4matic/trackparse/compare/js-v0.7.0...js-v0.7.1) (2026-11-15)


### Miscellaneous

* **js:** Synchronize trackparse versions

## [0.7.0](https://github.com/4matic/trackparse/compare/js-v0.6.1...js-v0.7.0) (2026-11-15)


### Documentation

* five ports in every README: C install before 0.7.0, splitAnd after a comma or semicolon, test build folders, ceilings, American spelling ([d7b92e7](https://github.com/4matic/trackparse/commit/d7b92e7c976c979944cfbd5b12c4d33ac91b85de))
* the C port on every site page, in the playground code panels and install switch, and in the READMEs ([365e7fd](https://github.com/4matic/trackparse/commit/365e7fdd54c850f8fd8c449819932ea431b957b1))

## [0.6.1](https://github.com/4matic/trackparse/compare/js-v0.6.0...js-v0.6.1) (2026-11-14)


### Documentation

* **js:** link options, fields, modes, warnings and functions to the site reference and the spec rules, with playground links and the other packages' READMEs, changelogs and API docs ([8841415](https://github.com/4matic/trackparse/commit/8841415891a2d1c442afd40cc0226bd548c27750))

## [0.6.0](https://github.com/4matic/trackparse/compare/js-v0.5.1...js-v0.6.0) (2026-11-14)


### Documentation

* **js:** list the Go module among the other languages ([e0c0c85](https://github.com/4matic/trackparse/commit/e0c0c8584951b543a859c17ff16c7b6b1d9585da))
* **js:** the README shows SPEC_VERSION without a hard-coded version, links the spec changelog and adds format position ([2558d94](https://github.com/4matic/trackparse/commit/2558d944ea0e3b0987e958b33f08002865768228))
* the Go module is described as published, with exact Unicode versions and its own Types cell ([4038ab9](https://github.com/4matic/trackparse/commit/4038ab9961d7c11abb57793fccd6b9e1f5d0d063))

## [0.5.1](https://github.com/4matic/trackparse/compare/js-v0.5.0...js-v0.5.1) (2026-11-11)


### Documentation

* **js:** README with modes, warnings, errors, types and links to the Python and Rust packages ([d919e56](https://github.com/4matic/trackparse/commit/d919e5698e7f5aefbe0f65cc9b1cd25378c068f7))

## [0.5.0](https://github.com/4matic/trackparse/compare/js-v0.4.0...js-v0.5.0) (2026-11-11)


### Documentation

* fixture and test counts after the emphasis pairing fix (13,130 fixtures) ([b287a88](https://github.com/4matic/trackparse/commit/b287a8818451b5570bf974a226d83db152be4dbc))

## [0.4.0](https://github.com/4matic/trackparse/compare/js-v0.3.3...js-v0.4.0) (2026-11-10)


### Features

* **spec:** accept a list bullet before a tracklist time ([e926348](https://github.com/4matic/trackparse/commit/e9263487a5eca866f95f4ac01873e6c2baf25df9))
* **spec:** layered "w/" lines in tracklists ([7fbb7f1](https://github.com/4matic/trackparse/commit/7fbb7f1b35fcb32233a6a3e3d3e2f245cef27b41))
* **spec:** read Markdown emphasis in tracklists ([888bc9e](https://github.com/4matic/trackparse/commit/888bc9ea2b2602e37cccdf82e7991ff8dcaf2d47))


### Bug Fixes

* **spec:** pair Markdown emphasis only inside rest ([942d5a9](https://github.com/4matic/trackparse/commit/942d5a9514d81f4b53bc79773b30793ad51dce86))


### Documentation

* describe emphasis next to the time and layered lines as the spec does ([d5c0c6c](https://github.com/4matic/trackparse/commit/d5c0c6c5dac7795e0df835e345cb7c810811921c))
* update the fixture and test counts and the tracklist bundle size ([a581eca](https://github.com/4matic/trackparse/commit/a581ecabcbe92a7aa3be8ebf285f7fde5a19c3a5))

## [0.3.3](https://github.com/4matic/trackparse/compare/js-v0.3.2...js-v0.3.3) (2026-10-14)


### Documentation

* keep the site and READMEs in sync with the code, link README sections to the docs ([20b9d3d](https://github.com/4matic/trackparse/commit/20b9d3db5a22705bfe91e805564b295fc67c0641))

## [0.3.2](https://github.com/4matic/trackparse/compare/js-v0.3.1...js-v0.3.2) (2026-10-14)


### Documentation

* link the documentation site and playground ([37d5823](https://github.com/4matic/trackparse/commit/37d5823efeeea37db59f73150e25baa2a9bb4ca6))
* point npm and PyPI at the documentation site ([db6b201](https://github.com/4matic/trackparse/commit/db6b2014249bc24cc15e6931effc7aa523d94a32))

## [0.3.1](https://github.com/4matic/trackparse/compare/js-v0.3.0...js-v0.3.1) (2026-10-12)


### Bug Fixes

* **fixtures:** stop pinning specVersion in tracklist fixtures ([6998e00](https://github.com/4matic/trackparse/commit/6998e00b2d1789f9daa1e5bdbee3a06ae7fb1236))

## [0.3.0](https://github.com/4matic/trackparse/compare/js-v0.2.1...js-v0.3.0) (2026-10-12)


### Features

* **js:** add trackparse/tracklist with parseTracklist and applyEdits ([68b1961](https://github.com/4matic/trackparse/commit/68b19611dc873b74cfce8d3ce7f10d97b396f4a5))
* **spec:** add tracklist rules (R13) and schemas ([4e82571](https://github.com/4matic/trackparse/commit/4e82571fdca3ff5007dc58d53cc4613719bd2e90))
* **spec:** handle bullet lists and bracketed markers in tracklists ([d91595f](https://github.com/4matic/trackparse/commit/d91595f3150be479a2b36b3869c1dc06958a045b))


### Documentation

* correct 0.3.0 docs after an audit ([b091923](https://github.com/4matic/trackparse/commit/b091923a7a95d6f4ab0e321318e54ec48f0f31f0))
* document tracklists for 0.3.0 ([2d63252](https://github.com/4matic/trackparse/commit/2d6325234257364cf40cb0b48d8c969bf6a9eb4d))

## [0.2.1](https://github.com/4matic/trackparse/compare/js-v0.2.0...js-v0.2.1) (2026-10-01)


### Documentation

* refresh readme for the 0.2.0 release ([a19642d](https://github.com/4matic/trackparse/commit/a19642df26801f7b0a4a4dea980fcb4551bfba3c))

## [0.2.0](https://github.com/4matic/trackparse/compare/js-v0.1.0...js-v0.2.0) (2026-10-01)


### Features

* **spec:** define letter as unicode general category L ([5c26379](https://github.com/4matic/trackparse/commit/5c26379eb13757b8d2fe662d514a34f1c16ecf39))


### Bug Fixes

* **js:** never throw on malformed knownArtists or keyword options ([f6cd454](https://github.com/4matic/trackparse/commit/f6cd4541df96378c09bdb36e05f3fb85c48d6a71))


### Performance

* **js:** strip trailing junk in linear time ([53557b1](https://github.com/4matic/trackparse/commit/53557b185987c8537b1b36dbd446009387cbfc95))

## 0.1.0 (2026-09-29)


### Features

* initial trackparse spec, fixtures and js package ([cf346e8](https://github.com/4matic/trackparse/commit/cf346e846b2fd1b8675f53225f16462057ad8c6e))
