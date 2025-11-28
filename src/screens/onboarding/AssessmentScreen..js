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
import { useAuth } from '../../context/authContext';
import { CommonActions } from '@react-navigation/native';
import Toast from 'react-native-toast-message';

const { width, height } = Dimensions.get('window');
const API_URL = 'http://192.168.1.60:2000/api';

const assessmentQuestions = [
  {
    id: 'knowledge_level',
    question: 'What is your current knowledge level?',
    options: [
      { id: 'beginner', label: 'Beginner' },
      { id: 'intermediate', label: 'Intermediate' },
      { id: 'advanced', label: 'Advanced' },
    ],
  },
  {
    id: 'study_time',
    question: 'How much time can you dedicate daily?',
    options: [
      { id: '1hour', label: '1-2 hours' },
      { id: '3hours', label: '3-4 hours' },
      { id: '5hours', label: '5+ hours' },
      { id: 'flexible', label: 'Flexible schedule' },
    ],
  },
  {
    id: 'preferred_time',
    question: "What's your preferred study time?",
    options: [
      { id: 'morning', label: 'Early Morning (5-8 AM)' },
      { id: 'day', label: 'Daytime (9 AM-5 PM)' },
      { id: 'evening', label: 'Evening (6-9 PM)' },
      { id: 'night', label: 'Night (10 PM-12 AM)' },
    ],
  },
  {
    id: 'weakness_area',
    question: 'Which subject needs more focus?',
    options: [
      { id: 'math', label: 'Mathematics & Reasoning' },
      { id: 'english', label: 'English & Communication' },
      { id: 'gk', label: 'General Knowledge' },
      { id: 'current_affairs', label: 'Current Affairs' },
    ],
  },
  {
    id: 'stress_level',
    question: 'How do you handle exam stress?',
    options: [
      { id: 'low', label: 'I stay calm and focused' },
      { id: 'medium', label: 'I get a bit nervous' },
      { id: 'high', label: 'I get very stressed' },
      { id: 'need_help', label: 'I need stress management help' },
    ],
  },
];

