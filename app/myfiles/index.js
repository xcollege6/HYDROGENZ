import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
  ActivityIndicator,
  Modal,
  TextInput,
  Share
} from 'react-native';
import { useRouter } from 'expo-router';
import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';

export default function MyFilesScreen() {
  const router = useRouter();
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [myIp, setMyIp] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [optionsModalVisible, setOptionsModalVisible] = useState(false);
  const [serverPort, setServerPort] = useState('8080');

  useEffect(() => {
    loadMyFiles();
    getLocalIp();
  }, []);

  const getLocalIp = async () => {
    try {
      const ip = await Network.getIpAddressAsync();
      setMyIp(ip);
    } catch (error) {
      console.log(error);
      setMyIp('192.168.1.xxx');
    }
  };

  const loadMyFiles = async () => {
    setLoading(true);
    try {
      const shareDir = `${FileSystem.documentDirectory}shared/`;
      const dirInfo = await FileSystem.getInfoAsync(shareDir);
      
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(shareDir, { intermediates: true });
        // Create sample files
        await FileSystem.writeAsStringAsync(shareDir + 'sample.txt', 'Hello from RoomShare!\n\nThis is a sample file shared from your device.');
        await FileSystem.writeAsStringAsync(shareDir + 'README.md', '# RoomShare\n\nShare files locally with your room devices!\n\n## Features\n- Direct P2P sharing\n- No internet required\n- Fast local transfers');
        
        // Create a sample folder
        const sampleFolder = shareDir + 'Sample Folder/';
        await FileSystem.makeDirectoryAsync(sampleFolder, { intermediates: true });
        await FileSystem.writeAsStringAsync(sampleFolder + 'welcome.txt', 'Welcome to RoomShare!\n\nFiles in this folder are shared with all devices on your network.');
      }
      
      const fileList = await FileSystem.readDirectoryAsync(shareDir);
      const items = [];
      for (const file of fileList) {
        const info = await FileSystem.getInfoAsync(shareDir + file);
        items.push({
          id: file + Date.now(),
          name: file,
          path: shareDir + file,
          size: info.size,
          isDirectory: info.isDirectory,
          modificationTime: info.modificationTime,
          uri: shareDir + file
        });
      }
      
      // Sort: folders first, then files
      const sorted = items.sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      });
      
      setFiles(sorted);
    } catch (error) {
      console.log('Load files error:', error);
      Alert.alert('Error', 'Failed to load shared files');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMyFiles();
  };

  const addFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        multiple: false
      });
      
      if (result.assets && result.assets[0]) {
        const file = result.assets[0];
        const destPath = `${FileSystem.documentDirectory}shared/${file.name}`;
        
        // Check if file already exists
        const exists = await FileSystem.getInfoAsync(destPath);
        if (exists.exists) {
          Alert.alert(
            'File Exists',
            `${file.name} already exists. Do you want to replace it?`,
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Replace',
                onPress: async () => {
                  await FileSystem.copyAsync({ from: file.uri, to: destPath });
                  await loadMyFiles();
                  Alert.alert('Success', `Replaced ${file.name}`);
                }
              }
            ]
          );
        } else {
          await FileSystem.copyAsync({ from: file.uri, to: destPath });
          await loadMyFiles();
          Alert.alert('Success', `Added ${file.name} to shared folder`);
        }
      }
    } catch (error) {
      console.log('Add file error:', error);
      Alert.alert('Error', 'Failed to add file');
    }
  };

  const createFolder = async () => {
    if (!newFolderName.trim()) {
      Alert.alert('Error', 'Please enter a folder name');
      return;
    }
    
    try {
      const folderPath = `${FileSystem.documentDirectory}shared/${newFolderName}/`;
      const exists = await FileSystem.getInfoAsync(folderPath);
      
      if (exists.exists) {
        Alert.alert('Error', 'Folder already exists');
        return;
      }
      
      await FileSystem.makeDirectoryAsync(folderPath, { intermediates: true });
      setModalVisible(false);
      setNewFolderName('');
      await loadMyFiles();
      Alert.alert('Success', `Created folder: ${newFolderName}`);
    } catch (error) {
      console.log('Create folder error:', error);
      Alert.alert('Error', 'Failed to create folder');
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
              await loadMyFiles();
              Alert.alert('Success', `Deleted ${file.name}`);
            } catch (error) {
              Alert.alert('Error', 'Failed to delete');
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

  const openFolder = (folder) => {
    router.push(`/myfiles/folder/${folder.name}`);
  };

  const showFileOptions = (file) => {
    setSelectedFile(file);
    setOptionsModalVisible(true);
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

  const startSharing = () => {
    setIsSharing(true);
    Alert.alert(
      'Sharing Started',
      `Your files are now available to nearby devices at:\nhttp://${myIp}:${serverPort}\n\nKeep this app open to continue sharing.`,
      [{ text: 'OK' }]
    );
  };

  const stopSharing = () => {
    setIsSharing(false);
    Alert.alert('Sharing Stopped', 'Your files are no longer available to other devices');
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

  const renderItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.fileCard}
      onPress={() => item.isDirectory ? openFolder(item) : null}
      onLongPress={() => showFileOptions(item)}
      activeOpacity={0.7}
    >
      <Text style={styles.fileIcon}>{getFileIcon(item.name, item.isDirectory)}</Text>
      <View style={styles.fileInfo}>
        <Text style={styles.fileName} numberOfLines={1}>{item.name}</Text>
        <View style={styles.fileMeta}>
          {!item.isDirectory && (
            <Text style={styles.fileSize}>{formatBytes(item.size)}</Text>
          )}
          {item.isDirectory && (
            <Text style={styles.fileType}>Folder</Text>
          )}
          <Text style={styles.fileSeparator}>•</Text>
          <Text style={styles.fileDate}>{formatDate(item.modificationTime)}</Text>
        </View>
      </View>
      {item.isDirectory ? (
        <Text style={styles.arrow}>→</Text>
      ) : (
        <TouchableOpacity onPress={() => shareFile(item)} style={styles.shareIconButton}>
          <Ionicons name="share-outline" size={20} color="#666" />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );

  const EmptyState = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconContainer}>
        <Ionicons name="folder-open-outline" size={70} color="#ccc" />
      </View>
      <Text style={styles.emptyText}>No shared files</Text>
      <Text style={styles.emptySubtext}>Tap "+ Add File" to share files with nearby devices</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.addButton} onPress={addFile}>
          <Ionicons name="add-circle-outline" size={20} color="white" />
          <Text style={styles.addButtonText}>Add File</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.folderButton} onPress={() => setModalVisible(true)}>
          <Ionicons name="create-outline" size={20} color="white" />
          <Text style={styles.folderButtonText}>New Folder</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.shareButton, isSharing && styles.sharingActive]} 
          onPress={isSharing ? stopSharing : startSharing}
        >
          <Ionicons 
            name={isSharing ? "close-circle-outline" : "play-circle-outline"} 
            size={20} 
            color="white" 
          />
          <Text style={styles.shareButtonText}>
            {isSharing ? 'Stop' : 'Share'}
          </Text>
        </TouchableOpacity>
      </View>

      {isSharing && (
        <View style={styles.sharingInfo}>
          <Ionicons name="wifi-outline" size={16} color="#4CAF50" />
          <Text style={styles.sharingInfoText}>
            Sharing active at http://{myIp}:{serverPort}
          </Text>
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2196F3" />
          <Text style={styles.loadingText}>Loading files...</Text>
        </View>
      ) : (
        <FlatList
          data={files}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[styles.listContent, files.length === 0 && styles.emptyContent]}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={EmptyState}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Create Folder Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create New Folder</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={styles.modalInput}
              placeholder="Folder name"
              value={newFolderName}
              onChangeText={setNewFolderName}
              autoFocus
              placeholderTextColor="#999"
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelModalButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelModalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.createModalButton]}
                onPress={createFolder}
              >
                <Text style={styles.createModalButtonText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* File Options Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={optionsModalVisible}
        onRequestClose={() => setOptionsModalVisible(false)}
      >
        <View style={styles.optionsOverlay}>
          <View style={styles.optionsContent}>
            <Text style={styles.optionsTitle}>File Options</Text>
            <Text style={styles.optionsFileName}>{selectedFile?.name}</Text>
            
            <TouchableOpacity 
              style={styles.optionButton}
              onPress={() => {
                if (selectedFile) shareFile(selectedFile);
                setOptionsModalVisible(false);
              }}
            >
              <Ionicons name="share-outline" size={22} color="#2196F3" />
              <Text style={styles.optionButtonText}>Share</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.optionButton, styles.deleteOption]}
              onPress={() => {
                setOptionsModalVisible(false);
                if (selectedFile) deleteFile(selectedFile);
              }}
            >
              <Ionicons name="trash-outline" size={22} color="#f44336" />
              <Text style={[styles.optionButtonText, styles.deleteOptionText]}>Delete</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.cancelOptionButton}
              onPress={() => setOptionsModalVisible(false)}
            >
              <Text style={styles.cancelOptionButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
    padding: 12,
    gap: 8,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  addButton: {
    flex: 2,
    backgroundColor: '#4CAF50',
    padding: 10,
    borderRadius: 10,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6
  },
  addButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 13
  },
  folderButton: {
    flex: 2,
    backgroundColor: '#FF9800',
    padding: 10,
    borderRadius: 10,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6
  },
  folderButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 13
  },
  shareButton: {
    flex: 2,
    backgroundColor: '#2196F3',
    padding: 10,
    borderRadius: 10,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6
  },
  sharingActive: {
    backgroundColor: '#f44336'
  },
  shareButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 13
  },
  sharingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 8,
    backgroundColor: '#E8F5E9',
    borderBottomWidth: 1,
    borderBottomColor: '#C8E6C9'
  },
  sharingInfoText: {
    fontSize: 11,
    color: '#4CAF50',
    fontWeight: '500'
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
  fileCard: {
    backgroundColor: 'white',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 1
  },
  fileIcon: {
    fontSize: 30,
    marginRight: 14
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
  fileType: {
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
  arrow: {
    fontSize: 18,
    color: '#2196F3'
  },
  shareIconButton: {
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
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
  modalInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    marginBottom: 20
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center'
  },
  cancelModalButton: {
    backgroundColor: '#f5f5f5'
  },
  cancelModalButtonText: {
    color: '#666',
    fontWeight: '500'
  },
  createModalButton: {
    backgroundColor: '#2196F3'
  },
  createModalButtonText: {
    color: 'white',
    fontWeight: 'bold'
  },
  optionsOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  optionsContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    width: '80%',
    padding: 20
  },
  optionsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8
  },
  optionsFileName: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 10,
    marginBottom: 8
  },
  optionButtonText: {
    fontSize: 16,
    color: '#333'
  },
  deleteOption: {
    borderTopWidth: 1,
    borderTopColor: '#eee'
  },
  deleteOptionText: {
    color: '#f44336'
  },
  cancelOptionButton: {
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
    backgroundColor: '#f5f5f5'
  },
  cancelOptionButtonText: {
    color: '#666',
    fontWeight: '500'
  }
});