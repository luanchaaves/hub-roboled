# Changelog - Hub Central RoboLed

All notable changes to this project will be documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [v2.0.0-shield] - 2026-12-16

### Added
- **Enterprise Container Hardening**: Multi-stage Docker builds for Web (`@roboled/web`) and API (`@roboled/api`) running under unprivileged user (`USER node` / UID 1000).
- **Container Observability**: Integrated HTTP `/health` endpoints and native Docker Compose healthcheck directives with `interval: 30s`, `timeout: 5s`, `retries: 3`.
- **Resource Governance**: Enforced Docker Compose CPU (0.5 - 1.0 cores) and memory (512M - 1G) limits preventing noisy-neighbor starvation.
- **Network Isolation**: Dedicated bridge network `roboled-hub-network` segmenting frontend, backend, and database tiers.
- **Database Seed Integrity**: Aligned Prisma client models and seed script definitions for consistent tenant and permissions bootstrapping.
