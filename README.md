# Argon

A desktop database GUI built with Tauri v2. Supports Postgres, Redis, and MySQL.

## Stack

- **Frontend:** React + TypeScript + Vite + Tailwind CSS
- **Backend:** Rust with Tauri v2
- **Drivers:** sqlx (Postgres, MySQL), redis-rs
- **Docker:** bollard — spin up disposable dev database containers

## Quick Start

```sh
npm install
npm run tauri dev
```

## Connecting to a Database

1. Select Postgres, Redis, or MySQL from the driver selector
2. Fill in host, port, credentials, and database name
3. Click **Connect**

Saved connections persist across sessions and can be reconnected from the launcher page.

## Dev Mode (Docker)

Click **Spin up <driver>** to start a disposable container with auto-generated credentials. The form auto-fills from the container metadata.

## Project Structure

```
src/
├── api/commands.ts          # Tauri invoke wrappers
├── context/GlobalContext.tsx # App-wide view routing + connection state
├── features/
│   ├── connections/         # Connection forms, launcher page
│   ├── workspace/           # SQL editor, table explorer, results grid
│   └── redis_workspace/     # Redis command pane + key explorer
└── hooks/                   # Shared React hooks

src-tauri/
└── src/
    ├── commands/            # Tauri commands (connect, query, docker, storage)
    ├── drivers/             # Database drivers (postgres, redis, mysql)
    ├── infrastructure/      # Docker container management
    └── models/              # Shared types
```
