import React, {
  useState,
  useRef,
  useCallback,
  useEffect,
  useMemo,
} from 'react';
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
  Platform,
  Image,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import ExamSelection from '../../assets/images/examscreen.png';
import Toast from 'react-native-toast-message';

const { width, height } = Dimensions.get('window');
const API_URL = 'http://192.168.1.60:2000/api';

export default function ExamSelectionScreen({ navigation }) {
  const [currentLevel, setCurrentLevel] = useState(0);
  const [exams, setExams] = useState([]);
  const [allIdToName, setAllIdToName] = useState({});
  const [navigationStack, setNavigationStack] = useState([]);
  const [selectedExams, setSelectedExams] = useState([]);
  const [isButtonEnabled, setIsButtonEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useFocusEffect(
    useCallback(() => {
      initializeScreen();
      return () => {
        fadeAnim.setValue(0);
        slideAnim.setValue(30);
      };
    }, [])
  );

  const initializeScreen = async () => {
    setCurrentLevel(0);
    setNavigationStack([]);
    setSelectedExams([]);
    setAllIdToName({});
    await fetchExams(0, null);
  };

  const cardAnimsMap = useRef(new Map());

  useEffect(() => {
    if (exams.length > 0) {
      exams.forEach((exam) => {
        const animKey = `${exam.id}-${currentLevel}`;
        if (!cardAnimsMap.current.has(animKey)) {
          cardAnimsMap.current.set(animKey, new Animated.Value(1));
        }
      });
      startAnimations();
    }
  }, [exams, currentLevel]);

  useEffect(() => {
    setIsButtonEnabled(selectedExams.length > 0);
  }, [selectedExams]);

  const fetchExams = async (level, parentId = null) => {
    setLoading(true);
    try {
      let url = `${API_URL}/exams/hierarchy?level=${level}`;
      if (parentId) url += `&parentId=${parentId}`;

      const response = await axios.get(url);

      if (response.data.success && response.data.data.length > 0) {
        const fetchedExams = response.data.data;
        const tempMapping = { ...allIdToName };
        fetchedExams.forEach((exam) => {
          tempMapping[exam._id] = exam.displayName || exam.name;
        });
        setAllIdToName(tempMapping);

        const formattedExams = fetchedExams.map((exam) => ({
          id: exam._id,
          title: exam.displayName || exam.name,
          description: exam.description || 'Select to continue',
          icon: getIconForExam(exam.name || exam.code),
          iconColor: getColorForExam(exam.name || exam.code),
          bgColor: getBgColorForExam(exam.name || exam.code),
          level: exam.level,
          code: exam.code,
        }));

        setExams(formattedExams);
      } else {
        setExams([]);
      }
    } catch (error) {
      console.error('Error fetching exams:', error);
      setExams([]);
    } finally {
      setLoading(false);
    }
  };

  const getIconForExam = (examName) => {
    if (!examName) return 'school';
    const lower = examName.toLowerCase();
    if (lower.includes('police')) return 'local-police';
    if (lower.includes('bank')) return 'account-balance';
    if (lower.includes('ssc')) return 'work';
    if (lower.includes('railway')) return 'train';
    if (lower.includes('army') || lower.includes('nda')) return 'military-tech';
    if (lower.includes('defence')) return 'shield';
    if (lower.includes('teaching')) return 'school';
    return 'school';
  };

  // when we return 'image', we’ll render the PNG background
  const getColorForExam = (examName) => {
    if (!examName) return '#137fec';
    const lower = examName.toLowerCase();
    if (
      lower.includes('police') ||
      lower.includes('bank') ||
      lower.includes('ssc') ||
      lower.includes('railway') ||
      lower.includes('army') ||
      lower.includes('defence') ||
      lower.includes('teaching')
    ) {
      return 'image';
    }
    return 'image';
  };

  const getBgColorForExam = (examName) => {
    const lower = (examName || '').toLowerCase();
    if (
      lower.includes('police') ||
      lower.includes('bank') ||
      lower.includes('ssc') ||
      lower.includes('railway') ||
      lower.includes('army') ||
      lower.includes('defence') ||
      lower.includes('teaching')
    ) {
      return 'image';
    }
    return 'image';
  };

  const startAnimations = useCallback(() => {
    fadeAnim.setValue(0);
    slideAnim.setValue(30);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
      }),
    ]).start();

    exams.forEach((exam, index) => {
      const animKey = `${exam.id}-${currentLevel}`;
      const anim = cardAnimsMap.current.get(animKey);
      if (anim) {
        anim.setValue(0);
        setTimeout(() => {
          Animated.spring(anim, {
            toValue: 1,
            tension: 50,
            friction: 7,
            useNativeDriver: true,
          }).start();
        }, index * 50);
      }
    });
  }, [exams, currentLevel]);

  const handleExamSelect = useCallback(
    async (exam) => {
      if (exam.level === 2) {
        setSelectedExams((prev) => {
          const isSelected = prev.includes(exam.id);
          return isSelected
            ? prev.filter((id) => id !== exam.id)
            : [...prev, exam.id];
        });
      } else {
        const newStack = [
          ...navigationStack,
          {
            level: currentLevel,
            parentId:
              navigationStack.length > 0
                ? navigationStack[navigationStack.length - 1].examId
                : null,
            examId: exam.id,
            examTitle: exam.title,
          },
        ];

        setNavigationStack(newStack);
        setCurrentLevel(currentLevel + 1);
        await fetchExams(currentLevel + 1, exam.id);
      }
    },
    [navigationStack, currentLevel]
  );

  const handleBack = async () => {
    if (navigationStack.length === 0) return;

    const newStack = [...navigationStack];
    newStack.pop();
    setNavigationStack(newStack);

    const newLevel = newStack.length;
    const parentId =
      newStack.length > 0 ? newStack[newStack.length - 1].examId : null;

    setCurrentLevel(newLevel);
    await fetchExams(newLevel, parentId);
  };

