import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Switch,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  TextInput,
  Modal,
  ActivityIndicator
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Network from 'expo-network';
import { Ionicons } from '@expo/vector-icons';
import shareService from '../../services/ShareService';

export default function SettingsScreen() {
  const [autoAccept, setAutoAccept] = useState(false);
  const [savePath, setSavePath] = useState('Downloads');
  const [shareOnStart, setShareOnStart] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [serverPort, setServerPort] = useState('8080');
  const [deviceName, setDeviceName] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [tempDeviceName, setTempDeviceName] = useState('');
  const [myIp, setMyIp] = useState('');
  const [storageInfo, setStorageInfo] = useState({ total: 0, free: 0, used: 0 });
  const [isSharing, setIsSharing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [theme, setTheme] = useState('light');
  const [quality, setQuality] = useState('high');

  useEffect(() => {
    loadSettings();
    getLocalIp();
    getStorageInfo();
    checkSharingStatus();
  }, []);

  const loadSettings = async () => {
    try {
      const auto = await AsyncStorage.getItem('autoAccept');
      const notif = await AsyncStorage.getItem('notifications');
      const port = await AsyncStorage.getItem('serverPort');
      const name = await AsyncStorage.getItem('deviceName');
      const shareStart = await AsyncStorage.getItem('shareOnStart');
      const lang = await AsyncStorage.getItem('language');
      const appTheme = await AsyncStorage.getItem('theme');
      const imageQuality = await AsyncStorage.getItem('imageQuality');
      
      if (auto !== null) setAutoAccept(auto === 'true');
      if (notif !== null) setNotifications(notif === 'true');
      if (port !== null) setServerPort(port);
      if (name !== null) setDeviceName(name);
      if (shareStart !== null) setShareOnStart(shareStart === 'true');
      if (lang !== null) setSelectedLanguage(lang);
      if (appTheme !== null) setTheme(appTheme);
      if (imageQuality !== null) setQuality(imageQuality);
    } catch (error) {
      console.log(error);
    }
  };

  const getLocalIp = async () => {
    try {
      const ip = await Network.getIpAddressAsync();
      setMyIp(ip);
    } catch (error) {
      setMyIp('192.168.1.xxx');
    }
  };

  const getStorageInfo = async () => {
    try {
      const totalSpace = await FileSystem.getTotalDiskCapacityAsync();
      const freeSpace = await FileSystem.getFreeDiskStorageAsync();
      setStorageInfo({
        total: totalSpace,
        free: freeSpace,
        used: totalSpace - freeSpace
      });
    } catch (error) {
      console.log(error);
    }
  };

  const checkSharingStatus = async () => {
    const status = shareService.getSharingStatus();
    setIsSharing(status.isSharing);
  };

  const saveSetting = async (key, value) => {
    await AsyncStorage.setItem(key, value.toString());
  };

  const savePort = async (port) => {
    if (port.length > 0 && parseInt(port) > 0 && parseInt(port) < 65536) {
      setServerPort(port);
      await AsyncStorage.setItem('serverPort', port);
      await shareService.updateServerPort(parseInt(port));
      Alert.alert('Success', `Server port changed to ${port}. Restart sharing for changes to take effect.`);
    } else {
      Alert.alert('Error', 'Port must be between 1 and 65535');
    }
  };

  const saveDeviceName = async () => {
    if (tempDeviceName.trim()) {
      setDeviceName(tempDeviceName);
      await AsyncStorage.setItem('deviceName', tempDeviceName);
      await shareService.updateDeviceName(tempDeviceName);
      setModalVisible(false);
      Alert.alert('Success', `Device name changed to "${tempDeviceName}"`);
    }
  };

  const toggleSharing = async () => {
    setLoading(true);
    try {
      if (isSharing) {
        await shareService.stopSharing();
        setIsSharing(false);
        Alert.alert('Sharing Stopped', 'Your files are no longer shared');
      } else {
        const success = await shareService.startSharing();
        if (success) {
          setIsSharing(true);
          Alert.alert('Sharing Started', `Your files are available at http://${myIp}:${serverPort}`);
        } else {
          Alert.alert('Error', 'Failed to start sharing');
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to toggle sharing');
    } finally {
      setLoading(false);
    }
  };

  const clearDownloads = async () => {
    Alert.alert(
      'Clear Downloads',
      'Are you sure you want to delete all downloaded files?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const downloadDir = `${FileSystem.documentDirectory}downloads/`;
              const dirExists = await FileSystem.getInfoAsync(downloadDir);
              
              if (dirExists.exists) {
                const files = await FileSystem.readDirectoryAsync(downloadDir);
                let deletedCount = 0;
                for (const file of files) {
                  await FileSystem.deleteAsync(downloadDir + file);
                  deletedCount++;
                }
                Alert.alert('Success', `Deleted ${deletedCount} files`);
              } else {
                Alert.alert('Info', 'No downloads folder found');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to clear downloads');
            }
          }
        }
      ]
    );
  };

  const clearSharedFiles = async () => {
    Alert.alert(
      'Clear Shared Files',
      'This will delete all files from your shared folder. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: async () => {
            try {
              const sharedDir = `${FileSystem.documentDirectory}shared/`;
              const dirExists = await FileSystem.getInfoAsync(sharedDir);
              
              if (dirExists.exists) {
                const files = await FileSystem.readDirectoryAsync(sharedDir);
                let deletedCount = 0;
                for (const file of files) {
                  await FileSystem.deleteAsync(sharedDir + file);
                  deletedCount++;
                }
                Alert.alert('Success', `Deleted ${deletedCount} files/folders`);
              } else {
                Alert.alert('Info', 'No shared folder found');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to clear shared files');
            }
          }
        }
      ]
    );
  };

  const clearCache = async () => {
    Alert.alert(
      'Clear Cache',
      'This will clear temporary files. Your downloads and shared files will not be affected.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          onPress: async () => {
            try {
              const cacheDir = `${FileSystem.cacheDirectory}`;
              const files = await FileSystem.readDirectoryAsync(cacheDir);
              let clearedCount = 0;
              for (const file of files) {
                await FileSystem.deleteAsync(cacheDir + file);
                clearedCount++;
              }
              Alert.alert('Success', `Cleared ${clearedCount} cache files`);
            } catch (error) {
              Alert.alert('Error', 'Failed to clear cache');
            }
          }
        }
      ]
    );
  };

  const resetAllSettings = async () => {
    Alert.alert(
      'Reset All Settings',
      'This will reset all settings to default values. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.clear();
            setAutoAccept(false);
            setNotifications(true);
            setServerPort('8080');
            setDeviceName('');
            setShareOnStart(false);
            setSelectedLanguage('en');
            setTheme('light');
            setQuality('high');
            await shareService.updateDeviceName('My Device');
            await shareService.updateServerPort(8080);
            Alert.alert('Success', 'All settings have been reset');
          }
        }
      ]
    );
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getStoragePercentage = () => {
    if (storageInfo.total === 0) return 0;
    return ((storageInfo.used / storageInfo.total) * 100).toFixed(1);
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Sharing Status Card */}
      <View style={styles.statusCard}>
        <View style={styles.statusHeader}>
          <Ionicons name={isSharing ? "wifi" : "wifi-outline"} size={24} color={isSharing ? "#4CAF50" : "#666"} />
          <Text style={styles.statusTitle}>Sharing Status</Text>
        </View>
        <Text style={styles.statusText}>
          {isSharing ? 'Actively sharing files' : 'Not sharing'}
        </Text>
        {isSharing && (
          <Text style={styles.statusUrl}>http://{myIp}:{serverPort}</Text>
        )}
        <TouchableOpacity 
          style={[styles.sharingToggleButton, isSharing && styles.sharingActiveButton]}
          onPress={toggleSharing}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text style={styles.sharingToggleText}>
              {isSharing ? 'Stop Sharing' : 'Start Sharing'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Device Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📱 Device</Text>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Device Name</Text>
          <TouchableOpacity onPress={() => {
            setTempDeviceName(deviceName || 'My Device');
            setModalVisible(true);
          }}>
            <Text style={styles.infoValueLink}>{deviceName || 'My Device'} ✏️</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Local IP</Text>
          <Text style={styles.infoValue}>{myIp}</Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Server Port</Text>
          <TextInput
            style={styles.portInput}
            value={serverPort}
            onChangeText={savePort}
            keyboardType="numeric"
            maxLength={5}
          />
        </View>
      </View>

      {/* Sharing Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🔗 Sharing Preferences</Text>
        
        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>Auto-accept transfers</Text>
          <Switch
            value={autoAccept}
            onValueChange={(val) => {
              setAutoAccept(val);
              saveSetting('autoAccept', val);
            }}
            trackColor={{ false: '#ddd', true: '#2196F3' }}
          />
        </View>
        
        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>Share on app start</Text>
          <Switch
            value={shareOnStart}
            onValueChange={(val) => {
              setShareOnStart(val);
              saveSetting('shareOnStart', val);
            }}
            trackColor={{ false: '#ddd', true: '#2196F3' }}
          />
        </View>
        
        <View style={styles.settingRow}>
          <Text style={styles.settingLabel}>Notifications</Text>
          <Switch
            value={notifications}
            onValueChange={(val) => {
              setNotifications(val);
              saveSetting('notifications', val);
            }}
            trackColor={{ false: '#ddd', true: '#2196F3' }}
          />
        </View>
      </View>

      {/* Media Quality Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🖼️ Media Quality</Text>
        
        <View style={styles.optionRow}>
          <TouchableOpacity 
            style={[styles.qualityOption, quality === 'high' && styles.qualityOptionActive]}
            onPress={() => {
              setQuality('high');
              saveSetting('imageQuality', 'high');
            }}
          >
            <Text style={[styles.qualityText, quality === 'high' && styles.qualityTextActive]}>High</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.qualityOption, quality === 'medium' && styles.qualityOptionActive]}
            onPress={() => {
              setQuality('medium');
              saveSetting('imageQuality', 'medium');
            }}
          >
            <Text style={[styles.qualityText, quality === 'medium' && styles.qualityTextActive]}>Medium</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.qualityOption, quality === 'low' && styles.qualityOptionActive]}
            onPress={() => {
              setQuality('low');
              saveSetting('imageQuality', 'low');
            }}
          >
            <Text style={[styles.qualityText, quality === 'low' && styles.qualityTextActive]}>Low</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Storage Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>💾 Storage</Text>
        
        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{formatBytes(storageInfo.total)}</Text>
            <Text style={styles.statLabel}>Total Space</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{formatBytes(storageInfo.free)}</Text>
            <Text style={styles.statLabel}>Free Space</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{formatBytes(storageInfo.used)}</Text>
            <Text style={styles.statLabel}>Used Space</Text>
          </View>
        </View>
        
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${getStoragePercentage()}%` }]} />
        </View>
        <Text style={styles.progressText}>{getStoragePercentage()}% used</Text>
        
        <TouchableOpacity style={styles.actionButton} onPress={clearDownloads}>
          <Ionicons name="trash-outline" size={18} color="#2196F3" />
          <Text style={styles.actionButtonText}>Clear Downloads</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.actionButton} onPress={clearSharedFiles}>
          <Ionicons name="folder-open-outline" size={18} color="#FF9800" />
          <Text style={[styles.actionButtonText, { color: '#FF9800' }]}>Clear Shared Files</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.actionButton} onPress={clearCache}>
          <Ionicons name="refresh-outline" size={18} color="#666" />
          <Text style={[styles.actionButtonText, { color: '#666' }]}>Clear Cache</Text>
        </TouchableOpacity>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Downloads Path</Text>
          <Text style={styles.infoValueMono} numberOfLines={1}>{FileSystem.documentDirectory}downloads/</Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Shared Files Path</Text>
          <Text style={styles.infoValueMono} numberOfLines={1}>{FileSystem.documentDirectory}shared/</Text>
        </View>
      </View>

      {/* About Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>ℹ️ About</Text>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>App Name</Text>
          <Text style={styles.infoValue}>RoomShare</Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Version</Text>
          <Text style={styles.infoValue}>1.0.0 (build 1)</Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Platform</Text>
          <Text style={styles.infoValue}>Expo / React Native</Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>App Data</Text>
          <Text style={styles.infoValueMono} numberOfLines={2}>{FileSystem.documentDirectory}</Text>
        </View>
      </View>

      {/* Danger Zone */}
      <View style={[styles.section, styles.dangerZone]}>
        <Text style={styles.dangerTitle}>⚠️ Danger Zone</Text>
        
        <TouchableOpacity style={styles.dangerButton} onPress={resetAllSettings}>
          <Ionicons name="refresh-circle-outline" size={20} color="#f44336" />
          <Text style={styles.dangerButtonText}>Reset All Settings</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>RoomShare • Local P2P Sharing</Text>
        <Text style={styles.footerSubtext}>All transfers are direct • No cloud servers</Text>
      </View>

      {/* Modal for editing device name */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Device Name</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>Other devices will see this name</Text>
            
            <TextInput
              style={styles.modalInput}
              value={tempDeviceName}
              onChangeText={setTempDeviceName}
              placeholder="Enter device name"
              autoFocus
              maxLength={30}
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
                style={[styles.modalButton, styles.saveModalButton]}
                onPress={saveDeviceName}
              >
                <Text style={styles.saveModalButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5'
  },
  statusCard: {
    backgroundColor: 'white',
    marginTop: 20,
    marginHorizontal: 15,
    padding: 20,
    borderRadius: 12,
    elevation: 2,
    alignItems: 'center'
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333'
  },
  statusText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8
  },
  statusUrl: {
    fontSize: 12,
    color: '#2196F3',
    fontFamily: 'monospace',
    marginBottom: 15
  },
  sharingToggleButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 25,
    paddingVertical: 10,
    borderRadius: 25,
    minWidth: 140,
    alignItems: 'center'
  },
  sharingActiveButton: {
    backgroundColor: '#f44336'
  },
  sharingToggleText: {
    color: 'white',
    fontWeight: 'bold'
  },
  section: {
    backgroundColor: 'white',
    marginTop: 15,
    marginHorizontal: 15,
    padding: 15,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  settingLabel: {
    fontSize: 14,
    color: '#333'
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  actionButtonText: {
    fontSize: 14,
    color: '#2196F3'
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0'
  },
  infoLabel: {
    fontSize: 13,
    color: '#666'
  },
  infoValue: {
    fontSize: 13,
    color: '#333',
    fontWeight: '500'
  },
  infoValueLink: {
    fontSize: 13,
    color: '#2196F3',
    fontWeight: '500'
  },
  infoValueMono: {
    fontSize: 10,
    color: '#999',
    fontFamily: 'monospace',
    flex: 1,
    textAlign: 'right'
  },
  portInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    width: 80,
    textAlign: 'center',
    fontSize: 13,
    color: '#333'
  },
  optionRow: {
    flexDirection: 'row',
    gap: 10
  },
  qualityOption: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: '#f5f5f5'
  },
  qualityOptionActive: {
    backgroundColor: '#2196F3'
  },
  qualityText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500'
  },
  qualityTextActive: {
    color: 'white'
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  statBox: {
    flex: 1,
    alignItems: 'center'
  },
  statValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2196F3'
  },
  statLabel: {
    fontSize: 10,
    color: '#999',
    marginTop: 4
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    marginVertical: 10,
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2196F3',
    borderRadius: 4
  },
  progressText: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
    marginBottom: 15
  },
  dangerZone: {
    borderWidth: 1,
    borderColor: '#ffcdd2',
    backgroundColor: '#fff5f5'
  },
  dangerTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#f44336',
    marginBottom: 12
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#ffebee',
    padding: 12,
    borderRadius: 8
  },
  dangerButtonText: {
    color: '#f44336',
    fontWeight: 'bold',
    fontSize: 14
  },
  footer: {
    padding: 20,
    alignItems: 'center',
    marginBottom: 30
  },
  footerText: {
    fontSize: 12,
    color: '#999',
    fontWeight: '500'
  },
  footerSubtext: {
    fontSize: 10,
    color: '#bbb',
    marginTop: 4
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)'
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    width: '85%'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333'
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#999',
    marginBottom: 20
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
  saveModalButton: {
    backgroundColor: '#2196F3'
  },
  saveModalButtonText: {
    color: 'white',
    fontWeight: 'bold'
  }
});