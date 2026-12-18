import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../types';
import { useTranslation } from 'react-i18next';
import LanguageSelectorModal from '../components/LanguageSelectorModal';
import { changeAppLanguage } from '../i18n/service';
import { AppLanguageCode, getLanguageOption } from '../i18n/languages';

type ProfileScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Profile'>;
type ProfileScreenRouteProp = RouteProp<RootStackParamList, 'Profile'>;
type MenuItemProps = {
    icon?: React.ComponentProps<typeof Ionicons>['name'];
    label: string;
    onPress?: () => void;
    onLongPress?: () => void;
    isDestructive?: boolean;
    showChevron?: boolean;
    valueElement?: React.ReactNode;
};

const ProfileScreen = () => {
    const { colors, isDark, toggleTheme } = useTheme(); 
    const { t, i18n } = useTranslation();
    const { user, logout } = useAuth();
    const navigation = useNavigation<ProfileScreenNavigationProp>();
    const route = useRoute<ProfileScreenRouteProp>();

    const [isTwoFactorEnabled, setIsTwoFactorEnabled] = useState(false);
    const [isDarkModeLocal, setIsDarkModeLocal] = useState(false);
    const [isLanguageModalVisible, setIsLanguageModalVisible] = useState(false);

    const selectedLanguage = getLanguageOption(i18n.resolvedLanguage || i18n.language);

    // CORREÇÃO: Verifica se voltámos do ecrã de setup com sucesso
    useEffect(() => {
        if (route.params?.twoFactorEnabled) {
            setIsTwoFactorEnabled(true);
            // Limpa o parâmetro para não disparar novamente
            navigation.setParams({ twoFactorEnabled: undefined });
        }
    }, [route.params]);

    const handleSignOut = () => {
        Alert.alert(
            t("profile.signOut"),
            t("profile.signOutConfirm"),
            [
                { text: t("common.cancel"), style: "cancel" },
                { 
                    text: t("profile.signOut"), 
                    style: "destructive", 
                    onPress: () => logout ? logout() : console.log("Logout function missing") 
                }
            ]
        );
    };

    const handleToggleTheme = () => {
        if (toggleTheme) {
            toggleTheme();
        } else {
            setIsDarkModeLocal(!isDarkModeLocal);
        }
    };

    const handle2FA = (value: boolean) => {
        if (value) {
            // Apenas navega. O toggle visual só muda se o setup for concluído.
            navigation.navigate('TwoFactorSetup'); 
        } else {
            Alert.alert(
                t("profile.disable2fa"), 
                t("profile.disable2faConfirm"),
                [
                    { text: t("common.cancel"), style: "cancel" },
                    { text: t("profile.disable"), style: "destructive", onPress: () => setIsTwoFactorEnabled(false) }
                ]
            );
        }
    };

    const handleLanguageChange = async (language: AppLanguageCode) => {
        await changeAppLanguage(language);
        setIsLanguageModalVisible(false);
    };

    const MenuItem = ({ icon, label, onPress, onLongPress, isDestructive = false, showChevron = true, valueElement }: MenuItemProps) => (
        <TouchableOpacity 
            style={[styles.menuItem, { borderBottomColor: colors.border }]} 
            onPress={onPress} 
            onLongPress={onLongPress}
            delayLongPress={3000}
            disabled={!onPress}
        >
            <View style={styles.menuItemLeft}>
                {icon && (
                    <Ionicons 
                        name={icon} 
                        size={22} 
                        color={isDestructive ? colors.error : colors.text} 
                        style={{ marginRight: 12 }} 
                    />
                )}
                <Text style={[
                    styles.menuItemLabel, 
                    { color: isDestructive ? colors.error : colors.text }
                ]}>
                    {label}
                </Text>
            </View>
            <View style={styles.menuItemRight}>
                {valueElement}
                {showChevron && <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />}
            </View>
        </TouchableOpacity>
    );

    return (
        <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
            
            {/* 1. CARTÃO DE PERFIL */}
            <View style={[styles.profileCard, { backgroundColor: colors.card, shadowColor: '#000' }]}>
                <View style={[styles.avatarContainer, { backgroundColor: colors.primary + '20' }]}>
                    <Text style={[styles.avatarText, { color: colors.primary }]}>
                        {user?.name?.charAt(0) || 'U'}
                    </Text>
                </View>
                <View style={styles.profileInfo}>
                    <Text style={[styles.userName, { color: colors.text }]}>{user?.name || t('profile.userName')}</Text>
                    <Text style={[styles.userRole, { color: colors.textSecondary }]}>
                        {user?.role?.toLowerCase() === 'doctor' ? t('profile.healthcareProvider') : t('common.patient')}
                    </Text>
                    <View style={styles.institutionRow}>
                         <Text style={[styles.institutionText, { color: colors.textSecondary }]}>
                            {t('profile.joinedInfo')}
                        </Text>
                    </View>
                </View>
            </View>

            {/* 2. SECÇÃO: ACCOUNT */}
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{t('profile.account')}</Text>
            <View style={[styles.sectionContainer, { backgroundColor: colors.card }]}>
                <MenuItem 
                    label={t("profile.changePassword")} 
                    icon="lock-closed-outline" 
                    onPress={() => navigation.navigate('ChangePassword')} 
                />
                {/* <MenuItem 
                    label="Two-Factor Authentication" 
                    icon="shield-checkmark-outline" 
                    showChevron={false} 
                    valueElement={
                        <Switch 
                            value={isTwoFactorEnabled} 
                            onValueChange={handle2FA} 
                            trackColor={{ false: colors.border, true: colors.primary }} 
                        />
                    } 
                /> */}
            </View>

            {/* 3. SECÇÃO: PRIVACY & COMPLIANCE */}
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{t('profile.privacyCompliance')}</Text>
            <View style={[styles.sectionContainer, { backgroundColor: colors.card }]}>
                <MenuItem 
                    label={t("profile.privacyNotice")} 
                    icon="document-text-outline" 
                    onPress={() => navigation.navigate('PrivacyNotice')} 
                />
                {/* <MenuItem 
                    label="Help Center" 
                    icon="help-buoy-outline" 
                    onPress={() => navigation.navigate('HelpCenter')} 
                /> */}
                <MenuItem 
                    label={t("profile.about")} 
                    icon="information-circle-outline" 
                    valueElement={<Text style={{ color: colors.textSecondary, marginRight: 8 }}>v1.0.0</Text>} 
                    onPress={() => navigation.navigate('About')} 
                    // Hidden: hold for 3 s to open the raw recordings export (for the team, not patients)
                    onLongPress={() => navigation.navigate('Recordings')}
                />
            </View>

            {/* 4. SECÇÃO: DARK MODE */}
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{t('profile.preferences')}</Text>
            <View style={[styles.sectionContainer, { backgroundColor: colors.card, marginTop: 8 }]}>
                <MenuItem 
                    label={t("profile.language")} 
                    icon="language-outline" 
                    onPress={() => setIsLanguageModalVisible(true)}
                    valueElement={
                        <Text style={{ color: colors.textSecondary, marginRight: 8 }}>
                            {`${selectedLanguage.flag} ${selectedLanguage.label}`}
                        </Text>
                    }
                />
                <MenuItem 
                    label={t("profile.darkMode")} 
                    icon="moon-outline" 
                    showChevron={false} 
                    valueElement={
                        <Switch 
                            value={toggleTheme ? isDark : isDarkModeLocal} 
                            onValueChange={handleToggleTheme} 
                            trackColor={{ false: colors.border, true: colors.primary }} 
                        />
                    } 
                />
            </View>

            {/* 5. LOGOUT */}
            <TouchableOpacity 
                style={[styles.logoutButton, { borderColor: colors.error }]} 
                onPress={handleSignOut}
            >
                <Text style={[styles.logoutText, { color: colors.error }]}>{t('profile.signOut')}</Text>
            </TouchableOpacity>

            <LanguageSelectorModal
                visible={isLanguageModalVisible}
                selectedLanguage={selectedLanguage.code}
                title={t('profile.selectLanguage')}
                onClose={() => setIsLanguageModalVisible(false)}
                onSelectLanguage={handleLanguageChange}
            />

            <View style={{ height: 40 }} /> 
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
    },
    profileCard: {
        flexDirection: 'row',
        padding: 16,
        borderRadius: 16,
        marginBottom: 16,
        alignItems: 'center',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
    },
    avatarContainer: {
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    avatarText: {
        fontSize: 24,
        fontWeight: 'bold',
    },
    profileInfo: {
        flex: 1,
    },
    userName: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    userRole: {
        fontSize: 14,
        marginBottom: 4,
    },
    institutionRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    institutionText: {
        fontSize: 12,
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 8,
        marginLeft: 4,
        textTransform: 'uppercase',
        opacity: 0.7,
    },
    sectionContainer: {
        borderRadius: 12,
        marginBottom: 24,
        overflow: 'hidden',
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        borderBottomWidth: 0.5,
    },
    menuItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    menuItemLabel: {
        fontSize: 16,
    },
    menuItemRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    logoutButton: {
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center',
        marginTop: 8,
    },
    logoutText: {
        fontSize: 16,
        fontWeight: '600',
    },
});

export default ProfileScreen;
