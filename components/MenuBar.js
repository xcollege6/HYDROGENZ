import React from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, Dimensions, Platform } from 'react-native';
import { useRouter } from 'expo-router';

const { width } = Dimensions.get('window');

export function MoreMenu({ visible, onClose }) {
  const router = useRouter();

  const navigateTo = (path) => {
    onClose();
    // Wrap in a try-catch to prevent navigation crashes
    try {
      router.push(path);
    } catch (e) {
      console.log("Navigation error:", e);
    }
  };

  return (
    <Modal 
      transparent 
      visible={visible} 
      onRequestClose={onClose} 
      animationType="none"
    >
      <TouchableOpacity 
        style={styles.overlay} 
        activeOpacity={1} 
        onPress={onClose}
      >
        <View style={styles.container}>
          <View style={styles.menuCard}>
            {/* Share Option */}
            <TouchableOpacity style={styles.optionRow} onPress={() => navigateTo('/share/index')}>
              <Text style={styles.optionIcon}>📤</Text>
              <Text style={styles.optionText}>Share Files</Text>
            </TouchableOpacity>

            <View style={styles.line} />

            {/* Settings Option */}
            <TouchableOpacity style={styles.optionRow} onPress={() => navigateTo('/settings/index')}>
              <Text style={styles.optionIcon}>⚙️</Text>
              <Text style={styles.optionText}>Settings</Text>
            </TouchableOpacity>

            <View style={styles.line} />

            {/* Close Option */}
            <TouchableOpacity style={styles.optionRow} onPress={onClose}>
              <Text style={styles.optionIcon}>✕</Text>
              <Text style={styles.optionText}>Close Menu</Text>
            </TouchableOpacity>
          </View>
          
          {/* Spacer to push menu above the Tab Bar */}
          <View style={{ height: 110 }} />
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    alignItems: 'center',
    width: '100%',
  },
  menuCard: {
    width: width * 0.9,
    backgroundColor: '#0A0A0A', // Obsidian
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1E293B',
    paddingVertical: 5,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 10 },
      android: { elevation: 10 },
    }),
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  optionIcon: { 
    fontSize: 20, 
    marginRight: 15 
  },
  optionText: { 
    color: '#FFFFFF', 
    fontSize: 16, 
    fontWeight: '600' 
  },
  line: { 
    height: 1, 
    backgroundColor: '#1E293B', 
    marginHorizontal: 20, 
    opacity: 0.5 
  },
});