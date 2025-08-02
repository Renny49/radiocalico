# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Radio Calico is a live streaming radio web application built with Node.js and Express. The application features:
- Live HLS audio streaming with play/pause controls and volume adjustment
- Real-time comment system with threaded replies and moderation
- SQLite database for persistent comment storage
- Single-page application with embedded HTML, CSS, and JavaScript

## Development Commands

```bash
# Start the server (development and production)
npm start
# or
npm run dev

# Both commands run: node server.js
# Server runs on http://localhost:3000
```

## Architecture

### Backend (server.js)
- **Express Server**: Serves the main HTML page and static files from `/public`
- **SQLite Database**: Single file database (`database.db`) with comments table
- **REST API Endpoints**:
  - `GET /` - Serves the main application HTML
  - `GET /api/comments` - Retrieves all comments with nested replies
  - `POST /api/comments` - Creates new comments or replies
  - `PATCH /api/comments/:id/approve` - Approves comments for moderation

### Frontend (embedded in server.js)
- **Audio Player**: Uses HLS.js library for live streaming with fallback to native HLS
- **Comment System**: Vanilla JavaScript with async/await for API calls
- **Responsive Design**: CSS Grid layout with glassmorphism styling

### Database Schema
```sql
comments table:
- id (INTEGER PRIMARY KEY AUTOINCREMENT)
- name (TEXT NOT NULL)
- email (TEXT NOT NULL) 
- comment (TEXT NOT NULL)
- status (TEXT DEFAULT 'pending') -- 'pending' or 'approved'
- parent_id (INTEGER) -- NULL for top-level comments
- created_at (DATETIME DEFAULT CURRENT_TIMESTAMP)
```

## Stream Configuration
- Stream URL is stored in `stream_URL.txt`
- Current stream: `https://d3d4yli4hf5bmh.cloudfront.net/hls/live.m3u8`
- Uses CloudFront CDN for HLS delivery

## Key Files
- `server.js` - Main application file containing both backend and frontend code
- `package.json` - Dependencies: express@5.1.0, sqlite3@5.1.7
- `database.db` - SQLite database file (auto-created)
- `stream_URL.txt` - Contains the HLS stream URL
- `index.html` - Simple radio player (appears to be an alternative/older version)

## Testing
No test framework is currently configured. The package.json test script returns an error.