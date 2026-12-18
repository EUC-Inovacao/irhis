import React, { useState } from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createStackNavigator, StackNavigationProp } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { View, ActivityIndicator, StyleSheet, Text, TouchableOpacity, Modal, Pressable } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { StackHeaderProps } from '@react-navigation/stack';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@theme/ThemeContext';
import { useAuth } from '@context/AuthContext';

import LoginScreen from '@screens/LoginScreen';
import PatientHomeScreen from '@screens/PatientHomeScreen';
import DoctorHomeScreen from '@screens/DoctorHomeScreen';
import PatientDetailScreen from '@screens/PatientDetailScreen';
import SessionDetailScreen from '@screens/SessionDetailScreen';
import ExerciseDetailScreen from '@screens/ExerciseDetailScreen';
import ExerciseHistoryScreen from '@screens/ExerciseHistoryScreen';
import ExerciseHistoryDetailScreen from '@screens/ExerciseHistoryDetailScreen';
import ProfileScreen from '@screens/ProfileScreen';
import MovellaScreen from '@screens/MovellaScreen';
import CreatePatientScreen from '@screens/CreatePatientScreen';
import ManageInvitesScreen from '@screens/ManageInvitesScreen';
import PatientListScreen from '@screens/PatientListScreen';
import CreateAccountScreen from '@screens/CreateAccountScreen';
import BleConnectionScreen from '@screens/BleConnectionScreen';
import SensorsScreen from '@screens/SensorsScreen';
import RegisterKitScreen from '@screens/RegisterKitScreen';
import GuidedConnectScreen from '@screens/GuidedConnectScreen';
import GuidedExerciseScreen from '@screens/GuidedExerciseScreen';
import ChangePasswordScreen from '../screens/ChangePasswordScreen';
import TwoFactorSetupScreen from '../screens/TwoFactorSetupScreen';
import PrivacyNoticeScreen from '../screens/PrivacyNoticeScreen';
import HelpCenterScreen from '../screens/HelpCenterScreen';
import AboutScreen from '../screens/AboutScreen';
import RecordingsScreen from '../screens/RecordingsScreen';
import type { RootStackParamList } from '../types';

import TokenEntryScreen from '../screens/onboarding/TokenEntryScreen';
import TokenInvalidScreen from '../screens/onboarding/TokenInvalidScreen';
import PrivacyTermsScreen from '../screens/onboarding/PrivacyTermsScreen';
import LegalBasisScreen from '../screens/onboarding/LegalBasisScreen';
import CreatePasswordOnboardingScreen from '../screens/onboarding/CreatePasswordOnboardingScreen';
import OnboardingTwoFactorScreen from '../screens/onboarding/OnboardingTwoFactorScreen';
import OnboardingTwoFactorVerifyScreen from '../screens/onboarding/OnboardingTwoFactorVerifyScreen';
import CreatePasswordDoctorScreen from '../screens/onboarding/CreatePasswordDoctorScreen';
import RegistrationCompleteScreen from '../screens/onboarding/RegistrationCompleteScreen';

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

/**
 * Patients have no bottom tab bar: History and Sensors open from this menu,
 * next to the notification bell. Doctors keep their tabs.
 */
