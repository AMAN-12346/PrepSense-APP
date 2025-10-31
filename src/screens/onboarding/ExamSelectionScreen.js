import React, { useState, useRef, useCallback, useEffect } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';

const { width, height } = Dimensions.get('window');
const API_URL = 'http://192.168.1.94:2000/api';

export default function ExamSelectionScreen({ navigation }) {
  const [currentLevel, setCurrentLevel] = useState(0);
  const [exams, setExams] = useState([]);
  const [allIdToName, setAllIdToName] = useState({});
  const [navigationStack, setNavigationStack] = useState([]);
  const [selectedExams, setSelectedExams] = useState([]);
  const [isButtonEnabled, setIsButtonEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
console.log("exams iamsun" , exams)
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const cardAnims = useRef([]).current;

  // Initialize on screen focus
  useFocusEffect(
    useCallback(() => {
      console.log('Screen focused: Initializing exam selection');
      initializeScreen();
      return () => {
        // Cleanup animations on unmount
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

  React.useEffect(() => {
    if (exams.length > 0) {
      cardAnims.length = 0;
      exams.forEach(() => cardAnims.push(new Animated.Value(0)));
      startAnimations();
    }
  }, [exams]);

  React.useEffect(() => {
    setIsButtonEnabled(selectedExams.length > 0);
  }, [selectedExams]);

  const fetchExams = async (level, parentId = null) => {
    console.log("fetch exam runnnig");
    setLoading(true);
    console.log(`Fetching exams - Level: ${level}, ParentId: ${parentId}`);
    
    try {
      let url = `${API_URL}/exams/hierarchy?level=${level}`;
      if (parentId) url += `&parentId=${parentId}`;
      
      const response = await axios.get(url);

      if (response.data.success && response.data.data.length > 0) {
        const fetchedExams = response.data.data;
        console.log(`Fetched ${fetchedExams.length} exams at level ${level}`);

        // Build ID-to-name mapping for chips
        let tempMapping = { ...allIdToName };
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
        console.log('No exams found');
        setExams([]);
        Alert.alert('No Exams', 'No exams available at this.');
      }
    } catch (error) {
      console.error('Error fetching exams:', error);
      setExams([]);
      Alert.alert('Error', 'Failed to load exams. Please try again.');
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

  const getColorForExam = (examName) => {
    if (!examName) return '#137fec';
    const lower = examName.toLowerCase();
    if (lower.includes('police')) return '#DC2626';
    if (lower.includes('bank')) return '#3B82F6';
    if (lower.includes('ssc')) return '#8B5CF6';
    if (lower.includes('railway')) return '#EF4444';
    if (lower.includes('army')) return '#059669';
    if (lower.includes('defence')) return '#10B981';
    if (lower.includes('teaching')) return '#F59E0B';
    return '#137fec';
  };

  const getBgColorForExam = (examName) => {
    const color = getColorForExam(examName);
    const opacity = '20';
    return color + opacity;
  };

  const startAnimations = () => {
    fadeAnim.setValue(0);
    slideAnim.setValue(30);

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
    ]).start();

    cardAnims.forEach((anim, index) => {
      anim.setValue(0);
      setTimeout(() => {
        Animated.timing(anim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }).start();
      }, 200 + index * 100);
    });
  };

  const handleExamSelect = async (exam) => {
    console.log(`Selected exam: ${exam.title} (Level: ${exam.level})`);

    // Level 2 - Final exam selection (multi-select)
    if (exam.level === 2) {
      setSelectedExams((prev) => {
        if (prev.includes(exam.id)) {
          return prev.filter((id) => id !== exam.id);
        } else {
          return [...prev, exam.id];
        }
      });
    } 
    // Level 0 or 1 - Navigate to next level
    else {
      const newStack = [
        ...navigationStack,
        {
          level: currentLevel,
          parentId: navigationStack.length > 0 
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
  };

  const handleBack = async () => {
    if (navigationStack.length === 0) {
      // Already at root level
      return;
    }

    console.log('Going back...');
    const newStack = [...navigationStack];
    newStack.pop();
    
    setNavigationStack(newStack);
    
    const newLevel = newStack.length;
    const parentId = newStack.length > 0 
      ? newStack[newStack.length - 1].examId 
      : null;
    
    setCurrentLevel(newLevel);
    await fetchExams(newLevel, parentId);
  };

  const handleContinue = async () => {
    if (selectedExams.length === 0) {
      Alert.alert('Selection Required', 'Please select at least one exam to continue.');
      return;
    }

    setSubmitting(true);

    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        Alert.alert('Error', 'Authentication token not found. Please login again.');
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
        await AsyncStorage.setItem('selectedExams', JSON.stringify(selectedExams));
        Alert.alert('Success', 'Exams selected successfully', [
          {
            text: 'Continue',
            onPress: () => navigation?.navigate('AIAssessment', { selectedExams }),
          },
        ]);
      } else {
        Alert.alert('Error', response.data.message || 'Failed to save exam selection');
      }
    } catch (error) {
      console.error('Error:', error);
      if (error.response?.status === 401) {
        Alert.alert('Unauthorized', 'Please login again');
        navigation?.navigate('Login');
      } else {
        Alert.alert('Error', error.response?.data?.message || 'Failed to save exam selection');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const removeExam = (removedId) => {
    setSelectedExams((prev) => prev.filter((id) => id !== removedId));
  };

  const getExamNameById = (id) => allIdToName[id] || id;
useEffect(()=>{
console.log("exams updated")
},[exams]);
  // const ExamCard = ({ exam, index, isSelected }) => {
  //   <Animated.View
  //     style={[
  //       {
  //         opacity: cardAnims[index] || 0,
  //         transform: [
  //           {
  //             translateY: (cardAnims[index] || new Animated.Value(0)).interpolate({
  //               inputRange: [0, 1],
  //               outputRange: [20, 0],
  //             }),
  //           },
  //         ],
  //       },
  //     ]}
  //   >
  //     <TouchableOpacity
  //       style={[styles.examCard, isSelected && styles.selectedExamCard]}
  //       onPress={() => handleExamSelect(exam)}
  //       activeOpacity={0.8}
  //       disabled={submitting || loading}
  //     >
  //       <View style={styles.cardContent}>
  //         <View style={styles.examInfo}>
  //           <View style={[styles.iconContainer, { backgroundColor: exam.bgColor }]}>
  //             <MaterialIcons name={exam.icon} size={24} color={exam.iconColor} />
  //           </View>
  //           <View style={styles.textContent}>
  //             <Text style={styles.examTitle}>{exam.title}</Text>
  //             <Text style={styles.examDescription}>{exam.description}</Text>
  //           </View>
  //         </View>
  //         <View style={[styles.checkbox, isSelected && styles.selectedCheckbox]}>
  //           {isSelected && <MaterialIcons name="check" size={16} color="white" />}
  //           {exam.level < 2 && !isSelected && (
  //             <MaterialIcons name="arrow-forward" size={16} color="#137fec" />
  //           )}
  //         </View>
  //       </View>
  //     </TouchableOpacity>
  //   </Animated.View>
  // };


// const ExamCard = ({ exam, index, isSelected }) => {
//   console.log('ExamCard rendering:', { 
//     title: exam.title, 
//     index, 
//     isSelected,
//     level: exam.level 
//   });
  
//   return (
//     <View> {/* Changed from Animated.View */}
//       <TouchableOpacity
//         style={[styles.examCard, isSelected && styles.selectedExamCard]}
//         onPress={() => {
//           console.log('ExamCard pressed:', exam.title, 'Level:', exam.level);
//           handleExamSelect(exam);
//         }}
//         activeOpacity={0.8}
//         disabled={submitting || loading}
//       >
//         <View style={styles.cardContent}>
//           <View style={styles.examInfo}>
//             <View style={[styles.iconContainer, { backgroundColor: exam.bgColor }]}>
//               <MaterialIcons name={exam.icon} size={24} color={exam.iconColor} />
//             </View>
//             <View style={styles.textContent}>
//               <Text style={styles.examTitle}>{exam.title}</Text>
//               <Text style={styles.examDescription}>{exam.description}</Text>
//             </View>
//           </View>
//           <View style={[styles.checkbox, isSelected && styles.selectedCheckbox]}>
//             {isSelected && <MaterialIcons name="check" size={16} color="white" />}
//             {exam.level < 2 && !isSelected && (
//               <MaterialIcons name="arrow-forward" size={16} color="#137fec" />
//             )}
//           </View>
//         </View>
//       </TouchableOpacity>
//     </View>
//   );
// };
  
const ExamCard = ({ exam, index, isSelected }) => {
  console.log('ExamCard rendering:', { 
    title: exam.title, 
    index, 
    isSelected,
    level: exam.level 
  });
  
  // Get animation value or create a new one with value 1 as fallback
  const getAnimValue = () => {
    if (cardAnims[index]) {
      return cardAnims[index];
    }
    // If animation not ready, create a temporary one that's already visible
    return new Animated.Value(1);
  };
  
  const animValue = getAnimValue();
  
  return (
    <Animated.View
      style={[
        {
          opacity: animValue,
          transform: [
            {
              translateY: animValue.interpolate({
                inputRange: [0, 1],
                outputRange: [20, 0],
              }),
            },
          ],
        },
      ]}
    >
      <TouchableOpacity
        style={[styles.examCard, isSelected && styles.selectedExamCard]}
        onPress={() => {
          console.log('ExamCard pressed:', exam.title, 'Level:', exam.level);
          handleExamSelect(exam);
        }}
        activeOpacity={0.8}
        disabled={submitting || loading}
      >
        <View style={styles.cardContent}>
          <View style={styles.examInfo}>
            <View style={[styles.iconContainer, { backgroundColor: exam.bgColor }]}>
              <MaterialIcons name={exam.icon} size={24} color={exam.iconColor} />
            </View>
            <View style={styles.textContent}>
              <Text style={styles.examTitle}>{exam.title}</Text>
              <Text style={styles.examDescription}>{exam.description}</Text>
            </View>
          </View>
          <View style={[styles.checkbox, isSelected && styles.selectedCheckbox]}>
            {isSelected && <MaterialIcons name="check" size={16} color="white" />}
            {exam.level < 2 && !isSelected && (
              <MaterialIcons name="arrow-forward" size={16} color="#137fec" />
            )}
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const getTitle = () => {
    if (currentLevel === 0) return 'Choose Your Exam Category';
    if (currentLevel === 1) return 'Select Exam Type';
    return 'Select Specific Exams';
  };

  const getSubtitle = () => {
    if (currentLevel === 0) return 'Select an exam category to get started';
    if (currentLevel === 1) return 'Choose the type of exam you want to prepare for';
    return 'Select one or more specific exams (you can select multiple)';
  };

  if (loading && exams.length === 0) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#137fec" />
        <Text style={{ marginTop: 12, color: '#6B7280' }}>Loading exams...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f6f7f8" />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>     
          {/* Selected Exams Chips */}
          {selectedExams.length > 0 && (
            <View style={styles.chipsContainer}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {selectedExams.map((examId) => (
                  <View key={examId} style={styles.chip}>
                    <Text style={styles.chipText} numberOfLines={1}>
                      {getExamNameById(examId)}
                    </Text>
                    <TouchableOpacity onPress={() => removeExam(examId)}>
                      <MaterialIcons name="close" size={16} color="#137fec" />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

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
                <TouchableOpacity onPress={handleBack} disabled={submitting || loading}>
                  <MaterialIcons name="arrow-back" size={24} color="#137fec" />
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
            {/* <Text>
              suraj
            </Text>
           <FlatList
           data={exams}
           keyExtractor={(item)=>item.id.toString()}
           renderItem={({item})=><Text>{item.title}</Text>}
           extraData={exams}
           ></FlatList> */}


           {exams.length === 0 ? (
    <View style={styles.emptyState}>
      <MaterialIcons name="inbox" size={64} color="#D1D5DB" />
      <Text style={styles.emptyStateText}>No exams available</Text>
    </View>
  ) : (
    <FlatList
      data={exams}
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item, index }) => (
        <ExamCard
          exam={item}
          index={index}
          isSelected={selectedExams.includes(item.id)}
        />
      )}
      extraData={selectedExams}
      contentContainerStyle={{ gap: 12 }}
      scrollEnabled={false}
    />
  )}
          </ScrollView>

          {/* Continue Button */}
          {selectedExams.length > 0 && (
            <View style={styles.buttonSection}>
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
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <>
                    <Text style={styles.continueButtonText}>
                      Continue with {selectedExams.length} exam{selectedExams.length > 1 ? 's' : ''}
                    </Text>
                    <MaterialIcons name="arrow-forward" size={20} color="white" />
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f6f7f8',
  },
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  breadcrumbContainer: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  breadcrumbText: {
    color: '#137fec',
    fontSize: 14,
    fontWeight: '500',
    marginHorizontal: 4,
  },
  chipsContainer: {
    paddingHorizontal: 24,
    paddingVertical: 12,

  },
  chipsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
  },
  chip: {
    backgroundColor: '#e5f0fa',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: 200,
  },
  chipText: {
    color: '#137fec',
    marginRight: 6,
    fontWeight: '600',
    fontSize: 13,
  },
  headerSection: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 16,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    letterSpacing: -0.5,
    flex: 1,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 0,
    lineHeight: 18,
    textAlign: 'center',

  },
  examList: {
    flex: 1,
    paddingHorizontal: 24,
  },
  examListContent: {
    gap: 12,
    paddingBottom: 20,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 16,
  },
  examCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  selectedExamCard: {
    borderColor: '#137fec',
    backgroundColor: 'rgba(19, 127, 236, 0.05)',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  examInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContent: {
    flex: 1,
  },
  examTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  examDescription: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedCheckbox: {
    backgroundColor: '#137fec',
    borderColor: '#137fec',
  },
  buttonSection: {
    backgroundColor: '#f6f7f8',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  continueButton: {
    backgroundColor: '#137fec',
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    shadowColor: '#137fec',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  disabledButton: {
    backgroundColor: '#D1D5DB',
    shadowOpacity: 0,
  },
  continueButtonText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: 'white',
  },
});