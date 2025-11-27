
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, Alert, TouchableWithoutFeedback, Keyboard
} from 'react-native';
import { Formik } from 'formik';
import * as Yup from 'yup';
import Icon from 'react-native-vector-icons/Ionicons';

import auth from '@react-native-firebase/auth';
import { dbRoot } from '../config/firebase';
import { setStoredUser } from '../utils/userStore';

import { GoogleAuthProvider, getAuth, signInWithCredential } from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { GOOGLE_WEB_CLIENT_ID } from '../config/auth';

const LoginSchema = Yup.object().shape({
  email: Yup.string().email('Invalid').required('Required'),
  password: Yup.string().min(6, 'Min 6 chars').required('Required'),
});

export default function LoginScreen({ navigation }) {
  const [showPassword, setShowPassword] = useState(false);

  const cacheProfileLocally = async (uid) => {
    const snap = await dbRoot().child(`users/${uid}/profile`).once('value');
    const profile = snap.val() || {};
    await setStoredUser({ id: uid, ...profile });
  };

  const handleLogin = async (values, actions) => {
    try {
      const cred = await auth().signInWithEmailAndPassword(values.email.trim(), values.password);
      await cacheProfileLocally(cred.user.uid);
      actions.setSubmitting(false);
    } catch (err) {
      actions.setSubmitting(false);
      Alert.alert('Login failed', err?.message || String(err));
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      if (!GOOGLE_WEB_CLIENT_ID || GOOGLE_WEB_CLIENT_ID.includes('PASTE_')) {
        Alert.alert('Setup needed', 'Put your Web client ID in src/config/auth.js');
        return;
      }
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      try { await GoogleSignin.signOut(); } catch {}
      const result = await GoogleSignin.signIn();
      const idToken = result?.data?.idToken ?? result?.idToken ?? null;
      if (!idToken) throw new Error('No ID token returned from Google Sign-In');

      const credential = GoogleAuthProvider.credential(idToken);
      await signInWithCredential(getAuth(), credential);
    } catch (err) {
      Alert.alert('Google sign-in failed', err?.message || String(err));
    }
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, backgroundColor: '#fff' }}
      >
        <View style={{ paddingHorizontal: 20, paddingTop: 28 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.title}>Login</Text>
          </View>

          <Formik
            initialValues={{ email: '', password: '' }}
            validationSchema={LoginSchema}
            onSubmit={handleLogin}
            validateOnBlur
            validateOnChange
          >
            {({ handleChange, handleBlur, handleSubmit, values, errors, touched, isSubmitting }) => (
              <>
                {/* Email */}
                <View style={styles.inputCard}>
                  <Text style={styles.inputLabel}>Email</Text>
                  <View
                    style={[
                      styles.inputRowBox,
                      touched.email && errors.email ? styles.errorBox : null
                    ]}
                  >
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      placeholder="Email"
                      value={values.email}
                      onChangeText={handleChange('email')}
                      onBlur={handleBlur('email')}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      autoCorrect={false}
                      returnKeyType="next"
                      blurOnSubmit={false}
                      onSubmitEditing={() => Keyboard.dismiss()}
                    />
                    {touched.email && !errors.email && values.email.length > 3 ? (
                      <Icon name="checkmark-circle" size={22} color="#2ecc71" />
                    ) : null}
                  </View>
                  {touched.email && !!errors.email && <Text style={styles.err}>{errors.email}</Text>}
                </View>

                {/* Password with eye toggle */}
                <View style={styles.inputCard}>
                  <Text style={styles.inputLabel}>Password</Text>
                  <View
                    style={[
                      styles.inputRowBox,
                      touched.password && errors.password ? styles.errorBox : null
                    ]}
                  >
                    <TextInput
                      style={[styles.input, { flex: 1 }]}
                      placeholder="Password"
                      secureTextEntry={!showPassword}
                      value={values.password}
                      onChangeText={handleChange('password')}
                      onBlur={handleBlur('password')}
                      autoCorrect={false}
                      autoCapitalize="none"
                      returnKeyType="done"
                      blurOnSubmit
                      onSubmitEditing={() => {
                        Keyboard.dismiss();
                        handleSubmit();
                      }}
                    />
                    <TouchableOpacity
                      onPress={() => setShowPassword(s => !s)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                    >
                      <Icon name={showPassword ? 'eye-off' : 'eye'} size={22} color="#666" />
                    </TouchableOpacity>
                  </View>
                  {touched.password && !!errors.password && <Text style={styles.err}>{errors.password}</Text>}
                </View>

                <TouchableOpacity
                  style={[styles.primaryBtn, isSubmitting && { opacity: 0.6 }]}
                  onPress={handleSubmit}
                  disabled={isSubmitting}
                >
                  <Text style={styles.primaryText}>{isSubmitting ? 'Logging in…' : 'LOGIN'}</Text>
                </TouchableOpacity>

                <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 24 }}>
                  <Text style={{ color: '#333' }}>Don't have an account?</Text>
                  <TouchableOpacity onPress={() => navigation.navigate('SignUp')}>
                    <Text style={{ color: '#D9342A', fontWeight: '700' }}> Sign up</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </Formik>

          <View style={{ marginTop: 50, alignItems: 'center' }}>
            <Text style={{ color: '#333', marginBottom: 18 }}>Or login with Google</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
              <TouchableOpacity onPress={handleGoogleSignIn} style={styles.socialBtn}>
                <Icon name="logo-google" size={28} color="#DB4437" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 52, fontWeight: '800', marginBottom: 8, color: '#111' },
  inputCard: {
    backgroundColor: '#fff',
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 12,
    elevation: 3,
  },
  inputLabel: { color: '#bfbfbf', marginBottom: 6 },

  // NEW: full-width, fixed-height input container so the red border wraps the whole area
  inputRowBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#eee', // subtle default
    backgroundColor: '#fff',
  },
  errorBox: {
    borderColor: '#D9342A',
  },

  input: { paddingVertical: 10, fontSize: 16 },
  err: { marginTop: 6, color: '#D9342A' },

  primaryBtn: {
    marginTop: 26,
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
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  socialBtn: {
    width: 84,
    height: 64,
    backgroundColor: '#fff',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 10,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 3,
  },
});