const PatientMenu: React.FC<{ navigation: StackHeaderProps['navigation'] }> = ({ navigation }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { top } = useSafeAreaInsets();
  const [open, setOpen] = useState(false);

  const go = (route: 'PatientHistory' | 'SensorSetup') => {
    setOpen(false);
    navigation.navigate(route as never);
  };

  return (
    <>
      <TouchableOpacity
        style={styles.menuButton}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={t('navigation.menu')}
      >
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={24} color={colors.text} />
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.menuBackdrop} onPress={() => setOpen(false)}>
          <View
            style={[
              styles.menuCard,
              { top: top + 52, backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <TouchableOpacity style={styles.menuItem} onPress={() => go('PatientHistory')}>
              <Ionicons name="calendar-outline" size={24} color={colors.text} />
              <Text style={[styles.menuItemText, { color: colors.text }]}>{t('navigation.history')}</Text>
            </TouchableOpacity>
            <View style={[styles.menuDivider, { backgroundColor: colors.border }]} />
            <TouchableOpacity style={styles.menuItem} onPress={() => go('SensorSetup')}>
              <Ionicons name="bluetooth-outline" size={24} color={colors.text} />
              <Text style={[styles.menuItemText, { color: colors.text }]}>{t('navigation.sensors')}</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </>
  );
};

const CustomHeader: React.FC<StackHeaderProps> = ({ navigation, route, options }) => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const title = options.headerTitle?.toString() || route.name;
  const isPatient = user?.role?.toLowerCase() === 'patient';

  return (
    // Top (status bar) and sides only: the bottom inset showed as a white strip under the bar
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.headerSafeArea, { backgroundColor: colors.card }]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {navigation.canGoBack() && (
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="chevron-back" size={24} color={colors.text} />
            </TouchableOpacity>
          )}
          <Text style={[styles.headerTitle, { color: colors.text }]}>{title}</Text>
        </View>
        <View style={styles.headerRight}>
          {isPatient && <PatientMenu navigation={navigation} />}
          <TouchableOpacity style={styles.notificationButton}>
            <Ionicons name="notifications-outline" size={24} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.avatarButton}
            onPress={() => navigation.navigate('Profile')}
          >
            {/* MUDANÇA: Usar primary + '15' para fundo claro, e primary para o texto */}
          <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primary + '15' }]}>
            <Text style={[styles.avatarText, { color: colors.primary }]}>
              {user?.name?.charAt(0) || 'U'}
            </Text>
          </View>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const DoctorTabNavigator = () => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.darkGray,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopWidth: 0,
          elevation: 0,
          height: 60 + bottom,
          paddingBottom: 8 + bottom,
        },
      }}
    >
      <Tab.Screen
        name="Patients"
        component={DoctorHomeScreen}
        options={{
          tabBarLabel: t('navigation.patients'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="people-outline" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Sensors"
        component={SensorsScreen}
        options={{
          tabBarLabel: t('navigation.sensors'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="bluetooth-outline" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Live Session"
        component={MovellaScreen}
        options={{
          tabBarLabel: t('navigation.liveSession'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="recording-outline" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const AppNavigator = () => {
  const { colors, isDark } = useTheme(); 
  const { user, loading } = useAuth();
  const { t } = useTranslation();

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const navigationTheme = isDark ? {
      ...DarkTheme,
      colors: {
        ...DarkTheme.colors,
        background: colors.background,
        card: colors.card,
        text: colors.text,
        border: colors.border,
      },
  } : {
      ...DefaultTheme,
      colors: {
        ...DefaultTheme.colors,
        background: colors.background,
        card: colors.card,
        text: colors.text,
        border: colors.border,
      },
  };

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        initialRouteName={user ? 'Home' : 'Login'}
        screenOptions={{
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
          header: (props) => <CustomHeader {...props} />, 
        }}
      >
        {user ? (
          <>
            <Stack.Screen
              name="Home"
              component={user.role?.toLowerCase() === 'doctor' ? DoctorTabNavigator : PatientHomeScreen}
              options={{ 
                headerTitle: user.role?.toLowerCase() === 'doctor' ? t('navigation.clinicalDashboard') : t('navigation.myDashboard')
              }}
            />
            <Stack.Screen
              name="PatientDetail"
              component={PatientDetailScreen}
              options={{
                headerTitle: t('navigation.patientDetails'),
                headerBackTitle: t('common.back'),
              }}
            />
            <Stack.Screen
              name="SessionDetail"
              component={SessionDetailScreen}
              options={{
                headerTitle: t('navigation.sessionDetails'),
                headerBackTitle: t('common.back'),
              }}
            />
            <Stack.Screen
              name="ExerciseDetail"
              component={ExerciseDetailScreen}
              options={{
                headerTitle: t('navigation.exercise'),
                headerBackTitle: t('common.back'),
              }}
            />
            <Stack.Screen
              name="ExerciseHistoryDetail"
              component={ExerciseHistoryDetailScreen}
              options={{
                headerTitle: t('navigation.sessionDetail'),
                headerBackTitle: t('common.back'),
              }}
            />
            <Stack.Screen
              name="CreatePatient"
              component={CreatePatientScreen}
              options={{
                headerTitle: t('navigation.addNewPatient'),
                headerBackTitle: t('common.back'),
              }}
            />
            <Stack.Screen
              name="ManageInvites"
              component={ManageInvitesScreen}
              options={{
                headerTitle: t('navigation.manageInvites'),
                headerBackTitle: t('common.back'),
              }}
            />
            <Stack.Screen
              name="PatientList"
              component={PatientListScreen}
              options={{
                headerTitle: t('navigation.patientList'),
                headerBackTitle: t('common.back'),
              }}
            />
            <Stack.Screen
              name="Profile"
              component={ProfileScreen}
              options={{
                headerTitle: t('navigation.profile'),
                headerBackTitle: t('common.back'),
              }}
            />
            <Stack.Screen
              name="BleConnection"
              component={BleConnectionScreen}
              options={{
                headerTitle: t('navigation.recordExercise'),
                headerBackTitle: t('common.back'),
              }}
            />
            <Stack.Screen
              name="GuidedConnect"
              component={GuidedConnectScreen}
              options={{
                headerTitle: t('guided.connectTitle'),
                headerBackTitle: t('common.back'),
              }}
            />
            <Stack.Screen
              name="GuidedExercise"
              component={GuidedExerciseScreen}
              options={{
                headerTitle: t('guided.exerciseTitle'),
                headerBackTitle: t('common.back'),
              }}
            />
            <Stack.Screen
              name="RegisterKit"
              component={RegisterKitScreen}
              options={{
                headerTitle: t('sensors.registerKit'),
                headerBackTitle: t('common.back'),
              }}
            />
            <Stack.Screen
              name="SensorSetup"
              component={SensorsScreen}
              options={{
                headerTitle: t('navigation.sensors'),
                headerBackTitle: t('common.back'),
              }}
            />
            <Stack.Screen
              name="PatientHistory"
              component={ExerciseHistoryScreen}
              options={{ headerTitle: t('navigation.history'), headerBackTitle: t('common.back') }}
            />
            {/* Novas Rotas da Task IRHIS-25 */}
            <Stack.Screen 
              name="ChangePassword" 
              component={ChangePasswordScreen} 
              options={{ headerShown: false }} 
            />
            <Stack.Screen 
              name="TwoFactorSetup" 
              component={TwoFactorSetupScreen} 
              options={{ headerShown: false }} 
            />
            <Stack.Screen 
              name="PrivacyNotice" 
              component={PrivacyNoticeScreen} 
              options={{ headerShown: false }} 
            />
            <Stack.Screen 
              name="HelpCenter" 
              component={HelpCenterScreen} 
              options={{ headerShown: false }} 
            />
            <Stack.Screen 
              name="About" 
              component={AboutScreen} 
              options={{ headerShown: false }} 
            />
            <Stack.Screen
              name="Recordings"
              component={RecordingsScreen}
              options={{
                headerTitle: t('recordings.title'),
                headerBackTitle: t('common.back'),
              }}
            />
          </>
        ) : (
          <>
            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{ headerShown: false }}
            />
            {/* Hidden: public sign-up screen. Not linked from the UI; the backend
                /signup endpoint is off unless PUBLIC_SIGNUP_ENABLED=true. */}
            <Stack.Screen
              name="InvitePatient"
              component={CreateAccountScreen}
              options={{ headerShown: false }}
            />
            {/* NOVAS ROTAS ONBOARDING */}
            <Stack.Screen
              name="TokenEntry"
              component={TokenEntryScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="TokenInvalid"
              component={TokenInvalidScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="OnboardingPrivacy"
              component={PrivacyTermsScreen}
              options={{ headerShown: false }}
              />
            <Stack.Screen
              name="OnboardingLegal"
              component={LegalBasisScreen}
              options={{ headerShown: false }}
              />
            <Stack.Screen
              name="OnboardingPassword"
              component={CreatePasswordOnboardingScreen}
              options={{ headerShown: false }}
              />
            <Stack.Screen
              name="OnboardingTwoFactor"
              component={OnboardingTwoFactorScreen}
              options={{ headerShown: false }}
              />
            <Stack.Screen
              name="OnboardingTwoFactorVerify"
              component={OnboardingTwoFactorVerifyScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="CreatePasswordDoctor"
              component={CreatePasswordDoctorScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="RegistrationComplete"
              component={RegistrationCompleteScreen}
              options={{ headerShown: false }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerSafeArea: {
    width: '100%',
    zIndex: 1,
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backButton: {
    padding: 8,
    marginRight: 8,
    marginLeft: -8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  menuButton: {
    padding: 8,
  },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.15)',
  },
  menuCard: {
    position: 'absolute',
    right: 16,
    minWidth: 220,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 6,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  menuItemText: {
    fontSize: 18,
    fontWeight: '600',
  },
  menuDivider: {
    height: 1,
    marginHorizontal: 12,
  },
  notificationButton: {
    padding: 8,
  },
  notificationBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  avatarButton: {
    padding: 8,
  },
  avatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default AppNavigator; 
