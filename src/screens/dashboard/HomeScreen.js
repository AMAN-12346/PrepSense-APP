import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Dimensions,
  Animated,
  StatusBar,
  Image,
  ActivityIndicator,
  Alert,
  BackHandler,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');
const API_URL = 'http://192.168.1.94:2000/api';

export default function HomeScreen({ navigation, route }) {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUpAnim = useRef(new Animated.Value(50)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;


  useFocusEffect(
  React.useCallback(() => {
    const onBackPress = () => {
      Alert.alert(
        'Exit App',
        'Do you want to exit PrepSense.ai?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Exit', onPress: () => BackHandler.exitApp() },
        ]
      );
      return true; // Prevent default back action
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [])
);
  // Fetch dashboard data when screen focuses
  useFocusEffect(
    React.useCallback(() => {
      fetchDashboardData();
    }, [])
  );

  useEffect(() => {
    if (dashboardData) {
      startAnimations();
    }
  }, [dashboardData]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('accessToken');
      
      if (!token) {
        navigation.navigate('Login');
        return;
      }

      const response = await axios.get(`${API_URL}/auth/dashboard`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.data.success) {
        setDashboardData(response.data.data);
      }
    } catch (error) {
      console.error('Dashboard fetch error:', error);
      if (error.response?.status === 401) {
        navigation.navigate('Login');
      } else {
        Alert.alert('Error', 'Failed to load dashboard data');
      }
    } finally {
      setLoading(false);
    }
  };

  const updateStreak = async () => {
    try {
      const token = await AsyncStorage.getItem('accessToken');
      await axios.post(`${API_URL}/auth/streak`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchDashboardData(); // Refresh data
    } catch (error) {
      console.error('Streak update error:', error);
    }
  };

  const startAnimations = () => {
    if (!dashboardData) return;

    // Main entrance animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideUpAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();

    // Progress bar animation
    setTimeout(() => {
      Animated.timing(progressAnim, {
        toValue: dashboardData.progress.percentage / 100,
        duration: 1500,
        useNativeDriver: false,
      }).start();
    }, 800);

    // Pulse animation for streak
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const handleActionPress = (actionType) => {
    switch (actionType) {
      case 'practice':
        navigation.navigate('Practice');
        updateStreak();
        break;
      case 'assessment':
        navigation.navigate('AIAssessment');
        break;
      case 'goals':
        navigation.navigate('Goals');
        break;
      case 'wellness':
        navigation.navigate('Wellness');
        break;
      default:
        Alert.alert('Coming Soon', 'This feature is under development');
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return { text: 'Good Morning', emoji: '☀️' };
    if (hour < 17) return { text: 'Good Afternoon', emoji: '🌤️' };
    if (hour < 20) return { text: 'Good Evening', emoji: '🌅' };
    return { text: 'Good Night', emoji: '🌙' };
  };

  const formatTimeAgo = (date) => {
    const now = new Date();
    const diffMs = now - new Date(date);
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return `${diffDays} days ago`;
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#0891b2" />
        <Text style={styles.loadingText}>Loading your dashboard...</Text>
      </View>
    );
  }

  if (!dashboardData) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>Failed to load data</Text>
        <TouchableOpacity onPress={fetchDashboardData} style={styles.retryButton}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const greeting = getGreeting();
  const { user, stats, progress, activities, currentAffairs, motivationalQuote } = dashboardData;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFFF" />
      
      <SafeAreaView style={styles.safeArea}>
        
        {/* Top Bar */}
        <Animated.View
          style={[
            styles.topBar,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideUpAnim }],
            },
          ]}
        >
          <View style={styles.logoContainer}>
            <MaterialIcons name="auto-awesome" size={28} color="#0891b2" />
          </View>
          
          <Text style={styles.appTitle}>PrepSense.ai</Text>
          
          <TouchableOpacity 
            style={styles.profileContainer}
            onPress={() => navigation.navigate('Profile')}
          >
            <LinearGradient
              colors={['#0891b2', '#0e7490']}
              style={styles.profileGradient}
            >
              <Text style={styles.profileInitial}>
                {user.firstName?.charAt(0)?.toUpperCase() || 'U'}
              </Text>
            </LinearGradient>
            <View style={styles.onlineIndicator} />
          </TouchableOpacity>
        </Animated.View>

        <ScrollView 
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          
          {/* Greeting Section */}
          <Animated.View
            style={[
              styles.greetingSection,
              {
                transform: [{ translateY: slideUpAnim }],
              },
            ]}
          >
            <View style={styles.greetingCard}>
              <View style={styles.greetingContent}>
                <View style={styles.timeContainer}>
                  <Text style={styles.timeEmoji}>{greeting.emoji}</Text>
                  <Text style={styles.timeText}>{greeting.text}</Text>
                </View>
                <Text style={styles.userName}>{user.firstName}!</Text>
                <Text style={styles.motivationText}>Ready to achieve your goals?</Text>
              </View>
              
              {/* Streak Badge */}
              <Animated.View
                style={[
                  styles.floatingStreak,
                  {
                    transform: [{ scale: pulseAnim }],
                  },
                ]}
              >
                <TouchableOpacity 
                  style={styles.streakBadge}
                  onPress={updateStreak}
                >
                  <Text style={styles.streakFire}>🔥</Text>
                  <View style={styles.streakInfo}>
                    <Text style={styles.streakNumber}>{stats.streak}</Text>
                    <Text style={styles.streakLabel}>Day Streak</Text>
                  </View>
                </TouchableOpacity>
              </Animated.View>
            </View>
          </Animated.View>

          {/* Progress Section */}
          <View style={styles.progressSection}>
            <View style={styles.progressCard}>
              <View style={styles.progressHeader}>
                <View style={styles.progressInfo}>
                  <Text style={styles.progressTitle}>📊 Daily Progress</Text>
                  <Text style={styles.progressSubtitle}>Keep up the momentum!</Text>
                </View>
                <View style={styles.progressPercentContainer}>
                  <Text style={styles.progressPercent}>{progress.percentage}%</Text>
                </View>
              </View>
              
              <View style={styles.progressVisualization}>
                <View style={styles.progressTrack}>
                  <Animated.View 
                    style={[
                      styles.progressFill,
                      {
                        width: progressAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: ['0%', '100%'],
                        }),
                      },
                    ]}
                  />
                </View>
                <View style={styles.progressStats}>
                  <View style={styles.progressStat}>
                    <Text style={styles.statNumber}>{progress.completed}</Text>
                    <Text style={styles.statLabel}>Completed</Text>
                  </View>
                  <View style={styles.progressStat}>
                    <Text style={styles.statNumber}>{progress.target}</Text>
                    <Text style={styles.statLabel}>Target</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* Quick Actions */}
          <View style={styles.actionsSection}>
            <Text style={styles.sectionHeader}>⚡ Quick Actions</Text>
            
            <View style={styles.actionsContainer}>
              
              <TouchableOpacity 
                style={styles.actionCard} 
                activeOpacity={0.9}
                onPress={() => handleActionPress('practice')}
              >
                <LinearGradient
                  colors={['#0891b2', '#0e7490']}
                  style={styles.actionGradient}
                >
                  <View style={styles.actionContent}>
                    <View style={styles.actionLeft}>
                      <View style={styles.actionIconContainer}>
                        <MaterialIcons name="edit-square" size={28} color="white" />
                      </View>
                      <View style={styles.actionText}>
                        <Text style={styles.actionTitle}>Start Practice</Text>
                        <Text style={styles.actionSubtitle}>Begin your learning session</Text>
                      </View>
                    </View>
                    <MaterialIcons name="arrow-forward" size={24} color="white" />
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.actionCard} 
                activeOpacity={0.9}
                onPress={() => handleActionPress('assessment')}
              >
                <LinearGradient
                  colors={['#0891b2', '#0e7490']}
                  style={styles.actionGradient}
                >
                  <View style={styles.actionContent}>
                    <View style={styles.actionLeft}>
                      <View style={styles.actionIconContainer}>
                        <MaterialIcons name="smart-toy" size={28} color="white" />
                      </View>
                      <View style={styles.actionText}>
                        <Text style={styles.actionTitle}>AI Assessment</Text>
                        <Text style={styles.actionSubtitle}>Test your knowledge level</Text>
                      </View>
                    </View>
                    <MaterialIcons name="arrow-forward" size={24} color="white" />
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.actionCard} 
                activeOpacity={0.9}
                onPress={() => handleActionPress('goals')}
              >
                <LinearGradient
                  colors={['#0891b2', '#0e7490']}
                  style={styles.actionGradient}
                >
                  <View style={styles.actionContent}>
                    <View style={styles.actionLeft}>
                      <View style={styles.actionIconContainer}>
                        <MaterialIcons name="track-changes" size={28} color="white" />
                      </View>
                      <View style={styles.actionText}>
                        <Text style={styles.actionTitle}>Today's Goals</Text>
                        <Text style={styles.actionSubtitle}>Review your targets</Text>
                      </View>
                    </View>
                    <MaterialIcons name="arrow-forward" size={24} color="white" />
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.actionCard} 
                activeOpacity={0.9}
                onPress={() => handleActionPress('wellness')}
              >
                <LinearGradient
                  colors={['#0891b2', '#0e7490']}
                  style={styles.actionGradient}
                >
                  <View style={styles.actionContent}>
                    <View style={styles.actionLeft}>
                      <View style={styles.actionIconContainer}>
                        <MaterialIcons name="self-improvement" size={28} color="white" />
                      </View>
                      <View style={styles.actionText}>
                        <Text style={styles.actionTitle}>Wellness Check</Text>
                        <Text style={styles.actionSubtitle}>Take a mindful moment</Text>
                      </View>
                    </View>
                    <MaterialIcons name="arrow-forward" size={24} color="white" />
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>

          {/* AI Features */}
          <View style={styles.aiSection}>
            <Text style={styles.sectionHeader}>🤖 AI Features</Text>
            
            {/* Current Affairs */}
            <TouchableOpacity 
              style={styles.featuredCard} 
              activeOpacity={0.9}
              onPress={() => navigation.navigate('CurrentAffairs')}
            >
              <LinearGradient
                colors={['#0891b2', '#0e7490']}
                style={styles.featuredGradient}
              >
                <View style={styles.featuredHeader}>
                  <View style={styles.featuredIconContainer}>
                    <Text style={styles.featuredEmoji}>📰</Text>
                    <View style={styles.newBadge}>
                      <Text style={styles.newBadgeText}>NEW</Text>
                    </View>
                  </View>
                  <MaterialIcons name="arrow-forward" size={24} color="white" />
                </View>
                
                <Text style={styles.featuredTitle}>Today's Current Affairs</Text>
                <Text style={styles.featuredDescription}>
                  Fresh AI-generated questions from today's important news
                </Text>
                
                <View style={styles.featuredFooter}>
                  <View style={styles.featuredStats}>
                    <Text style={styles.featuredStat}>{currentAffairs.questionsCount} Questions</Text>
                    <Text style={styles.featuredStat}>{currentAffairs.readTime} min read</Text>
                  </View>
                </View>
              </LinearGradient>
            </TouchableOpacity>

            {/* AI Predictions */}
            <TouchableOpacity 
              style={styles.featuredCard} 
              activeOpacity={0.9}
              onPress={() => navigation.navigate('AIPredictions')}
            >
              <LinearGradient
                colors={['#0891b2', '#0e7490']}
                style={styles.featuredGradient}
              >
                <View style={styles.featuredHeader}>
                  <View style={styles.featuredIconContainer}>
                    <Text style={styles.featuredEmoji}>🎯</Text>
                    <View style={styles.accuracyBadge}>
                      <Text style={styles.accuracyBadgeText}>
                        {dashboardData.assessment?.successProbability || 73}%
                      </Text>
                    </View>
                  </View>
                  <MaterialIcons name="arrow-forward" size={24} color="white" />
                </View>
                
                <Text style={styles.featuredTitle}>AI Exam Predictions</Text>
                <Text style={styles.featuredDescription}>
                  High-probability topics predicted for your upcoming exams
                </Text>
                
                <View style={styles.featuredFooter}>
                  <View style={styles.featuredStats}>
                    <Text style={styles.featuredStat}>5 Topics</Text>
                    <Text style={styles.featuredStat}>High Priority</Text>
                  </View>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Recent Activity */}
          <View style={styles.activitySection}>
            <View style={styles.activityHeader}>
              <Text style={styles.sectionHeader}>📈 Recent Activity</Text>
              <TouchableOpacity 
                style={styles.viewAllChip}
                onPress={() => navigation.navigate('Activities')}
              >
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>
            
            <View style={styles.activityTimeline}>
              {activities.map((activity, index) => (
                <View key={activity.id} style={styles.timelineItem}>
                  {index < activities.length - 1 && <View style={styles.timelineLine} />}
                  <View style={styles.timelineDot}>
                    <View style={styles.timelineDotContainer}>
                      <MaterialIcons 
                        name={activity.type === 'test' ? 'task-alt' : activity.type === 'study' ? 'quiz' : 'book'} 
                        size={20} 
                        color="#00A99D" 
                      />
                    </View>
                  </View>
                  <TouchableOpacity style={styles.activityCard}>
                    <View style={styles.activityContent}>
                      <Text style={styles.activityTitle}>{activity.title}</Text>
                      <Text style={styles.activityTime}>
                        {formatTimeAgo(activity.date)} • {activity.duration} minutes
                      </Text>
                    </View>
                    {activity.score ? (
                      <View style={styles.activityBadge}>
                        <Text style={styles.activityBadgeText}>{activity.score}%</Text>
                      </View>
                    ) : (
                      <MaterialIcons name="chevron-right" size={20} color="#CBD5E1" />
                    )}
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </View>

          {/* Motivational Quote */}
          <View style={styles.motivationSection}>
            <LinearGradient
              colors={['#0891b2', '#0e7490']}
              style={styles.motivationCard}
            >
              <Text style={styles.motivationEmoji}>💪</Text>
              <Text style={styles.motivationText}>
                "{motivationalQuote.text}"
              </Text>
              <Text style={styles.motivationAuthor}>— {motivationalQuote.author}</Text>
            </LinearGradient>
          </View>

          {/* Bottom spacing */}
          <View style={{ height: 100 }} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

// Keep all your existing styles and add these new ones:
const styles = StyleSheet.create({
  // ... (keep all your existing styles)
  
  // Add these new styles for loading and error states:
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748B',
  },
  errorText: {
    fontSize: 18,
    color: '#EF4444',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#0891b2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },

  // ... (rest of your existing styles remain the same)
  container: {
    flex: 1,
    backgroundColor: '#FFFFFFF',
  },
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomColor: 'rgba(0, 169, 157, 0.1)',
  },
  logoContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 169, 157, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#343A40',
  },
  profileContainer: {
    position: 'relative',
  },
  profileGradient: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInitial: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#00A99D',
    borderWidth: 2,
    borderColor: '#FFF8F0',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  greetingSection: {
    marginBottom: 20,
  },
  greetingCard: {
    backgroundColor: 'white',
    borderRadius: 24,
    padding: 28,
    position: 'relative',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(0, 169, 157, 0.05)',
  },
  greetingContent: {
    paddingRight: 80,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  timeEmoji: {
    fontSize: 20,
  },
  timeText: {
    fontSize: 16,
    color: '#64748B',
    fontWeight: '500',
  },
  userName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#343A40',
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  motivationText: {
    fontSize: 16,
    color: '#64748B',
    fontWeight: '500',
  },
  floatingStreak: {
    position: 'absolute',
    top: 20,
    right: 20,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 107, 77, 0.1)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    gap: 10,
  },
  streakFire: {
    fontSize: 24,
  },
  streakInfo: {
    alignItems: 'center',
  },
  streakNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF6B4D',
  },
  streakLabel: {
    fontSize: 12,
    color: '#FF6B4D',
    fontWeight: '500',
  },
  progressSection: {
    marginBottom: 32,
  },
  progressCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(0, 169, 157, 0.1)',
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  progressInfo: {},
  progressTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#343A40',
    marginBottom: 4,
  },
  progressSubtitle: {
    fontSize: 14,
    color: '#64748B',
  },
  progressPercentContainer: {
    backgroundColor: 'rgba(0, 169, 157, 0.1)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  progressPercent: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#00A99D',
  },
  progressVisualization: {
    gap: 16,
  },
  progressTrack: {
    height: 12,
    backgroundColor: 'rgba(0, 169, 157, 0.1)',
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#00A99D',
    borderRadius: 6,
  },
  progressStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressStat: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#343A40',
  },
  statLabel: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  actionsSection: {
    marginBottom: 32,
  },
  sectionHeader: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#343A40',
    marginBottom: 20,
  },
  actionsContainer: {
    gap: 12,
  },
  actionCard: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#00A99D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  actionGradient: {
    padding: 20,
  },
  actionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flex: 1,
  },
  actionIconContainer: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 2,
  },
  actionSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  aiSection: {
    marginBottom: 32,
    gap: 16,
  },
  featuredCard: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#00A99D',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  featuredGradient: {
    padding: 24,
  },
  featuredHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  featuredIconContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featuredEmoji: {
    fontSize: 32,
  },
  newBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  newBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  accuracyBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 5,
  },
  accuracyBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  featuredTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  featuredDescription: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 24,
    marginBottom: 16,
  },
  featuredFooter: {},
  featuredStats: {
    flexDirection: 'row',
    gap: 24,
  },
  featuredStat: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
  },
  activitySection: {
    marginBottom: 32,
  },
  activityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  viewAllChip: {
    backgroundColor: 'rgba(0, 169, 157, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#00A99D',
  },
  activityTimeline: {
    gap: 16,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
    position: 'relative',
  },
  timelineLine: {
    position: 'absolute',
    left: 22,
    top: 44,
    bottom: -16,
    width: 2,
    backgroundColor: 'rgba(0, 169, 157, 0.2)',
  },
  timelineDot: {
    zIndex: 1,
  },
  timelineDotContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 169, 157, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityCard: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#00A99D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 169, 157, 0.05)',
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#343A40',
    marginBottom: 2,
  },
  activityTime: {
    fontSize: 14,
    color: '#64748B',
  },
  activityBadge: {
    backgroundColor: 'rgba(0, 169, 157, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  activityBadgeText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#00A99D',
  },
  motivationSection: {
    marginBottom: 24,
  },
  motivationCard: {
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    gap: 12,
    shadowColor: '#00A99D',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  motivationEmoji: {
    fontSize: 32,
  },
  motivationText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'white',
    textAlign: 'center',
    lineHeight: 24,
    fontStyle: 'italic',
  },
  motivationAuthor: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
});
