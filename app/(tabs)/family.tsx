import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Clipboard, Dimensions, Modal, TextInput, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTheme } from '../../contexts/ThemeContext';
import { supabase } from '../../services/supabaseCilent';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

export default function FamilyScreen() {
  const { user } = useAuth();
  const { backgroundColor } = useTheme();
  const [accessCode, setAccessCode] = useState('------');
  const [familyData, setFamilyData] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [showJoinModal, setShowJoinModal] = useState(false);

  const isDark = backgroundColor === '#1A1A1A';

  const fetchFamilyData = useCallback(async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      const { data: userData } = await supabase
        .from('user_tb')
        .select('family_id')
        .eq('id', user.id)
        .maybeSingle();

      if (userData?.family_id) {
        const { data: famData } = await supabase
          .from('fam_tb')
          .select('*')
          .eq('id', userData.family_id)
          .maybeSingle();

        if (famData) {
          setFamilyData(famData);
          setAccessCode(famData.invite_code || '------');
          
          const { data: memberData } = await supabase
            .from('user_tb')
            .select('*')
            .eq('family_id', userData.family_id);
          
          if (memberData) setMembers(memberData);
        }
      } else {
        setFamilyData(null);
        setMembers([]);
        setAccessCode('------');
      }
    } catch (error) {
      console.error('Error fetching family data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      fetchFamilyData();
    }, [fetchFamilyData])
  );

  const handleCreateFamily = async () => {
    if (!user) return;
    try {
      const newCode = Math.floor(100000 + Math.random() * 900000).toString();
      const { data: newFam, error: createError } = await supabase
        .from('fam_tb')
        .insert([{ name: `${user.user_metadata?.full_name || 'My'}'s Family`, invite_code: newCode, owner_id: user.id }])
        .select()
        .single();

      if (createError) throw createError;

      if (newFam) {
        await supabase.from('user_tb').update({ family_id: newFam.id }).eq('id', user.id);
        fetchFamilyData();
        Alert.alert('Success', 'Family group created!');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create family');
    }
  };

  const handleJoinFamily = async () => {
    if (!joinCode || joinCode.length !== 6) {
      Alert.alert('Error', 'Please enter a 6-digit code');
      return;
    }

    try {
      setIsJoining(true);
      const { data: famData, error: findError } = await supabase
        .from('fam_tb')
        .select('id, name')
        .eq('invite_code', joinCode)
        .maybeSingle();

      if (findError) throw findError;

      if (famData) {
        const { error: joinError } = await supabase
          .from('user_tb')
          .update({ family_id: famData.id })
          .eq('id', user?.id);

        if (joinError) throw joinError;

        setShowJoinModal(false);
        setJoinCode('');
        fetchFamilyData();
        Alert.alert('Welcome!', `You have joined the "${famData.name}" family.`);
      } else {
        Alert.alert('Not Found', 'Invalid code. Please try again.');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to join family');
    } finally {
      setIsJoining(false);
    }
  };

  const handleRefreshCode = async () => {
    if (!user || !familyData) return;
    if (familyData.owner_id !== user.id) {
      Alert.alert('Permission Denied', 'Only the family owner can change the invite code.');
      return;
    }

    try {
      const newCode = Math.floor(100000 + Math.random() * 900000).toString();
      await supabase.from('fam_tb').update({ invite_code: newCode }).eq('id', familyData.id);
      setAccessCode(newCode);
      Alert.alert('Success', 'Invite code updated!');
    } catch (error) {
      Alert.alert('Error', 'Failed to update code');
    }
  };

  const copyToClipboard = () => {
    if (accessCode !== '------') {
      Clipboard.setString(accessCode);
      Alert.alert('Copied', 'Invite code copied to clipboard!');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Modern Header */}
        <View style={styles.header}>
          <View style={styles.userInfo}>
            <Image 
              source={require('../../assets/images/shopping-bag.png')} 
              style={styles.headerIcon} 
              resizeMode="contain" 
            />
            <Text style={[styles.headerTitle, isDark && { color: '#FFF' }]}>SHOPLISTFAM</Text>
          </View>
          <TouchableOpacity style={{ backgroundColor: isDark ? '#333' : '#FFF', padding: 8, borderRadius: 12 }}>
            <Ionicons name="settings-outline" size={22} color={isDark ? '#FFF' : '#1A1A1A'} />
          </TouchableOpacity>
        </View>

        <Text style={[styles.outerPageTitle, isDark && { color: '#FFF' }]}>My Family</Text>
        <Text style={[styles.pageDescription, isDark && { color: '#AAA' }]}>
          จัดการสมาชิกในครอบครัวและรหัสเชิญสำหรับเข้าร่วมกลุ่ม
        </Text>

        {/* Premium Dashboard Card */}
        <LinearGradient
          colors={isDark ? ['#2D5A3D', '#1B3D2A'] : ['#4CAF50', '#2D5A3D']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.mainCard}
        >
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardLabel}>Family Status</Text>
              <Text style={styles.cardTitle}>{familyData ? familyData.name : 'No Family Group'}</Text>
            </View>
            {familyData && familyData.owner_id === user?.id && (
              <TouchableOpacity onPress={handleRefreshCode}>
                <Ionicons name="sync-circle" size={32} color="#FFF" />
              </TouchableOpacity>
            )}
          </View>

          {familyData ? (
            <TouchableOpacity style={styles.codeContainer} onPress={copyToClipboard}>
              <View>
                <Text style={[styles.cardLabel, { color: 'rgba(255,255,255,0.6)', marginBottom: 2 }]}>Invite Code</Text>
                <Text style={styles.codeText}>{accessCode}</Text>
              </View>
              <View style={styles.copyBadge}>
                <Ionicons name="copy" size={14} color="#2D5A3D" />
                <Text style={styles.copyBadgeText}>Copy</Text>
              </View>
            </TouchableOpacity>
          ) : (
            <View style={styles.emptyCardContent}>
              <Text style={styles.emptyCardText}>You haven't joined a family yet.</Text>
              <View style={styles.emptyCardBtns}>
                <TouchableOpacity style={styles.createBtn} onPress={handleCreateFamily}>
                  <Text style={styles.createBtnText}>Create Family</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.joinBtn} onPress={() => setShowJoinModal(true)}>
                  <Text style={styles.joinBtnText}>Join with Code</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </LinearGradient>

        {/* Single Join Family Button (Premium Row) */}
        {familyData && (
          <TouchableOpacity 
            style={[styles.singleJoinBtn, isDark && { backgroundColor: '#2A2A2A', borderColor: '#333' }]}
            onPress={() => setShowJoinModal(true)}
          >
            <LinearGradient
              colors={isDark ? ['#333', '#2A2A2A'] : ['#F5F9F6', '#EEF5EF']}
              style={styles.singleJoinGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={[styles.singleJoinIcon, isDark && { backgroundColor: '#444' }]}>
                <Ionicons name="people-outline" size={24} color={isDark ? '#4CAF50' : '#2D5A3D'} />
              </View>
              <View>
                <Text style={[styles.singleJoinTitle, isDark && { color: '#FFF' }]}>Join Another Family</Text>
                <Text style={[styles.singleJoinSub, isDark && { color: '#AAA' }]}>Switch to a different family group</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#CCC" style={{ marginLeft: 'auto' }} />
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* Members Grid */}
        {familyData && (
          <>
            <Text style={[styles.sectionTitle, isDark && { color: '#FFF' }]}>Family Members ({members.length})</Text>
            <View style={styles.memberGrid}>
              {members.map((member) => (
                <View key={member.id} style={[styles.memberCard, isDark && { backgroundColor: '#2A2A2A' }]}>
                  <View style={[styles.memberAvatarLarge, { backgroundColor: member.id === familyData.owner_id ? '#FFD700' : '#26A69A' }]}>
                    <Text style={styles.memberAvatarInitial}>
                      {member.display_name?.[0]?.toUpperCase() || member.email?.[0]?.toUpperCase() || 'U'}
                    </Text>
                    {member.id === familyData.owner_id && (
                      <View style={styles.ownerBadge}>
                        <Text style={styles.ownerBadgeText}>OWNER</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.memberName, isDark && { color: '#FFF' }]} numberOfLines={1}>
                    {member.display_name || 'Member'}
                  </Text>
                  <Text style={[styles.memberRole, isDark && { color: '#AAA' }]} numberOfLines={1}>
                    {member.email}
                  </Text>
                </View>
              ))}
              
              <TouchableOpacity 
                style={[styles.memberCard, isDark && { backgroundColor: '#2A2A2A', borderStyle: 'dashed', borderWidth: 1, borderColor: '#CCC' }]}
                onPress={copyToClipboard}
              >
                <View style={[styles.memberAvatarLarge, { backgroundColor: '#F5F5F5' }]}>
                  <Ionicons name="add" size={32} color="#CCC" />
                </View>
                <Text style={[styles.memberName, { color: '#999' }]}>Invite Member</Text>
                <Text style={[styles.memberRole, { color: '#BBB' }]}>Copy invite code</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* Recent Activity Placeholder */}
        {familyData && (
          <>
            <Text style={[styles.sectionTitle, isDark && { color: '#FFF' }]}>Recent Activity</Text>
            <View style={[styles.activityCard, isDark && { backgroundColor: '#2A2A2A' }]}>
              <View style={styles.activityItem}>
                <View style={styles.activityIcon}>
                  <Ionicons name="people" size={16} color="#2D5A3D" />
                </View>
                <Text style={[styles.activityText, isDark && { color: '#AAA' }]}>Welcome to your shared SHOPLISTFAM!</Text>
                <Text style={styles.activityTime}>Just now</Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* Join Family Modal */}
      <Modal
        visible={showJoinModal}
        transparent={true}
        animationType="slide"
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, isDark && { backgroundColor: '#2A2A2A' }]}>
            <Text style={[styles.modalTitle, isDark && { color: '#FFF' }]}>Join a Family</Text>
            <Text style={[styles.modalDesc, isDark && { color: '#AAA' }]}>Enter the 6-digit invite code provided by the family owner.</Text>
            
            <TextInput
              style={[styles.joinInput, isDark && { backgroundColor: '#333', color: '#FFF', borderColor: '#444' }]}
              placeholder="000000"
              placeholderTextColor="#666"
              keyboardType="number-pad"
              maxLength={6}
              value={joinCode}
              onChangeText={setJoinCode}
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.modalBtnCancel, isDark && { backgroundColor: '#333' }]}
                onPress={() => setShowJoinModal(false)}
              >
                <Text style={{ fontWeight: '700', color: isDark ? '#FFF' : '#666' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalBtn, styles.modalBtnConfirm]}
                onPress={handleJoinFamily}
                disabled={isJoining}
              >
                {isJoining ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Text style={{ fontWeight: '700', color: '#FFF' }}>Join Now</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    width: 32,
    height: 32,
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  outerPageTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  pageDescription: {
    fontSize: 16,
    color: '#666',
    lineHeight: 20,
    marginBottom: 24,
  },
  mainCard: {
    borderRadius: 24,
    padding: 24,
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  cardLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.8)',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFF',
  },
  codeContainer: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  codeText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFF',
    letterSpacing: 4,
  },
  copyBadge: {
    backgroundColor: '#FFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  copyBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2D5A3D',
    marginLeft: 4,
  },
  emptyCardContent: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  emptyCardText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 20,
  },
  emptyCardBtns: {
    flexDirection: 'row',
    gap: 12,
  },
  createBtn: {
    backgroundColor: '#FFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  createBtnText: {
    color: '#2D5A3D',
    fontWeight: '700',
    fontSize: 14,
  },
  joinBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  joinBtnText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 16,
  },
  memberGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 32,
  },
  memberCard: {
    width: (width - 56) / 2,
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  memberAvatarLarge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  memberAvatarInitial: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: '800',
  },
  memberName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 2,
    width: '100%',
  },
  memberRole: {
    fontSize: 11,
    color: '#666',
    fontWeight: '600',
    width: '100%',
    textAlign: 'center',
  },
  ownerBadge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#FFD700',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#FFF',
  },
  ownerBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#000',
  },
  singleJoinBtn: {
    width: '100%',
    borderRadius: 20,
    marginBottom: 32,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F0F0F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
  },
  singleJoinGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  singleJoinIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  singleJoinTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 2,
  },
  singleJoinSub: {
    fontSize: 12,
    color: '#666',
  },
  activityCard: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  activityIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F0F7F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  activityText: {
    flex: 1,
    fontSize: 13,
    color: '#444',
  },
  activityTime: {
    fontSize: 11,
    color: '#999',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    width: '100%',
    backgroundColor: '#FFF',
    borderRadius: 32,
    padding: 32,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  modalDesc: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  joinInput: {
    width: '100%',
    backgroundColor: '#F5F5F5',
    borderRadius: 16,
    padding: 18,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 8,
    borderWidth: 1,
    borderColor: '#EEE',
    marginBottom: 24,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: 16,
    width: '100%',
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  modalBtnCancel: {
    backgroundColor: '#F5F5F5',
  },
  modalBtnConfirm: {
    backgroundColor: '#2D5A3D',
  }
});
