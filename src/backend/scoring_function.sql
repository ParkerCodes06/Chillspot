-- Chillspot Vibe Scoring Algorithm
-- Implements time-decayed weighted scoring system from Phase 4

-- Function to calculate live score for a venue based on time-decayed votes
CREATE OR REPLACE FUNCTION calculate_venue_live_score(venue_id_param UUID)
RETURNS DECIMAL(5, 2) AS $$
DECLARE
    live_score DECIMAL(5, 2) := 0.0;
    lambda_val DECIMAL(3, 2) := 0.347; -- ln(2)/2 = 0.347 (half-life of ~2 hours)
    current_time TIMESTAMP WITH TIME ZONE := NOW();
BEGIN
    -- Calculate weighted sum of votes using exponential decay
    -- w(t) = e^(-λt) where t = hours since vote
    
    SELECT COALESCE(SUM(
        CASE 
            WHEN vote_type = 'up' THEN 1.0
            WHEN vote_type = 'down' THEN -1.0
            ELSE 0.0
        END * EXP(-lambda_val * 
            EXTRACT(EPOCH FROM (current_time - created_at)) / 3600.0
        )
    ), 0.0) INTO live_score
    FROM votes
    WHERE venue_id = venue_id_param
    AND created_at >= current_time - INTERVAL '24 hours'; -- Only consider last 24 hours for performance
    
    -- Return score clamped between -10 and 10 for normalization
    RETURN GREATEST(LEAST(live_score, 10.0), -10.0);
END;
$$ LANGUAGE plpgsql;

-- Function to update the venue score cache (to be called periodically)
CREATE OR REPLACE FUNCTION update_venue_score_cache()
RETURNS VOID AS $$
DECLARE
    venue_record RECORD;
BEGIN
    FOR venue_record IN 
        SELECT id FROM venues
    LOOP
        UPDATE venue_score_cache
        SET 
            live_score = calculate_venue_live_score(venue_record.id),
            updated_at = NOW(),
            last_calculation = NOW()
        WHERE venue_id = venue_record.id;
        
        -- Insert if doesn't exist (for new venues)
        IF NOT FOUND THEN
            INSERT INTO venue_score_cache (venue_id, live_score, updated_at, last_calculation)
            VALUES (venue_record.id, calculate_venue_live_score(venue_record.id), NOW(), NOW());
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Create a materialized view for quick score access (alternative approach)
-- DROP MATERIALIZED VIEW IF EXISTS mv_venue_scores;
-- CREATE MATERIALIZED VIEW mv_venue_scores AS
-- SELECT 
--     v.id as venue_id,
--     v.name,
--     v.latitude,
--     v.longitude,
--     COALESCE(SUM(
--         CASE 
--             WHEN vote_type = 'up' THEN 1.0
--             WHEN vote_type = 'down' THEN -1.0
--             ELSE 0.0
--         END * EXP(-0.347 * 
--             EXTRACT(EPOCH FROM (NOW() - created_at)) / 3600.0
--         )
--     ), 0.0) as live_score
-- FROM venues v
-- LEFT JOIN votes vote ON v.id = vote.venue_id 
--     AND vote.created_at >= NOW() - INTERVAL '24 hours'
-- GROUP BY v.id, v.name, v.latitude, v.longitude;

-- Index for the materialized view (if using)
-- CREATE INDEX idx_mv_venue_scores_live_score ON mv_venue_scores(live_score DESC);