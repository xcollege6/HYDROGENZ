import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Share
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as FileSystem from 'expo-file-system';
import { Ionicons } from '@expo/vector-icons';

export default function FolderBrowser() {
  const router = useRouter();
  const { path } = useLocalSearchParams();
  const folderPath = Array.isArray(path) ? path.join('/') : path || '';
  
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [folderInfo, setFolderInfo] = useState({ name: '', fullPath: '' });

  useEffect(() => {
    loadFolderContents();
  }, [folderPath]);

  const loadFolderContents = async () => {
    setLoading(true);
    try {
      const baseDir = `${FileSystem.documentDirectory}shared/`;
      const fullPath = baseDir + folderPath;
      
      // Check if folder exists
      const folderExists = await FileSystem.getInfoAsync(fullPath);
      if (!folderExists.exists) {
        Alert.alert('Error', 'Folder not found');
        router.back();
        return;
      }
      
      // Get folder name from path
      const pathParts = folderPath.split('/');
      const folderName = pathParts[pathParts.length - 1] || folderPath;
      setFolderInfo({
        name: folderName,
        fullPath: fullPath
      });
      
      // Read directory contents
      const contents = await FileSystem.readDirectoryAsync(fullPath);
      const itemsList = [];
      
      for (const item of contents) {
        const itemPath = fullPath + '/' + item;
        const info = await FileSystem.getInfoAsync(itemPath);
        
        itemsList.push({
          id: item + Date.now(),
          name: item,
          path: itemPath,
          size: info.size,
          isDirectory: info.isDirectory,
          modificationTime: info.modificationTime,
          uri: itemPath
        });
      }
      
      // Sort: folders first, then files alphabetically
      const sorted = itemsList.sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      });
      
      setItems(sorted);
    } catch (error) {
      console.log('Load folder error:', error);
      Alert.alert('Error', 'Failed to load folder contents');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFolderContents();
  };

  const openSubFolder = (item) => {
    if (item.isDirectory) {
      const newPath = folderPath ? `${folderPath}/${item.name}` : item.name;
      router.push(`/myfiles/folder/${newPath}`);
    }
  };

  const downloadFile = async (file) => {
    Alert.alert(
      'Download File',
      `Download "${file.name}" to your device?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Download',
          onPress: async () => {
            try {
              const downloadDir = `${FileSystem.documentDirectory}downloads/`;
              const dirExists = await FileSystem.getInfoAsync(downloadDir);
              
              if (!dirExists.exists) {
                await FileSystem.makeDirectoryAsync(downloadDir, { intermediates: true });
              }
              
              const destPath = downloadDir + file.name;
              await FileSystem.copyAsync({ from: file.path, to: destPath });
              
              Alert.alert('Success', `Downloaded ${file.name}`);
            } catch (error) {
              console.log('Download error:', error);
              Alert.alert('Error', 'Failed to download file');
            }
          }
        }
      ]
    );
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

  const deleteFile = async (file) => {
    Alert.alert(
      'Delete',
      `Delete "${file.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              if (file.isDirectory) {
                await FileSystem.deleteAsync(file.path, { idempotent: true });
              } else {
                await FileSystem.deleteAsync(file.path);
              }
              await loadFolderContents();
              Alert.alert('Success', `Deleted ${file.name}`);
            } catch (error) {
              Alert.alert('Error', 'Failed to delete');
            }
          }
        }
      ]
    );
  };

  const createFile = async () => {
    Alert.prompt(
      'Create New File',
      'Enter file name (with extension):',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Create',
          onPress: async (fileName) => {
            if (!fileName) return;
            
            try {
              const filePath = folderInfo.fullPath + '/' + fileName;
              const exists = await FileSystem.getInfoAsync(filePath);
              
              if (exists.exists) {
                Alert.alert('Error', 'File already exists');
                return;
              }
              
              await FileSystem.writeAsStringAsync(filePath, '');
              await loadFolderContents();
              Alert.alert('Success', `Created ${fileName}`);
            } catch (error) {
              Alert.alert('Error', 'Failed to create file');
            }
          }
        }
      ]
    );
  };

  const createSubFolder = async () => {
    Alert.prompt(
      'Create New Folder',
      'Enter folder name:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Create',
          onPress: async (folderName) => {
            if (!folderName) return;
            
            try {
              const newFolderPath = folderInfo.fullPath + '/' + folderName;
              const exists = await FileSystem.getInfoAsync(newFolderPath);
              
              if (exists.exists) {
                Alert.alert('Error', 'Folder already exists');
                return;
              }
              
              await FileSystem.makeDirectoryAsync(newFolderPath, { intermediates: true });
              await loadFolderContents();
              Alert.alert('Success', `Created folder: ${folderName}`);
            } catch (error) {
              Alert.alert('Error', 'Failed to create folder');
            }
          }
        }
      ]
    );
  };

  const getFileIcon = (fileName, isDirectory) => {
    if (isDirectory) return '📁';
    
    const ext = fileName.split('.').pop().toLowerCase();
    const icons = {
      mp4: '🎬', mkv: '🎬', avi: '🎬', mov: '🎬',
      mp3: '🎵', wav: '🎵', m4a: '🎵', flac: '🎵',
      jpg: '🖼️', jpeg: '🖼️', png: '🖼️', gif: '🖼️', webp: '🖼️',
      pdf: '📄',
      txt: '📝', md: '📝', doc: '📝', docx: '📝',
      zip: '📦', rar: '📦', '7z': '📦',
      json: '🔧', xml: '🔧', html: '🌐', css: '🎨', js: '📜'
    };
    return icons[ext] || '📄';
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString();
  };

  const navigateUp = () => {
    if (!folderPath) {
      router.back();
      return;
    }
    
    const pathParts = folderPath.split('/');
    pathParts.pop();
    const parentPath = pathParts.join('/');
    
    if (parentPath) {
      router.push(`/myfiles/folder/${parentPath}`);
    } else {
      router.push('/myfiles');
    }
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.itemCard}
      onPress={() => item.isDirectory ? openSubFolder(item) : downloadFile(item)}
      onLongPress={() => deleteFile(item)}
      activeOpacity={0.7}
    >
      <Text style={styles.itemIcon}>{getFileIcon(item.name, item.isDirectory)}</Text>
      <View style={styles.itemInfo}>
        <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
        <View style={styles.itemMeta}>
          {!item.isDirectory && (
            <Text style={styles.itemSize}>{formatBytes(item.size)}</Text>
          )}
          {item.isDirectory && (
            <Text style={styles.itemType}>Folder</Text>
          )}
          <Text style={styles.itemSeparator}>•</Text>
          <Text style={styles.itemDate}>{formatDate(item.modificationTime)}</Text>
        </View>
      </View>
      {item.isDirectory ? (
        <Text style={styles.itemArrow}>→</Text>
      ) : (
        <TouchableOpacity onPress={() => shareFile(item)} style={styles.shareButton}>
          <Ionicons name="share-outline" size={20} color="#666" />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );

  const EmptyState = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconContainer}>
        <Ionicons name="folder-open-outline" size={60} color="#ccc" />
      </View>
      <Text style={styles.emptyText}>Empty folder</Text>
      <Text style={styles.emptySubtext}>No files or folders here</Text>
      <TouchableOpacity style={styles.addFileButton} onPress={createFile}>
        <Text style={styles.addFileButtonText}>+ Add File</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={navigateUp} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#2196F3" />
          </TouchableOpacity>
          <View>
            <Text style={styles.folderName} numberOfLines={1}>{folderInfo.name || 'Folder'}</Text>
            <Text style={styles.pathText} numberOfLines={1}>{folderPath || 'Shared'}</Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={createFile} style={styles.headerButton}>
            <Ionicons name="document-outline" size={22} color="#2196F3" />
          </TouchableOpacity>
          <TouchableOpacity onPress={createSubFolder} style={styles.headerButton}>
            <Ionicons name="folder-open-outline" size={22} color="#2196F3" />
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2196F3" />
          <Text style={styles.loadingText}>Loading contents...</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[styles.listContent, items.length === 0 && styles.emptyContent]}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={EmptyState}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5'
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    elevation: 2
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1
  },
  backButton: {
    padding: 4
  },
  folderName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333'
  },
  pathText: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
    fontFamily: 'monospace'
  },
  headerActions: {
    flexDirection: 'row',
    gap: 12
  },
  headerButton: {
    padding: 6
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
  listContent: {
    padding: 12
  },
  emptyContent: {
    flex: 1,
    justifyContent: 'center'
  },
  itemCard: {
    backgroundColor: 'white',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 1
  },
  itemIcon: {
    fontSize: 30,
    marginRight: 14
  },
  itemInfo: {
    flex: 1
  },
  itemName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4
  },
  itemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  itemSize: {
    fontSize: 11,
    color: '#999'
  },
  itemType: {
    fontSize: 11,
    color: '#999'
  },
  itemSeparator: {
    fontSize: 11,
    color: '#ccc'
  },
  itemDate: {
    fontSize: 11,
    color: '#999'
  },
  itemArrow: {
    fontSize: 18,
    color: '#2196F3'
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
    marginBottom: 20
  },
  addFileButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25
  },
  addFileButtonText: {
    color: 'white',
    fontWeight: 'bold'
  }
});