import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { supabase } from '../../services/supabaseCilent';

type ShoppingListItem = {
  id: string | number;
  name: string;
  price: number | null;
  quantity: string | number | null;
  image_url: string | null;
  created_at: string;
  checked?: boolean;
};

export default function ShoppingListScreen() {
  const [items, setItems] = useState<ShoppingListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { backgroundColor } = useTheme();
  const { user } = useAuth();
  const router = useRouter();

  const isDark = backgroundColor === '#1A1A1A';

  const fetchItems = useCallback(async () => {
    if (!user) return;

    try {
      setIsLoading(true);

      // 1. Get user's family_id
      const { data: userData } = await supabase
        .from('user_tb')
        .select('family_id')
        .eq('id', user.id)
        .maybeSingle();

      // 2. Fetch shopping list filtered by family_id OR user_id
      let query = supabase
        .from('shopping_list')
        .select('id, name, price, quantity, image_url, created_at, family_id, user_id')
        .order('created_at', { ascending: false });

      if (userData?.family_id) {
        // If in family, show family items
        query = query.eq('family_id', userData.family_id);
      } else {
        // If not in family, show only personal items
        query = query.eq('user_id', user.id);
      }

      const { data, error } = await query;

      if (error) throw error;
      setItems((data ?? []).map((row: any) => ({ ...row, checked: false })));
    } catch (error: any) {
      console.error('Error fetching shopping list:', error.message);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      fetchItems();
    }, [fetchItems])
  );

  const selectedTotal = items
    .filter(i => !i.checked)
    .reduce((sum, i) => {
      const price = typeof i.price === 'number' ? i.price : 0;
      const qty = typeof i.quantity === 'number' ? i.quantity : Number(i.quantity ?? 0);
      return sum + price * (Number.isFinite(qty) ? qty : 0);
    }, 0);

  const uncheckedCount = items.filter(i => !i.checked).length;
  const checkedCount = items.filter(i => Boolean(i.checked)).length;

  const toggleCheck = (id: string | number) => {
    setItems(prev => prev.map(item => (item.id === id ? { ...item, checked: !item.checked } : item)));
  };

  const updateQty = (id: string | number, increment: boolean) => {
    setItems(prev =>
      prev.map(item => {
        if (item.id !== id) return item;
        const currentQty = typeof item.quantity === 'number' ? item.quantity : Number(item.quantity ?? 0);
        const safeCurrentQty = Number.isFinite(currentQty) && currentQty > 0 ? currentQty : 1;
        const newQty = increment ? safeCurrentQty + 1 : Math.max(1, safeCurrentQty - 1);
        return { ...item, quantity: newQty };
      })
    );
  };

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

        <Text style={[styles.outerPageTitle, isDark && { color: '#FFF' }]}>Shop List</Text>
        <Text style={[styles.pageDescription, isDark && { color: '#AAA' }]}>
          จัดการรายการซื้อของของครอบครัว
        </Text>

        <View style={styles.budgetCard}>
          <View>
            <Text style={styles.budgetText}>Weekly Budget Estimation</Text>
            <Text style={styles.budgetAmount}>฿{selectedTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
          </View>
          <View style={styles.itemsLeftBadge}>
            <Text style={styles.itemsLeftText}>{checkedCount} have • {uncheckedCount} to buy</Text>
          </View>
        </View>

        {/* Essentials List */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, isDark && { color: '#FFF' }]}>Essentials</Text>
          <TouchableOpacity>
            <Text style={styles.viewAllText}>View All</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.listContainer, isDark && { backgroundColor: '#2A2A2A' }]}>
          {isLoading ? (
            <ActivityIndicator size="large" color="#2D5A3D" style={{ marginVertical: 40 }} />
          ) : items.length > 0 ? (
            items.map(item => (
              <View key={item.id} style={[styles.listItem, item.checked && styles.listItemSelected, isDark && { backgroundColor: '#333' }]}>
                <View style={styles.itemIconContainer}>
                  {item.image_url ? (
                    <Image source={{ uri: item.image_url }} style={styles.itemImage} />
                  ) : (
                    <Ionicons name="image-outline" size={20} color="#2D5A3D" />
                  )}
                </View>
                <View style={styles.itemInfo}>
                  <Text style={[styles.itemName, item.checked && styles.itemTextChecked, isDark && !item.checked && { color: '#FFF' }]}>{item.name}</Text>
                  <Text style={[styles.itemDesc, isDark && { color: '#AAA' }]}>{typeof item.price === 'number' ? `฿${item.price.toLocaleString()}` : ''}</Text>
                </View>
                <View style={[styles.qtyContainer, isDark && { backgroundColor: '#444' }]}>
                  <TouchableOpacity onPress={() => updateQty(item.id, false)} style={styles.qtyBtn}>
                    <Text style={[styles.qtyBtnText, isDark && { color: '#4CAF50' }]}>-</Text>
                  </TouchableOpacity>
                  <Text style={[styles.qtyText, isDark && { color: '#FFF' }]}>{item.quantity ?? 0}</Text>
                  <TouchableOpacity onPress={() => updateQty(item.id, true)} style={styles.qtyBtn}>
                    <Text style={[styles.qtyBtnText, isDark && { color: '#4CAF50' }]}>+</Text>
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  onPress={() => toggleCheck(item.id)}
                  style={[styles.checkbox, item.checked && styles.checkboxChecked, isDark && { backgroundColor: '#444', borderColor: '#555' }]}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  {item.checked && <Ionicons name="checkmark" size={16} color="#FFF" />}
                </TouchableOpacity>
              </View>
            ))
          ) : (
            <View style={{ alignItems: 'center', padding: 40 }}>
              <Ionicons name="basket-outline" size={48} color="#CCC" />
              <Text style={{ color: '#999', marginTop: 12 }}>Your shopping list is empty</Text>
            </View>
          )}
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push('/add-item')}
      >
        <Ionicons name="add" size={30} color="#FFF" />
      </TouchableOpacity>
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
  budgetCard: {
    backgroundColor: '#568E68',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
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
  budgetText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    marginBottom: 4,
  },
  budgetAmount: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '700',
  },
  itemsLeftBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  itemsLeftText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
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
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  listContainer: {
    marginBottom: 24,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  listItemSelected: {
    opacity: 0.6,
  },
  itemIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#F0F7F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  itemImage: {
    width: 40,
    height: 40,
    borderRadius: 10,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  itemTextChecked: {
    textDecorationLine: 'line-through',
    color: '#999',
  },
  itemDesc: {
    fontSize: 12,
    color: '#666',
  },
  qtyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 12,
  },
  qtyBtn: {
    paddingHorizontal: 8,
  },
  qtyBtnText: {
    fontSize: 16,
    color: '#2D5A3D',
    fontWeight: '600',
  },
  qtyText: {
    fontSize: 14,
    fontWeight: '600',
    marginHorizontal: 8,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF',
  },
  checkboxChecked: {
    backgroundColor: '#2D5A3D',
    borderColor: '#2D5A3D',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2D5A3D',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2D5A3D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  }
});
