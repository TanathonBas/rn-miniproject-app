import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../services/supabaseCilent';
import { useAuth } from '../contexts/AuthContext';

export default function AddItemScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [qty, setQty] = useState('');
  const [desc, setDesc] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handlePickImage = useCallback(async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permission required', 'Please allow access to your photos to pick an image.');
      return;
    }

    const imagesMediaType =
      (ImagePicker as unknown as { MediaType?: { Images?: unknown } }).MediaType?.Images ??
      (ImagePicker as unknown as { MediaTypeOptions?: { Images?: unknown } }).MediaTypeOptions?.Images;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: imagesMediaType as any,
      allowsEditing: true,
      quality: 0.85,
    });

    if (result.canceled) return;

    const uri = result.assets?.[0]?.uri;
    if (uri) setImageUri(uri);
  }, []);

  const handleSaveItem = useCallback(async () => {
    if (isSaving || !user) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      Alert.alert('Missing name', 'Please enter an item name.');
      return;
    }

    const parsedPrice = Number(price);
    const parsedQty = Number(qty);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      Alert.alert('Invalid price', 'Please enter a valid price.');
      return;
    }

    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      Alert.alert('Invalid quantity', 'Please enter a valid quantity.');
      return;
    }

    try {
      setIsSaving(true);

      // 1. Get user's family_id
      const { data: userData } = await supabase
        .from('user_tb')
        .select('family_id')
        .eq('id', user.id)
        .maybeSingle();

      let imageUrl: string | null = null;

      if (imageUri) {
        const filenameFromUri = imageUri.split('/').pop() || `item_${Date.now()}.jpg`;
        const cleanFilename = filenameFromUri.split('?')[0] || `item_${Date.now()}.jpg`;
        const ext = cleanFilename.includes('.') ? cleanFilename.split('.').pop()?.toLowerCase() : 'jpg';
        const contentType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';

        const storagePath = `${Date.now()}_${Math.random().toString(16).slice(2)}.${ext || 'jpg'}`;

        const resp = await fetch(imageUri);
        const ab = await resp.arrayBuffer();

        const { error: uploadError } = await supabase.storage
          .from('item_bk')
          .upload(storagePath, ab, { contentType, upsert: true });

        if (uploadError) {
          throw uploadError;
        }

        const { data } = supabase.storage.from('item_bk').getPublicUrl(storagePath);
        imageUrl = data.publicUrl;
      }

      const { data: insertedRow, error: insertError } = await supabase
        .from('shopping_list')
        .insert({
          name: trimmedName,
          price: parsedPrice,
          quantity: String(parsedQty),
          image_url: imageUrl,
          created_at: new Date().toISOString(),
          user_id: user.id,
          family_id: userData?.family_id || null
        })
        .select('id')
        .single();

      if (insertError || !insertedRow) {
        throw insertError ?? new Error('Insert failed');
      }

      Alert.alert('Success', 'Item saved.');
      router.replace('/(tabs)');
    } catch (e: any) {
      const details = typeof e?.message === 'string' ? e.message : JSON.stringify(e);
      Alert.alert('Save failed', details || 'Please try again.');
    } finally {
      setIsSaving(false);
    }
  }, [imageUri, isSaving, name, price, qty, router, user]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add New Item</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.imageSection}>
          <View style={styles.imagePlaceholder}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.previewImage} />
            ) : (
              <Ionicons name="image-outline" size={40} color="#999" />
            )}
          </View>
          <TouchableOpacity style={styles.addImageBtn} onPress={handlePickImage}>
            <Text style={styles.addImageText}>Add Image</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.formSection}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Organic Whole Milk"
              value={name}
              onChangeText={setName}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Price (THB)</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              keyboardType="numeric"
              value={price}
              onChangeText={setPrice}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Quantity</Text>
            <TextInput
              style={styles.input}
              placeholder="1"
              keyboardType="numeric"
              value={qty}
              onChangeText={setQty}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Enter item details..."
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              value={desc}
              onChangeText={setDesc}
            />
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.cancelBtn} onPress={() => router.back()}>
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.saveBtn} onPress={handleSaveItem} disabled={isSaving}>
          <Text style={styles.saveBtnText}>{isSaving ? 'Saving...' : 'Save Item'}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  imageSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  imagePlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F5F5F5',
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  previewImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  addImageBtn: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addImageText: {
    color: '#2D5A3D',
    fontWeight: '600',
    fontSize: 14,
  },
  formSection: {
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  input: {
    backgroundColor: '#F9F9F9',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#1A1A1A',
  },
  textArea: {
    minHeight: 120,
    paddingTop: 16,
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    backgroundColor: '#FFF',
    gap: 16,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E53935',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    color: '#E53935',
    fontSize: 16,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#2D5A3D',
    borderWidth: 2,
    borderColor: '#2D5A3D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
