import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  StyleSheet, 
  RefreshControl,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Dimensions,
  Platform
} from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import axios from 'axios';

const { width, height } = Dimensions.get('window');
const API_URL = 'http://192.168.18.12:3001/api';

const getVibeColor = (score) => {
  if (score >= 5) return '#FF4500';
  if (score >= 2) return '#FF8C00';
  if (score >= 0) return '#90EE90';
  if (score >= -3) return '#FFA500';
  return '#8B0000';
};

const getVibeLabel = (score) => {
  if (score >= 5) return 'LIT 🔥';
  if (score >= 2) return 'VIBING 🎉';
  if (score >= 0) return 'CHILL 😌';
  if (score >= -3) return 'NEUTRAL 😐';
  return 'DED 💀';
};

// Venue Card Component
const VenueCard = ({ venue, onPress, onVote }) => {
  const [userVote, setUserVote] = useState(null);

  const handleVote = async (voteType) => {
    try {
      await axios.post(`${API_URL}/votes`, {
        venue_id: venue.id,
        user_id: 'temp-user-id',
        vote_type: voteType
      });

      onVote(venue.id, voteType);
      setUserVote(voteType);
    } catch (error) {
      console.error('Error voting:', error);
      alert('Failed to submit vote');
    }
  };

  return (
    <View style={styles.card} onPress={onPress}>
      <View style={styles.cardContent}>
        <View style={styles.header}>
          <Text style={styles.venueName}>{venue.name}</Text>
          <View style={styles.scoreContainer}>
            <Text style={[styles.scoreText, { color: getVibeColor(venue.live_score) }]>
              {venue.live_score.toFixed(1)}
            </Text>
          </View>
        </View>
        
        <View style={styles.body}>
          <Text style={styles.areaText}>{venue.area}</Text>
          <Text style={styles.typeText}>{venue.venue_type} • {venue.time_profile}</Text>
        </View>
        
        <View style={styles.voteBar}>
          <TouchableOpacity 
            style={[styles.voteButton, userVote === 'up' && styles.activeVote]}
            onPress={() => handleVote('up')}
          >
            <Text style={styles.voteButtonText}>👍 Up</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.voteButton, userVote === 'down' && styles.activeVote]}
            onPress={() => handleVote('down')}
          >
            <Text style={styles.voteButtonText}>👎 Down</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.tagsContainer}>
          {venue.tags && venue.tags.map((tag, index) => (
            <Text key={index} style={styles.tag}>{tag}</Text>
          ))}
        </View>
      </View>
    </View>
  );
};

