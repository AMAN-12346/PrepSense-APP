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
  Modal,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');
const API_URL = 'https://prepsense-backend.onrender.com/api';

export default function PracticeQuestionScreen({ navigation, route }) {
  const { sessionId, examId, subjectId, questionId } = route.params || {};
  
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [answers, setAnswers] = useState({});
  const [flaggedQuestions, setFlaggedQuestions] = useState(new Set());
  const [timeRemaining, setTimeRemaining] = useState(null); // in seconds
  const [examInfo, setExamInfo] = useState({ name: '', subject: '' });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showJumpModal, setShowJumpModal] = useState(false);

  const timerRef = useRef(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    fetchQuestions();
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (currentQuestion) {
      setSelectedAnswer(answers[currentQuestion.id] || null);
      startAnimations();
    }
  }, [currentQuestion]);

  useEffect(() => {
    if (timeRemaining !== null && timeRemaining > 0) {
      timerRef.current = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            handleTimeUp();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [timeRemaining]);

  const startAnimations = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('accessToken');
      
      if (!token) {
        Alert.alert('Error', 'Please login again');
        navigation.navigate('Login');
        return;
      }

      const response = await axios.get(
        `${API_URL}/practice/questions?sessionId=${sessionId}&examId=${examId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.data.success) {
        const fetchedQuestions = response.data.data.questions || [];
        setQuestions(fetchedQuestions);
        setExamInfo(response.data.data.examInfo || {});
        setTimeRemaining(response.data.data.timeLimit || null);
        
        if (fetchedQuestions.length > 0) {
          setCurrentQuestion(fetchedQuestions[0]);
          setCurrentQuestionIndex(0);
        }
      } else {
        Alert.alert('Error', 'Failed to load questions');
      }
    } catch (error) {
      console.error('Error fetching questions:', error);
      Alert.alert('Error', 'Failed to load questions. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAnswerSelect = (optionIndex) => {
    if (!currentQuestion) return;
    
    const answer = String.fromCharCode(65 + optionIndex); // A, B, C, D
    setSelectedAnswer(answer);
    setAnswers({
      ...answers,
      [currentQuestion.id]: answer,
    });
    
    // Auto-save answer
    autoSaveAnswer(currentQuestion.id, answer);
  };

  const autoSaveAnswer = async (questionId, answer) => {
    try {
      const token = await AsyncStorage.getItem('accessToken');
      await axios.post(
        `${API_URL}/practice/answer/submit`,
        {
          sessionId,
          questionId,
          answer,
          isAutoSave: true,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
    } catch (error) {
      console.log('Auto-save error:', error);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      const newIndex = currentQuestionIndex - 1;
      setCurrentQuestionIndex(newIndex);
      setCurrentQuestion(questions[newIndex]);
      fadeAnim.setValue(0);
      slideAnim.setValue(30);
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      const newIndex = currentQuestionIndex + 1;
      setCurrentQuestionIndex(newIndex);
      setCurrentQuestion(questions[newIndex]);
      fadeAnim.setValue(0);
      slideAnim.setValue(30);
    }
  };

  const handleJumpToQuestion = (index) => {
    setCurrentQuestionIndex(index);
    setCurrentQuestion(questions[index]);
    setShowJumpModal(false);
    fadeAnim.setValue(0);
    slideAnim.setValue(30);
  };

  const handleFlagQuestion = () => {
    if (!currentQuestion) return;
    
    const newFlagged = new Set(flaggedQuestions);
    if (flaggedQuestions.has(currentQuestion.id)) {
      newFlagged.delete(currentQuestion.id);
    } else {
      newFlagged.add(currentQuestion.id);
    }
    setFlaggedQuestions(newFlagged);
    
    // Save flag status
    saveFlagStatus(currentQuestion.id, !flaggedQuestions.has(currentQuestion.id));
  };

  const saveFlagStatus = async (questionId, isFlagged) => {
    try {
      const token = await AsyncStorage.getItem('accessToken');
      await axios.post(
        `${API_URL}/practice/question/mark-review`,
        {
          sessionId,
          questionId,
          isFlagged,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
    } catch (error) {
      console.log('Flag save error:', error);
    }
  };

  const handleSkip = () => {
    if (currentQuestion) {
      setSelectedAnswer(null);
      setAnswers({
        ...answers,
        [currentQuestion.id]: null,
      });
      autoSaveAnswer(currentQuestion.id, null);
    }
    handleNext();
  };

  const handleSubmitAnswer = () => {
    if (!selectedAnswer) {
      Alert.alert('No Answer Selected', 'Please select an answer before submitting.');
      return;
    }

    setSubmitting(true);
    // Navigate to answer review screen
    navigation.navigate('AnswerReview', {
      sessionId,
      questionId: currentQuestion.id,
      selectedAnswer,
      correctAnswer: currentQuestion.correctAnswer,
    });
    setSubmitting(false);
  };

  const handleTimeUp = () => {
    Alert.alert(
      'Time Up!',
      'Your time for this question has expired. Moving to next question...',
      [
        {
          text: 'OK',
          onPress: () => {
            if (currentQuestionIndex < questions.length - 1) {
              handleNext();
            } else {
              // End session
              navigation.navigate('PracticeSessionSummary', { sessionId });
            }
          },
        },
      ]
    );
  };

  const formatTime = (seconds) => {
    if (seconds === null) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty?.toLowerCase()) {
      case 'easy':
        return '#10B981';
      case 'medium':
        return '#F59E0B';
      case 'hard':
        return '#EF4444';
      default:
        return '#6B7280';
    }
  };

  const getDifficultyBg = (difficulty) => {
    switch (difficulty?.toLowerCase()) {
      case 'easy':
        return '#D1FAE5';
      case 'medium':
        return '#FEF3C7';
      case 'hard':
        return '#FEE2E2';
      default:
        return '#F3F4F6';
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#00A99D" />
          <Text style={styles.loadingText}>Loading questions...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!currentQuestion) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <MaterialIcons name="quiz" size={64} color="#D1D5DB" />
          <Text style={styles.emptyText}>No questions available</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isFlagged = flaggedQuestions.has(currentQuestion.id);
  const isAnswered = answers[currentQuestion.id] !== null && answers[currentQuestion.id] !== undefined;
  const showTimeWarning = timeRemaining !== null && timeRemaining <= 30;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <MaterialIcons name="arrow-back" size={24} color="#111827" />
          </TouchableOpacity>
          <View style={styles.examInfo}>
            <Text style={styles.examName} numberOfLines={1}>
              {examInfo.name || 'Practice'}
            </Text>
            {examInfo.subject && (
              <Text style={styles.subjectName} numberOfLines={1}>
                {examInfo.subject}
              </Text>
            )}
          </View>
        </View>
        
        <View style={styles.topBarRight}>
          <View style={[styles.timerContainer, showTimeWarning && styles.timerWarning]}>
            <MaterialIcons
              name="timer"
              size={18}
              color={showTimeWarning ? '#EF4444' : '#6B7280'}
            />
            <Text
              style={[
                styles.timerText,
                showTimeWarning && styles.timerTextWarning,
              ]}
            >
              {formatTime(timeRemaining)}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.flagButton, isFlagged && styles.flagButtonActive]}
            onPress={handleFlagQuestion}
          >
            <MaterialIcons
              name={isFlagged ? 'bookmark' : 'bookmark-border'}
              size={20}
              color={isFlagged ? '#FFFFFF' : '#6B7280'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Question Number Indicator */}
      <View style={styles.questionNumberBar}>
        <Text style={styles.questionNumberText}>
          Question {currentQuestionIndex + 1} of {questions.length}
        </Text>
        <TouchableOpacity
          style={styles.jumpButton}
          onPress={() => setShowJumpModal(true)}
        >
          <MaterialIcons name="list" size={18} color="#00A99D" />
          <Text style={styles.jumpButtonText}>Jump</Text>
        </TouchableOpacity>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressBarContainer}>
        <View
          style={[
            styles.progressBar,
            {
              width: `${((currentQuestionIndex + 1) / questions.length) * 100}%`,
            },
          ]}
        />
      </View>

      {/* Question Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.questionContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Difficulty Badge */}
          {currentQuestion.difficulty && (
            <View
              style={[
                styles.difficultyBadge,
                {
                  backgroundColor: getDifficultyBg(currentQuestion.difficulty),
                },
              ]}
            >
              <Text
                style={[
                  styles.difficultyText,
                  { color: getDifficultyColor(currentQuestion.difficulty) },
                ]}
              >
                {currentQuestion.difficulty}
              </Text>
            </View>
          )}

          {/* Question Text */}
          <Text style={styles.questionText}>{currentQuestion.questionText || currentQuestion.question}</Text>

          {/* Question Image if available */}
          {currentQuestion.image && (
            <View style={styles.questionImageContainer}>
              <Text style={styles.imagePlaceholder}>[Image: {currentQuestion.image}]</Text>
            </View>
          )}

          {/* Answer Options */}
          <View style={styles.optionsContainer}>
            {currentQuestion.options?.map((option, index) => {
              const optionLetter = String.fromCharCode(65 + index); // A, B, C, D
              const isSelected = selectedAnswer === optionLetter;
              
              return (
                <TouchableOpacity
                  key={index}
                  style={[styles.optionButton, isSelected && styles.optionButtonSelected]}
                  onPress={() => handleAnswerSelect(index)}
                  activeOpacity={0.7}
                >
                  <View style={styles.optionLeft}>
                    <View
                      style={[
                        styles.optionRadio,
                        isSelected && styles.optionRadioSelected,
                      ]}
                    >
                      {isSelected && (
                        <View style={styles.optionRadioInner} />
                      )}
                    </View>
                    <Text style={styles.optionLetter}>{optionLetter}</Text>
                    <Text style={styles.optionText}>
                      {option.label || option.text || option}
                    </Text>
                  </View>
                  {isSelected && (
                    <MaterialIcons name="check-circle" size={20} color="#00A99D" />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>
      </ScrollView>

      {/* Navigation Buttons */}
      <View style={styles.navigationBar}>
        <TouchableOpacity
          style={[
            styles.navButton,
            styles.navButtonSecondary,
            currentQuestionIndex === 0 && styles.navButtonDisabled,
          ]}
          onPress={handlePrevious}
          disabled={currentQuestionIndex === 0}
        >
          <MaterialIcons name="arrow-back" size={20} color={currentQuestionIndex === 0 ? '#9CA3AF' : '#6B7280'} />
          <Text
            style={[
              styles.navButtonText,
              styles.navButtonTextSecondary,
              currentQuestionIndex === 0 && styles.navButtonTextDisabled,
            ]}
          >
            Previous
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navButton, styles.navButtonSecondary]}
          onPress={handleSkip}
        >
          <MaterialIcons name="skip-next" size={20} color="#6B7280" />
          <Text style={[styles.navButtonText, styles.navButtonTextSecondary]}>
            Skip
          </Text>
        </TouchableOpacity>

        {currentQuestionIndex === questions.length - 1 ? (
          <TouchableOpacity
            style={[
              styles.navButton,
              styles.navButtonPrimary,
              !selectedAnswer && styles.navButtonDisabled,
            ]}
            onPress={handleSubmitAnswer}
            disabled={!selectedAnswer || submitting}
          >
            {submitting ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <>
                <Text style={styles.navButtonTextPrimary}>Submit</Text>
                <MaterialIcons name="check" size={20} color="#FFFFFF" />
              </>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.navButton, styles.navButtonPrimary]}
            onPress={handleNext}
          >
            <Text style={styles.navButtonTextPrimary}>Next</Text>
            <MaterialIcons name="arrow-forward" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        )}
      </View>

      {/* Jump to Question Modal */}
      <Modal
        visible={showJumpModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowJumpModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Jump to Question</Text>
              <TouchableOpacity onPress={() => setShowJumpModal(false)}>
                <MaterialIcons name="close" size={24} color="#111827" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScrollView}>
              <View style={styles.questionGrid}>
                {questions.map((q, index) => {
                  const isAnswered = answers[q.id] !== null && answers[q.id] !== undefined;
                  const isFlagged = flaggedQuestions.has(q.id);
                  const isCurrent = index === currentQuestionIndex;
                  
                  return (
                    <TouchableOpacity
                      key={q.id}
                      style={[
                        styles.questionGridItem,
                        isCurrent && styles.questionGridItemCurrent,
                        isAnswered && styles.questionGridItemAnswered,
                        isFlagged && styles.questionGridItemFlagged,
                      ]}
                      onPress={() => handleJumpToQuestion(index)}
                    >
                      <Text
                        style={[
                          styles.questionGridItemText,
                          isCurrent && styles.questionGridItemTextCurrent,
                        ]}
                      >
                        {index + 1}
                      </Text>
                      {isFlagged && (
                        <MaterialIcons
                          name="bookmark"
                          size={12}
                          color="#00A99D"
                          style={styles.questionGridFlag}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
            <View style={styles.modalLegend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendColor, styles.legendColorUnanswered]} />
                <Text style={styles.legendText}>Not Answered</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendColor, styles.legendColorAnswered]} />
                <Text style={styles.legendText}>Answered</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendColor, styles.legendColorCurrent]} />
                <Text style={styles.legendText}>Current</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendColor, styles.legendColorFlagged]} />
                <Text style={styles.legendText}>Flagged</Text>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // Container Styles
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  emptyText: {
    fontSize: 16,
    color: '#9CA3AF',
  },

  // Top Bar Styles
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    backgroundColor: '#FFFFFF',
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  backButton: {
    padding: 4,
  },
  examInfo: {
    flex: 1,
  },
  examName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
  },
  subjectName: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  timerWarning: {
    backgroundColor: '#FEE2E2',
    borderColor: '#EF4444',
  },
  timerText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  timerTextWarning: {
    color: '#EF4444',
    fontWeight: 'bold',
  },
  flagButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  flagButtonActive: {
    backgroundColor: '#00A99D',
    borderColor: '#00A99D',
  },

  // Question Number Bar
  questionNumberBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  questionNumberText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  jumpButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  jumpButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#00A99D',
  },

  // Progress Bar
  progressBarContainer: {
    height: 4,
    backgroundColor: '#E5E7EB',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#00A99D',
  },

  // Scroll View
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },

  // Question Container
  questionContainer: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  difficultyBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginBottom: 16,
  },
  difficultyText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  questionText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 28,
    marginBottom: 24,
  },
  questionImageContainer: {
    width: '100%',
    minHeight: 200,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
  },
  imagePlaceholder: {
    fontSize: 14,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },

  // Options Container
  optionsContainer: {
    gap: 12,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    padding: 16,
    minHeight: 60,
  },
  optionButtonSelected: {
    backgroundColor: '#F0FDF4',
    borderColor: '#00A99D',
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  optionRadio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  optionRadioSelected: {
    borderColor: '#00A99D',
    backgroundColor: '#FFFFFF',
  },
  optionRadioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#00A99D',
  },
  optionLetter: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#6B7280',
    width: 24,
    textAlign: 'center',
  },
  optionText: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
    lineHeight: 24,
  },

  // Navigation Bar
  navigationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    gap: 6,
    minWidth: 100,
  },
  navButtonSecondary: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  navButtonPrimary: {
    backgroundColor: '#00A99D',
    flex: 1,
  },
  navButtonDisabled: {
    opacity: 0.5,
    backgroundColor: '#F3F4F6',
  },
  navButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  navButtonTextSecondary: {
    color: '#6B7280',
  },
  navButtonTextPrimary: {
    color: '#FFFFFF',
  },
  navButtonTextDisabled: {
    color: '#9CA3AF',
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  modalScrollView: {
    maxHeight: height * 0.5,
  },
  questionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
  },
  questionGridItem: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  questionGridItemCurrent: {
    backgroundColor: '#00A99D',
    borderColor: '#00A99D',
  },
  questionGridItemAnswered: {
    backgroundColor: '#D1FAE5',
    borderColor: '#10B981',
  },
  questionGridItemFlagged: {
    borderColor: '#00A99D',
    borderWidth: 2,
  },
  questionGridItemText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  questionGridItemTextCurrent: {
    color: '#FFFFFF',
  },
  questionGridFlag: {
    position: 'absolute',
    top: 2,
    right: 2,
  },
  modalLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 4,
  },
  legendColorUnanswered: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  legendColorAnswered: {
    backgroundColor: '#D1FAE5',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  legendColorCurrent: {
    backgroundColor: '#00A99D',
  },
  legendColorFlagged: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#00A99D',
  },
  legendText: {
    fontSize: 12,
    color: '#6B7280',
  },
});

