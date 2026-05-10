import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Animated,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Network from 'expo-network';
import { LinearGradient } from 'expo-linear-gradient';

export default function DevicesScreen() {
  const router = useRouter();
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [myIp, setMyIp] = useState('');
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  // Royal Theme Colors (Light)
  const theme = {
    primary: '#0055FF',
    secondary: '#3B82F6',
    background: '#F8FAFC',
    card: '#FFFFFF',
    textPrimary: '#1E293B',
    textSecondary: '#64748B',
    border: '#E2E8F0',
    success: '#10B981',
  };

  useEffect(() => {
    getLocalIp();
    scanDevices();
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 20,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const getLocalIp = async () => {
    try {
      const ip = await Network.getIpAddressAsync();
      setMyIp(ip);
    } catch (error) {
      setMyIp('192.168.1.xxx');
    }
  };

  const scanDevices = () => {
    setLoading(true);
    setTimeout(() => {
      const mockDevices = [
        { id: '1', name: 'Living Room TV', ip: '192.168.1.105', type: 'tv', signal: 95, files: 124 },
        { id: '2', name: 'Kitchen Tablet', ip: '192.168.1.110', type: 'tablet', signal: 87, files: 45 },
        { id: '3', name: 'Bedroom Phone', ip: '192.168.1.120', type: 'phone', signal: 92, files: 89 },
        { id: '4', name: 'Office Laptop', ip: '192.168.1.130', type: 'laptop', signal: 78, files: 234 },
      ];
      setDevices(mockDevices);
      setLoading(false);
      setRefreshing(false);
    }, 1200);
  };

  const onRefresh = () => {
    setRefreshing(true);
    scanDevices();
  };

  const getDeviceIcon = (type) => {
    const icons = { tv: '📺', tablet: '📱', phone: '📲', laptop: '💻' };
    return icons[type] || '📡';
  };

  const selectDevice = (device) => {
    router.push({
      pathname: `/devices/${device.id}`,
      params: { name: device.name, ip: device.ip, type: device.type }
    });
  };

  const DeviceCard = ({ item, index }) => {
    const cardScale = useRef(new Animated.Value(0.95)).current;
    
    useEffect(() => {
      Animated.spring(cardScale, {
        toValue: 1,
        delay: index * 50,
        useNativeDriver: true,
      }).start();
    }, []);

    return (
      <Animated.View style={[styles.deviceCardWrapper, { transform: [{ scale: cardScale }] }]}>
        <TouchableOpacity onPress={() => selectDevice(item)} activeOpacity={0.8}>
          <View style={styles.deviceCard}>
            <View style={styles.deviceHeader}>
              <View style={styles.deviceIconContainer}>
                <Text style={styles.deviceIcon}>{getDeviceIcon(item.type)}</Text>
              </View>
              <View style={styles.signalBadge}>
                <View style={[styles.signalDot, { backgroundColor: theme.success }]} />
                <Text style={styles.signalText}>{item.signal}%</Text>
              </View>
            </View>
            
            <Text style={styles.deviceName}>{item.name}</Text>
            <Text style={styles.deviceIp}>{item.ip}</Text>
            
            <View style={styles.deviceStats}>
              <Text style={styles.statText}>📄 {item.files} files</Text>
              <Text style={styles.statText}>🛡️ Encrypted</Text>
            </View>
            
            <LinearGradient
              colors={[theme.primary, theme.secondary]}
              style={styles.connectButton}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.connectButtonText}>Browse Files</Text>
            </LinearGradient>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const HeaderSection = () => (
    <LinearGradient
      colors={[theme.primary, theme.secondary]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.headerSection}
    >
      <View style={styles.networkInfo}>
        <Text style={styles.networkLabel}>CONNECTED NETWORK</Text>
        <Text style={styles.networkIp}>{myIp}</Text>
      </View>
      <TouchableOpacity onPress={scanDevices} style={styles.scanButton}>
        <Text style={styles.scanButtonText}>⟳ Refresh</Text>
      </TouchableOpacity>
    </LinearGradient>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={styles.loadingText}>Scanning Network...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <HeaderSection />
      <Animated.FlatList
        data={devices}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => <DeviceCard item={item} index={index} />}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        style={{ opacity: fadeAnim, transform: [{ scale: scaleAnim }] }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  headerSection: {
    margin: 16,
    padding: 20,
    borderRadius: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#0055FF',
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  networkLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 1,
  },
  networkIp: {
    fontSize: 20,
    color: '#fff',
    fontWeight: 'bold',
    marginTop: 2,
  },
  scanButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  scanButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  listContent: {
    padding: 16,
    paddingTop: 0,
    paddingBottom: 100, // Space for the Tab Bar
  },
  deviceCardWrapper: {
    marginBottom: 16,
  },
  deviceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10 },
      android: { elevation: 3 },
    }),
  },
  deviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  deviceIconContainer: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deviceIcon: { fontSize: 28 },
  signalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
  },
  signalDot: { width: 6, height: 6, borderRadius: 3 },
  signalText: { fontSize: 11, fontWeight: 'bold', color: '#64748B' },
  deviceName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 2,
  },
  deviceIp: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 14,
  },
  deviceStats: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
  },
  statText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  connectButton: {
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  connectButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  loadingText: {
    color: '#1E293B',
    marginTop: 16,
    fontWeight: '600',
  },
});