export default function App() {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedVenue, setSelectedVenue] = useState(null);
  const [activeTab, setActiveTab] = useState('map');
  const [mapRegion, setMapRegion] = useState({
    latitude: -26.2575,
    longitude: 27.8738,
    latitudeDelta: 0.1,
    longitudeDelta: 0.1,
  });

  // Fetch venues from API
  const fetchVenues = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/venues`);
      setVenues(response.data);
    } catch (error) {
      console.error('Error fetching venues:', error);
      // Use sample data for demo if API fails
      setVenues([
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
          name: 'Tudi\'s Legacy',
          latitude: -26.2900,
          longitude: 27.8500,
          area: 'Dobsonville',
          venue_type: 'pub',
          time_profile: 'night',
          live_score: 7.2,
          tags: ['woza', 'yoh', 'amapiano', 'packed'],
          updated_at: new Date().toISOString()
        }
      ]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Refresh data
  const handleRefresh = () => {
    setRefreshing(true);
    fetchVenues();
  };

  // Handle venue press
  const handleVenuePress = (venue) => {
    setSelectedVenue(venue);
    setMapRegion({
      latitude: venue.latitude,
      longitude: venue.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });
  };

  // Handle vote update
  const handleVoteUpdate = (venueId, voteType) => {
    setVenues(prevVenues =>
      prevVenues.map(venue =>
        venue.id === venueId
          ? {
              ...venue,
              live_score: 
                voteType === 'up' 
                  ? Math.min(venue.live_score + 0.5, 10) 
                  : Math.max(venue.live_score - 0.5, -10)
            }
          : venue
      )
    );
  };

  // Initial load
  useEffect(() => {
    fetchVenues();
  }, []);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#FF4500" />
        <Text style={styles.loadingText}>Loading Chillspot...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Chillspot</Text>
        <Text style={styles.headerSubtitle}>Bafethu le vha — where are you guys?</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'map' && styles.activeTab]}
          onPress={() => setActiveTab('map')}
        >
          <Text style={styles.tabText}>Map</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'list' && styles.activeTab]}
          onPress={() => setActiveTab('list')}
        >
          <Text style={styles.tabText}>List</Text>
        </TouchableOpacity>
      </View>

      {/* Map View */}
      {activeTab === 'map' && (
      <View style={styles.mapContainer}>
        <MapView
          style={StyleSheet.absoluteFill}
          region={mapRegion}
          showsUserLocation={true}
          followsUserLocation={true}
        >
          {venues.map(venue => (
            <Marker 
              key={venue.id}
              coordinate={{ latitude: venue.latitude, longitude: venue.longitude }}
              title={venue.name}
              description={getVibeLabel(venue.live_score)}
            >
              <Callout>
                <View style={styles.callout}>
                  <Text style={styles.calloutTitle}>{venue.name}</Text>
                  <Text style={styles.calloutScore}>
                    {getVibeLabel(venue.live_score)} ({venue.live_score.toFixed(1)})
                  </Text>
                  <TouchableOpacity 
                    style={styles.calloutButton}
                    onPress={() => handleVenuePress(venue)}
                  >
                    <Text style={styles.calloutButtonText}>Details</Text>
                  </TouchableOpacity>
                </View>
              </Callout>
            </Marker>
          ))}
        </MapView>
      </View>
      )}

      {/* List View */}
      {activeTab === 'list' && (
      <View style={styles.listContainer}>
        <FlatList
          data={venues}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <VenueCard 
              venue={item} 
              onPress={() => handleVenuePress(item)}
              onVote={handleVoteUpdate}
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No venues found nearby</Text>
            </View>
          }
        />
      </View>
      )}

      {/* Venue Detail Modal */}
      <Modal 
        transparent={true} 
        visible={!!selectedVenue}
        animationType="slide"
      >
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedVenue?.name}</Text>
              <TouchableOpacity 
                style={styles.modalCloseButton}
                onPress={() => setSelectedVenue(null)}
              >
                <Text style={styles.modalCloseText}>X</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.modalBody}>
              <View style={styles.scoreSection}>
                <Text style={styles.scoreLabel}>Live Vibe Score</Text>
                <Text style={styles.scoreValue}>
                  {selectedVenue?.live_score.toFixed(1)}
                </Text>
                <Text style={styles.scoreLabel}>
                  {getVibeLabel(selectedVenue?.live_score || 0)}
                </Text>
              </View>
              
              <View style={styles.infoSection}>
                <Text style={styles.infoLabel}>Area:</Text>
                <Text style={styles.infoValue}>{selectedVenue?.area}</Text>
                
                <Text style={styles.infoLabel}>Type:</Text>
                <Text style={styles.infoValue}>
                  {selectedVenue?.venue_type} • {selectedVenue?.time_profile}
                </Text>
              </View>
              
              <View style={styles.tagsSection}>
                <Text style={styles.tagsLabel}>Vibe Tags:</Text>
                <View style={styles.tagsWrapper}>
                  {selectedVenue?.tags?.map((tag, index) => (
                    <Text key={index} style={styles.tag}>{tag}</Text>
                  ))}
                </View>
              </View>
              
              <View style={styles.voteSection}>
                <Text style={styles.voteLabel}>What\'s the vibe right now?</Text>
                <View style={styles.voteButtons}>
                  <TouchableOpacity 
                    style={styles.voteButton}
                    onPress={() => {
                      // Submit vote logic would go here
                      alert('Vote submitted!');
                      setSelectedVenue(null);
                    }}
                  >
                    <Text style={styles.voteButtonText}>👍 Up</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.voteButton}
                    onPress={() => {
                      // Submit vote logic would go here
                      alert('Vote submitted!');
                      setSelectedVenue(null);
                    }}
                  >
                    <Text style={styles.voteButtonText}>👎 Down</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 16,
    backgroundColor: '#FF4500',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#fff8',
    marginTop: 4,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#f8f9fa',
    paddingVertical: 8,
  },
  tab: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#FF4500',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  mapContainer: {
    ...StyleSheet.absoluteFillObject,
    height: height * 0.4,
  },
  listContainer: {
    flex: 1,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    margin: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardContent: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  venueName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  scoreContainer: {
    backgroundColor: '#f0f0f0',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
    minWidth: 50,
    alignItems: 'center',
  },
  scoreText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  body: {
    marginBottom: 12,
  },
  areaText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  typeText: {
    fontSize: 14,
    color: '#888',
  },
  voteBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  voteButton: {
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flex: 1,
    marginHorizontal: 4,
  },
  activeVote: {
    backgroundColor: '#FF4500',
  },
  voteButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  tag: {
    backgroundColor: '#e9ecef',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: 6,
    marginBottom: 6,
    fontSize: 12,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 18,
    color: '#666',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    color: '#888',
  },
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalCloseButton: {
    padding: 8,
  },
  modalCloseText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF4500',
  },
  modalBody: {
    gap: 16,
  },
  scoreSection: {
    alignItems: 'center',
  },
  scoreLabel: {
    fontSize: 16,
    color: '#666',
  },
  scoreValue: {
    fontSize: 36,
    fontWeight: 'bold',
    marginVertical: 8,
  },
  infoSection: {
    gap: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '500',
  },
  tagsSection: {
    gap: 8,
  },
  tagsLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  tagsWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  voteSection: {
    gap: 12,
  },
  voteLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  voteButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  callout: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
  },
  calloutTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  calloutScore: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  calloutButton: {
    backgroundColor: '#FF4500',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  calloutButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});
