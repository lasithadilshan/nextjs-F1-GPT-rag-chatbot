# nextjs-F1-GPT-rag-chatbot

A retrieval-augmented generation (RAG) chatbot built with Next.js that answers questions about Formula One by combining OpenAI's models with a vector-backed document store (DataStax Astra DB).

Key features
- Lightweight Next.js app with a streaming chat API.
- Uses OpenAI embeddings to query a vector collection in Astra DB and augments responses with retrieved documents.
- Streaming responses to the client for low-latency chat UX.

Repository layout
- `src/app/` — Next.js app routes and pages.
	- `src/app/api/chat/route.js` — API route that handles chat requests, generates embeddings, queries Astra DB, and streams OpenAI chat completions.
- `scripts/loadDb.js` — helper to seed the Astra DB collection (if provided).
- `.env.example` — template for required environment variables.

Prerequisites
- Node.js 18+ and npm
- An OpenAI API key with access to the models referenced in the code
- A DataStax Astra DB database with a collection configured for vector search (see Astra DB section)

Environment variables
Create a `.env.local` at the project root (do not commit it). Required variables:

- `OPENAI_API_KEY` — OpenAI API key used to create embeddings and chat completions.
- `ASTRA_DB_NAMESPACE` — Astra DB namespace (keyspace) used by the app.
- `ASTRA_DB_COLLECTION` — The collection name that stores documents and vectors.
- `ASTRA_DB_API_ENDPOINT` — Astra DB REST endpoint (e.g. `https://<db-id>-<region>.apps.astra.datastax.com`).
- `ASTRA_DB_APPLICATION_TOKEN` — Astra DB application token with permission to read the collection.

Installation
1. Copy the example env file and fill in secrets:

```bash
cp .env.example .env.local
# edit .env.local and paste your keys
```

2. Install dependencies:

```bash
npm install
```

Seeding the DB (optional)
- If you have structured data to load into Astra, use the included script:

```bash
npm run seed
```

This will run `scripts/loadDb.js`. Edit that script if you need to change how documents are prepared or inserted.

Running the app
- Development server:

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

- Production build and start:

```bash
npm run build
npm start
```

API: Chat endpoint
- `POST /api/chat` — primary server endpoint used by the frontend chat UI.

Request (JSON):

```json
{
	"messages": [
		{ "role": "user", "content": "Who won the 2023 Monaco Grand Prix?" }
	]
}
```

Behavior
- The endpoint computes an embedding for the latest user message using OpenAI embeddings.
- It queries the Astra DB vector collection for the nearest documents and injects them into a `system` prompt as contextual information.
- It requests a streaming chat completion from OpenAI and returns a streaming text response to the caller.

Example curl (non-streaming approximation):

```bash
curl -X POST http://localhost:3000/api/chat \
	-H "Content-Type: application/json" \
	-d '{"messages":[{"role":"user","content":"Tell me about Ferrari in 2022"}]}'
```

Astra DB setup notes
- Create a database and a keyspace (namespace) in Astra DB.
- Create a collection for documents that includes:
	- text field (`text`) for document content
	- an embedding/vector field (array of floats) which you use to index for similarity search
- Generate an application token from Astra DB and set it as `ASTRA_DB_APPLICATION_TOKEN`.

Modeling and vectors
- The application uses `text-embedding-3-small` for embeddings (see `src/app/api/chat/route.js`).
- The chat completion model configured in code is `gpt-4`. Adjust model names in the API route if you want other models.

Security & secrets
- Never commit `.env.local` or real API keys. `.gitignore` is configured to ignore local env files.
- Limit access to `ASTRA_DB_APPLICATION_TOKEN` and rotate keys periodically.

Troubleshooting
- Error: "The OPENAI_API_KEY environment variable is missing" — ensure `.env.local` contains `OPENAI_API_KEY` and restart the dev server.
- Astra DB errors — verify `ASTRA_DB_API_ENDPOINT` and the application token are correct and that your token has read permissions for the collection.
- If the dev server doesn't pick up `.env.local`, stop and restart it (Next.js reads env vars at startup).

Development notes
- The API route streams responses using the `ai` package's `OpenAIStream` and `StreamingTextResponse` (see `src/app/api/chat/route.js`).
- Adjust the `systemPrompt` in the API route to modify how retrieved documents are presented to the model.

Contributing
- Fork the repo, open a feature branch, and submit a PR.
- Update or add tests where applicable and document changes in the README.

License
- This project is licensed under the MIT License. See [`LICENSE`](LICENSE) for the full text.

Contact / Credits
- Created as a small demo combining Next.js, OpenAI, and DataStax Astra DB for RAG-style chat.

Architecture
----------

The following diagram shows the high-level architecture and data flow between the client, Next.js app, OpenAI, and DataStax Astra DB.

```mermaid
flowchart LR
	Browser[Client Browser] -->|POST /api/chat| API[Next.js API Route]

	subgraph App[Next.js App]
		API
	end

	subgraph OpenAI[OpenAI]
		Embeddings[Embeddings API]
		Chat[Chat Completions API]
	end

	subgraph Astra[Astra DB]
		VectorSearch[Vector Collection]
	end

	API --> Embeddings
	API --> VectorSearch
	API --> Chat
	Embeddings --> API
	VectorSearch --> API
	Chat -->|stream| API
	API -->|stream| Browser
```

Astra DB collection schema
-------------------------

Example collection design for storing documents and vectors used for similarity search. Adjust field names and types to match your Astra DB setup.

Collection name: `documents`

Fields:
- `id` (string) — unique document id
- `text` (string) — raw document content
- `metadata` (map) — optional metadata such as `title`, `source`, `url`, `date`
- `embedding` (array<float>) — vector embedding produced by OpenAI (e.g. `text-embedding-3-small`)

Example document JSON:

```json
{
	"id": "doc_0001",
	"text": "Max Verstappen won the 2023 Monaco Grand Prix after a strong performance...",
	"metadata": { "title": "Monaco 2023 summary", "source": "wikipedia" },
	"embedding": [0.0012, -0.0345, 0.1234, ... ]
}
```

Indexing & query notes
- Store the `embedding` as an array of floats and configure a vector similarity index in Astra DB (round-robin or cosine similarity depending on Astra features and your query approach).
- When querying, compute the embedding for the user's latest message, then perform a nearest-neighbor search on `embedding` with a `limit` (e.g., 10) and return top results.

Example pseudo-query (JS-like):

```js
const cursor = collection.find(null, {
	sort: { $vector: queryVector },
	limit: 10,
});
```

