# AI-CHATBOT

AI-CHATBOT is a full-stack chatbot project built with a React frontend, a Node.js/Express backend, Socket.IO for real-time messaging, and Google's Gemini API for AI responses.

## Features

- Real-time chat between frontend and backend using Socket.IO
- Gemini-powered AI responses
- Conversation history trimming to reduce token usage
- Friendly handling for invalid API keys and quota exhaustion
- Modern chat UI built with React and Vite

## Tech Stack

- Frontend: React, Vite, Socket.IO Client
- Backend: Node.js, Express, Socket.IO
- AI: Google Gemini via `@google/genai`

## Project Structure

```text
AI-CHATBOT/
  Backend/
    src/
      services/
        ai.service.js
      app.js
    server.js
    .env
  Frontend/
    src/
      pages/
        Chatbot.jsx
        Chatbot.css
```

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/SumitKumar00113/AI-CHATBOT.git
cd AI-CHATBOT
```

### 2. Install dependencies

Backend:

```bash
cd Backend
npm install
```

Frontend:

```bash
cd Frontend
npm install
```

## Environment Variables

Create `Backend/.env` and add a valid Gemini or Google API key:

```env
GEMINI_API_KEY=your_api_key_here
GOOGLE_API_KEY=your_api_key_here
```

You can keep one valid key or both. The backend tries available keys and handles invalid-key fallback.

## Run the App

Start backend:

```bash
cd Backend
node server.js
```

Start frontend:

```bash
cd Frontend
npm run dev
```

Then open the frontend URL shown by Vite, usually `http://localhost:5173`.

## Notes

- Backend runs on `http://localhost:3000`
- Frontend is configured to connect to the backend through Socket.IO
- If Gemini quota is exhausted, the app shows a readable error instead of crashing
- `.env` is ignored by git and should never be committed

## Future Improvements

- Add markdown chat rendering
- Add persistent chat history storage
- Add authentication
- Add streaming responses

## Author

Sumit Kumar
