#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BASE_COMPOSE_FILE="${SCRIPT_DIR}/docker-compose.yml"
APPLE_OVERRIDE_FILE="${SCRIPT_DIR}/docker-compose.apple-silicon.override.yml"

should_use_apple_silicon_override() {
  local host_os
  local host_arch
  local docker_arch

  host_os="$(uname -s 2>/dev/null || true)"
  host_arch="$(uname -m 2>/dev/null || true)"

  if [[ "${host_os}" == "Darwin" && "${host_arch}" == "arm64" ]]; then
    return 0
  fi

  docker_arch="$(docker info --format '{{.Architecture}}' 2>/dev/null || true)"
  if [[ "${docker_arch}" == "arm64" || "${docker_arch}" == "aarch64" ]]; then
    return 0
  fi

  return 1
}

if should_use_apple_silicon_override; then
  echo "Using Apple Silicon/ARM64 Docker Compose override."
  exec docker compose -f "${BASE_COMPOSE_FILE}" -f "${APPLE_OVERRIDE_FILE}" up -d "$@"
fi

echo "Using base Docker Compose file."
exec docker compose -f "${BASE_COMPOSE_FILE}" up -d "$@"
