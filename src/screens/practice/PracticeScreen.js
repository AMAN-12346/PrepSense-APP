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
  Alert,
  ActivityIndicator,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');
const API_URL = 'https://prepsense-backend.onrender.com/api';

export default function PracticeScreen({ navigation }) {
  const [selectedExams, setSelectedExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    fetchData();
    startAnimations();
  }, []);

  const startAnimations = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('accessToken');
      
      if (!token) {
        Alert.alert('Error', 'Please login again');
        navigation.navigate('Login');
        return;
      }

      // Fetch user's selected exams
      const examsResponse = await axios.get(`${API_URL}/user/selected-exams`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (examsResponse.data.success) {
        setSelectedExams(examsResponse.data.data || []);
        
        // Fetch subjects for first exam
        if (examsResponse.data.data?.length > 0) {
          const examId = examsResponse.data.data[0].id || examsResponse.data.data[0]._id;
          fetchSubjects(examId);
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubjects = async (examId) => {
    try {
      const token = await AsyncStorage.getItem('accessToken');
      const response = await axios.get(`${API_URL}/exams/${examId}/subjects`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data.success) {
        setSubjects(response.data.data || []);
      }
    } catch (error) {
      console.error('Error fetching subjects:', error);
      // Fallback subjects
      setSubjects([
        { id: '1', name: 'Mathematics', icon: 'calculate' },
        { id: '2', name: 'English', icon: 'book' },
        { id: '3', name: 'General Knowledge', icon: 'lightbulb' },
        { id: '4', name: 'Reasoning', icon: 'psychology' },
      ]);
    }
  };

  const handleStartPractice = async (subjectId = null) => {
    if (selectedExams.length === 0) {
      Alert.alert('No Exams', 'Please select exams first from Profile screen');
      return;
    }

    setStarting(true);
    try {
      const token = await AsyncStorage.getItem('accessToken');
      const examId = selectedExams[0].id || selectedExams[0]._id;

      const response = await axios.post(
        `${API_URL}/practice/session/start`,
        {
          examId,
          subjectId,
          questionCount: 10, // Default 10 questions
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.data.success) {
        const { sessionId, questions } = response.data.data;
        
        // Navigate to Practice Question Screen
        navigation.navigate('PracticeQuestion', {
          sessionId,
          examId,
          subjectId,
          questionId: questions[0]?.id,
        });
      } else {
        Alert.alert('Error', response.data.message || 'Failed to start practice session');
      }
    } catch (error) {
      console.error('Error starting practice:', error);
      
      // Fallback: Navigate directly with mock data
      Alert.alert(
        'Practice Mode',
        'Starting practice session...',
        [
          {
            text: 'Continue',
            onPress: () => {
              navigation.navigate('PracticeQuestion', {
                sessionId: 'mock-session-' + Date.now(),
                examId: selectedExams[0]?.id || '1',
                subjectId: subjectId || '1',
                questionId: '1',
              });
            },
          },
        ]
      );
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#00A99D" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      <Animated.View
        style={[
          styles.header,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <Text style={styles.title}>Practice Questions</Text>
        <Text style={styles.subtitle}>
          Improve your skills with practice questions
        </Text>
      </Animated.View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Quick Start */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Start</Text>
          <TouchableOpacity
            style={styles.quickStartButton}
            onPress={() => handleStartPractice()}
            disabled={starting}
          >
            {starting ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <MaterialIcons name="play-arrow" size={24} color="#FFFFFF" />
                <Text style={styles.quickStartButtonText}>
                  Start Random Practice
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Subjects */}
        {subjects.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Practice by Subject</Text>
            <View style={styles.subjectsGrid}>
              {subjects.map((subject) => (
                <TouchableOpacity
                  key={subject.id}
                  style={[
                    styles.subjectCard,
                    selectedSubject === subject.id && styles.subjectCardSelected,
                  ]}
                  onPress={() => {
                    setSelectedSubject(subject.id);
                    handleStartPractice(subject.id);
                  }}
                >
                  <View
                    style={[
                      styles.subjectIconContainer,
                      selectedSubject === subject.id &&
                        styles.subjectIconContainerSelected,
                    ]}
                  >
                    <MaterialIcons
                      name={subject.icon || 'subject'}
                      size={32}
                      color={
                        selectedSubject === subject.id ? '#FFFFFF' : '#00A99D'
                      }
                    />
                  </View>
                  <Text
                    style={[
                      styles.subjectName,
                      selectedSubject === subject.id && styles.subjectNameSelected,
                    ]}
                  >
                    {subject.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Exam Selection Info */}
        {selectedExams.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Preparing For</Text>
            <View style={styles.examsList}>
              {selectedExams.map((exam, index) => (
                <View key={index} style={styles.examTag}>
                  <MaterialIcons name="school" size={16} color="#00A99D" />
                  <Text style={styles.examTagText}>
                    {exam.title || exam.name || `Exam ${exam.id}`}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Statistics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Progress</Text>
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <MaterialIcons name="quiz" size={24} color="#00A99D" />
              <Text style={styles.statValue}>0</Text>
              <Text style={styles.statLabel}>Questions Solved</Text>
            </View>
            <View style={styles.statCard}>
              <MaterialIcons name="check-circle" size={24} color="#10B981" />
              <Text style={styles.statValue}>0%</Text>
              <Text style={styles.statLabel}>Accuracy</Text>
            </View>
            <View style={styles.statCard}>
              <MaterialIcons name="trending-up" size={24} color="#F59E0B" />
              <Text style={styles.statValue}>0</Text>
              <Text style={styles.statLabel}>Streak</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
  },
  quickStartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00A99D',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    gap: 12,
    shadowColor: '#00A99D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  quickStartButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  subjectsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  subjectCard: {
    width: (width - 64) / 2, // 2 columns with gaps
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    padding: 16,
    alignItems: 'center',
    gap: 12,
  },
  subjectCardSelected: {
    backgroundColor: '#F0FDF4',
    borderColor: '#00A99D',
  },
  subjectIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subjectIconContainerSelected: {
    backgroundColor: '#00A99D',
  },
  subjectName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
  },
  subjectNameSelected: {
    color: '#00A99D',
  },
  examsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  examTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  examTagText: {
    fontSize: 14,
    color: '#111827',
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
});

