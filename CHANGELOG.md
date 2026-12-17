# Changelog - Hub Central RoboLed

All notable changes to this project will be documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [v2.1.1-shield] - 2026-12-16

### Security Hardening
- **Demo Auth Lockdown**: Strictly restricted local mock authentication to explicit `ALLOW_DEMO_AUTH=true` flag in development, completely blocked in production.
- **CI/CD Credential Guardrails**: Added automated secret scanning step to `.github/workflows/ci.yml`.

## [v2.1.0-shield] - 2026-12-16

### Added
- **Security & Authorization Test Suite**: Added 17 automated tests covering domain isolation, RBAC hierarchy, Zod schemas, and NOC/SOC telemetry (`tests/hub-security.test.ts`).
- **NEXUS Security Center Telemetry**: Homologated `GET /telemetry/nexus` endpoint providing real-time inventory and operational metrics.
- **Strict Authentication Enforcement**: Eliminated fallback auto-authentication in production and strict modes.
- **RBAC Wildcard Matching**: Resolved permission matching defect for wildcard actions (e.g. `financeiro:*`).
- **Repository Governance**: Added `SECURITY.md`, `CONTRIBUTING.md`, `.github/CODEOWNERS`, `PULL_REQUEST_TEMPLATE.md`, `dependabot.yml`, and GitHub Actions CI workflow.
- **Permanent Engineering Directives**: Documented security policies and scope requirements in `AGENTS.md`.

## [v2.0.0-shield] - 2026-12-16

### Added
- **Enterprise Container Hardening**: Multi-stage Docker builds for Web (`@roboled/web`) and API (`@roboled/api`) running under unprivileged user (`USER node` / UID 1000).
- **Container Observability**: Integrated HTTP `/health` endpoints and native Docker Compose healthcheck directives with `interval: 30s`, `timeout: 5s`, `retries: 3`.
- **Resource Governance**: Enforced Docker Compose CPU (0.5 - 1.0 cores) and memory (512M - 1G) limits preventing noisy-neighbor starvation.
- **Network Isolation**: Dedicated bridge network `roboled-hub-network` segmenting frontend, backend, and database tiers.
- **Database Seed Integrity**: Aligned Prisma client models and seed script definitions for consistent tenant and permissions bootstrapping.
