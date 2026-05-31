// Simple test script for the Chillspot API
const axios = require('axios');

const API_BASE = 'http://localhost:3001/api';

async function testAPI() {
  try {
    console.log('Testing Chillspot API...\n');
    
    // Test health endpoint
    console.log('1. Testing health endpoint...');
    const healthRes = await axios.get('http://localhost:3001/health');
    console.log('   Health check:', healthRes.data);
    console.log();
    
    // Test get venues
    console.log('2. Testing get venues...');
    const venuesRes = await axios.get(`${API_BASE}/venues`);
    console.log(`   Found ${venuesRes.data.length} venues:`);
    venuesRes.data.slice(0, 3).forEach(venue => {
      console.log(`   - ${venue.name}: ${venue.live_score} (${venue.area})`);
    });
    console.log();
    
    // Test get specific venue
    console.log('3. Testing get specific venue...');
    const venueId = venuesRes.data[0].id;
    const venueRes = await axios.get(`${API_BASE}/venues/${venueId}`);
    console.log(`   Venue: ${venueRes.data.name}`);
    console.log(`   Score: ${venueRes.data.live_score}`);
    console.log(`   Recent votes: ${venueRes.data.recent_votes.length}`);
    console.log();
    
    // Test submit vote
    console.log('4. Testing submit vote...');
    const voteRes = await axios.post(`${API_BASE}/votes`, {
      venue_id: venueId,
      user_id: 'test-user-123',
      vote_type: 'up'
    });
    console.log('   Vote submitted:', voteRes.data.message);
    console.log();
    
    // Test updated venue score
    console.log('5. Testing updated venue score...');
    const updatedVenueRes = await axios.get(`${API_BASE}/venues/${venueId}`);
    console.log(`   New score for ${updatedVenueRes.data.name}: ${updatedVenueRes.data.live_score}`);
    console.log();
    
    console.log('✅ All API tests passed!');
    
  } catch (error) {
    if (error.response) {
      console.error('❌ API Error:', error.response.data);
      console.error('   Status:', error.response.status);
    } else if (error.request) {
      console.error('❌ No response received:', error.request);
    } else {
      console.error('❌ Error:', error.message);
    }
    console.log('\nMake sure the mock server is running on port 3001');
  }
}

// Run the test
testAPI();