// Chillspot Backend Server
// Based on Phase 4 System Design

require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(express.json());

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/chillspot',
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Get all venues with live scores
app.get('/api/venues', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT 
        v.id,
        v.name,
        v.latitude,
        v.longitude,
        v.area,
        v.venue_type,
        v.time_profile,
        COALESCE(vsc.live_score, 0) as live_score,
        vsc.updated_at
      FROM venues v
      LEFT JOIN venue_score_cache vsc ON v.id = vsc.venue_id
      ORDER BY vsc.live_score DESC NULLS LAST
    `);
    
    res.status(200).json(rows);
  } catch (error) {
    console.error('Error fetching venues:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get specific venue details
app.get('/api/venues/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const venueResult = await pool.query(
      'SELECT * FROM venues WHERE id = $1',
      [id]
    );
    
    if (venueResult.rows.length === 0) {
      return res.status(404).json({ error: 'Venue not found' });
    }
    
    const venue = venueResult.rows[0];
    
    // Get recent votes for this venue
    const votesResult = await pool.query(`
      SELECT 
        vote_type,
        vibe_tag,
        created_at
      FROM votes
      WHERE venue_id = $1
      AND created_at >= NOW() - INTERVAL '24 hours'
      ORDER BY created_at DESC
      LIMIT 50
    `, [id]);
    
    res.status(200).json({
      ...venue,
      recent_votes: votesResult.rows
    });
  } catch (error) {
    console.error('Error fetching venue:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Submit a vote
app.post('/api/votes', async (req, res) => {
  try {
    const { venue_id, user_id, vote_type, vibe_tag } = req.body;
    
    // Validate input
    if (!venue_id || !user_id || !vote_type || !['up', 'down'].includes(vote_type)) {
      return res.status(400).json({ 
        error: 'Invalid input. Required: venue_id, user_id, vote_type (up/down)' 
      });
    }
    
    // Insert vote
    const result = await pool.query(
      `INSERT INTO votes (venue_id, user_id, vote_type, vibe_tag, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING *`,
      [venue_id, user_id, vote_type, vibe_tag || null]
    );
    
    // Update venue score cache
    await pool.query(
      `UPDATE venue_score_cache 
       SET live_score = (
         SELECT COALESCE(SUM(
           CASE 
             WHEN vote_type = 'up' THEN 1.0
             WHEN vote_type = 'down' THEN -1.0
             ELSE 0.0
           END * EXP(-0.347 * 
             EXTRACT(EPOCH FROM (NOW() - created_at)) / 3600.0
           )
         ), 0.0)
         FROM votes
         WHERE venue_id = $1
         AND created_at >= NOW() - INTERVAL '24 hours'
       ),
       updated_at = NOW(),
       last_calculation = NOW()
       WHERE venue_id = $1`,
      [venue_id]
    );
    
    // Insert if cache doesn't exist (for new venues with first vote)
    const cacheExists = await pool.query(
      'SELECT 1 FROM venue_score_cache WHERE venue_id = $1',
      [venue_id]
    );
    
    if (cacheExists.rows.length === 0) {
      await pool.query(
        `INSERT INTO venue_score_cache (venue_id, live_score, updated_at, last_calculation)
         VALUES ($1, (
           SELECT COALESCE(SUM(
             CASE 
               WHEN vote_type = 'up' THEN 1.0
               WHEN vote_type = 'down' THEN -1.0
               ELSE 0.0
             END * EXP(-0.347 * 
             EXTRACT(EPOCH FROM (NOW() - created_at)) / 3600.0
           )
         ), 0.0)
         FROM votes
         WHERE venue_id = $1
         AND created_at >= NOW() - INTERVAL '24 hours'
         ), NOW(), NOW())`,
        [venue_id]
      );
    }
    
    res.status(201).json({
      message: 'Vote submitted successfully',
      vote: result.rows[0]
    });
  } catch (error) {
    console.error('Error submitting vote:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get venue score (legacy endpoint)
app.get('/api/venues/:id/score', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      `SELECT live_score, updated_at FROM venue_score_cache WHERE venue_id = $1`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Venue score not found' });
    }
    
    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching venue score:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Start server
app.listen(port, () => {
  console.log(`Chillspot backend server running on port ${port}`);
});

module.exports = app;