import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { supabase } from '../../services/supabaseCilent';

const { width } = Dimensions.get('window');

type Transaction = {
  id: string;
  name: string;
  salary: number;
  type?: 'income' | 'expense';
  category: string;
  created_at: string;
};

export default function FinanceScreen() {
  const router = useRouter();
  const { backgroundColor } = useTheme();
  const { user } = useAuth();
  const [activeChip, setActiveChip] = useState('All');
  const [loading, setLoading] = useState(true);
  const chips = ['All', 'Food', 'Bills', 'Shopping', 'Travel', 'Health', 'Salary', 'Bonus', 'Gift', 'Investment'];

  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const fetchTransactions = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);

      // 1. Get user's family_id
      const { data: userData } = await supabase
        .from('user_tb')
        .select('family_id')
        .eq('id', user.id)
        .maybeSingle();

      // 2. Fetch transactions filtered by family_id OR user_id
      let query = supabase
        .from('salary_tb')
        .select('*')
        .order('created_at', { ascending: false });

      if (userData?.family_id) {
        query = query.eq('family_id', userData.family_id);
      } else {
        query = query.eq('user_id', user.id);
      }

      const { data, error } = await query;

      if (error) throw error;

      const mappedData = (data || []).map((t: any) => {
        let type = t.type;
        if (!type) {
          const incomeCategories = ['Salary', 'Bonus', 'Gift', 'Investment'];
          type = incomeCategories.includes(t.category) ? 'income' : 'expense';
        }
        return { ...t, type };
      });

      setTransactions(mappedData);
    } catch (error: any) {
      console.error('Error fetching transactions:', error.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      fetchTransactions();
    }, [fetchTransactions])
  );

  const getIcon = (category: string) => {
    switch (category) {
      case 'Food': return 'restaurant-outline';
      case 'Bills': return 'flash-outline';
      case 'Shopping': return 'cart-outline';
      case 'Travel': return 'airplane-outline';
      case 'Health': return 'medkit-outline';
      case 'Salary': return 'cash-outline';
      case 'Bonus': return 'gift-outline';
      case 'Gift': return 'heart-outline';
      case 'Investment': return 'trending-up-outline';
      default: return 'ellipsis-horizontal-outline';
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    if (date.toDateString() === now.toDateString()) return 'Today';
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };

  const filteredTransactions = transactions.filter(t =>
    activeChip === 'All' || t.category === activeChip
  );

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.salary, 0);
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.salary, 0);
  const balance = totalIncome - totalExpense;

  const isDark = backgroundColor === '#1A1A1A';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.userInfo}>
            <Image 
              source={require('../../assets/images/shopping-bag.png')} 
              style={styles.headerIcon} 
              resizeMode="contain" 
            />
            <Text style={[styles.headerTitle, isDark && { color: '#FFF' }]}>SHOPLISTFAM</Text>
          </View>
          <TouchableOpacity>
            <Ionicons name="notifications-outline" size={24} color={isDark ? '#FFF' : '#666'} />
          </TouchableOpacity>
        </View>

        <Text style={[styles.pageTitle, isDark && { color: '#FFF' }]}>Finance Tracker</Text>
        <Text style={[styles.pageSubtitle, isDark && { color: '#AAA' }]}>ติดตามรายรับรายจ่ายของครอบครัว</Text>

        {/* Balance Card */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <Text style={styles.balanceLabel}>Total Balance</Text>
            <TouchableOpacity style={styles.statsBtn}>
              <Text style={styles.statsBtnText}>This Month</Text>
              <Ionicons name="chevron-down" size={14} color="#FFF" />
            </TouchableOpacity>
          </View>
          <Text style={styles.balanceAmount}>฿{balance.toLocaleString()}</Text>

          <View style={styles.summaryContainer}>
            <View style={styles.summaryItem}>
              <View style={[styles.summaryIcon, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                <Ionicons name="arrow-down-outline" size={18} color="#FFF" />
              </View>
              <View>
                <Text style={styles.summaryLabel}>Income</Text>
                <Text style={styles.summaryValue}>฿{totalIncome.toLocaleString()}</Text>
              </View>
            </View>
            <View style={[styles.divider, { height: '60%' }]} />
            <View style={styles.summaryItem}>
              <View style={[styles.summaryIcon, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                <Ionicons name="arrow-up-outline" size={18} color="#FFF" />
              </View>
              <View>
                <Text style={styles.summaryLabel}>Expenses</Text>
                <Text style={styles.summaryValue}>฿{totalExpense.toLocaleString()}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionContainer}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#E8F5E9' }]}
            onPress={() => router.push('/add-income')}
          >
            <Ionicons name="add-circle" size={24} color="#2E7D32" />
            <Text style={[styles.actionBtnText, { color: '#2E7D32' }]}>Add Income</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#FFEBEE' }]}
            onPress={() => router.push('/add-expense')}
          >
            <Ionicons name="remove-circle" size={24} color="#C62828" />
            <Text style={[styles.actionBtnText, { color: '#C62828' }]}>Add Expense</Text>
          </TouchableOpacity>
        </View>

        {/* Category Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsContainer}>
          {chips.map((chip) => (
            <TouchableOpacity
              key={chip}
              onPress={() => setActiveChip(chip)}
              style={[styles.chip, activeChip === chip && styles.chipActive]}
            >
              <Text style={[styles.chipText, activeChip === chip && styles.chipActiveText]}>{chip}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Transaction List */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, isDark && { color: '#FFF' }]}>Recent Transactions</Text>
          {filteredTransactions.length > 0 && (
            <TouchableOpacity>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={[styles.listContainer, isDark && { backgroundColor: '#2A2A2A' }]}>
          {loading ? (
            <ActivityIndicator size="large" color="#2D5A3D" style={{ marginVertical: 40 }} />
          ) : filteredTransactions.length > 0 ? (
            filteredTransactions.map(item => (
              <View key={item.id} style={[styles.transactionCard, isDark && { borderBottomColor: '#333' }]}>
                <View style={[styles.iconContainer, { backgroundColor: item.type === 'income' ? '#F1F8E9' : '#FFF3F3' }]}>
                  <Ionicons
                    name={getIcon(item.category) as any}
                    size={22}
                    color={item.type === 'income' ? '#2E7D32' : '#C62828'}
                  />
                </View>
                <View style={styles.itemInfo}>
                  <Text style={[styles.itemName, isDark && { color: '#FFF' }]}>{item.name}</Text>
                  <Text style={[styles.itemCategory, isDark && { color: '#AAA' }]}>{item.category} • {formatDate(item.created_at)}</Text>
                </View>
                <Text style={[
                  styles.amountText,
                  { color: item.type === 'income' ? '#2E7D32' : '#C62828' }
                ]}>
                  {item.type === 'income' ? '+' : '-'}฿{item.salary.toLocaleString()}
                </Text>
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <Ionicons name="receipt-outline" size={48} color="#CCC" />
              </View>
              <Text style={styles.emptyText}>No transactions yet</Text>
              <Text style={styles.emptySubtext}>Start tracking your family's finances by adding an income or expense.</Text>
            </View>
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    width: 28,
    height: 28,
    marginRight: 10,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  pageSubtitle: {
    fontSize: 16,
    color: '#666',
    lineHeight: 20,
    marginBottom: 24,
  },
  balanceCard: {
    backgroundColor: '#2D5A3D',
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#2D5A3D',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  balanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  balanceLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '600',
  },
  statsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statsBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  balanceAmount: {
    color: '#FFF',
    fontSize: 36,
    fontWeight: '800',
    marginBottom: 24,
  },
  summaryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 16,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  summaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontWeight: '500',
  },
  summaryValue: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
  divider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  actionContainer: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 32,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    gap: 8,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  chipsContainer: {
    marginBottom: 24,
  },
  chip: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#FFF',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  chipActive: {
    backgroundColor: '#2D5A3D',
    borderColor: '#2D5A3D',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  chipActiveText: {
    color: '#FFF',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  viewAllText: {
    color: '#2D5A3D',
    fontSize: 14,
    fontWeight: '600',
  },
  listContainer: {
    backgroundColor: '#FFF',
    borderRadius: 24,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  transactionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 2,
  },
  itemCategory: {
    fontSize: 12,
    color: '#999',
    fontWeight: '500',
  },
  amountText: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    lineHeight: 20,
  }
});
