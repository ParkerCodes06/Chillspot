// Mock Chillspot Backend Server for Testing
// Simulates the API responses without requiring PostgreSQL

const express = require('express');
const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(express.json());

// Mock data based on your Soweto venues from phase 3
const mockVenues = [
  {
    id: '1',
    name: 'Jams Corner',
    latitude: -26.2575,
    longitude: 27.8738,
    area: 'Orlando West',
    venue_type: 'restaurant',
    time_profile: 'day',
    live_score: 3.5,
    tags: ['chill', 'braai vibes', 'outside vibes'],
    updated_at: new Date().toISOString()
  },
  {
    id: '2',
    name: 'Meat Meet',
    latitude: -26.2650,
    longitude: 27.8920,
    area: 'Orlando East',
    venue_type: 'braai',
    time_profile: 'day',
    live_score: 2.1,
    tags: ['braai', 'chill', 'food'],
    updated_at: new Date().toISOString()
  },
  {
    id: '3',
    name: 'Makubenjalo',
    latitude: -26.2800,
    longitude: 27.8650,
    area: 'Diepkloof',
    venue_type: 'bar_grill',
    time_profile: 'mixed',
    live_score: 4.8,
    tags: ['social', 'daytime', 'groove'],
    updated_at: new Date().toISOString()
  },
  {
    id: '4',
    name: 'Sugar People',
    latitude: -26.2520,
    longitude: 27.8680,
    area: 'Vilakazi St',
    venue_type: 'restaurant',
    time_profile: 'day',
    live_score: 1.2,
    tags: ['lifestyle', 'food', 'chill'],
    updated_at: new Date().toISOString()
  },
  {
    id: '5',
    name: 'Zone 6 Venue',
    latitude: -26.2850,
    longitude: 27.8720,
    area: 'Diepkloof Zone 6',
    venue_type: 'event_venue',
    time_profile: 'night',
    live_score: 6.7,
    tags: ['events', 'nightlife', 'mixed crowd'],
    updated_at: new Date().toISOString()
  },
  {
    id: '6',
    name: "Tudi's Legacy",
    latitude: -26.2900,
    longitude: 27.8500,
    area: 'Dobsonville',
    venue_type: 'pub',
    time_profile: 'night',
    live_score: 8.2,
    tags: ['woza', 'yoh', 'amapiano', 'packed'],
    updated_at: new Date().toISOString()
  },
  {
    id: '7',
    name: 'Mink Lounge',
    latitude: -26.2820,
    longitude: 27.8680,
    area: 'Diepkloof',
    venue_type: 'lounge',
    time_profile: 'night',
    live_score: 5.5,
    tags: ['lounge', 'chill', 'night'],
    updated_at: new Date().toISOString()
  },
  {
    id: '8',
    name: 'Extreme Lounge',
    latitude: -26.2750,
    longitude: 27.8800,
    area: 'Diepkloof',
    venue_type: 'lounge',
    time_profile: 'night',
    live_score: 3.9,
    tags: ['lounge', 'groove', 'night'],
    updated_at: new Date().toISOString()
  }
];

// Mock votes storage
let mockVotes = [];

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Get all venues with live scores
app.get('/api/venues', (req, res) => {
  // Sort by live score descending
  const sortedVenues = [...mockVenues].sort((a, b) => b.live_score - a.live_score);
  res.status(200).json(sortedVenues);
});

// Get specific venue details
app.get('/api/venues/:id', (req, res) => {
  const { id } = req.params;
  const venue = mockVenues.find(v => v.id === id);
  
  if (!venue) {
    return res.status(404).json({ error: 'Venue not found' });
  }
  
  // Get recent votes for this venue
  const recentVotes = mockVotes
    .filter(vote => vote.venue_id === id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 50);
  
  res.status(200).json({
    ...venue,
    recent_votes: recentVotes
  });
});

// Submit a vote
app.post('/api/votes', (req, res) => {
  const { venue_id, user_id, vote_type, vibe_tag } = req.body;
  
  // Validate input
  if (!venue_id || !user_id || !vote_type || !['up', 'down'].includes(vote_type)) {
    return res.status(400).json({ 
      error: 'Invalid input. Required: venue_id, user_id, vote_type (up/down)' 
    });
  }
  
  // Check if venue exists
  const venue = mockVenues.find(v => v.id === venue_id);
  if (!venue) {
    return res.status(404).json({ error: 'Venue not found' });
  }
  
  // Create vote
  const vote = {
    id: Math.random().toString(36).substr(2, 9),
    venue_id,
    user_id,
    vote_type,
    vibe_tag: vibe_tag || null,
    created_at: new Date().toISOString()
  };
  
  mockVotes.push(vote);
  
  // Update venue score (simple mock - in reality this would use the decay algorithm)
  const venueIndex = mockVenues.findIndex(v => v.id === venue_id);
  if (venueIndex !== -1) {
    const currentScore = mockVenues[venueIndex].live_score;
    const change = vote_type === 'up' ? 0.5 : -0.5;
    let newScore = currentScore + change;
    
    // Clamp score between -10 and 10
    newScore = Math.max(-10, Math.min(10, newScore));
    
    mockVenues[venueIndex] = {
      ...mockVenues[venueIndex],
      live_score: newScore,
      updated_at: new Date().toISOString()
    };
  }
  
  res.status(201).json({
    message: 'Vote submitted successfully',
    vote
  });
});

// Get venue score (legacy endpoint)
app.get('/api/venues/:id/score', (req, res) => {
  const { id } = req.params;
  const venue = mockVenues.find(v => v.id === id);
  
  if (!venue) {
    return res.status(404).json({ error: 'Venue score not found' });
  }
  
  res.status(200).json({
    live_score: venue.live_score,
    updated_at: venue.updated_at
  });
});

// Start server
app.listen(port, () => {
  console.log(`Mock Chillspot backend server running on port ${port}`);
  console.log(`Mock data includes ${mockVenues.length} venues from Soweto`);
});

module.exports = app;