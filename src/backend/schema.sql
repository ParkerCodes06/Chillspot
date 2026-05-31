-- Chillspot Database Schema
-- Based on Phase 4 System Design

-- Venues table
CREATE TABLE venues (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    area VARCHAR(100), -- Soweto cluster/neighborhood
    venue_type VARCHAR(50), -- braai / lounge / club / restaurant
    time_profile VARCHAR(20), -- day / night / mixed
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Votes table (core of the vibe system)
CREATE TABLE votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    venue_id UUID REFERENCES venues(id) ON DELETE CASCADE,
    user_id UUID NOT NULL, -- Will link to auth system later
    vote_type VARCHAR(10) CHECK (vote_type IN ('up', 'down')),
    vibe_tag VARCHAR(50), -- Optional: woza, yoh, stoko, etc.
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_votes_venue_id ON votes(venue_id);
CREATE INDEX idx_votes_created_at ON votes(created_at);
CREATE INDEX idx_votes_user_id ON votes(user_id);
CREATE INDEX idx_venues_location ON venues(latitude, longitude);
CREATE INDEX idx_venues_area ON venues(area);

-- Venue score cache (for performance - calculated by backend)
CREATE TABLE venue_score_cache (
    venue_id UUID PRIMARY KEY REFERENCES venues(id) ON DELETE CASCADE,
    live_score DECIMAL(5, 2) DEFAULT 0.0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_calculation TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert sample venues from phase 3 data
INSERT INTO venues (name, latitude, longitude, area, venue_type, time_profile) VALUES
('Jams Corner', -26.2575, 27.8738, 'Orlando West', 'restaurant', 'day'),
('Meat Meet', -26.2650, 27.8920, 'Orlando East', 'braai', 'day'),
('Makubenjalo', -26.2800, 27.8650, 'Diepkloof', 'bar_grill', 'mixed'),
('Sugar People', -26.2520, 27.8680, 'Vilakazi St', 'restaurant', 'day'),
('Zone 6 Venue', -26.2850, 27.8720, 'Diepkloof Zone 6', 'event_venue', 'night'),
('Tudi''s Legacy', -26.2900, 27.8500, 'Dobsonville', 'pub', 'night'),
('Mink Lounge', -26.2820, 27.8680, 'Diepkloof', 'lounge', 'night'),
('Extreme Lounge', -26.2750, 27.8800, 'Diepkloof', 'lounge', 'night');