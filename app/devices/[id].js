import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

export default function DeviceFileBrowser() {
  const { id, name, ip, type } = useLocalSearchParams();
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDeviceFiles();
  }, []);

  const loadDeviceFiles = () => {
    setTimeout(() => {
      const mockFiles = [
        { id: '1', name: 'Videos', type: 'folder', size: null },
        { id: '2', name: 'Photos', type: 'folder', size: null },
        { id: '3', name: 'Music', type: 'folder', size: null },
        { id: '4', name: 'movie_2024.mp4', type: 'file', size: 250000000 },
        { id: '5', name: 'summer_vacation.mp3', type: 'file', size: 5100000 },
        { id: '6', name: 'family_photo.jpg', type: 'file', size: 2500000 },
        { id: '7', name: 'presentation.pdf', type: 'file', size: 2300000 },
        { id: '8', name: 'notes.txt', type: 'file', size: 1200 },
      ];
      setItems(mockFiles);
      setLoading(false);
    }, 1000);
  };

  const openFolder = (folder) => {
    Alert.alert('Folder', `Opening "${folder.name}" - Coming soon!`);
  };

  const downloadFile = (file) => {
    Alert.alert(
      'Download File',
      `Download "${file.name}" from ${name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Download', 
          onPress: () => {
            Alert.alert('Success', `"${file.name}" downloaded to your device`);
          }
        }
      ]
    );
  };

  const formatBytes = (bytes) => {
    if (!bytes) return '';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return parseFloat((bytes / Math.pow(1024, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getIcon = (item) => {
    if (item.type === 'folder') return '📁';
    const ext = item.name.split('.').pop().toLowerCase();
    const icons = {
      mp4: '🎬', mkv: '🎬', avi: '🎬',
      mp3: '🎵', wav: '🎵', m4a: '🎵',
      jpg: '🖼️', jpeg: '🖼️', png: '🖼️', gif: '🖼️',
      pdf: '📄',
      txt: '📝', doc: '📝', docx: '📝',
      zip: '📦', rar: '📦'
    };
    return icons[ext] || '📎';
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.itemCard}
      onPress={() => item.type === 'folder' ? openFolder(item) : downloadFile(item)}
      activeOpacity={0.7}
    >
      <Text style={styles.itemIcon}>{getIcon(item)}</Text>
      <View style={styles.itemInfo}>
        <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
        {item.type === 'file' && (
          <Text style={styles.itemSize}>{formatBytes(item.size)}</Text>
        )}
        {item.type === 'folder' && (
          <Text style={styles.itemType}>Folder</Text>
        )}
      </View>
      <Text style={styles.itemAction}>
        {item.type === 'folder' ? '→' : '⬇️'}
      </Text>
    </TouchableOpacity>
  );

  const getDeviceTypeIcon = () => {
    const icons = {
      tv: '📺',
      tablet: '📱',
      phone: '📲',
      laptop: '💻'
    };
    return icons[type] || '📡';
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.deviceInfoHeader}>
          <Text style={styles.deviceTypeIcon}>{getDeviceTypeIcon()}</Text>
          <View>
            <Text style={styles.deviceName}>{name}</Text>
            <Text style={styles.deviceIp}>{ip}</Text>
          </View>
        </View>
        <View style={styles.statsRow}>
          <Text style={styles.statsText}>
            📁 {items.filter(i => i.type === 'folder').length} folders • 
            📄 {items.filter(i => i.type === 'file').length} files
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2196F3" />
          <Text style={styles.loadingText}>Loading shared files...</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#2196F3',
    padding: 20,
    paddingBottom: 15,
  },
  deviceInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  deviceTypeIcon: {
    fontSize: 32,
  },
  deviceName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  deviceIp: {
    fontSize: 12,
    color: '#e3f2fd',
    marginTop: 2,
  },
  statsRow: {
    marginTop: 8,
  },
  statsText: {
    fontSize: 12,
    color: '#e3f2fd',
    opacity: 0.9,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
    fontSize: 14,
  },
  listContent: {
    padding: 12,
  },
  itemCard: {
    backgroundColor: 'white',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0.5 },
    shadowOpacity: 0.05,
  },
  itemIcon: {
    fontSize: 28,
    marginRight: 14,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  itemSize: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },
  itemType: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },
  itemAction: {
    fontSize: 18,
    color: '#2196F3',
  },
});