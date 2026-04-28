import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

type ThemeContextType = {
  backgroundColor: string;
  setBackgroundColor: (color: string) => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [backgroundColor, setBackgroundColorState] = useState('#F5F9F6'); // Default color

  useEffect(() => {
    // Load saved color on mount
    const loadColor = async () => {
      try {
        const savedColor = await AsyncStorage.getItem('app_background_color');
        if (savedColor) {
          setBackgroundColorState(savedColor);
        }
      } catch (e) {
        console.error('Failed to load theme color', e);
      }
    };
    loadColor();
  }, []);

  const setBackgroundColor = async (color: string) => {
    try {
      setBackgroundColorState(color);
      await AsyncStorage.setItem('app_background_color', color);
    } catch (e) {
      console.error('Failed to save theme color', e);
    }
  };

  return (
    <ThemeContext.Provider value={{ backgroundColor, setBackgroundColor }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
