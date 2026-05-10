import React, { useState } from 'react';
import { Tabs } from 'expo-router';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
// Path: ../ moves out of 'app' into the root 'components' folder
import { MoreMenu } from '../components/MenuBar'; 

export default function RootLayout() {
  const [menuVisible, setMenuVisible] = useState(false);

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      <Tabs
        screenOptions={{
          headerShown: true,
          headerStyle: { 
            backgroundColor: '#FFFFFF', 
            borderBottomColor: '#E2E8F0', 
            borderBottomWidth: 1 
          },
          headerTitleStyle: { 
            color: '#0055FF', // Royal Blue
            fontWeight: '800', 
            letterSpacing: 2,
            fontSize: 14,
          },
          tabBarStyle: styles.tabBar,
          tabBarActiveTintColor: '#0055FF',
          tabBarInactiveTintColor: '#94A3B8',
          tabBarLabelStyle: styles.tabLabel,
        }}
      >
        <Tabs.Screen 
          name="devices/index" 
          options={{ 
            title: 'DEVICES', 
            tabBarIcon: ({color}) => <Text style={{fontSize: 18, color}}>📡</Text> 
          }} 
        />
        <Tabs.Screen 
          name="myfiles/index" 
          options={{ 
            title: 'FILES', 
            tabBarIcon: ({color}) => <Text style={{fontSize: 18, color}}>📁</Text> 
          }} 
        />
        <Tabs.Screen 
          name="downloads/index" 
          options={{ 
            title: 'DOWNLOADS', 
            tabBarIcon: ({color}) => <Text style={{fontSize: 18, color}}>⬇️</Text> 
          }} 
        />

        {/* Hiding Ghost Routes */}
        <Tabs.Screen name="index" options={{ href: null }} />
        <Tabs.Screen name="settings/index" options={{ href: null }} />
        <Tabs.Screen name="share/index" options={{ href: null }} />
        <Tabs.Screen name="share/[id]" options={{ href: null }} />
        <Tabs.Screen name="devices/[id]" options={{ href: null }} />
        <Tabs.Screen name="myfiles/folder/[...path]" options={{ href: null }} />
        <Tabs.Screen name="_sitemap" options={{ href: null }} />
        <Tabs.Screen name="+not-found" options={{ href: null }} />
      </Tabs>

      {/* LIGHT THEME MORE BUTTON */}
      <View style={styles.overlayContainer} pointerEvents="box-none">
        <TouchableOpacity 
          style={styles.moreBtn} 
          onPress={() => setMenuVisible(true)}
          activeOpacity={0.7}
        >
          <View style={styles.blueCircle}>
            <Text style={styles.dots}>⋮</Text>
          </View>
          <Text style={styles.moreLabel}>MORE</Text>
        </TouchableOpacity>
      </View>

      <MoreMenu 
        visible={menuVisible} 
        onClose={() => setMenuVisible(false)} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: 25, 
    left: 15, 
    right: 15,
    backgroundColor: '#FFFFFF', // Clean White
    borderRadius: 22,
    height: 70,
    paddingRight: '25%',
    borderTopWidth: 0,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  tabLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 5,
  },
  overlayContainer: {
    position: 'absolute',
    bottom: 25, left: 15, right: 15,
    height: 70,
    flexDirection: 'row',
    justifyContent: 'flex-end', 
    alignItems: 'center',
    paddingRight: 12,
    zIndex: 999,
  },
  moreBtn: { width: 70, alignItems: 'center', justifyContent: 'center', marginTop: -5 },
  blueCircle: { 
    width: 36, 
    height: 36, 
    borderRadius: 18, 
    backgroundColor: '#0055FF', 
    justifyContent: 'center', 
    alignItems: 'center',
  },
  dots: { color: '#FFF', fontSize: 20, fontWeight: 'bold', marginTop: -2 },
  moreLabel: { 
    color: '#64748B', // Dark Grey Text
    fontSize: 9, 
    fontWeight: '800', 
    letterSpacing: 1,
    marginTop: 4,
  },
});