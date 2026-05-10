import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  FlatList
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import shareService from '../../services/ShareService';

export default function ShareScreen() {
  const router = useRouter();
  const [sharedFiles, setSharedFiles] = useState([]);
  const [isSharing, setIsSharing] = useState(false);
  const [myIp, setMyIp] = useState('');

  useEffect(() => {
    loadSharedFiles();
    checkSharingStatus();
  }, []);

  const loadSharedFiles = async () => {
    const files = await shareService.getMySharedFiles();
    setSharedFiles(files);
  };

  const checkSharingStatus = () => {
    const status = shareService.getSharingStatus();
    setIsSharing(status.isSharing);
    setMyIp(status.ip);
  };

  const toggleSharing = async () => {
    if (isSharing) {
      await shareService.stopSharing();
      setIsSharing(false);
      Alert.alert('Sharing Stopped', 'Your files are no longer shared');
    } else {
      await shareService.startSharing();
      setIsSharing(true);
      const status = shareService.getSharingStatus();
      Alert.alert('Sharing Started', `Your files are available at http://${status.ip}:${status.port}`);
    }
  };

  const shareViaSystem = async (file) => {
    try {
      await Sharing.shareAsync(file.path);
    } catch (error) {
      Alert.alert('Error', 'Could not share file');
    }
  };

  const viewShareDetails = (file) => {
    router.push(`/share/${file.id || file.name}`);
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.fileCard} onPress={() => viewShareDetails(item)}>
      <Ionicons name="document-outline" size={30} color="#2196F3" />
      <View style={styles.fileInfo}>
        <Text style={styles.fileName}>{item.name}</Text>
        <Text style={styles.fileSize}>{formatBytes(item.size)}</Text>
      </View>
      <TouchableOpacity onPress={() => shareViaSystem(item)} style={styles.shareIconButton}>
        <Ionicons name="share-outline" size={22} color="#4CAF50" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.statusCard}>
        <Ionicons name={isSharing ? "wifi" : "wifi-outline"} size={30} color={isSharing ? "#4CAF50" : "#666"} />
        <Text style={styles.statusText}>
          {isSharing ? 'Sharing Active' : 'Not Sharing'}
        </Text>
        {isSharing && (
          <Text style={styles.statusUrl}>http://{myIp}:8080</Text>
        )}
        <TouchableOpacity 
          style={[styles.shareButton, isSharing && styles.shareButtonActive]}
          onPress={toggleSharing}
        >
          <Text style={styles.shareButtonText}>
            {isSharing ? 'Stop Sharing' : 'Start Sharing'}
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Shared Files ({sharedFiles.length})</Text>

      <FlatList
        data={sharedFiles}
        keyExtractor={(item, index) => index.toString()}
        renderItem={renderItem}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <Ionicons name="folder-open-outline" size={60} color="#ccc" />
            <Text style={styles.emptyText}>No shared files</Text>
            <Text style={styles.emptySubtext}>Add files from My Files tab</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5'
  },
  statusCard: {
    backgroundColor: 'white',
    margin: 15,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 10,
    color: '#333'
  },
  statusUrl: {
    fontSize: 12,
    color: '#2196F3',
    fontFamily: 'monospace',
    marginTop: 5
  },
  shareButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 25,
    paddingVertical: 10,
    borderRadius: 25,
    marginTop: 15
  },
  shareButtonActive: {
    backgroundColor: '#f44336'
  },
  shareButtonText: {
    color: 'white',
    fontWeight: 'bold'
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginHorizontal: 15,
    marginBottom: 10
  },
  fileCard: {
    backgroundColor: 'white',
    marginHorizontal: 15,
    marginBottom: 8,
    padding: 15,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center'
  },
  fileInfo: {
    flex: 1,
    marginLeft: 12
  },
  fileName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333'
  },
  fileSize: {
    fontSize: 11,
    color: '#999',
    marginTop: 2
  },
  shareIconButton: {
    padding: 6
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginTop: 10
  },
  emptySubtext: {
    fontSize: 12,
    color: '#999',
    marginTop: 5
  }
});