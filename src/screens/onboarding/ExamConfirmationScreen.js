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
  FlatList,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../context/authContext';

const { width, height } = Dimensions.get('window');
const API_URL = 'https://prepsense-backend.onrender.com/api';

export default function ExamConfirmationScreen({ navigation, route }) {
  const { selectedExams: initialSelectedExams } = route.params || {};
  const { completeOnboarding } = useAuth();
  
  const [selectedExams, setSelectedExams] = useState(initialSelectedExams || []);
  const [examDetails, setExamDetails] = useState([]);
  const [recommendedExams, setRecommendedExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [allIdToName, setAllIdToName] = useState({});

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    startAnimations();
    fetchExamDetails();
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

  const fetchExamDetails = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('accessToken');
      
      if (!token) {
        Alert.alert('Error', 'Please login again');
        navigation.navigate('Login');
        return;
      }

      // Fetch details for selected exams
      const detailsPromises = selectedExams.map(async (examId) => {
        try {
          const response = await axios.get(
            `${API_URL}/exams/${examId}/details`,
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          );
          return response.data.success ? response.data.data : null;
        } catch (error) {
          console.error(`Error fetching exam ${examId}:`, error);
          return { id: examId, title: allIdToName[examId] || `Exam ${examId}` };
        }
      });

      const details = await Promise.all(detailsPromises);
      const validDetails = details.filter((d) => d !== null);
      setExamDetails(validDetails);

      // Fetch AI recommendations
      try {
        const recResponse = await axios.post(
          `${API_URL}/user/recommended-exams`,
          { selectedExams },
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (recResponse.data.success) {
          setRecommendedExams(recResponse.data.data || []);
        }
      } catch (error) {
        console.log('Recommendations not available');
      }
    } catch (error) {
      console.error('Error fetching exam details:', error);
      // Fallback: create basic exam objects
      const basicExams = selectedExams.map((id) => ({
        id,
        title: allIdToName[id] || `Exam ${id}`,
        state: '',
        difficulty: 'Medium',
      }));
      setExamDetails(basicExams);
    } finally {
      setLoading(false);
    }
  };

  const removeExam = (examId) => {
    Alert.alert(
      'Remove Exam',
      'Are you sure you want to remove this exam from your selection?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            const updated = selectedExams.filter((id) => id !== examId);
            setSelectedExams(updated);
            setExamDetails((prev) => prev.filter((exam) => exam.id !== examId));
            
            if (updated.length === 0) {
              Alert.alert(
                'No Exams Selected',
                'Please select at least one exam to continue.',
                [
                  {
                    text: 'Go Back',
                    onPress: () => navigation.goBack(),
                  },
                ]
              );
            }
          },
        },
      ]
    );
  };

  const handleAddRecommendedExam = (examId) => {
    if (!selectedExams.includes(examId)) {
      setSelectedExams([...selectedExams, examId]);
      // Optionally fetch and add exam details
    }
  };

  const handleProceedToAssessment = async () => {
    if (selectedExams.length === 0) {
      Alert.alert('Selection Required', 'Please select at least one exam to continue.');
      return;
    }

    setSubmitting(true);

    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
        navigation.navigate('Login');
        return;
      }

      // Save final exam selections
      const response = await axios.post(
        `${API_URL}/user/final-exam-selection`,
        { selectedExams },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.data.success) {
        await AsyncStorage.setItem('selectedExams', JSON.stringify(selectedExams));
        
        // Navigate to AI Assessment
        navigation.navigate('AIAssessment', { selectedExams });
      } else {
        Alert.alert('Error', response.data.message || 'Failed to save exam selection');
      }
    } catch (error) {
      console.error('Error saving exam selection:', error);
      if (error.response?.status === 401) {
        Alert.alert('Unauthorized', 'Please login again');
        navigation.navigate('Login');
      } else {
        // Even if API fails, allow proceeding to assessment
        await AsyncStorage.setItem('selectedExams', JSON.stringify(selectedExams));
        navigation.navigate('AIAssessment', { selectedExams });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const renderExamCard = ({ item }) => (
    <Animated.View
      style={[
        styles.examCard,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <View style={styles.examCardHeader}>
        <View style={styles.examIconContainer}>
          <MaterialIcons name="school" size={24} color="#00A99D" />
        </View>
        <View style={styles.examInfo}>
          <Text style={styles.examName}>{item.title || `Exam ${item.id}`}</Text>
          {item.state && (
            <Text style={styles.examState}>{item.state}</Text>
          )}
          {item.difficulty && (
            <View style={styles.difficultyBadge}>
              <Text style={styles.difficultyText}>{item.difficulty}</Text>
            </View>
          )}
        </View>
        <TouchableOpacity
          style={styles.removeButton}
          onPress={() => removeExam(item.id)}
        >
          <MaterialIcons name="close" size={20} color="#EF4444" />
        </TouchableOpacity>
      </View>
      {item.description && (
        <Text style={styles.examDescription}>{item.description}</Text>
      )}
    </Animated.View>
  );

  const renderRecommendedExam = ({ item }) => (
    <TouchableOpacity
      style={styles.recommendedCard}
      onPress={() => handleAddRecommendedExam(item.id)}
    >
      <MaterialIcons name="add-circle" size={20} color="#00A99D" />
      <View style={styles.recommendedInfo}>
        <Text style={styles.recommendedName}>{item.title}</Text>
        <Text style={styles.recommendedReason}>
          {item.reason || 'Based on your profile'}
        </Text>
      </View>
      <MaterialIcons name="chevron-right" size={20} color="#9CA3AF" />
    </TouchableOpacity>
  );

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
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <MaterialIcons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.title}>Confirm Your Selection</Text>
        <View style={{ width: 24 }} />
      </Animated.View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#00A99D" />
          <Text style={styles.loadingText}>Loading exam details...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Selected Exams Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Your Selected Exams</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countText}>{selectedExams.length}</Text>
              </View>
            </View>
            
            {selectedExams.length === 0 ? (
              <View style={styles.emptyState}>
                <MaterialIcons name="inbox" size={48} color="#D1D5DB" />
                <Text style={styles.emptyStateText}>No exams selected</Text>
                <TouchableOpacity
                  style={styles.changeSelectionButton}
                  onPress={() => navigation.goBack()}
                >
                  <Text style={styles.changeSelectionText}>Select Exams</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <FlatList
                data={examDetails}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderExamCard}
                scrollEnabled={false}
                contentContainerStyle={styles.examList}
              />
            )}
          </View>

          {/* AI Recommendations Section */}
          {recommendedExams.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <MaterialIcons name="auto-awesome" size={20} color="#00A99D" />
                <Text style={styles.sectionTitle}>
                  Based on your profile, you might also like...
                </Text>
              </View>
              <FlatList
                data={recommendedExams}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderRecommendedExam}
                scrollEnabled={false}
                contentContainerStyle={styles.recommendedList}
              />
            </View>
          )}

          {/* Subscription Preview */}
          <View style={styles.subscriptionPreview}>
            <View style={styles.subscriptionHeader}>
              <MaterialIcons name="stars" size={24} color="#FFB800" />
              <Text style={styles.subscriptionTitle}>Unlock Premium Features</Text>
            </View>
            <View style={styles.subscriptionFeatures}>
              <View style={styles.featureRow}>
                <MaterialIcons name="check-circle" size={20} color="#00A99D" />
                <Text style={styles.featureText}>Unlimited practice questions</Text>
              </View>
              <View style={styles.featureRow}>
                <MaterialIcons name="check-circle" size={20} color="#00A99D" />
                <Text style={styles.featureText}>AI-powered study plan</Text>
              </View>
              <View style={styles.featureRow}>
                <MaterialIcons name="check-circle" size={20} color="#00A99D" />
                <Text style={styles.featureText}>Unlimited mock tests</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.premiumButton}
              onPress={() => {
                // Navigate to subscription screen (Phase 3)
                Alert.alert('Premium', 'Subscription plans coming soon!');
              }}
            >
              <Text style={styles.premiumButtonText}>View Plans</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      {/* Action Buttons */}
      {!loading && (
        <View style={styles.buttonSection}>
          <TouchableOpacity
            style={styles.changeButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.changeButtonText}>Change Selection</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[
              styles.proceedButton,
              (selectedExams.length === 0 || submitting) && styles.disabledButton,
            ]}
            onPress={handleProceedToAssessment}
            disabled={selectedExams.length === 0 || submitting}
          >
            {submitting ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <>
                <Text style={styles.proceedButtonText}>
                  Proceed to Assessment
                </Text>
                <MaterialIcons name="arrow-forward" size={20} color="white" />
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#111827',
    flex: 1,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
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
  section: {
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  countBadge: {
    backgroundColor: '#00A99D',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  countText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  examList: {
    gap: 12,
  },
  examCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  examCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  examIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  examInfo: {
    flex: 1,
  },
  examName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  examState: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  difficultyBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginTop: 4,
  },
  difficultyText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
  },
  removeButton: {
    padding: 8,
  },
  examDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 12,
    lineHeight: 20,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 12,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#6B7280',
  },
  changeSelectionButton: {
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  changeSelectionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#00A99D',
  },
  recommendedList: {
    gap: 12,
  },
  recommendedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 12,
  },
  recommendedInfo: {
    flex: 1,
  },
  recommendedName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  recommendedReason: {
    fontSize: 13,
    color: '#6B7280',
  },
  subscriptionPreview: {
    marginHorizontal: 24,
    marginTop: 24,
    backgroundColor: '#FEF3C7',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  subscriptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  subscriptionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  subscriptionFeatures: {
    gap: 12,
    marginBottom: 16,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureText: {
    fontSize: 14,
    color: '#374151',
  },
  premiumButton: {
    backgroundColor: '#FFB800',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  premiumButtonText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#111827',
  },
  buttonSection: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    gap: 12,
    backgroundColor: '#FFFFFF',
  },
  changeButton: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  changeButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
  },
  proceedButton: {
    flex: 2,
    height: 52,
    borderRadius: 12,
    backgroundColor: '#00A99D',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    shadowColor: '#00A99D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  disabledButton: {
    backgroundColor: '#D1D5DB',
    shadowOpacity: 0,
  },
  proceedButtonText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
});

