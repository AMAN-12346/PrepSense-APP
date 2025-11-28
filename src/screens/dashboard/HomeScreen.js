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
  ActivityIndicator,
  Alert,
  BackHandler,
  Platform,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');
const API_URL = 'http://192.168.1.60:2000/api';

export default function HomeScreen({ navigation, route }) {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState({ days: 45, hours: 12, minutes: 0 });

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUpAnim = useRef(new Animated.Value(50)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Countdown Timer Effect
  useEffect(() => {
    const examDate = new Date('2025-06-15T09:00:00');
    
    const timer = setInterval(() => {
      const now = new Date();
      const diff = examDate - now;
      
      if (diff > 0) {
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        setCountdown({ days, hours, minutes });
      }
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => {
        Alert.alert('Exit App', 'Do you want to exit PrepSense.ai?', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Exit', onPress: () => BackHandler.exitApp() },
        ]);
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [])
  );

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
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data.success) {
        setDashboardData(response.data.data);
      }
    } catch (error) {
      console.error('Dashboard fetch error:', error);
      if (error.response?.status === 401) {
        navigation.navigate('Login');
      }
    } finally {
      setLoading(false);
    }
  };

  const startAnimations = () => {
    fadeAnim.setValue(0);
    slideUpAnim.setValue(50);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideUpAnim, {
        toValue: 0,
        tension: 60,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();

    // Pulse animation for streak
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const handleActionPress = (actionType) => {
    const actions = {
      practice: 'Practice',
      mockTest: 'MockTest',
      currentAffairs: 'CurrentAffairs',
      chatbot: 'AIChatbot',
      studyPlan: 'StudyPlan',
      pyqs: 'PYQs',
      voice: 'VoiceCompanion',
      wellness: 'Wellness',
    };

    if (actions[actionType]) {
      navigation.navigate(actions[actionType]);
    } else {
      Alert.alert('Coming Soon', 'This feature is under development');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#16525B" />
        <Text style={styles.loadingText}>Loading your dashboard...</Text>
      </View>
    );
  }

  if (!dashboardData) {
    return (
      <View style={styles.errorContainer}>
        <MaterialIcons name="error-outline" size={64} color="#16525B" />
        <Text style={styles.errorText}>Failed to load data</Text>
        <TouchableOpacity onPress={fetchDashboardData} style={styles.retryButton}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { user, stats } = dashboardData;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#16525B" translucent />

      {/* 1. Header Section */}
      <View style={styles.headerContainer}>
        <LinearGradient
          colors={['#16525B', '#4F7C82']}
          style={styles.headerGradient}
        />
        <SafeAreaView style={styles.headerSafeArea}>
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <MaterialIcons name="school" size={24} color="white" />
              <Text style={styles.appTitle}>PrepSense.ai</Text>
            </View>
            <View style={styles.headerRight}>
              <TouchableOpacity style={styles.notificationButton}>
                <MaterialIcons name="notifications-none" size={26} color="white" />
                <View style={styles.notificationBadge}>
                  <Text style={styles.badgeText}>3</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.profileButton}
                onPress={() => navigation.navigate('Profile')}
              >
                <MaterialIcons name="person-outline" size={22} color="white" />
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.greetingContainer}>
            <Text style={styles.greeting}>Good Morning, {user.firstName}! 👋</Text>
            <Text style={styles.date}>November 11, 2025 • Tuesday</Text>
          </View>
        </SafeAreaView>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 2. Daily Streak & Gamification Stats - Premium Look */}
        <Animated.View style={[styles.premiumStreakCard, { opacity: fadeAnim, transform: [{ translateY: slideUpAnim }] }]}>
          <LinearGradient
            colors={['#FFFFFF', '#F8FAFC']}
            style={styles.streakGradient}
          >
            <View style={styles.statsGrid}>
              <Animated.View style={[styles.premiumStatItem, { transform: [{ scale: pulseAnim }] }]}>
                <View style={styles.statIconContainer}>
                  <LinearGradient colors={['#FEE2E2', '#FEF3C7']} style={styles.statIconBg}>
                    <Text style={styles.statEmoji}>🔥</Text>
                  </LinearGradient>
                </View>
                <Text style={styles.statValue}>{stats.streak}</Text>
                <Text style={styles.statLabel}>Day Streak</Text>
              </Animated.View>

              <View style={styles.premiumStatItem}>
                <View style={styles.statIconContainer}>
                  <LinearGradient colors={['#DBEAFE', '#E0E7FF']} style={styles.statIconBg}>
                    <Text style={styles.statEmoji}>📊</Text>
                  </LinearGradient>
                </View>
                <Text style={styles.statValue}>Level {stats.level || 12}</Text>
                <View style={styles.xpBarContainer}>
                  <View style={styles.xpBarBg}>
                    <LinearGradient
                      colors={['#16525B', '#4F7C82']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[styles.xpProgress, { width: '82%' }]}
                    />
                  </View>
                </View>
                <Text style={styles.xpText}>2,450/3,000 XP</Text>
              </View>

              <View style={styles.premiumStatItem}>
                <View style={styles.statIconContainer}>
                  <LinearGradient colors={['#FEF3C7', '#FDE68A']} style={styles.statIconBg}>
                    <Text style={styles.statEmoji}>⭐</Text>
                  </LinearGradient>
                </View>
                <Text style={styles.statValue}>{stats.points || 2450}</Text>
                <Text style={styles.statLabel}>Points</Text>
                <Text style={styles.pointsToday}>+120 today</Text>
              </View>

              <View style={styles.premiumStatItem}>
                <View style={styles.statIconContainer}>
                  <LinearGradient colors={['#D1FAE5', '#A7F3D0']} style={styles.statIconBg}>
                    <Text style={styles.statEmoji}>🎯</Text>
                  </LinearGradient>
                </View>
                <Text style={styles.statValue}>{stats.accuracy || 73}%</Text>
                <Text style={styles.statLabel}>Accuracy</Text>
                <View style={styles.accuracyChange}>
                  <MaterialIcons name="trending-up" size={12} color="#10B981" />
                  <Text style={styles.accuracyChangeText}>+5%</Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* 3. Exam Countdown Timer - Enhanced */}
        <View style={styles.countdownCard}>
          <LinearGradient
            colors={['#FEF2F2', '#FFFFFF']}
            style={styles.countdownGradient}
          >
            <View style={styles.countdownHeader}>
              <View style={styles.examBadge}>
                <MaterialIcons name="event" size={16} color="#DC2626" />
                <Text style={styles.examBadgeText}>SSC CGL 2025</Text>
              </View>
              <View style={styles.urgencyBadge}>
                <Text style={styles.urgencyText}>URGENT</Text>
              </View>
            </View>
            
            <View style={styles.countdownDisplay}>
              <View style={styles.countdownBox}>
                <Text style={styles.countdownNumber}>{countdown.days}</Text>
                <Text style={styles.countdownUnit}>Days</Text>
              </View>
              <Text style={styles.countdownSeparator}>:</Text>
              <View style={styles.countdownBox}>
                <Text style={styles.countdownNumber}>{countdown.hours}</Text>
                <Text style={styles.countdownUnit}>Hours</Text>
              </View>
              <Text style={styles.countdownSeparator}>:</Text>
              <View style={styles.countdownBox}>
                <Text style={styles.countdownNumber}>{countdown.minutes}</Text>
                <Text style={styles.countdownUnit}>Mins</Text>
              </View>
            </View>

            <View style={styles.progressContainer}>
              <View style={styles.progressInfo}>
                <Text style={styles.progressLabel}>Preparation Progress</Text>
                <Text style={styles.progressPercentage}>78%</Text>
              </View>
              <View style={styles.progressBarContainer}>
                <LinearGradient
                  colors={['#10B981', '#34D399']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.progressBar, { width: '78%' }]}
                />
              </View>
            </View>

            <View style={styles.examButtons}>
              <TouchableOpacity style={styles.examButtonPrimary} onPress={() => handleActionPress('studyPlan')}>
                <LinearGradient colors={['#16525B', '#4F7C82']} style={styles.buttonGradient}>
                  <MaterialIcons name="calendar-today" size={18} color="white" />
                  <Text style={styles.examButtonTextPrimary}>Study Plan</Text>
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity style={styles.examButtonSecondary}>
                <MaterialIcons name="article" size={18} color="#16525B" />
                <Text style={styles.examButtonTextSecondary}>Syllabus</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>

        {/* 4. Today's Practice - Premium Card */}
        <View style={styles.practiceCard}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardTitle}>📝 Today's Practice</Text>
              <Text style={styles.cardSubtitle}>120 Daily Questions</Text>
            </View>
            <TouchableOpacity style={styles.moreButton}>
              <MaterialIcons name="more-horiz" size={24} color="#9CA3AF" />
            </TouchableOpacity>
          </View>

          <View style={styles.circularProgressSection}>
            <View style={styles.circularProgressWrapper}>
              <View style={styles.circularProgress}>
                <Text style={styles.progressLarge}>80</Text>
                <Text style={styles.progressSmall}>/120</Text>
              </View>
              <Text style={styles.completedLabel}>Completed</Text>
            </View>

            <View style={styles.sessionDetails}>
              <View style={styles.sessionRow}>
                <View style={styles.sessionDot}  />
                <Text style={styles.sessionLabel}>Morning Set</Text>
                <Text style={styles.sessionValue}>40/40 ✅</Text>
              </View>
              <View style={styles.sessionRow}>
                <View style={styles.sessionDot}  />
                <Text style={styles.sessionLabel}>Afternoon Set</Text>
                <Text style={styles.sessionValue}>40/40 ✅</Text>
              </View>
              <View style={styles.sessionRow}>
                <View style={styles.sessionDot}  />
                <Text style={styles.sessionLabel}>Evening Set</Text>
                <Text style={styles.sessionValue}>0/40 ⏰</Text>
              </View>
            </View>
          </View>

          <View style={styles.accuracyRow}>
            <Text style={styles.accuracyLabel}>Today's Accuracy</Text>
            <Text style={styles.accuracyValue}>78%</Text>
          </View>

          <TouchableOpacity style={styles.continueButton} onPress={() => handleActionPress('practice')}>
            <LinearGradient colors={['#16525B', '#4F7C82']} style={styles.buttonGradient}>
              <Text style={styles.continueButtonText}>Continue Practice</Text>
              <MaterialIcons name="arrow-forward" size={20} color="white" />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* 5. Key Topics Daily Focus - Enhanced */}
        <View style={styles.topicsCard}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardTitle}>🎯 Today's Focus Topics</Text>
              <Text style={styles.cardSubtitle}>AI Recommended for you</Text>
            </View>
            <View style={styles.aiChip}>
              <MaterialIcons name="auto-awesome" size={14} color="#7C3AED" />
              <Text style={styles.aiChipText}>AI</Text>
            </View>
          </View>

          <View style={styles.topicsList}>
            {[
              { name: 'Percentage (Math)', progress: 65, color: '#FBBF24', priority: 'HIGH' },
              { name: 'Syllogism (Reasoning)', progress: 40, color: '#F59E0B', priority: 'MEDIUM' },
              { name: 'Indian Polity (GK)', progress: 25, color: '#EF4444', priority: 'HIGH' },
            ].map((topic, index) => (
              <View key={index} style={styles.topicItemPremium}>
                <View style={styles.topicLeft}>
                  <View style={styles.topicNumberBadge}>
                    <Text style={styles.topicNumber}>{index + 1}</Text>
                  </View>
                  <View style={styles.topicInfo}>
                    <Text style={styles.topicName}>{topic.name}</Text>
                    <View style={styles.topicMeta}>
                      <View style={[styles.priorityBadge, { backgroundColor: topic.priority === 'HIGH' ? '#FEE2E2' : '#FEF3C7' }]}>
                        <Text style={[styles.priorityText, { color: topic.priority === 'HIGH' ? '#DC2626' : '#F59E0B' }]}>
                          {topic.priority}
                        </Text>
                      </View>
                      <Text style={styles.masteryText}>{topic.progress}% mastery</Text>
                    </View>
                    <View style={styles.topicProgressBarWrapper}>
                      <View style={styles.topicProgressBarBg}>
                        <View style={[styles.topicProgressFill, { width: `${topic.progress}%`, backgroundColor: topic.color }]} />
                      </View>
                    </View>
                  </View>
                </View>
                <TouchableOpacity style={styles.practiceTopicButton}>
                  <MaterialIcons name="play-arrow" size={18} color="white" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>

        {/* 6. Quick Action Cards - Premium Grid */}
        <View style={styles.quickActionsSection}>
          <Text style={styles.sectionHeader}>Quick Access</Text>
          <View style={styles.quickActionsGrid}>
            {[
              { icon: 'edit-note', title: 'Daily Practice', value: '80/120', progress: 67, color: '#16525B', action: 'practice' },
              { icon: 'assignment', title: 'Mock Tests', badge: '2 New', color: '#F59E0B', action: 'mockTest' },
              { icon: 'newspaper', title: 'Current Affairs', badge: '10 New', color: '#3B82F6', action: 'currentAffairs' },
              { icon: 'chat', title: 'AI Chatbot', subtitle: 'Ask Doubt', color: '#10B981', action: 'chatbot' },
            ].map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.quickActionCard}
                onPress={() => handleActionPress(item.action)}
                activeOpacity={0.7}
              >
                <View style={[styles.quickActionIconBg, { backgroundColor: `${item.color}15` }]}>
                  <MaterialIcons name={item.icon} size={28} color={item.color} />
                </View>
                <Text style={styles.quickActionTitle}>{item.title}</Text>
                {item.value && (
                  <>
                    <Text style={styles.quickActionValue}>{item.value}</Text>
                    <View style={styles.miniProgressBarBg}>
                      <View style={[styles.miniProgressFill, { width: `${item.progress}%`, backgroundColor: item.color }]} />
                    </View>
                  </>
                )}
                {item.badge && (
                  <View style={[styles.quickBadge, { backgroundColor: `${item.color}15` }]}>
                    <Text style={[styles.quickBadgeText, { color: item.color }]}>{item.badge}</Text>
                  </View>
                )}
                {item.subtitle && (
                  <Text style={styles.quickActionSubtitle}>{item.subtitle}</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 7. Current Affairs - Premium Design */}
        <View style={styles.currentAffairsCard}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardTitle}>📰 Today's Current Affairs</Text>
              <Text style={styles.cardSubtitle}>AI Generated • Updated 2h ago</Text>
            </View>
            <View style={styles.liveIndicator}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
          </View>

          <View style={styles.newsContainer}>
            {[
              'India-US Trade Deal signed worth $50B',
              'RBI announces repo rate unchanged at 6.5%',
              'ICC announces World Cup 2026 schedule',
            ].map((news, index) => (
              <View key={index} style={styles.newsItemPremium}>
                <View style={styles.newsBulletDot} />
                <Text style={styles.newsTextPremium}>{news}</Text>
              </View>
            ))}
          </View>

          <View style={styles.questionsReadySection}>
            <View style={styles.questionsReadyBadge}>
              <MaterialIcons name="quiz" size={18} color="#10B981" />
              <Text style={styles.questionsReadyText}>5 Fresh Questions Ready</Text>
            </View>
            <Text style={styles.readingTime}>5-min read</Text>
          </View>

          <TouchableOpacity style={styles.startNowButton} onPress={() => handleActionPress('currentAffairs')}>
            <LinearGradient colors={['#10B981', '#34D399']} style={styles.buttonGradient}>
              <Text style={styles.startNowText}>Start Now</Text>
              <MaterialIcons name="arrow-forward" size={18} color="white" />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* 8. Mock Tests - Premium Card */}
        <View style={styles.mockTestCard}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardTitle}>🏆 Mock Test Series</Text>
              <Text style={styles.cardSubtitle}>Full-length exam simulation</Text>
            </View>
          </View>

          <View style={styles.mockTestContent}>
            <View style={styles.mockTestBanner}>
              <View style={styles.mockTestInfo}>
                <Text style={styles.mockTestName}>SSC CGL Mock #12</Text>
                <View style={styles.mockTestMeta}>
                  <View style={styles.mockTestMetaItem}>
                    <MaterialIcons name="timer" size={14} color="#6B7280" />
                    <Text style={styles.mockTestMetaText}>2 Hours</Text>
                  </View>
                  <View style={styles.mockTestMetaItem}>
                    <MaterialIcons name="assignment" size={14} color="#6B7280" />
                    <Text style={styles.mockTestMetaText}>200 Questions</Text>
                  </View>
                </View>
              </View>
              <View style={styles.availableNowBadge}>
                <View style={styles.pulseDot} />
                <Text style={styles.availableNowText}>Available</Text>
              </View>
            </View>

            <View style={styles.bestScoreCard}>
              <MaterialIcons name="emoji-events" size={20} color="#FBBF24" />
              <View style={styles.bestScoreInfo}>
                <Text style={styles.bestScoreLabel}>Your Best Score</Text>
                <Text style={styles.bestScoreValue}>85% • Rank 245/10,000</Text>
              </View>
            </View>

            <View style={styles.mockTestButtons}>
              <TouchableOpacity style={styles.startTestButton} onPress={() => handleActionPress('mockTest')}>
                <LinearGradient colors={['#FBBF24', '#F59E0B']} style={styles.buttonGradient}>
                  <MaterialIcons name="play-arrow" size={20} color="white" />
                  <Text style={styles.startTestText}>Start Test</Text>
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity style={styles.viewAllButton}>
                <Text style={styles.viewAllText}>View All Tests</Text>
                <MaterialIcons name="arrow-forward" size={16} color="#16525B" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* 9. Personalized Study Roadmap */}
        <View style={styles.roadmapCard}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardTitle}>🗺️ Your Study Roadmap</Text>
              <Text style={styles.cardSubtitle}>30-Day Personalized Plan</Text>
            </View>
          </View>

          <View style={styles.roadmapProgress}>
            <View style={styles.dayMarker}>
              <MaterialIcons name="location-on" size={24} color="#16525B" />
              <Text style={styles.dayText}>Day 12 of 30</Text>
            </View>
            
            <View style={styles.roadmapProgressBar}>
              <View style={styles.roadmapProgressBg}>
                <LinearGradient
                  colors={['#16525B', '#4F7C82']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.roadmapProgressFill, { width: '38%' }]}
                />
              </View>
              <Text style={styles.roadmapPercentage}>38% Complete</Text>
            </View>
          </View>

          <View style={styles.todaysTasksSection}>
            <Text style={styles.tasksHeader}>Today's Tasks</Text>
            <View style={styles.tasksList}>
              {[
                { time: 'Morning', task: 'Math Practice', duration: '30 min', icon: 'wb-sunny' },
                { time: 'Afternoon', task: 'Mock Test', duration: '2 hrs', icon: 'wb-cloudy' },
                { time: 'Evening', task: 'Revision', duration: '45 min', icon: 'nights-stay' },
              ].map((item, index) => (
                <View key={index} style={styles.taskItem}>
                  <MaterialIcons name={item.icon} size={20} color="#16525B" />
                  <View style={styles.taskInfo}>
                    <Text style={styles.taskTime}>{item.time}</Text>
                    <Text style={styles.taskName}>{item.task}</Text>
                  </View>
                  <Text style={styles.taskDuration}>{item.duration}</Text>
                </View>
              ))}
            </View>
          </View>

          <TouchableOpacity style={styles.viewRoadmapButton} onPress={() => handleActionPress('studyPlan')}>
            <Text style={styles.viewRoadmapText}>View Full Roadmap</Text>
            <MaterialIcons name="arrow-forward" size={18} color="#16525B" />
          </TouchableOpacity>
        </View>

        {/* 10. Mental Wellness Check - Premium */}
        <LinearGradient
          colors={['#ECFDF5', '#D1FAE5']}
          style={styles.wellnessCard}
        >
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardTitleWhite}>🧘 Mental Wellness</Text>
              <Text style={styles.cardSubtitleWhite}>Your wellbeing matters</Text>
            </View>
            <View style={styles.wellnessScoreBadge}>
              <Text style={styles.wellnessScoreText}>78/100</Text>
            </View>
          </View>

          <View style={styles.wellnessContent}>
            <View style={styles.wellnessEmoji}>
              <Text style={styles.wellnessEmojiText}>😊</Text>
              <Text style={styles.wellnessStatus}>Feeling Good</Text>
            </View>

            <View style={styles.wellnessMetrics}>
              {[
                { icon: 'favorite', label: 'Stress Level', value: '6/10', status: 'Moderate', color: '#F59E0B' },
                { icon: 'bedtime', label: 'Sleep', value: '7.5h', status: 'Good', color: '#10B981' },
                { icon: 'fitness-center', label: 'Exercise', value: '3 days', status: 'This week', color: '#3B82F6' },
              ].map((metric, index) => (
                <View key={index} style={styles.wellnessMetricItem}>
                  <MaterialIcons name={metric.icon} size={18} color={metric.color} />
                  <View style={styles.wellnessMetricInfo}>
                    <Text style={styles.wellnessMetricLabel}>{metric.label}</Text>
                    <Text style={styles.wellnessMetricValue}>{metric.value}</Text>
                  </View>
                  <Text style={[styles.wellnessMetricStatus, { color: metric.color }]}>{metric.status}</Text>
                </View>
              ))}
            </View>

            <View style={styles.wellnessButtons}>
              <TouchableOpacity style={styles.wellnessButtonPrimary} onPress={() => handleActionPress('wellness')}>
                <Text style={styles.wellnessButtonText}>Daily Check-In</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.wellnessButtonSecondary}>
                <MaterialIcons name="spa" size={18} color="#10B981" />
                <Text style={styles.wellnessButtonSecondaryText}>Take Break</Text>
              </TouchableOpacity>
            </View>
          </View>
        </LinearGradient>

        {/* 11. Previous Year Questions */}
        <View style={styles.pyqCard}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardTitle}>📚 Previous Year Questions</Text>
              <Text style={styles.cardSubtitle}>15,000+ questions available</Text>
            </View>
          </View>

          <View style={styles.yearTabs}>
            {['2024', '2023', '2022', '2021'].map((year, index) => (
              <View key={index} style={[styles.yearTab, index === 0 && styles.yearTabActive]}>
                <Text style={[styles.yearTabText, index === 0 && styles.yearTabTextActive]}>{year}</Text>
                <Text style={[styles.yearTabCount, index === 0 && styles.yearTabCountActive]}>250 Qs</Text>
              </View>
            ))}
          </View>

          <View style={styles.pyqStats}>
            <View style={styles.pyqStatItem}>
              <MaterialIcons name="folder-open" size={20} color="#16525B" />
              <Text style={styles.pyqStatText}>10+ Years Archive</Text>
            </View>
            <View style={styles.pyqStatItem}>
              <MaterialIcons name="verified" size={20} color="#10B981" />
              <Text style={styles.pyqStatText}>100% Accurate</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.browseButton} onPress={() => handleActionPress('pyqs')}>
            <Text style={styles.browseButtonText}>Browse All Questions</Text>
            <MaterialIcons name="arrow-forward" size={18} color="#16525B" />
          </TouchableOpacity>
        </View>

        {/* 12. AI Voice Companion */}
        <View style={styles.voiceCard}>
          <View style={styles.voiceHeader}>
            <View style={styles.voiceIconLarge}>
              <LinearGradient colors={['#7C3AED', '#A78BFA']} style={styles.voiceIconGradient}>
                <MaterialIcons name="headset-mic" size={32} color="white" />
              </LinearGradient>
            </View>
            <View style={styles.newFeatureBanner}>
              <Text style={styles.newFeatureText}>NEW FEATURE</Text>
            </View>
          </View>

          <Text style={styles.voiceTitle}>🎙️ AI Voice Companion</Text>
          <Text style={styles.voiceDescription}>
            Study while commuting with hands-free voice learning
          </Text>

          <View style={styles.voiceFeaturesList}>
            {[
              'Audio questions & explanations',
              'Voice-based answers',
              'Offline mode support',
              'Perfect for 2-hour commute',
            ].map((feature, index) => (
              <View key={index} style={styles.voiceFeatureItem}>
                <MaterialIcons name="check-circle" size={16} color="#7C3AED" />
                <Text style={styles.voiceFeatureText}>{feature}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity style={styles.tryVoiceButton} onPress={() => handleActionPress('voice')}>
            <LinearGradient colors={['#7C3AED', '#A78BFA']} style={styles.buttonGradient}>
              <MaterialIcons name="mic" size={20} color="white" />
              <Text style={styles.tryVoiceText}>Try Voice Mode</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* 13. AI Chatbot Quick Access */}
        <View style={styles.chatbotCard}>
          <View style={styles.chatbotHeader}>
            <View style={styles.chatbotIconBg}>
              <MaterialIcons name="smart-toy" size={28} color="#10B981" />
            </View>
            <View style={styles.chatbotHeaderText}>
              <Text style={styles.chatbotTitle}>🤖 AI Doubt Solver</Text>
              <View style={styles.chatbotStatus}>
                <View style={styles.onlineDot} />
                <Text style={styles.chatbotStatusText}>Online 24/7</Text>
              </View>
            </View>
          </View>

          <View style={styles.chatbotStats}>
            <View style={styles.chatbotStatBox}>
              <Text style={styles.chatbotStatValue}>15</Text>
              <Text style={styles.chatbotStatLabel}>Doubts Solved</Text>
              <Text style={styles.chatbotStatSubtext}>This week</Text>
            </View>
            <View style={styles.chatbotStatBox}>
              <Text style={styles.chatbotStatValue}>&lt;1m</Text>
              <Text style={styles.chatbotStatLabel}>Avg Response</Text>
              <Text style={styles.chatbotStatSubtext}>Lightning fast</Text>
            </View>
          </View>

          <View style={styles.recentQuestionBox}>
            <Text style={styles.recentQuestionLabel}>Recent: </Text>
            <Text style={styles.recentQuestionText}>"What is GDP deflator?"</Text>
          </View>

          <TouchableOpacity style={styles.askDoubtButton} onPress={() => handleActionPress('chatbot')}>
            <LinearGradient colors={['#10B981', '#34D399']} style={styles.buttonGradient}>
              <MaterialIcons name="chat-bubble-outline" size={20} color="white" />
              <Text style={styles.askDoubtText}>Ask Your Doubt</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* 14. Success Stories Carousel - Premium */}
        <View style={styles.successCard}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardTitle}>🌟 Success Stories</Text>
              <Text style={styles.cardSubtitle}>Learn from toppers</Text>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.storiesContainer}
          >
            {[
              { name: 'Rahul Kumar', rank: 23, exam: 'SSC CGL 2024', duration: '6 months', quote: 'PrepSense AI predictions helped me focus on right topics...' },
              { name: 'Priya Sharma', rank: 15, exam: 'SBI PO 2024', duration: '8 months', quote: 'The daily practice kept me consistent and motivated...' },
              { name: 'Amit Verma', rank: 45, exam: 'Railway NTPC 2024', duration: '4 months', quote: 'Mental wellness features helped me manage stress...' },
            ].map((story, index) => (
              <View key={index} style={styles.storyCardPremium}>
                <View style={styles.storyAvatarBg}>
                  <LinearGradient colors={['#16525B', '#4F7C82']} style={styles.storyAvatarGradient}>
                    <Text style={styles.storyInitials}>{story.name.split(' ').map(n => n[0]).join('')}</Text>
                  </LinearGradient>
                </View>
                
                <Text style={styles.storyName}>{story.name}</Text>
                
                <View style={styles.storyRankBadge}>
                  <MaterialIcons name="emoji-events" size={16} color="#FBBF24" />
                  <Text style={styles.storyRankText}>Rank {story.rank}</Text>
                </View>
                
                <Text style={styles.storyExam}>{story.exam}</Text>
                
                <Text style={styles.storyQuote}>"{story.quote}"</Text>
                
                <View style={styles.storyFooter}>
                  <MaterialIcons name="schedule" size={14} color="#9CA3AF" />
                  <Text style={styles.storyDuration}>Prepared for: {story.duration}</Text>
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={styles.carouselIndicators}>
            <View style={[styles.indicator, styles.indicatorActive]} />
            <View style={styles.indicator} />
            <View style={styles.indicator} />
          </View>
        </View>

        {/* 15. Points & Levels - Final Card */}
        <View style={styles.levelCard}>
          <View style={styles.levelHeader}>
            <View>
              <Text style={styles.levelTitle}>⭐ Level 12</Text>
              <Text style={styles.levelSubtitle}>Rising Star</Text>
            </View>
            <View style={styles.levelBadge}>
              <Text style={styles.levelBadgeText}>Top 5%</Text>
            </View>
          </View>

          <View style={styles.levelRingWrapper}>
            <View style={styles.levelRing}>
              <View style={styles.levelRingProgress} />
              <View style={styles.levelRingCenter}>
                <Text style={styles.levelXPValue}>2,450</Text>
                <Text style={styles.levelXPLabel}>XP</Text>
              </View>
            </View>
          </View>

          <View style={styles.nextLevelInfo}>
            <Text style={styles.nextLevelText}>550 XP to Level 13</Text>
            <View style={styles.nextLevelBar}>
              <View style={[styles.nextLevelProgress, { width: '82%' }]} />
            </View>
          </View>

          <View style={styles.levelPerks}>
            <Text style={styles.levelPerksTitle}>Unlock at Level 13:</Text>
            <View style={styles.perksList}>
              {['Advanced Analytics', 'AI Priority Access', '2 Streak Freeze'].map((perk, index) => (
                <View key={index} style={styles.perkItem}>
                  <MaterialIcons name="star-outline" size={14} color="#FBBF24" />
                  <Text style={styles.perkText}>{perk}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.todayPointsEarned}>
            <MaterialIcons name="stars" size={18} color="#FBBF24" />
            <Text style={styles.todayPointsText}>You earned <Text style={styles.todayPointsBold}>+120 points</Text> today!</Text>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Action Button - AI Chatbot */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => handleActionPress('chatbot')}
        activeOpacity={0.8}
      >
        <LinearGradient colors={['#10B981', '#34D399']} style={styles.fabGradient}>
          <MaterialIcons name="chat" size={28} color="white" />
          <View style={styles.fabPulseDot} />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },

  // Loading States
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 24,
  },
  errorText: {
    fontSize: 16,
    color: '#6B7280',
    marginVertical: 16,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#16525B',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontWeight: '600',
  },

  // Header
  headerContainer: {
    height: 180,
    position: 'relative',
  },
  headerGradient: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  headerSafeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 40 : 10,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  appTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: 'white',
  },
  headerRight: {
    flexDirection: 'row',
    gap: 16,
  },
  notificationButton: {
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    width: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  profileButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  greetingContainer: {
    paddingHorizontal: 20,
    marginTop: 20,
  },
  greeting: {
    fontSize: 24,
    color: 'white',
    fontWeight: '700',
    marginBottom: 4,
  },
  date: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },

  // Scroll View
  scrollView: {
    flex: 1,
    marginTop: -40,
  },
  scrollContent: {
    padding: 20,
  },

  // Premium Streak Card
  premiumStreakCard: {
    borderRadius: 16,
    marginBottom: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  streakGradient: {
    padding: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  premiumStatItem: {
    flex: 1,
    minWidth: (width - 72) / 2,
    alignItems: 'center',
  },
  statIconContainer: {
    marginBottom: 12,
  },
  statIconBg: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statEmoji: {
    fontSize: 28,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  xpBarContainer: {
    width: '100%',
    marginTop: 8,
  },
  xpBarBg: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
  },
  xpProgress: {
    height: '100%',
    borderRadius: 3,
  },
  xpText: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 4,
    textAlign: 'center',
  },
  pointsToday: {
    fontSize: 11,
    color: '#10B981',
    marginTop: 4,
    fontWeight: '600',
  },
  accuracyChange: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 4,
  },
  accuracyChangeText: {
    fontSize: 11,
    color: '#10B981',
    fontWeight: '600',
  },

  // Countdown Card - Enhanced
  countdownCard: {
    borderRadius: 16,
    marginBottom: 20,
    overflow: 'hidden',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  countdownGradient: {
    padding: 20,
  },
  countdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  examBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  examBadgeText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#DC2626',
  },
  urgencyBadge: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  urgencyText: {
    fontSize: 10,
    color: 'white',
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  countdownDisplay: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  countdownBox: {
    alignItems: 'center',
  },
  countdownNumber: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#DC2626',
  },
  countdownUnit: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  countdownSeparator: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#DC2626',
    marginHorizontal: 12,
  },
  progressContainer: {
    marginBottom: 16,
  },
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  progressPercentage: {
    fontSize: 14,
    fontWeight: '700',
    color: '#10B981',
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  examButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  examButtonPrimary: {
    flex: 1,
    borderRadius: 10,
    overflow: 'hidden',
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  examButtonTextPrimary: {
    color: 'white',
    fontSize: 15,
    fontWeight: '700',
  },
  examButtonSecondary: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#16525B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  examButtonTextSecondary: {
    color: '#16525B',
    fontSize: 15,
    fontWeight: '700',
  },

  // Card Common Styles
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  moreButton: {
    padding: 4,
  },

  // Practice Card
  practiceCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  circularProgressSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  circularProgressWrapper: {
    alignItems: 'center',
    marginRight: 24,
  },
  circularProgress: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 8,
    borderColor: '#16525B',
    flexDirection: 'row',
    gap: 2,
  },
  progressLarge: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#16525B',
  },
  progressSmall: {
    fontSize: 16,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  completedLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 8,
  },
  sessionDetails: {
    flex: 1,
    gap: 12,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sessionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sessionLabel: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
  },
  sessionValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  accuracyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  accuracyLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  accuracyValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10B981',
  },
  continueButton: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  continueButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },

  // Topics Card
  topicsCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  aiChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  aiChipText: {
    fontSize: 11,
    color: '#7C3AED',
    fontWeight: '700',
  },
  topicsList: {
    gap: 16,
  },
  topicItemPremium: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F9FAFB',
    padding: 14,
    borderRadius: 12,
  },
  topicLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  topicNumberBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#16525B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  topicNumber: {
    fontSize: 14,
    fontWeight: 'bold',
    color: 'white',
  },
  topicInfo: {
    flex: 1,
  },
  topicName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
  },
  topicMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  priorityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  priorityText: {
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  masteryText: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  topicProgressBarWrapper: {
    width: '100%',
  },
  topicProgressBarBg: {
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    overflow: 'hidden',
  },
  topicProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  practiceTopicButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#16525B',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Quick Actions
  quickActionsSection: {
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  quickActionCard: {
    flex: 1,
    minWidth: (width - 64) / 2,
    backgroundColor: 'white',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  quickActionIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  quickActionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
    textAlign: 'center',
  },
  quickActionValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#16525B',
    marginBottom: 8,
  },
  miniProgressBarBg: {
    width: '100%',
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    overflow: 'hidden',
  },
  miniProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  quickBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 8,
  },
  quickBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  quickActionSubtitle: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },

  // Current Affairs Card
  currentAffairsCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#DC2626',
  },
  liveText: {
    fontSize: 10,
    color: '#DC2626',
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  newsContainer: {
    gap: 12,
    marginBottom: 16,
  },
  newsItemPremium: {
    flexDirection: 'row',
    gap: 12,
    paddingLeft: 4,
  },
  newsBulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#3B82F6',
    marginTop: 7,
  },
  newsTextPremium: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  questionsReadySection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ECFDF5',
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  questionsReadyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  questionsReadyText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#065F46',
  },
  readingTime: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '500',
  },
  startNowButton: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  startNowText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '700',
  },

  // Mock Test Card
  mockTestCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  mockTestContent: {
    gap: 16,
  },
  mockTestBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEF3C7',
    padding: 14,
    borderRadius: 12,
  },
  mockTestInfo: {
    flex: 1,
  },
  mockTestName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  mockTestMeta: {
    flexDirection: 'row',
    gap: 16,
  },
  mockTestMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mockTestMetaText: {
    fontSize: 12,
    color: '#6B7280',
  },
  availableNowBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  availableNowText: {
    fontSize: 11,
    color: '#065F46',
    fontWeight: '700',
  },
  bestScoreCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 10,
  },
  bestScoreInfo: {
    flex: 1,
  },
  bestScoreLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 2,
  },
  bestScoreValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  mockTestButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  startTestButton: {
    flex: 1,
    borderRadius: 10,
    overflow: 'hidden',
  },
  startTestText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '700',
  },
  viewAllButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    paddingVertical: 12,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#16525B',
  },

  // Roadmap Card
  roadmapCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  roadmapProgress: {
    marginBottom: 20,
  },
  dayMarker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  dayText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#16525B',
  },
  roadmapProgressBar: {
    gap: 8,
  },
  roadmapProgressBg: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },
  roadmapProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  roadmapPercentage: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '600',
  },
  todaysTasksSection: {
    marginBottom: 16,
  },
  tasksHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  tasksList: {
    gap: 10,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 10,
  },
  taskInfo: {
    flex: 1,
  },
  taskTime: {
    fontSize: 11,
    color: '#9CA3AF',
    marginBottom: 2,
  },
  taskName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  taskDuration: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  viewRoadmapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  viewRoadmapText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#16525B',
  },

  // Wellness Card
  wellnessCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  cardTitleWhite: {
    fontSize: 18,
    fontWeight: '700',
    color: '#065F46',
    marginBottom: 4,
  },
  cardSubtitleWhite: {
    fontSize: 13,
    color: '#10B981',
  },
  wellnessScoreBadge: {
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  wellnessScoreText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#10B981',
  },
  wellnessContent: {
    gap: 16,
  },
  wellnessEmoji: {
    alignItems: 'center',
    gap: 8,
  },
  wellnessEmojiText: {
    fontSize: 48,
  },
  wellnessStatus: {
    fontSize: 16,
    fontWeight: '700',
    color: '#065F46',
  },
  wellnessMetrics: {
    gap: 10,
  },
  wellnessMetricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 10,
  },
  wellnessMetricInfo: {
    flex: 1,
  },
  wellnessMetricLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  wellnessMetricValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  wellnessMetricStatus: {
    fontSize: 11,
    fontWeight: '600',
  },
  wellnessButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  wellnessButtonPrimary: {
    flex: 1,
    backgroundColor: '#10B981',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  wellnessButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '700',
  },
  wellnessButtonSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'white',
    borderRadius: 10,
    paddingVertical: 12,
  },
  wellnessButtonSecondaryText: {
    color: '#10B981',
    fontSize: 14,
    fontWeight: '700',
  },

  // PYQ Card
  pyqCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  yearTabs: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  yearTab: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  yearTabActive: {
    backgroundColor: '#16525B',
  },
  yearTabText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
    marginBottom: 4,
  },
  yearTabTextActive: {
    color: 'white',
  },
  yearTabCount: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  yearTabCountActive: {
    color: 'rgba(255,255,255,0.8)',
  },
  pyqStats: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  pyqStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pyqStatText: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '500',
  },
  browseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    paddingVertical: 12,
  },
  browseButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#16525B',
  },

  // Voice Card
  voiceCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  voiceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  voiceIconLarge: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  voiceIconGradient: {
    width: 64,
    height: 64,
    justifyContent: 'center',
    alignItems: 'center',
  },
  newFeatureBanner: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  newFeatureText: {
    fontSize: 10,
    color: '#DC2626',
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  voiceTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  voiceDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 16,
  },
  voiceFeaturesList: {
    gap: 10,
    marginBottom: 16,
  },
  voiceFeatureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  voiceFeatureText: {
    fontSize: 13,
    color: '#374151',
  },
  tryVoiceButton: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  tryVoiceText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '700',
  },

  // Chatbot Card
  chatbotCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  chatbotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  chatbotIconBg: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#D1FAE5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatbotHeaderText: {
    flex: 1,
  },
  chatbotTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  chatbotStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  chatbotStatusText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
  },
  chatbotStats: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  chatbotStatBox: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  chatbotStatValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 2,
  },
  chatbotStatLabel: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 2,
  },
  chatbotStatSubtext: {
    fontSize: 10,
    color: '#9CA3AF',
  },
  recentQuestionBox: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  recentQuestionLabel: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  recentQuestionText: {
    flex: 1,
    fontSize: 12,
    color: '#374151',
    fontStyle: 'italic',
  },
  askDoubtButton: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  askDoubtText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '700',
  },

  // Success Stories
  successCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  storiesContainer: {
    paddingVertical: 4,
    paddingRight: 20,
  },
  storyCardPremium: {
    width: width * 0.65,
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    padding: 16,
    marginRight: 16,
  },
  storyAvatarBg: {
    alignSelf: 'center',
    marginBottom: 12,
    borderRadius: 32,
    overflow: 'hidden',
  },
  storyAvatarGradient: {
    width: 64,
    height: 64,
    justifyContent: 'center',
    alignItems: 'center',
  },
  storyInitials: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  storyName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  storyRankBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'center',
    marginBottom: 8,
  },
  storyRankText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#92400E',
  },
  storyExam: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 12,
  },
  storyQuote: {
    fontSize: 13,
    color: '#374151',
    fontStyle: 'italic',
    lineHeight: 18,
    marginBottom: 12,
  },
  storyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    justifyContent: 'center',
  },
  storyDuration: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  carouselIndicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
  },
  indicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D1D5DB',
  },
  indicatorActive: {
    width: 24,
    backgroundColor: '#16525B',
  },

  // Level Card
  levelCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  levelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  levelTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  levelSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  levelBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  levelBadgeText: {
    fontSize: 12,
    color: '#1E40AF',
    fontWeight: '700',
  },
  levelRingWrapper: {
    alignItems: 'center',
    marginBottom: 20,
  },
  levelRing: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 10,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  levelRingProgress: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 10,
    borderColor: '#16525B',
    borderTopColor: 'transparent',
    borderRightColor: 'transparent',
    transform: [{ rotate: '295deg' }],
  },
  levelRingCenter: {
    alignItems: 'center',
  },
  levelXPValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111827',
  },
  levelXPLabel: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  nextLevelInfo: {
    marginBottom: 16,
  },
  nextLevelText: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 8,
  },
  nextLevelBar: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
  },
  nextLevelProgress: {
    height: '100%',
    backgroundColor: '#16525B',
    borderRadius: 3,
  },
  levelPerks: {
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  levelPerksTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 8,
  },
  perksList: {
    gap: 6,
  },
  perkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  perkText: {
    fontSize: 12,
    color: '#6B7280',
  },
  todayPointsEarned: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    padding: 12,
    borderRadius: 10,
  },
  todayPointsText: {
    fontSize: 13,
    color: '#92400E',
  },
  todayPointsBold: {
    fontWeight: '700',
  },

  // Floating Action Button
  fab: {
    position: 'absolute',
    bottom: 80,
    right: 20,
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  fabGradient: {
    width: 56,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  fabPulseDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FEE2E2',
  },
});
