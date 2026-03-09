# Dev container for Formio API app: React + Express + TypeScript
# Node LTS with full JS/TS and React tooling. Use with docker-in-docker feature for isolation.
ARG NODE_VERSION=20
ARG TARGETARCH
FROM mcr.microsoft.com/devcontainers/javascript-node:1-${NODE_VERSION}-bookworm

ARG TARGETARCH

# Install system deps used by native node modules and general dev
RUN apt-get update && export DEBIAN_FRONTEND=noninteractive \
    && apt-get install -y --no-install-recommends \
    curl \
    git \
    jq \
    ca-certificates \
    && apt-get clean -y && rm -rf /var/lib/apt/lists/*

# Keep the devcontainer image architecture-neutral while still making the
# active build target explicit during image creation.
RUN set -eux; \
    arch="${TARGETARCH:-$(dpkg --print-architecture)}"; \
    if [ "${arch}" = "arm64" ]; then \
      echo "Building devcontainer for ARM64."; \
    elif [ "${arch}" = "amd64" ]; then \
      echo "Building devcontainer for AMD64."; \
    else \
      echo "Building devcontainer for architecture: ${arch}"; \
    fi

# Global npm packages for app development
RUN su node -c "npm install -g npm@latest" \
    && su node -c "npm install -g typescript ts-node concurrently nodemon" \
    && su node -c "npm install -g create-vite@latest" 2>/dev/null || true

# Ensure default user can use volumes
USER node
WORKDIR /workspaces/formio_api

# App will run on port 3333 (set in devcontainer.json)
EXPOSE 3333
