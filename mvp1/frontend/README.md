# Multi-Agent Orchestrator Frontend

Minimal Apple-inspired Next.js interface that visualises each agent in the orchestrator.

## Setup

```bash
cd fronend
npm install
```

## Development

The frontend expects the Python controller to expose the JSON API (by default on `http://127.0.0.1:8000`):

```bash
# In one terminal
python ../multi.py --server --dry-run

# In another terminal
NEXT_PUBLIC_API_BASE=http://127.0.0.1:8000 npm run dev
```

Navigate to <http://localhost:3000>. Toggle mock mode or self-tests, submit a question, and watch every agent step appear in the timeline.

## Production build

```bash
npm run build
npm start
```

Set `NEXT_PUBLIC_API_BASE` if your API is hosted elsewhere.
