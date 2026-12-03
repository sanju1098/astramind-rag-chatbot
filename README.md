## Overview

AstraMind simplifies the process of exploring documents by allowing users to ask questions instead of manually searching through pages.

The application extracts text from uploaded PDFs, divides it into searchable passages, generates vector embeddings and stores them in PostgreSQL. When a user submits a question, relevant passages are retrieved through semantic similarity search and provided to a language model for response generation.

Google Gemini handles document and query embeddings, while Groq powers AI response generation and real-time streaming.

Vercel Workflow orchestrates asynchronous document processing through durable execution steps, while Neon PostgreSQL maintains processing state, job ownership and persistent checkpoints. Scheduled maintenance supports interrupted job recovery and retention-based data cleanup.

The application is designed to process documents independently of interactive web requests without requiring users to remain on the upload page.