const handleContinue = async () => {
  if (selectedExams.length === 0) {
    Toast.show({
      type: 'fancyToast',
      text1: 'Please select at least one exam',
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
        text1: 'Login required. Please login again.',
        position: 'bottom',
      });
      navigation?.navigate('Login');
      setSubmitting(false);
      return;
    }

    const response = await axios.post(
      `${API_URL}/auth/select-exams`,
      { selectedExams },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (response.data.success) {
      Toast.show({
        type: 'fancyToast',
        text1: 'Selection saved ✅',
        position: 'bottom',
      });

      navigation?.navigate('AIAssessment');
    } else {
      Toast.show({
        type: 'fancyToast',
        text1: response.data.message || 'Failed to save selection',
        position: 'bottom',
      });
    }
  } catch (error) {
    console.error('Error:', error);

    if (error.response?.status === 401) {
      Toast.show({
        type: 'fancyToast',
        text1: 'Session expired. Login again.',
        position: 'bottom',
      });
      navigation?.navigate('Login');
    } else {
      Toast.show({
        type: 'fancyToast',
        text1: error.response?.data?.message || 'Something went wrong',
        position: 'bottom',
      });
    }
  } finally {
    setSubmitting(false);
  }
};


  const removeExam = (removedId) => {
    setSelectedExams((prev) => prev.filter((id) => id !== removedId));
  };

  const getExamNameById = (id) => allIdToName[id] || id;

  const ExamCard = React.memo(
    ({
      exam,
      index,
      isSelected,
      onSelect,
      submitting,
      loading,
      currentLevel,
      cardAnimsMap,
    }) => {
      const animKey = `${exam.id}-${currentLevel}`;

      const animValue = useMemo(() => {
        if (!cardAnimsMap.current.has(animKey)) {
          cardAnimsMap.current.set(animKey, new Animated.Value(1));
        }
        return cardAnimsMap.current.get(animKey);
      }, [animKey, cardAnimsMap]);

      useEffect(() => {
        animValue.setValue(0);
        const timer = setTimeout(() => {
          Animated.spring(animValue, {
            toValue: 1,
            tension: 50,
            friction: 7,
            useNativeDriver: true,
          }).start();
        }, index * 50);

        return () => clearTimeout(timer);
      }, []);

      return (
        <Animated.View style={styles.cardWrapper}>
          <TouchableOpacity
            style={[styles.examCard, isSelected && styles.selectedExamCard]}
            onPress={() => onSelect(exam)}
            activeOpacity={0.8}
            disabled={submitting || loading}
          >
            <View style={styles.cardContent}>
              <View style={styles.examInfo}>
                {exam.bgColor === 'image' ? (
                  <View>
                    <Image
                      source={ExamSelection}
                      style={{ width: 74, height: 88.5, borderRadius: 12 }}
                      resizeMode='cover'
                    />
                    <MaterialIcons
                      style={{ position: 'absolute', top: '30%', left: '20%' }}
                      name={exam.icon}
                      size={42}
                      color='#f9fafb'
                    />
                  </View>
                ) : (
                  <View
                    style={[
                      styles.iconContainer,
                      { backgroundColor: exam.bgColor },
                    ]}
                  >
                    <MaterialIcons
                      name={exam.icon}
                      size={28}
                      color={exam.iconColor}
                    />
                  </View>
                )}

                <View style={styles.textContent}>
                  <Text style={styles.examTitle} numberOfLines={2}>
                    {exam.title}
                  </Text>
                  <Text style={styles.examDescription} numberOfLines={2}>
                    {exam.description}
                  </Text>
                </View>
              </View>

              <View
                style={[styles.checkbox, isSelected && styles.selectedCheckbox]}
              >
                {isSelected ? (
                  <MaterialIcons name='check' size={18} color='white' />
                ) : exam.level < 2 ? (
                  <MaterialIcons
                    name='chevron-right'
                    size={20}
                    color='#16525B80'
                  />
                ) : null}
              </View>
            </View>
          </TouchableOpacity>
        </Animated.View>
      );
    }
  );

  const getTitle = () => {
    if (currentLevel === 0) return 'Choose Your Exam Category';
    if (currentLevel === 1) return 'Select Exam Type';
    return 'Select Specific Exams';
  };

  const getSubtitle = () => {
    if (currentLevel === 0) return 'Select an exam category to get started';
    if (currentLevel === 1)
      return 'Choose the type of exam you want to prepare for';
    return 'Select one or more specific exams (you can select multiple)';
  };

  if (loading && exams.length === 0) {
    return (
      <View
        style={[
          styles.container,
          { justifyContent: 'center', alignItems: 'center' },
        ]}
      >
        <ActivityIndicator size='large' color='#137fec' />
        <Text style={{ marginTop: 12, color: '#6B7280' }}>
          Loading exams...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle='dark-content' backgroundColor='#f6f7f8' />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          {/* Header */}
          <Animated.View
            style={[
              styles.headerSection,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <View style={styles.headerTop}>
              {currentLevel > 0 && (
                <TouchableOpacity
                  onPress={handleBack}
                  disabled={submitting || loading}
                >
                  <MaterialIcons name='arrow-back' size={24} color='#4F7C82' />
                </TouchableOpacity>
              )}
              <Text style={styles.title}>{getTitle()}</Text>
              <View style={{ width: 24 }} />
            </View>
            <Text style={styles.subtitle}>{getSubtitle()}</Text>
          </Animated.View>

          {/* Exams List */}
          <ScrollView
            style={styles.examList}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.examListContent}
          >
            {/* If Level 2 → Show chips, else → Show cards */}
            {currentLevel === 2 ? (
              <View style={styles.chipGrid}>
                {exams.map((exam) => {
                  const isSelected = selectedExams.includes(exam.id);

                  return (
                    <TouchableOpacity
                      key={exam.id}
                      onPress={() => handleExamSelect(exam)}
                      style={[
                        styles.selectChip,
                        isSelected && styles.selectChipActive,
                      ]}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.selectChipText,
                          isSelected && styles.selectChipTextActive,
                        ]}
                      >
                        {exam.title}
                      </Text>

                      {isSelected && (
                        <MaterialIcons
                          name='check-circle'
                          size={18}
                          color='#16525B'
                          style={styles.checkIcon}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              exams.map((item, index) => (
                <ExamCard
                  key={`${item.id}-${currentLevel}`}
                  exam={item}
                  index={index}
                  isSelected={selectedExams.includes(item.id)}
                  onSelect={handleExamSelect}
                  submitting={submitting}
                  loading={loading}
                  currentLevel={currentLevel}
                  cardAnimsMap={cardAnimsMap}
                />
              ))
            )}
          </ScrollView>
        </View>

        {/* Sticky Bottom Sheet (chips + Continue) */}
        <View style={styles.bottomSheet}>
          {selectedExams.length > 0 && (
            <>
              <Text style={styles.sheetLabel}>Selected exams:</Text>
              <View style={styles.sheetChipsWrap}>
                {selectedExams.map((id) => (
                  <View key={id} style={styles.chip}>
                    <Text style={styles.chipText} numberOfLines={1}>
                      {getExamNameById(id)}
                    </Text>
                    <TouchableOpacity onPress={() => removeExam(id)}>
                      <MaterialIcons name='close' size={16} color='#FFFFFF' />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </>
          )}

          <TouchableOpacity
            style={[
              styles.continueButton,
              (!isButtonEnabled || submitting) && styles.disabledButton,
            ]}
            onPress={handleContinue}
            disabled={!isButtonEnabled || submitting}
            activeOpacity={0.9}
          >
            {submitting ? (
              <ActivityIndicator color='white' size='small' />
            ) : (
              <>
                <Text style={styles.continueButtonText}>
                  {isButtonEnabled
                    ? `Continue with ${selectedExams.length} exam${
                        selectedExams.length > 1 ? 's' : ''
                      }`
                    : 'Continue'}
                </Text>
                <MaterialIcons name='arrow-forward' size={20} color='white' />
              </>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  safeArea: { flex: 1 },
  content: { flex: 1 },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingVertical: 10,
  },

  selectChip: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: '#F1F5F4',
    borderWidth: 1,
    borderColor: '#E2E8E8',
  },

  selectChipActive: {
    backgroundColor: '#B7CFCF',
    borderColor: '#16525B',
  },

  selectChipText: {
    color: '#16525B',
    fontSize: 16,
    fontWeight: '500',
  },

  selectChipTextActive: {
    color: '#16525B',
    fontWeight: '600',
  },

  checkIcon: {
    position: 'absolute',
    top: -4,
    right: -4,
  },
  headerSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: Platform.OS === 'android' ? 26 : 18,
    fontWeight: 'bold',
    color: '#4F7C82',
    letterSpacing: -0.3,
    flex: 1,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: Platform.OS === 'android' ? 16 : 15,
    color: '#9A9A9A',
    marginTop: 2,
    lineHeight: 22,
    textAlign: 'center',
    paddingHorizontal: 8,
  },

  examList: { flex: 1, paddingHorizontal: 20 },
  examListContent: { gap: 14, paddingBottom: 190, paddingTop: 8 }, // extra bottom space for sheet

  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyStateText: {
    fontSize: 17,
    color: '#6B7280',
    marginTop: 16,
    fontWeight: '500',
  },

  cardWrapper: { marginBottom: 0 },
  examCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    minHeight: 80,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.09,
        shadowRadius: 8,
      },
      android: { elevation: 3, borderWidth: 0 },
    }),
  },
  selectedExamCard: {
    backgroundColor: '#EFF6FF',
    ...(Platform.OS === 'android'
      ? { borderWidth: 2, borderColor: '#00A99D' }
      : { borderWidth: 2, borderColor: '#00A99D' }),
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingRight: 10,
    paddingVertical: 10,
    paddingLeft: 10,
  },
  examInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 16,
    paddingBottom: 10,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContent: { flex: 1, paddingRight: 8 },
  examTitle: {
    fontSize: Platform.OS === 'android' ? 18 : 17,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
    lineHeight: Platform.OS === 'android' ? 24 : 22,
  },
  examDescription: {
    fontSize: Platform.OS === 'android' ? 15 : 14,
    color: '#6B7280',
    lineHeight: Platform.OS === 'android' ? 20 : 19,
  },
  checkbox: {
    width: 38,
    height: 38,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#16525B80',
    shadowColor: '#16525B80',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedCheckbox: { backgroundColor: '#00A99D', borderColor: '#00A99D' },

  // Bottom sheet
  bottomSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 10,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
      },
      android: { elevation: 10 },
    }),
  },
  sheetLabel: {
    color: '#9A9A9A',
    fontSize: 14,
    marginBottom: 10,
  },
  sheetChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    maxHeight: 120, // allows up to ~3–4 lines
    overflow: 'hidden',
    paddingRight: 10,
    marginBottom: 12,
  },
  chip: {
    backgroundColor: '#4F7C82',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chipText: {
    color: '#FFFFFF',
    marginRight: 8,
    fontWeight: '600',
    fontSize: 15,
  },

  continueButton: {
    backgroundColor: '#16525B',
    height: 56,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#137fec',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
      },
      android: { elevation: 4, borderWidth: 0 },
    }),
  },
  disabledButton: {
    backgroundColor: '#D1D5DB',
    ...Platform.select({
      ios: { shadowOpacity: 0 },
      android: { elevation: 0 },
    }),
  },
  continueButtonText: {
    fontSize: Platform.OS === 'android' ? 17 : 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
});
