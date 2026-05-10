import * as FileSystem from 'expo-file-system';
import * as Network from 'expo-network';
import AsyncStorage from '@react-native-async-storage/async-storage';

class ShareService {
  constructor() {
    this.isSharing = false;
    this.port = 8080;
    this.myIp = null;
    this.deviceName = 'My Device';
    this.sharedFolder = `${FileSystem.documentDirectory}shared/`;
    this.discoveredDevices = new Map();
    this.onDeviceDiscovered = null;
    this.onDeviceLost = null;
  }

  // Initialize the service
  async initialize() {
    try {
      // Get local IP
      const ip = await Network.getIpAddressAsync();
      this.myIp = ip;
      
      // Load saved device name
      const savedName = await AsyncStorage.getItem('deviceName');
      this.deviceName = savedName || 'My Device';
      
      // Load saved port
      const savedPort = await AsyncStorage.getItem('serverPort');
      this.port = savedPort ? parseInt(savedPort) : 8080;
      
      // Ensure shared folder exists
      const dirInfo = await FileSystem.getInfoAsync(this.sharedFolder);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(this.sharedFolder, { intermediates: true });
      }
      
      console.log('ShareService initialized:', { ip: this.myIp, port: this.port, name: this.deviceName });
      return true;
    } catch (error) {
      console.error('Initialize error:', error);
      return false;
    }
  }

  // Start sharing files
  async startSharing() {
    if (this.isSharing) return true;
    
    try {
      // Start broadcasting presence
      this.startBroadcasting();
      
      // Start listening for other devices
      this.startListening();
      
      this.isSharing = true;
      console.log('Sharing started');
      return true;
    } catch (error) {
      console.error('Start sharing error:', error);
      return false;
    }
  }

  // Stop sharing files
  async stopSharing() {
    if (!this.isSharing) return;
    
    // Stop broadcasting
    if (this.broadcastInterval) {
      clearInterval(this.broadcastInterval);
      this.broadcastInterval = null;
    }
    
    this.isSharing = false;
    console.log('Sharing stopped');
  }

  // Broadcast presence to local network
  startBroadcasting() {
    // Broadcast every 3 seconds
    this.broadcastInterval = setInterval(async () => {
      if (!this.isSharing) return;
      
      try {
        const message = {
          type: 'ANNOUNCE',
          deviceName: this.deviceName,
          deviceId: await this.getDeviceId(),
          ip: this.myIp,
          port: this.port,
          timestamp: Date.now(),
          sharedFolders: await this.getSharedFoldersList()
        };
        
        console.log('Broadcasting presence:', this.deviceName, message);
      } catch (error) {
        console.error('Broadcast error:', error);
      }
    }, 3000);
  }

  // Listen for other devices
  startListening() {
    console.log('Listening for other devices...');
    
    // Simulate device discovery for demo
    this.simulateDeviceDiscovery();
  }

  // Simulate device discovery (for demo purposes)
  simulateDeviceDiscovery() {
    const mockDevices = [
      {
        id: '1',
        name: 'Living Room TV',
        ip: '192.168.1.105',
        port: 8080,
        deviceType: 'tv',
        sharedFolders: ['Videos', 'Photos', 'Music']
      },
      {
        id: '2',
        name: 'Kitchen Tablet',
        ip: '192.168.1.110',
        port: 8080,
        deviceType: 'tablet',
        sharedFolders: ['Documents', 'Pictures']
      },
      {
        id: '3',
        name: 'Bedroom Phone',
        ip: '192.168.1.120',
        port: 8080,
        deviceType: 'phone',
        sharedFolders: ['Camera', 'Downloads']
      }
    ];
    
    setTimeout(() => {
      mockDevices.forEach(device => {
        this.discoveredDevices.set(device.id, {
          ...device,
          lastSeen: Date.now()
        });
        if (this.onDeviceDiscovered) {
          this.onDeviceDiscovered(device);
        }
      });
    }, 2000);
  }

  // Get list of files from a remote device
  async getDeviceFiles(deviceIp, devicePort = 8080) {
    try {
      console.log(`Fetching files from ${deviceIp}`);
      
      // Simulated response for demo
      return [
        { id: '1', name: 'Videos', type: 'folder', size: null },
        { id: '2', name: 'Photos', type: 'folder', size: null },
        { id: '3', name: 'movie.mp4', type: 'file', size: 250000000 },
        { id: '4', name: 'song.mp3', type: 'file', size: 5100000 },
        { id: '5', name: 'document.pdf', type: 'file', size: 2300000 }
      ];
    } catch (error) {
      console.error('Get device files error:', error);
      return [];
    }
  }

  // Get folder contents from a remote device
  async getFolderContents(deviceIp, folderPath, devicePort = 8080) {
    try {
      console.log(`Fetching folder ${folderPath} from ${deviceIp}`);
      
      // Simulated response for demo
      return [
        { id: '1', name: 'subfolder', type: 'folder', size: null },
        { id: '2', name: 'file1.txt', type: 'file', size: 1024 },
        { id: '3', name: 'image.jpg', type: 'file', size: 204800 }
      ];
    } catch (error) {
      console.error('Get folder contents error:', error);
      return [];
    }
  }

  // Download a file from a remote device
  async downloadFile(deviceIp, filename, devicePort = 8080) {
    try {
      const downloadPath = `${FileSystem.documentDirectory}downloads/${filename}`;
      
      // Ensure downloads directory exists
      const downloadDir = `${FileSystem.documentDirectory}downloads/`;
      const dirInfo = await FileSystem.getInfoAsync(downloadDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(downloadDir, { intermediates: true });
      }
      
      console.log(`Downloading ${filename} from ${deviceIp}`);
      
      // Simulate download
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Create a sample file for demo
      await FileSystem.writeAsStringAsync(downloadPath, `Sample content for ${filename}\nDownloaded from ${deviceIp}\nTime: ${new Date().toISOString()}`);
      
      return { success: true, path: downloadPath };
    } catch (error) {
      console.error('Download error:', error);
      return { success: false, error: error.message };
    }
  }

  // Get list of shared files from this device
  async getMySharedFiles() {
    try {
      const files = await FileSystem.readDirectoryAsync(this.sharedFolder);
      const items = [];
      
      for (const file of files) {
        const info = await FileSystem.getInfoAsync(this.sharedFolder + file);
        items.push({
          name: file,
          path: this.sharedFolder + file,
          size: info.size,
          isDirectory: info.isDirectory,
          modificationTime: info.modificationTime
        });
      }
      
      // Sort: folders first, then files
      return items.sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      });
    } catch (error) {
      console.error('Get shared files error:', error);
      return [];
    }
  }

  // Get list of shared folders (top level)
  async getSharedFoldersList() {
    try {
      const files = await FileSystem.readDirectoryAsync(this.sharedFolder);
      const folders = [];
      
      for (const file of files) {
        const info = await FileSystem.getInfoAsync(this.sharedFolder + file);
        if (info.isDirectory) {
          folders.push(file);
        }
      }
      
      return folders;
    } catch (error) {
      return [];
    }
  }

  // Add a file to shared folder
  async addSharedFile(sourceUri, filename) {
    try {
      const destPath = this.sharedFolder + filename;
      
      // Check if file already exists
      const exists = await FileSystem.getInfoAsync(destPath);
      if (exists.exists) {
        return { success: false, error: 'File already exists' };
      }
      
      await FileSystem.copyAsync({ from: sourceUri, to: destPath });
      return { success: true, path: destPath };
    } catch (error) {
      console.error('Add shared file error:', error);
      return { success: false, error: error.message };
    }
  }

  // Create a new folder in shared directory
  async createSharedFolder(folderName, parentPath = '') {
    try {
      const folderPath = parentPath 
        ? `${this.sharedFolder}${parentPath}/${folderName}`
        : `${this.sharedFolder}${folderName}`;
      
      await FileSystem.makeDirectoryAsync(folderPath, { intermediates: true });
      return { success: true, path: folderPath };
    } catch (error) {
      console.error('Create folder error:', error);
      return { success: false, error: error.message };
    }
  }

  // Delete a file or folder from shared directory
  async deleteSharedItem(itemPath) {
    try {
      await FileSystem.deleteAsync(itemPath, { idempotent: true });
      return { success: true };
    } catch (error) {
      console.error('Delete error:', error);
      return { success: false, error: error.message };
    }
  }

  // Get unique device ID
  async getDeviceId() {
    try {
      let deviceId = await AsyncStorage.getItem('deviceId');
      if (!deviceId) {
        deviceId = Math.random().toString(36).substring(2, 15);
        await AsyncStorage.setItem('deviceId', deviceId);
      }
      return deviceId;
    } catch (error) {
      return 'unknown';
    }
  }

  // Scan for devices on the network
  async scanForDevices(timeout = 3000) {
    this.discoveredDevices.clear();
    
    console.log('Scanning for devices...');
    
    // Simulate scan for demo
    return new Promise((resolve) => {
      setTimeout(() => {
        const devices = Array.from(this.discoveredDevices.values());
        resolve(devices);
      }, timeout);
    });
  }

  // Get all discovered devices
  getDiscoveredDevices() {
    return Array.from(this.discoveredDevices.values());
  }

  // Update device name
  async updateDeviceName(newName) {
    this.deviceName = newName;
    await AsyncStorage.setItem('deviceName', newName);
    
    // Rebroadcast with new name if sharing
    if (this.isSharing) {
      await this.stopSharing();
      await this.startSharing();
    }
  }

  // Update server port
  async updateServerPort(newPort) {
    this.port = newPort;
    await AsyncStorage.setItem('serverPort', newPort.toString());
    
    // Restart server if sharing
    if (this.isSharing) {
      await this.stopSharing();
      await this.startSharing();
    }
  }

  // Get sharing status
  getSharingStatus() {
    return {
      isSharing: this.isSharing,
      ip: this.myIp,
      port: this.port,
      deviceName: this.deviceName,
      sharedFolderPath: this.sharedFolder
    };
  }

  // Clean up resources
  destroy() {
    this.stopSharing();
    this.discoveredDevices.clear();
    this.onDeviceDiscovered = null;
    this.onDeviceLost = null;
  }
}

// Create a singleton instance
const shareService = new ShareService();
export default shareService;