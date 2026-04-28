import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

// Use environment variables for Supabase configuration
const supabaseUrl = "https://fdkyivhnmeodrmgslaot.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZka3lpdmhubWVvZHJtZ3NsYW90Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0OTAxMDgsImV4cCI6MjA5MjA2NjEwOH0.9qmdbIHZetcArY2mKGGtbYcu-1_bABxm2TneUNVf5Q4";

const ExpoAsyncStorage = {
    getItem: (key: string) => {
        if (Platform.OS === 'web') {
            if (typeof window === 'undefined') {
                return Promise.resolve(null);
            }
            return Promise.resolve(window.localStorage.getItem(key));
        }
        return AsyncStorage.getItem(key);
    },
    setItem: (key: string, value: string) => {
        if (Platform.OS === 'web') {
            if (typeof window === 'undefined') {
                return Promise.resolve();
            }
            window.localStorage.setItem(key, value);
            return Promise.resolve();
        }
        return AsyncStorage.setItem(key, value);
    },
    removeItem: (key: string) => {
        if (Platform.OS === 'web') {
            if (typeof window === 'undefined') {
                return Promise.resolve();
            }
            window.localStorage.removeItem(key);
            return Promise.resolve();
        }
        return AsyncStorage.removeItem(key);
    },
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storage: ExpoAsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});