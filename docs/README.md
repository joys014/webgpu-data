# GPUTable Documentation

Technical documentation for GPUTable — a headless, WebGPU-accelerated tabular data manipulation library.

> For documentation organization, authority map, and folder rules, see **[structure.md](structure.md)**.

---

## Quick Links

| Document                          | Description                          |
| --------------------------------- | ------------------------------------ |
| [Structure](structure.md)         | Documentation entry point and rules  |
| [Setup](operations/setup.md)      | Installation and configuration guide |

---

## Architecture

System design, patterns, and technical decisions.

- [system-design.md](architecture/system-design.md) - High-level system architecture

---

## Features

Living reference docs for implemented features (how things currently work).

- [gpu-table-core.md](features/gpu-table-core.md) - Core library: columnar storage, GPU/CPU engine, lazy pipelines
- [gpu-table-react.md](features/gpu-table-react.md) - React bindings: useGPUTable hook, row models, provider

---

## Operations

How to run, develop, and deploy.

- [setup.md](operations/setup.md) - Installation and configuration guide

---

## History

Everything frozen or append-only.

- [CHANGELOG.md](history/CHANGELOG.md) - Master changelog index
- [changelog/](history/changelog/) - Individual changelog entries
- [plans/](history/plans/) - Historical implementation plans
- [backlog.md](history/backlog.md) - Tracked work items and technical debt

---

## Contributing

See [CLAUDE.md](../CLAUDE.md) for documentation guidelines.
