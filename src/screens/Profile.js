
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Alert,
  ScrollView,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import auth from '@react-native-firebase/auth';
import database from '@react-native-firebase/database';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';



const AVATAR_FALLBACK = 'https://i.pravatar.cc/200?img=12';
const STORAGE_USER_KEY = 'SHOPAPP_USER';

export default function ProfileScreen({ navigation }) {
  const [user, setUser] = useState(null);

 
  const [editOpen, setEditOpen] = useState(false);
  const [name, setName]   = useState('');
  const [email, setEmail] = useState('');
  const [image, setImage] = useState(''); 
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsub = navigation.addListener('focus', loadUser);
    loadUser();
    return unsub;
    
  }, []);

  const loadUser = async () => {
    try {
      const u = auth().currentUser;
      if (!u) {
        setUser(null);
        return;
      }
      
      const snap = await database().ref(`users/${u.uid}/profile`).once('value');
      const profile = snap.val() || {
        uid: u.uid,
        name: u.displayName || 'User',
        email: u.email || '',
        photoURL: u.photoURL || '',
      };
      setUser({
        uid: u.uid,
        name: profile.name,
        email: profile.email,
        image: profile.photoURL || '',
      });
      await AsyncStorage.setItem(STORAGE_USER_KEY, JSON.stringify({
        uid: u.uid, name: profile.name, email: profile.email, photoURL: profile.photoURL || '',
      }));
    } catch (e) {
      console.warn('profile read user err', e);
     
      const raw = await AsyncStorage.getItem(STORAGE_USER_KEY);
      const cached = raw ? JSON.parse(raw) : null;
      setUser(cached ? {
        uid: cached.uid,
        name: cached.name,
        email: cached.email,
        image: cached.photoURL || '',
      } : null);
    }
  };

  const openEdit = () => {
    setName(user?.name || '');
    setEmail(user?.email || '');
    setImage(user?.image || '');
    setEditOpen(true);
  };


  const ensurePhotoPerms = async () => {
    if (Platform.OS !== 'android') return true;
    if (Platform.Version >= 33) {
      const res = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES
      );
      return res === PermissionsAndroid.RESULTS.GRANTED;
    }
    const res = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE
    );
    return res === PermissionsAndroid.RESULTS.GRANTED;
  };

  const ensureCameraPerms = async () => {
    if (Platform.OS !== 'android') return true;
    const res = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CAMERA
    );
    return res === PermissionsAndroid.RESULTS.GRANTED;
  };

  // Pickers
  const pickFromGallery = async () => {
    const ok = await ensurePhotoPerms();
    if (!ok) {
      Alert.alert('Permission required', 'Please allow Photos permission to continue.');
      return;
    }
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
      includeExtra: false,
    });
    if (result.didCancel) return;
    const uri = result.assets?.[0]?.uri;
    if (uri) setImage(uri);
  };

  const takePhoto = async () => {
    const ok = await ensureCameraPerms();
    if (!ok) {
      Alert.alert('Permission required', 'Please allow Camera permission to continue.');
      return;
    }
    const result = await launchCamera({
      mediaType: 'photo',
      saveToPhotos: true,
      includeExtra: false,
    });
    if (result.didCancel) return;
    const uri = result.assets?.[0]?.uri;
    if (uri) setImage(uri);
  };

  const saveEdit = async () => {
    const u = auth().currentUser;
    if (!u) return Alert.alert('Not logged in');
    if (!name.trim()) return Alert.alert('Validation', 'Please enter a name.');
    if (!email.trim() || !email.includes('@'))
      return Alert.alert('Validation', 'Please enter a valid email.');

    setSaving(true);
    try {
     
      const profileRef = database().ref(`users/${u.uid}/profile`);
      await profileRef.update({
        name: name.trim(),
        email: email.trim(),
        emailLower: email.trim().toLowerCase(),
        photoURL: image?.trim() || '',
      });

      
      await u.updateProfile({ displayName: name.trim(), photoURL: image?.trim() || null });

      const updated = { uid: u.uid, name: name.trim(), email: email.trim(), image: image?.trim() || '' };
      setUser(updated);
      await AsyncStorage.setItem(STORAGE_USER_KEY, JSON.stringify({
        uid: u.uid, name: updated.name, email: updated.email, photoURL: updated.image
      }));

      setEditOpen(false);
      Alert.alert('Saved', 'Profile updated successfully.');
    } catch (e) {
      console.warn('profile update error', e);
      Alert.alert('Update failed', e?.message || 'Could not update your profile.');
    } finally {
      setSaving(false);
    }
  };

  const logout = async () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            try { await GoogleSignin.signOut(); } catch {}
            try { await auth().signOut(); } catch {}
            await AsyncStorage.removeItem(STORAGE_USER_KEY);
          } catch (e) {
            console.warn('Logout error', e);
          } finally {
           // navigation.replace('Login');
          }
        },
      },
    ]);
  };

  const Row = ({ title, subtitle, onPress, right = 'chevron-forward' }) => (
    <TouchableOpacity style={styles.row} activeOpacity={0.85} onPress={onPress}>
      <View>
        <Text style={styles.rowTitle}>{title}</Text>
        {!!subtitle && <Text style={styles.rowSub}>{subtitle}</Text>}
      </View>
      <Icon name={right} size={20} color="#999" />
    </TouchableOpacity>
  );

  const avatarUrl = (user?.image && user.image.trim()) ? user.image : AVATAR_FALLBACK;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={{ paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
       
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My profile</Text>
          <TouchableOpacity onPress={() => { /* optional search */ }}>
            <Icon name="search" size={22} color="#111" />
          </TouchableOpacity>
         
        </View>

       
        <View style={styles.userCard}>
          <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          <View style={{ marginLeft: 16, flex: 1 }}>
            <Text style={styles.nameText}>{user?.name || 'Guest user'}</Text>
            <Text style={styles.emailText}>{user?.email || 'guest@example.com'}</Text>
          </View>

          <TouchableOpacity style={styles.editBtn} onPress={openEdit} activeOpacity={0.9}>
            <Icon name="create-outline" size={18} color="#fff" />
            <Text style={styles.editText}>Edit</Text>
          </TouchableOpacity>
        </View>

        
        <View style={styles.listWrap}>
          <Row title="My orders" subtitle="Already have 12 orders" onPress={() => Alert.alert('Orders', 'Orders screen')} />
          <Row title="Shipping addresses" subtitle="3 addresses" onPress={() => Alert.alert('Addresses', 'Addresses screen')} />
          <Row title="Payment methods" subtitle="Visa **34" onPress={() => Alert.alert('Payments', 'Payments screen')} />
          <Row title="Promocodes" subtitle="You have special promocodes" onPress={() => Alert.alert('Promocodes', 'Promos screen')} />
          <Row title="My reviews" subtitle="Reviews for 4 items" onPress={() => Alert.alert('Reviews', 'Reviews screen')} />
          <Row title="Settings" subtitle="Notifications, password" onPress={() => Alert.alert('Settings', 'Settings screen')} />
        </View>
      </ScrollView>

      
      <View style={styles.footer}>
        <TouchableOpacity style={styles.logoutBtn} onPress={logout} activeOpacity={0.9}>
          <Text style={styles.logoutText}>LOG OUT</Text>
        </TouchableOpacity>
      </View>

     
      <Modal visible={editOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalSheet}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setEditOpen(false)}>
                <Icon name="close" size={22} color="#111" />
              </TouchableOpacity>
            </View>

            
            <View style={styles.previewRow}>
              <Image
                source={{ uri: image?.trim() ? image : avatarUrl }}
                style={styles.previewAvatar}
              />
              <Text style={styles.previewHint}>Pick an image or paste a URL</Text>
            </View>

           
            <View style={styles.pickerRow}>
              <TouchableOpacity style={styles.pickerBtn} onPress={pickFromGallery}>
                <Icon name="images-outline" size={18} color="#111" />
                <Text style={styles.pickerText}>Gallery</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.pickerBtn} onPress={takePhoto}>
                <Icon name="camera-outline" size={18} color="#111" />
                <Text style={styles.pickerText}>Camera</Text>
              </TouchableOpacity>
            </View>

         
            <View style={styles.inputCard}>
              <Text style={styles.inputLabel}>Image URL (optional)</Text>
              <TextInput
                value={image}
                onChangeText={setImage}
                placeholder="https://example.com/avatar.jpg (or leave picked)"
                autoCapitalize="none"
                style={styles.input}
              />
            </View>

            <View style={styles.inputCard}>
              <Text style={styles.inputLabel}>Name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                style={styles.input}
              />
            </View>

            <View style={styles.inputCard}>
              <Text style={styles.inputLabel}>Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.input}
              />
            </View>

            <TouchableOpacity
              style={[styles.saveBtn, saving && { opacity: 0.7 }]}
              onPress={saveEdit}
              disabled={saving}
              activeOpacity={0.9}
            >
              <Text style={styles.saveText}>{saving ? 'Saving…' : 'Save changes'}</Text>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  content: { flex: 1 },

  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 40, fontWeight: '900', color: '#111' },

  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#eee' },
  nameText: { fontSize: 22, fontWeight: '800', color: '#111' },
  emailText: { color: '#9a9a9a', marginTop: 4 },

  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  editText: { color: '#fff', fontWeight: '700', marginLeft: 6 },

  listWrap: {
    marginTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#eee',
  },
  row: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#eee',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowTitle: { fontSize: 22, fontWeight: '800', color: '#111' },
  rowSub: { color: '#9a9a9a', marginTop: 6 },

  footer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#eee',
    backgroundColor: '#fff',
  },
  logoutBtn: {
    backgroundColor: '#D9342A',
    paddingVertical: 18,
    borderRadius: 40,
    alignItems: 'center',
    shadowColor: '#D9342A',
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 12,
    elevation: 6,
  },
  logoutText: { color: '#fff', fontWeight: '800', fontSize: 16 },

  // modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.28)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#111' },

  previewRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  previewAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#eee' },
  previewHint: { marginLeft: 12, color: '#777' },

  pickerRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f3f3f3',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  pickerText: { color: '#111', fontWeight: '700' },

  inputCard: {
    backgroundColor: '#fff',
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 2,
  },
  inputLabel: { color: '#bfbfbf', marginBottom: 6 },
  input: { paddingVertical: 6, fontSize: 16, color: '#111' },

  saveBtn: {
    marginTop: 16,
    backgroundColor: '#111',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveText: { color: '#fff', fontWeight: '800' },
});
