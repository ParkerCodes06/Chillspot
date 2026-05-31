# Chillspot - Real-Time Vibe Detection App

## Overview
Chillspot is a real-time social intelligence app that helps users discover where the actual vibe is happening right now, based on live community input rather than static reviews.

## Core Concept
Unlike traditional review apps that show historical ratings, Chillspot provides a "live heartbeat" of social energy at venues, decaying over time to reflect current reality.

## Features Implemented

### Backend (Node.js/Express/PostgreSQL)
- RESTful API for venue management and voting
- Time-decayed scoring algorithm (exponential decay with 2-hour half-life)
- Real-time score caching for performance
- Sample data from Soweto venues

### Frontend (React Native/Expo)
- Map view showing venues as markers with live scores
- List view of venues ranked by vibe score
- Venue detail modals
- Simple up/down voting system
- Responsive UI with loading states

## Database Schema
See `src/backend/schema.sql` for full schema including:
- `venues` table with location, type, and time profile
- `votes` table for tracking user votes with timestamps
- `venue_score_cache` table for performance optimization

## Scoring Algorithm
Based on exponential time decay:
```
w(t) = e^(-λt) where λ = ln(2)/2 ≈ 0.347 (2-hour half-life)
Live Score = Σ(vote_value × e^(-λ × hours_since_vote))
```

## Getting Started

### Backend Setup
1. Install dependencies: `cd src/backend && npm install`
2. Set up PostgreSQL database
3. Copy schema.sql to your database
4. Set DATABASE_URL environment variable
5. Start server: `npm run dev`

### Frontend Setup
1. Install Expo CLI: `npm install -g expo-cli`
2. Install dependencies: `cd src/frontend && npm install`
3. Start development: `npm start`

## Next Steps (Phase 2+)
1. Implement proper authentication
2. Add location-based filtering (5-20km radius)
3. Implement time decay background jobs
4. Add mood tags with local language (woza, yoh, stoko, etc.)
5. Launch strategy: Seed initial activity in Soweto anchor zone
6. Build trust system to prevent gaming
7. Add network effects features (vibe scouts, influence metrics)

## Architecture Decisions
- **Backend**: Supabase-recommended stack (Express + PostgreSQL) for real-time capabilities
- **Frontend**: React Native/Expo for cross-platform development speed
- **Database**: PostgreSQL with PostGIS for location queries (to be implemented)
- **Real-time**: Polling-based approach for MVP, WebSockets for future enhancement

## Cultural Integration
- Uses local Soweto vibe tags from phase definitions
- Focuses on groove culture, braai culture, and amapiano scenes
- Designed for South African social behavior patterns