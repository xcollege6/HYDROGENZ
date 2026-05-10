import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Share,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Modal,
  Animated
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import { Ionicons } from '@expo/vector-icons';

export default function DownloadsScreen() {
  const [downloads, setDownloads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [sortBy, setSortBy] = useState('date'); // date, name, size
  const [totalSize, setTotalSize] = useState(0);

  useEffect(() => {
    loadDownloads();
    requestPermissions();
  }, []);

  const requestPermissions = async () => {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== 'granted') {
      console.log('Media library permission denied');
    }
  };

  const loadDownloads = async () => {
    setLoading(true);
    try {
      const downloadDir = `${FileSystem.documentDirectory}downloads/`;
      const dirInfo = await FileSystem.getInfoAsync(downloadDir);
      
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(downloadDir, { intermediates: true });
        setDownloads([]);
        setTotalSize(0);
        setLoading(false);
        return;
      }
      
      const files = await FileSystem.readDirectoryAsync(downloadDir);
      const items = [];
      let total = 0;
      
      for (const file of files) {
        const info = await FileSystem.getInfoAsync(downloadDir + file);
        items.push({
          id: file + Date.now(),
          name: file,
          path: downloadDir + file,
          size: info.size,
          uri: downloadDir + file,
          downloadedAt: info.modificationTime || Date.now(),
          fileType: getFileType(file)
        });
        total += info.size;
      }
      
      // Sort items
      const sorted = sortItems(items, sortBy);
      setDownloads(sorted);
      setTotalSize(total);
    } catch (error) {
      console.log('Load downloads error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const sortItems = (items, sortType) => {
    const sorted = [...items];
    switch(sortType) {
      case 'name':
        return sorted.sort((a, b) => a.name.localeCompare(b.name));
      case 'size':
        return sorted.sort((a, b) => b.size - a.size);
      case 'date':
      default:
        return sorted.sort((a, b) => b.downloadedAt - a.downloadedAt);
    }
  };

  const getFileType = (filename) => {
    const ext = filename.split('.').pop().toLowerCase();
    const types = {
      mp4: 'video', mkv: 'video', avi: 'video', mov: 'video',
      mp3: 'audio', wav: 'audio', m4a: 'audio', flac: 'audio',
      jpg: 'image', jpeg: 'image', png: 'image', gif: 'image', webp: 'image',
      pdf: 'pdf', doc: 'document', docx: 'document', txt: 'text',
      zip: 'archive', rar: 'archive', '7z': 'archive',
    };
    return types[ext] || 'other';
  };

  const getFileIcon = (fileType, filename) => {
    const icons = {
      video: { name: 'videocam', color: '#FF6B6B' },
      audio: { name: 'musical-notes', color: '#4ECDC4' },
      image: { name: 'image', color: '#45B7D1' },
      pdf: { name: 'document-text', color: '#FFA07A' },
      document: { name: 'document', color: '#96CEB4' },
      text: { name: 'document-text', color: '#D4A5A5' },
      archive: { name: 'archive', color: '#9B59B6' },
      other: { name: 'document', color: '#95A5A6' }
    };
    return icons[fileType] || icons.other;
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString();
  };

  const shareFile = async (file) => {
    try {
      await Share.share({
        title: file.name,
        url: file.uri,
        message: `Check out ${file.name} shared via RoomShare`
      });
    } catch (error) {
      Alert.alert('Error', 'Could not share file');
    }
  };

  const saveToGallery = async (file) => {
    if (file.fileType !== 'image' && file.fileType !== 'video') {
      Alert.alert('Info', 'Only images and videos can be saved to gallery');
      return;
    }
    
    try {
      const asset = await MediaLibrary.createAssetAsync(file.uri);
      await MediaLibrary.createAlbumAsync('RoomShare', asset, false);
      Alert.alert('Success', `Saved to gallery: ${file.name}`);
    } catch (error) {
      Alert.alert('Error', 'Could not save to gallery');
    }
  };

  const deleteFile = (file) => {
    Alert.alert(
      'Delete File',
      `Delete "${file.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await FileSystem.deleteAsync(file.path);
              await loadDownloads();
              Alert.alert('Success', 'File deleted');
            } catch (error) {
              Alert.alert('Error', 'Could not delete file');
            }
          }
        }
      ]
    );
  };

  const deleteAll = () => {
    if (downloads.length === 0) return;
    
    Alert.alert(
      'Delete All Downloads',
      `Delete all ${downloads.length} files?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: async () => {
            try {
              const downloadDir = `${FileSystem.documentDirectory}downloads/`;
              for (const file of downloads) {
                await FileSystem.deleteAsync(file.path);
              }
              await loadDownloads();
              Alert.alert('Success', 'All files deleted');
            } catch (error) {
              Alert.alert('Error', 'Could not delete files');
            }
          }
        }
      ]
    );
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDownloads();
  };

  const showFileDetails = (file) => {
    setSelectedFile(file);
    setModalVisible(true);
  };

  const renderListItem = ({ item }) => (
    <TouchableOpacity
      style={styles.downloadCard}
      onPress={() => showFileDetails(item)}
      onLongPress={() => deleteFile(item)}
      activeOpacity={0.7}
    >
      <View style={[styles.fileIconContainer, { backgroundColor: getFileIcon(item.fileType, item.name).color + '20' }]}>
        <Ionicons 
          name={getFileIcon(item.fileType, item.name).name} 
          size={28} 
          color={getFileIcon(item.fileType, item.name).color} 
        />
      </View>
      
      <View style={styles.fileInfo}>
        <Text style={styles.fileName} numberOfLines={1}>{item.name}</Text>
        <View style={styles.fileMeta}>
          <Text style={styles.fileSize}>{formatBytes(item.size)}</Text>
          <Text style={styles.fileSeparator}>•</Text>
          <Text style={styles.fileDate}>{formatDate(item.downloadedAt)}</Text>
        </View>
      </View>
      
      <TouchableOpacity onPress={() => shareFile(item)} style={styles.shareButton}>
        <Ionicons name="share-outline" size={20} color="#666" />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const EmptyState = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconContainer}>
        <Ionicons name="download-outline" size={80} color="#ccc" />
      </View>
      <Text style={styles.emptyText}>No downloads yet</Text>
      <Text style={styles.emptySubtext}>Files you download from other devices will appear here</Text>
    </View>
  );

  const HeaderStats = () => (
    <View style={styles.statsBar}>
      <View style={styles.statItem}>
        <Ionicons name="document-outline" size={16} color="#666" />
        <Text style={styles.statText}>{downloads.length} files</Text>
      </View>
      <View style={styles.statDivider} />
      <View style={styles.statItem}>
        <Ionicons name="hardware-chip-outline" size={16} color="#666" />
        <Text style={styles.statText}>{formatBytes(totalSize)}</Text>
      </View>
      <View style={styles.statDivider} />
      <TouchableOpacity style={styles.statItem} onPress={deleteAll}>
        <Ionicons name="trash-outline" size={16} color="#f44336" />
        <Text style={[styles.statText, styles.deleteText]}>Clear All</Text>
      </TouchableOpacity>
    </View>
  );

  const SortBar = () => (
    <View style={styles.sortBar}>
      <Text style={styles.sortLabel}>Sort by:</Text>
      <View style={styles.sortButtons}>
        <TouchableOpacity 
          style={[styles.sortButton, sortBy === 'date' && styles.sortButtonActive]}
          onPress={() => { setSortBy('date'); loadDownloads(); }}
        >
          <Ionicons name="time-outline" size={14} color={sortBy === 'date' ? '#2196F3' : '#666'} />
          <Text style={[styles.sortButtonText, sortBy === 'date' && styles.sortButtonTextActive]}>Recent</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.sortButton, sortBy === 'name' && styles.sortButtonActive]}
          onPress={() => { setSortBy('name'); loadDownloads(); }}
        >
          <Ionicons name="text-outline" size={14} color={sortBy === 'name' ? '#2196F3' : '#666'} />
          <Text style={[styles.sortButtonText, sortBy === 'name' && styles.sortButtonTextActive]}>Name</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.sortButton, sortBy === 'size' && styles.sortButtonActive]}
          onPress={() => { setSortBy('size'); loadDownloads(); }}
        >
          <Ionicons name="resize-outline" size={14} color={sortBy === 'size' ? '#2196F3' : '#666'} />
          <Text style={[styles.sortButtonText, sortBy === 'size' && styles.sortButtonTextActive]}>Size</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const FileDetailsModal = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={modalVisible}
      onRequestClose={() => setModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>File Details</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>
          
          {selectedFile && (
            <>
              <View style={styles.modalIconContainer}>
                <Ionicons 
                  name={getFileIcon(selectedFile.fileType, selectedFile.name).name} 
                  size={70} 
                  color={getFileIcon(selectedFile.fileType, selectedFile.name).color} 
                />
              </View>
              
              <Text style={styles.modalFileName} numberOfLines={2}>{selectedFile.name}</Text>
              
              <View style={styles.modalInfoSection}>
                <View style={styles.modalInfoRow}>
                  <Text style={styles.modalInfoLabel}>Type</Text>
                  <Text style={styles.modalInfoValue}>{selectedFile.fileType.toUpperCase()}</Text>
                </View>
                
                <View style={styles.modalInfoRow}>
                  <Text style={styles.modalInfoLabel}>Size</Text>
                  <Text style={styles.modalInfoValue}>{formatBytes(selectedFile.size)}</Text>
                </View>
                
                <View style={styles.modalInfoRow}>
                  <Text style={styles.modalInfoLabel}>Downloaded</Text>
                  <Text style={styles.modalInfoValue}>{new Date(selectedFile.downloadedAt).toLocaleString()}</Text>
                </View>
              </View>
              
              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={[styles.modalActionButton, styles.modalShareButton]}
                  onPress={() => {
                    shareFile(selectedFile);
                    setModalVisible(false);
                  }}
                >
                  <Ionicons name="share-outline" size={20} color="white" />
                  <Text style={styles.modalActionText}>Share</Text>
                </TouchableOpacity>
                
                {(selectedFile.fileType === 'image' || selectedFile.fileType === 'video') && (
                  <TouchableOpacity 
                    style={[styles.modalActionButton, styles.modalGalleryButton]}
                    onPress={() => {
                      saveToGallery(selectedFile);
                      setModalVisible(false);
                    }}
                  >
                    <Ionicons name="image-outline" size={20} color="white" />
                    <Text style={styles.modalActionText}>Save</Text>
                  </TouchableOpacity>
                )}
                
                <TouchableOpacity 
                  style={[styles.modalActionButton, styles.modalDeleteButton]}
                  onPress={() => {
                    deleteFile(selectedFile);
                    setModalVisible(false);
                  }}
                >
                  <Ionicons name="trash-outline" size={20} color="white" />
                  <Text style={styles.modalActionText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      {downloads.length > 0 && <HeaderStats />}
      {downloads.length > 0 && <SortBar />}
      
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2196F3" />
          <Text style={styles.loadingText}>Loading downloads...</Text>
        </View>
      ) : (
        <FlatList
          data={downloads}
          keyExtractor={(item) => item.id}
          renderItem={renderListItem}
          contentContainerStyle={[styles.listContent, downloads.length === 0 && styles.emptyContent]}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={EmptyState}
          showsVerticalScrollIndicator={false}
        />
      )}
      
      <FileDetailsModal />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5'
  },
  statsBar: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingVertical: 10,
    paddingHorizontal: 16,
    justifyContent: 'space-around',
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  statText: {
    fontSize: 12,
    color: '#666'
  },
  statDivider: {
    width: 1,
    height: 16,
    backgroundColor: '#ddd'
  },
  deleteText: {
    color: '#f44336'
  },
  sortBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    gap: 12
  },
  sortLabel: {
    fontSize: 12,
    color: '#666'
  },
  sortButtons: {
    flexDirection: 'row',
    gap: 12
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 15
  },
  sortButtonActive: {
    backgroundColor: '#E3F2FD'
  },
  sortButtonText: {
    fontSize: 12,
    color: '#666'
  },
  sortButtonTextActive: {
    color: '#2196F3',
    fontWeight: '500'
  },
  listContent: {
    padding: 12
  },
  emptyContent: {
    flex: 1,
    justifyContent: 'center'
  },
  downloadCard: {
    backgroundColor: 'white',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 1
  },
  fileIconContainer: {
    width: 45,
    height: 45,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12
  },
  fileInfo: {
    flex: 1
  },
  fileName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4
  },
  fileMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  fileSize: {
    fontSize: 11,
    color: '#999'
  },
  fileSeparator: {
    fontSize: 11,
    color: '#ccc'
  },
  fileDate: {
    fontSize: 11,
    color: '#999'
  },
  shareButton: {
    padding: 8
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 8
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingHorizontal: 40
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  loadingText: {
    marginTop: 10,
    color: '#666'
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    width: '85%',
    padding: 20
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333'
  },
  modalIconContainer: {
    alignItems: 'center',
    marginBottom: 15
  },
  modalFileName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 20
  },
  modalInfoSection: {
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    padding: 15,
    marginBottom: 20
  },
  modalInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  modalInfoLabel: {
    fontSize: 13,
    color: '#666'
  },
  modalInfoValue: {
    fontSize: 13,
    color: '#333',
    fontWeight: '500'
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10
  },
  modalActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 12,
    borderRadius: 10
  },
  modalShareButton: {
    backgroundColor: '#4CAF50'
  },
  modalGalleryButton: {
    backgroundColor: '#FF9800'
  },
  modalDeleteButton: {
    backgroundColor: '#f44336'
  },
  modalActionText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 13
  }
});