import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Dimensions,
  Animated,
  StatusBar,
  Alert,
  ActivityIndicator,
  Switch,
  Image,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../context/authContext';

const { width, height } = Dimensions.get('window');
const API_URL = 'http://192.168.1.44:2000/api';

export default function ProfileScreen({ navigation }) {
  const { user, logout, checkAuthState } = useAuth();
  
  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    location: '',
    qualification: '',
    profilePicture: null,
  });
  const [selectedExams, setSelectedExams] = useState([]);
  const [subscriptionInfo, setSubscriptionInfo] = useState({
    plan: 'Free',
    expiryDate: null,
    features: [],
  });
  const [settings, setSettings] = useState({
    notifications: true,
    darkMode: false,
    language: 'English',
    studyReminderTime: '09:00',
    wellnessReminders: true,
  });
  const [isEditMode, setIsEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fetchProfileData();
    startAnimations();
  }, []);

  const startAnimations = () => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  };

  const fetchProfileData = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('accessToken');
      
      if (!token) {
        Alert.alert('Error', 'Please login again');
        navigation.navigate('Login');
        return;
      }

      // Fetch user profile
      const profileResponse = await axios.get(`${API_URL}/user/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (profileResponse.data.success) {
        const data = profileResponse.data.data;
        setProfileData({
          firstName: data.firstName || data.first_name || '',
          lastName: data.lastName || data.last_name || '',
          email: data.email || '',
          phone: data.phone || '',
          dateOfBirth: data.dateOfBirth || data.date_of_birth || '',
          location: data.location || data.state || '',
          qualification: data.qualification || '',
          profilePicture: data.profilePicture || data.profile_picture || null,
        });
      }

      // Fetch selected exams
      try {
        const examsResponse = await axios.get(`${API_URL}/user/selected-exams`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (examsResponse.data.success) {
          setSelectedExams(examsResponse.data.data || []);
        }
      } catch (error) {
        console.log('Error fetching exams:', error);
      }

      // Fetch subscription info
      try {
        const subResponse = await axios.get(`${API_URL}/subscription/current-plan`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (subResponse.data.success) {
          setSubscriptionInfo(subResponse.data.data || {
            plan: 'Free',
            expiryDate: null,
            features: [],
          });
        }
      } catch (error) {
        console.log('Subscription info not available');
      }

      // Load settings from storage
      const savedSettings = await AsyncStorage.getItem('userSettings');
      if (savedSettings) {
        setSettings(JSON.parse(savedSettings));
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      if (error.response?.status === 401) {
        Alert.alert('Unauthorized', 'Please login again');
        navigation.navigate('Login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const token = await AsyncStorage.getItem('accessToken');
      
      const response = await axios.put(
        `${API_URL}/user/profile`,
        {
          firstName: profileData.firstName,
          lastName: profileData.lastName,
          phone: profileData.phone,
          dateOfBirth: profileData.dateOfBirth,
          location: profileData.location,
          qualification: profileData.qualification,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.data.success) {
        Alert.alert('Success', 'Profile updated successfully');
        setIsEditMode(false);
        await checkAuthState(); // Refresh user data
      } else {
        Alert.alert('Error', response.data.message || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Error saving profile:', error);
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleProfilePictureUpload = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need permission to access your photos');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const token = await AsyncStorage.getItem('accessToken');
        const formData = new FormData();
        formData.append('profilePicture', {
          uri: result.assets[0].uri,
          type: 'image/jpeg',
          name: 'profile.jpg',
        });

        const response = await axios.post(
          `${API_URL}/user/profile-picture-upload`,
          formData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'multipart/form-data',
            },
          }
        );

        if (response.data.success) {
          setProfileData({
            ...profileData,
            profilePicture: response.data.data.profilePicture,
          });
          Alert.alert('Success', 'Profile picture updated');
          await checkAuthState();
        }
      }
    } catch (error) {
      console.error('Error uploading picture:', error);
      Alert.alert('Error', 'Failed to upload profile picture');
    }
  };

  const handleLogout = async () => {
    Alert.alert('Confirm Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            const token = await AsyncStorage.getItem('accessToken');
            if (token) {
              await axios.post(
                `${API_URL}/auth/logout`,
                {},
                { headers: { Authorization: `Bearer ${token}` } }
              );
            }
            logout();
          } catch (error) {
            console.log('Logout error:', error);
            logout(); // Logout locally even if API fails
          }
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('accessToken');
              await axios.post(
                `${API_URL}/settings/delete-account-request`,
                {},
                { headers: { Authorization: `Bearer ${token}` } }
              );
              Alert.alert('Account Deletion', 'Your account deletion request has been submitted.');
            } catch (error) {
              console.error('Error deleting account:', error);
              Alert.alert('Error', 'Failed to delete account. Please contact support.');
            }
          },
        },
      ]
    );
  };

  const handleSettingChange = async (key, value) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    await AsyncStorage.setItem('userSettings', JSON.stringify(newSettings));
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#00A99D" />
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const memberSinceDate = user?.createdAt || user?.created_at || 'N/A';
  const fullName = `${profileData.firstName} ${profileData.lastName}`.trim() || 'User';

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      <Animated.View
        style={[
          styles.header,
          {
            opacity: fadeAnim,
          },
        ]}
      >
        <Text style={styles.headerTitle}>Profile</Text>
        {!isEditMode ? (
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => setIsEditMode(true)}
          >
            <MaterialIcons name="edit" size={20} color="#00A99D" />
            <Text style={styles.editButtonText}>Edit</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.editActions}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => {
                setIsEditMode(false);
                fetchProfileData(); // Reset to original data
              }}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSaveProfile}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text style={styles.saveButtonText}>Save</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </Animated.View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <TouchableOpacity
            style={styles.profilePictureContainer}
            onPress={isEditMode ? handleProfilePictureUpload : undefined}
            disabled={!isEditMode}
          >
            {profileData.profilePicture ? (
              <Image
                source={{ uri: profileData.profilePicture }}
                style={styles.profilePicture}
              />
            ) : (
              <View style={styles.profilePicturePlaceholder}>
                <MaterialIcons name="person" size={48} color="#9CA3AF" />
              </View>
            )}
            {isEditMode && (
              <View style={styles.editPictureBadge}>
                <MaterialIcons name="camera-alt" size={16} color="white" />
              </View>
            )}
          </TouchableOpacity>
          <Text style={styles.profileName}>{fullName}</Text>
          <Text style={styles.profileEmail}>{profileData.email}</Text>
          <Text style={styles.memberSince}>
            Member since {new Date(memberSinceDate).toLocaleDateString('en-US', {
              month: 'short',
              year: 'numeric',
            })}
          </Text>
        </View>

        {/* Account Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Information</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.label}>First Name</Text>
            {isEditMode ? (
              <TextInput
                style={styles.input}
                value={profileData.firstName}
                onChangeText={(text) =>
                  setProfileData({ ...profileData, firstName: text })
                }
                placeholder="Enter first name"
              />
            ) : (
              <Text style={styles.readOnlyText}>
                {profileData.firstName || 'Not set'}
              </Text>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Last Name</Text>
            {isEditMode ? (
              <TextInput
                style={styles.input}
                value={profileData.lastName}
                onChangeText={(text) =>
                  setProfileData({ ...profileData, lastName: text })
                }
                placeholder="Enter last name"
              />
            ) : (
              <Text style={styles.readOnlyText}>
                {profileData.lastName || 'Not set'}
              </Text>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.readOnlyText}>{profileData.email}</Text>
            <Text style={styles.hintText}>Email cannot be changed</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Phone Number</Text>
            {isEditMode ? (
              <TextInput
                style={styles.input}
                value={profileData.phone}
                onChangeText={(text) =>
                  setProfileData({ ...profileData, phone: text })
                }
                placeholder="Enter phone number"
                keyboardType="phone-pad"
              />
            ) : (
              <Text style={styles.readOnlyText}>
                {profileData.phone || 'Not set'}
              </Text>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Date of Birth</Text>
            {isEditMode ? (
              <TextInput
                style={styles.input}
                value={profileData.dateOfBirth}
                onChangeText={(text) =>
                  setProfileData({ ...profileData, dateOfBirth: text })
                }
                placeholder="DD/MM/YYYY"
              />
            ) : (
              <Text style={styles.readOnlyText}>
                {profileData.dateOfBirth || 'Not set'}
              </Text>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Location / State</Text>
            {isEditMode ? (
              <TextInput
                style={styles.input}
                value={profileData.location}
                onChangeText={(text) =>
                  setProfileData({ ...profileData, location: text })
                }
                placeholder="Enter location or state"
              />
            ) : (
              <Text style={styles.readOnlyText}>
                {profileData.location || 'Not set'}
              </Text>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Qualification</Text>
            {isEditMode ? (
              <TextInput
                style={styles.input}
                value={profileData.qualification}
                onChangeText={(text) =>
                  setProfileData({ ...profileData, qualification: text })
                }
                placeholder="Enter qualification"
              />
            ) : (
              <Text style={styles.readOnlyText}>
                {profileData.qualification || 'Not set'}
              </Text>
            )}
          </View>
        </View>

        {/* Exam Selection Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Currently Preparing For</Text>
            <TouchableOpacity
              onPress={() => {
                // Navigate to exam selection
                Alert.alert('Change Exams', 'This will redirect to exam selection');
              }}
            >
              <Text style={styles.editLink}>Edit</Text>
            </TouchableOpacity>
          </View>
          {selectedExams.length > 0 ? (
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
          ) : (
            <Text style={styles.emptyText}>No exams selected</Text>
          )}
        </View>

        {/* Subscription Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Subscription</Text>
          <View style={styles.subscriptionCard}>
            <View style={styles.subscriptionHeader}>
              <Text style={styles.subscriptionPlan}>{subscriptionInfo.plan}</Text>
              {subscriptionInfo.expiryDate && (
                <Text style={styles.subscriptionExpiry}>
                  Expires: {new Date(subscriptionInfo.expiryDate).toLocaleDateString()}
                </Text>
              )}
            </View>
            <TouchableOpacity
              style={styles.upgradeButton}
              onPress={() => {
                Alert.alert('Upgrade', 'Subscription plans coming soon!');
              }}
            >
              <Text style={styles.upgradeButtonText}>Upgrade Plan</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Settings Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Notifications</Text>
              <Text style={styles.settingDescription}>
                Receive push notifications
              </Text>
            </View>
            <Switch
              value={settings.notifications}
              onValueChange={(value) => handleSettingChange('notifications', value)}
              trackColor={{ false: '#E5E7EB', true: '#00A99D' }}
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Dark Mode</Text>
              <Text style={styles.settingDescription}>
                Use dark theme
              </Text>
            </View>
            <Switch
              value={settings.darkMode}
              onValueChange={(value) => handleSettingChange('darkMode', value)}
              trackColor={{ false: '#E5E7EB', true: '#00A99D' }}
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Wellness Reminders</Text>
              <Text style={styles.settingDescription}>
                Daily wellness check-ins
              </Text>
            </View>
            <Switch
              value={settings.wellnessReminders}
              onValueChange={(value) => handleSettingChange('wellnessReminders', value)}
              trackColor={{ false: '#E5E7EB', true: '#00A99D' }}
            />
          </View>
        </View>

        {/* Support & Legal */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support & Legal</Text>
          
          <TouchableOpacity style={styles.linkRow}>
            <MaterialIcons name="help-outline" size={20} color="#6B7280" />
            <Text style={styles.linkText}>Help & Support</Text>
            <MaterialIcons name="chevron-right" size={20} color="#9CA3AF" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.linkRow}>
            <MaterialIcons name="info-outline" size={20} color="#6B7280" />
            <Text style={styles.linkText}>About Us</Text>
            <MaterialIcons name="chevron-right" size={20} color="#9CA3AF" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.linkRow}>
            <MaterialIcons name="description" size={20} color="#6B7280" />
            <Text style={styles.linkText}>Terms & Conditions</Text>
            <MaterialIcons name="chevron-right" size={20} color="#9CA3AF" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.linkRow}>
            <MaterialIcons name="privacy-tip" size={20} color="#6B7280" />
            <Text style={styles.linkText}>Privacy Policy</Text>
            <MaterialIcons name="chevron-right" size={20} color="#9CA3AF" />
          </TouchableOpacity>
        </View>

        {/* Logout & Delete Account */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <MaterialIcons name="logout" size={20} color="#FF3B30" />
            <Text style={styles.logoutButtonText}>Logout</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.deleteButton}
            onPress={handleDeleteAccount}
          >
            <MaterialIcons name="delete-outline" size={20} color="#FF3B30" />
            <Text style={styles.deleteButtonText}>Delete Account</Text>
          </TouchableOpacity>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#00A99D',
  },
  editActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#6B7280',
  },
  saveButton: {
    backgroundColor: '#00A99D',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 32,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  profilePictureContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  profilePicture: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F3F4F6',
  },
  profilePicturePlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editPictureBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#00A99D',
    borderRadius: 16,
    padding: 6,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  profileName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  memberSince: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  section: {
    paddingHorizontal: 24,
    paddingVertical: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
  },
  readOnlyText: {
    fontSize: 16,
    color: '#111827',
    paddingVertical: 4,
  },
  hintText: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
  editLink: {
    fontSize: 14,
    fontWeight: '600',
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
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  subscriptionCard: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  subscriptionHeader: {
    marginBottom: 12,
  },
  subscriptionPlan: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  subscriptionExpiry: {
    fontSize: 14,
    color: '#6B7280',
  },
  upgradeButton: {
    backgroundColor: '#FFB800',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  upgradeButtonText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#111827',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  settingInfo: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    gap: 12,
  },
  linkText: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    paddingVertical: 14,
    gap: 8,
    marginBottom: 12,
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF3B30',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FEE2E2',
    paddingVertical: 14,
    gap: 8,
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF3B30',
  },
});

