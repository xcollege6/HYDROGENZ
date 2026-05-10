import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Share
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import shareService from '../../services/ShareService';

export default function ShareDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [file, setFile] = useState(null);
  const [shareLink, setShareLink] = useState('');

  useEffect(() => {
    loadFileDetails();
  }, []);

  const loadFileDetails = async () => {
    const files = await shareService.getMySharedFiles();
    const found = files.find(f => f.name === id || f.id === id);
    if (found) {
      setFile(found);
      const status = shareService.getSharingStatus();
      setShareLink(`http://${status.ip}:${status.port}/download/${found.name}`);
    }
  };

  const copyToClipboard = () => {
    Alert.alert('Share Link', shareLink);
  };

  const shareLinkViaSystem = async () => {
    try {
      await Share.share({
        title: file?.name,
        message: `Download ${file?.name} from RoomShare:\n${shareLink}`
      });
    } catch (error) {
      Alert.alert('Error', 'Could not share link');
    }
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  if (!file) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Ionicons name="document-text-outline" size={80} color="#2196F3" />
      </View>

      <Text style={styles.fileName}>{file.name}</Text>
      <Text style={styles.fileSize}>{formatBytes(file.size)}</Text>

      <View style={styles.linkCard}>
        <Text style={styles.linkLabel}>Share Link</Text>
        <Text style={styles.linkUrl} numberOfLines={2}>{shareLink}</Text>
        
        <View style={styles.linkActions}>
          <TouchableOpacity style={styles.linkButton} onPress={copyToClipboard}>
            <Ionicons name="copy-outline" size={20} color="#2196F3" />
            <Text style={styles.linkButtonText}>Copy</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.linkButton} onPress={shareLinkViaSystem}>
            <Ionicons name="share-social-outline" size={20} color="#4CAF50" />
            <Text style={[styles.linkButtonText, { color: '#4CAF50' }]}>Share</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Share Info</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Status</Text>
          <Text style={styles.infoValue}>Available</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Type</Text>
          <Text style={styles.infoValue}>{file.isDirectory ? 'Folder' : 'File'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Modified</Text>
          <Text style={styles.infoValue}>{new Date(file.modificationTime).toLocaleDateString()}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 20
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  iconContainer: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20
  },
  fileName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center'
  },
  fileSize: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 5
  },
  linkCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 15,
    marginTop: 20,
    elevation: 2
  },
  linkLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8
  },
  linkUrl: {
    fontSize: 11,
    color: '#2196F3',
    fontFamily: 'monospace',
    marginBottom: 12
  },
  linkActions: {
    flexDirection: 'row',
    gap: 12
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#f5f5f5',
    borderRadius: 8
  },
  linkButtonText: {
    fontSize: 13,
    color: '#2196F3',
    fontWeight: '500'
  },
  infoCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 15,
    marginTop: 15,
    elevation: 2
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  infoLabel: {
    fontSize: 13,
    color: '#666'
  },
  infoValue: {
    fontSize: 13,
    color: '#333',
    fontWeight: '500'
  }
});