export default function AIAssessmentScreen({ navigation, route }) {
  const [answers, setAnswers] = useState({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const { completeOnboarding } = useAuth();

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const questionAnim = useRef(new Animated.Value(0)).current;

  const selectedExams = route?.params?.selectedExams || [];
  const totalQuestions = assessmentQuestions.length;
  const answeredCount = Object.keys(answers).length;
  const currentQuestion = assessmentQuestions[currentQuestionIndex];
  const isCurrentQuestionAnswered = answers[currentQuestion.id];
  const isComplete = answeredCount === totalQuestions;

  useEffect(() => {
    startAnimations();
  }, []);

  useEffect(() => {
    const newProgress =
      ((currentQuestionIndex + (isCurrentQuestionAnswered ? 1 : 0)) /
        totalQuestions) *
      100;
    setProgress(newProgress);
  }, [currentQuestionIndex, isCurrentQuestionAnswered]);

  useEffect(() => {
    questionAnim.setValue(0);
    Animated.timing(questionAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, [currentQuestionIndex]);

  const startAnimations = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(questionAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleAnswerSelect = (questionId, answerId) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: answerId,
    }));
  };

  const handleNext = () => {
    if (!isCurrentQuestionAnswered) {
      return;
    }

    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleCompleteAssessment = async () => {
    if (!isComplete) {
      Toast.show({
        type: 'fancyToast',
        text1: 'Please complete the assessment',
        text2: 'Answer all questions to continue.',
        position: 'bottom',
      });
      return;
    }

    setSubmitting(true);

    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        Toast.show({
          type: 'fancyToast',
          text1: 'Session expired',
          text2: 'Please login again.',
          position: 'bottom',
        });
        navigation?.navigate('Login');
        return;
      }

      const response = await axios.post(
        `${API_URL}/auth/submit`,
        {
          assessmentAnswers: answers,
          selectedExams: selectedExams,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.data.success) {
        await AsyncStorage.setItem('onboardingCompleted', 'true');
        await AsyncStorage.setItem('assessmentCompleted', 'true');
        await AsyncStorage.setItem(
          'aiInsights',
          JSON.stringify(response.data.data.aiInsights)
        );

        await completeOnboarding();

        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'Home' }],
          })
        );

        Toast.show({
          type: 'fancyToast',
          text1: 'Assessment complete',
          text2: 'Your personalized study plan is ready.',
          position: 'bottom',
        });
      } else {
        Toast.show({
          type: 'fancyToast',
          text1: response.data.message || 'Submission failed',
          position: 'bottom',
        });
      }
    } catch (error) {
      console.error('Assessment submission error:', error);
      if (error.response?.status === 401) {
        Toast.show({
          type: 'fancyToast',
          text1: 'Unauthorized',
          text2: 'Please login again',
          position: 'bottom',
        });
        navigation?.navigate('Login');
      } else {
        Toast.show({
          type: 'fancyToast',
          text1: 'Something went wrong',
          text2: 'Please try again.',
          position: 'bottom',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleBackPress = () => {
    navigation?.goBack();
  };

  const OptionButton = ({ option, questionId, isSelected }) => (
    <TouchableOpacity
      style={[styles.optionButton, isSelected && styles.selectedOptionButton]}
      onPress={() => handleAnswerSelect(questionId, option.id)}
      activeOpacity={0.8}
      disabled={submitting}
    >
      <Text
        style={[styles.optionText, isSelected && styles.selectedOptionText]}
      >
        {option.label}
      </Text>

      <View
        style={[styles.radioButton, isSelected && styles.selectedRadioButton]}
      >
        {isSelected && <MaterialIcons name='check' size={16} color='white' />}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle='dark-content' backgroundColor='#FFFFFFFF' />

      <SafeAreaView style={styles.safeArea}>
        {/* Top App Bar */}
        <Animated.View
          style={[
            styles.topBar,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
            <MaterialIcons name='arrow-back' size={24} color='#343A40' />
          </TouchableOpacity>

          <Text style={styles.topBarTitle}>AI Assessment</Text>

          <View style={styles.topBarSpacer} />
        </Animated.View>

        {/* Progress Bar */}
        <View style={styles.progressSection}>
          <Text style={styles.stepText}>
            Question {currentQuestionIndex + 1} of {totalQuestions}
          </Text>
          <View style={styles.progressBarContainer}>
            <Animated.View
              style={[
                styles.progressBar,
                {
                  width: `${progress}%`,
                },
              ]}
            />
          </View>
        </View>

        <View style={styles.headerSection}>
          <Text style={styles.mainHeading}>AI Assessment</Text>
          <Text style={styles.mainSubheading}>
            Help us understand your learning preferences
          </Text>
          <View style={styles.divider} />
        </View>

        {/* Question Content */}
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <Animated.View
            style={[
              styles.questionContainer,
              {
                opacity: questionAnim,
                transform: [
                  {
                    translateY: questionAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [20, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.questionHeader}>
              <Text style={styles.questionNumber}>
                Question {currentQuestionIndex + 1} of {totalQuestions}
              </Text>
              <Text style={styles.questionTitle}>
                {currentQuestion.question}
              </Text>
            </View>

            <View style={styles.optionsContainer}>
              {currentQuestion.options.map((option) => (
                <OptionButton
                  key={option.id}
                  option={option}
                  questionId={currentQuestion.id}
                  isSelected={answers[currentQuestion.id] === option.id}
                />
              ))}
            </View>
          </Animated.View>
        </ScrollView>

        {/* Navigation Buttons */}
        <View style={styles.navigationSection}>
          {currentQuestionIndex > 0 && (
            <TouchableOpacity
              style={styles.previousButton}
              onPress={handlePrevious}
            >
              <MaterialIcons name='chevron-left' size={20} color='#6B7280' />
              <Text style={styles.previousButtonText}>Previous</Text>
            </TouchableOpacity>
          )}

          <View style={styles.buttonSpacer} />

          {currentQuestionIndex < totalQuestions - 1 ? (
            <TouchableOpacity
              style={[
                styles.nextButton,
                !isCurrentQuestionAnswered && styles.disabledNextButton,
              ]}
              onPress={handleNext}
              disabled={!isCurrentQuestionAnswered}
            >
              <Text
                style={[
                  styles.nextButtonText,
                  !isCurrentQuestionAnswered && styles.disabledNextButtonText,
                ]}
              >
                Next
              </Text>
              <MaterialIcons
                name='chevron-right'
                size={20}
                color={!isCurrentQuestionAnswered ? '#9CA3AF' : 'white'}
              />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.completeButton,
                (!isComplete || submitting) && styles.disabledCompleteButton,
              ]}
              onPress={handleCompleteAssessment}
              disabled={!isComplete || submitting}
            >
              {submitting ? (
                <ActivityIndicator color='white' size='small' />
              ) : (
                <Text
                  style={[
                    styles.completeButtonText,
                    !isComplete && styles.disabledCompleteButtonText,
                  ]}
                >
                  Complete Assessment
                </Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

// Keep all your existing styles...
const styles = StyleSheet.create({
  // ... (all your existing styles remain the same)
  container: {
    flex: 1,
    backgroundColor: '#FFFFFFFF',
  },
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 169, 157, 0.1)',
    backgroundColor: '#FFFFFFFF',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#343A40',
    letterSpacing: -0.015,
    textAlign: 'center',
    flex: 1,
  },
  topBarSpacer: {
    width: 40,
    height: 40,
  },
  progressSection: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    gap: 8,
  },
  stepText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  progressBarContainer: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 9999,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#16525B',
    borderRadius: 9999,
  },
  headerSection: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 24,
  },
  mainHeading: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#4F7C82',
    letterSpacing: -0.5,
    textAlign: 'center',
    marginBottom: 8,
  },
  mainSubheading: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
    fontWeight: '500',
  },
  divider: {
    width: 60,
    height: 3,
    backgroundColor: '#16525B',
    borderRadius: 2,
    alignSelf: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  questionContainer: {
    paddingHorizontal: 24,
    gap: 24,
  },
  questionHeader: {
    gap: 12,
  },
  questionNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4F7C82',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  questionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#343A40',
    letterSpacing: -0.015,
    lineHeight: 30,
  },
  optionsContainer: {
    gap: 12,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  selectedOptionButton: {
    backgroundColor: '#F1F5F4',
    borderWidth: 1,
    borderColor: '#4F7C82',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  optionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#343A40',
    flex: 1,
  },
  selectedOptionText: {
    fontWeight: '600',
    color: '#16525B',
  },
  radioButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#16525B',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  selectedRadioButton: {
    backgroundColor: '#16525B',
    borderColor: '#16525B',
  },
  navigationSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 169, 157, 0.1)',
    backgroundColor: '#FFFFFFFF',
  },
  previousButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: 'white',
  },
  previousButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
  },
  buttonSpacer: {
    flex: 1,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: '#16525B',
    shadowColor: '#16525B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  disabledNextButton: {
    backgroundColor: '#D1D5DB',
    shadowOpacity: 0,
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  disabledNextButtonText: {
    color: '#9CA3AF',
  },
  completeButton: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: '#16525B',
    shadowColor: '#00A99D',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
  },
  disabledCompleteButton: {
    backgroundColor: '#16525B',
    shadowOpacity: 0,
  },
  completeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  disabledCompleteButtonText: {
    color: 'white',
  },
});
