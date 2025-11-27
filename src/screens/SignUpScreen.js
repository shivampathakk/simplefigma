
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, Alert, Modal,
  TouchableWithoutFeedback, Keyboard, StatusBar
} from 'react-native';
import { Formik } from 'formik';
import * as Yup from 'yup';
import Icon from 'react-native-vector-icons/Ionicons';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

import auth from '@react-native-firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dbRoot } from '../config/firebase';

const SignupSchema = Yup.object().shape({
  name: Yup.string().min(2, 'Too short').required('Required'),
  email: Yup.string().email('Invalid').required('Required'),
  password: Yup.string()
    .min(6, 'Min 6 chars')
    .matches(
      /^(?=.*[A-Z])(?=.*[!@#$%^&*()_\-+={}[\]|;:'",.<>/?`~])\S{6,}$/,
      'Must include 1 uppercase, 1 special, and no spaces'
    )
    .required('Required'),
});

const PENDING_KEY = 'SIGNUP_PENDING';

export default function SignUpScreen({ navigation }) {
  const [successOpen, setSuccessOpen] = useState(false);
  const [successName, setSuccessName] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const ensureProfile = async (fbUser, name) => {
    const uid = fbUser.uid;
    const ref = dbRoot().child(`users/${uid}/profile`);
    const snap = await ref.once('value');
    if (!snap.exists()) {
      await ref.set({
        name: name || fbUser.displayName || '',
        email: fbUser.email || '',
        image: '',
        createdAt: Date.now(),
      });
    } else if (name && !snap.val()?.name) {
      await ref.update({ name });
    }
    const final = await ref.once('value');
    return final.val() || {};
  };

  const handleSignUp = async (values, actions) => {
    try {
      const email = values.email.trim();
      const password = values.password;
      const name = values.name.trim();

      await AsyncStorage.setItem(PENDING_KEY, '1');

      const cred = await auth().createUserWithEmailAndPassword(email, password);
      const prof = await ensureProfile(cred.user, name);

      await auth().signOut();

      await AsyncStorage.removeItem(PENDING_KEY);
      setSuccessName(prof.name || name);
      setSuccessOpen(true);

      actions.resetForm();
      actions.setSubmitting(false);
    } catch (e) {
      actions.setSubmitting(false);
      await AsyncStorage.removeItem(PENDING_KEY);
      Alert.alert('Signup failed', e?.message || String(e));
    }
  };

  const goToLogin = () => {
    setSuccessOpen(false);
    navigation.navigate('Login');
  };

  const verticalOffset = Platform.select({ ios: 0, android: (StatusBar.currentHeight || 0) + 8 });

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={verticalOffset}
        style={{ flex: 1, backgroundColor: '#fff' }}
      >
        <KeyboardAwareScrollView
          enableOnAndroid
          enableAutomaticScroll
          extraScrollHeight={24}
          extraHeight={24}
          keyboardOpeningTime={0}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 28, paddingBottom: 28, flexGrow: 1 }}
        >
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginBottom: 18 }}>
            <Icon name="chevron-back" size={24} color="#111" />
          </TouchableOpacity>

          <Text style={styles.title}>Sign up</Text>

          <Formik
            initialValues={{ name: '', email: '', password: '' }}
            validationSchema={SignupSchema}
            onSubmit={handleSignUp}
            validateOnMount={false}
            validateOnBlur={true}
            validateOnChange={true}
          >
            {({ handleChange, handleSubmit, values, errors, touched, isSubmitting, handleBlur }) => (
              <View style={{ flexGrow: 1 }}>
                {/* Name */}
                <View style={styles.inputCard}>
                  <Text style={styles.inputLabel}>Name</Text>
                  <TextInput
                    style={[
                      styles.input,
                      (touched.name && errors.name) ? styles.inputError : null
                    ]}
                    placeholder="Your Name"
                    value={values.name}
                    onChangeText={handleChange('name')}
                    onBlur={handleBlur('name')}
                    returnKeyType="next"
                    onSubmitEditing={Keyboard.dismiss}
                  />
                  {touched.name && !!errors.name && <Text style={styles.err}>{errors.name}</Text>}
                </View>

                {/* Email */}
                <View style={styles.inputCard}>
                  <Text style={styles.inputLabel}>Email</Text>
                  <TextInput
                    style={[
                      styles.input,
                      (touched.email && errors.email) ? styles.inputError : null
                    ]}
                    placeholder="Your Email"
                    autoCapitalize="none"
                    keyboardType="email-address"
                    value={values.email}
                    onChangeText={handleChange('email')}
                    onBlur={handleBlur('email')}
                    returnKeyType="next"
                    onSubmitEditing={Keyboard.dismiss}
                  />
                  {touched.email && !!errors.email && <Text style={styles.err}>{errors.email}</Text>}
                </View>

                {/* Password with eye toggle */}
                <View style={styles.inputCard}>
                  <Text style={styles.inputLabel}>Password</Text>
                  <View style={styles.inputRow}>
                    <TextInput
                      style={[
                        styles.input,
                        { flex: 1 },
                        (touched.password && errors.password) ? styles.inputError : null
                      ]}
                      placeholder="Password"
                      secureTextEntry={!showPassword}
                      value={values.password}
                      onChangeText={handleChange('password')}
                      onBlur={handleBlur('password')}
                      autoCapitalize="none"
                      returnKeyType="done"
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
                  <Text style={styles.primaryText}>{isSubmitting ? 'Creating…' : 'SIGN UP'}</Text>
                </TouchableOpacity>

                <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 24 }}>
                  <Text style={{ color: '#333' }}>Already have an account?</Text>
                  <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                    <Text style={{ color: '#D9342A', fontWeight: '700' }}> Login</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </Formik>
        </KeyboardAwareScrollView>

        {/* Success Modal */}
        <Modal visible={successOpen} transparent animationType="fade">
          <View style={styles.backdrop}>
            <View style={styles.sheet}>
              <View style={styles.iconCircle}>
                <Icon name="checkmark" size={28} color="#fff" />
              </View>
              <Text style={styles.sTitle}>Account created!</Text>
              <Text style={styles.sSub}>
                {successName ? `${successName}, your account is ready.` : 'Your account is ready.'}
              </Text>

              <TouchableOpacity style={styles.sBtn} onPress={goToLogin} activeOpacity={0.9}>
                <Text style={styles.sBtnText}>Go to Login</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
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
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { paddingVertical: 6, fontSize: 16 },
  inputError: { borderColor: '#D9342A', borderWidth: 1, borderRadius: 8, paddingHorizontal: 8 },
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

  // success modal
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', alignItems: 'center' },
  sheet: {
    width: '82%',
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 18,
    alignItems: 'center',
  },
  iconCircle: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: '#22c55e',
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  sTitle: { fontSize: 20, fontWeight: '900', color: '#111' },
  sSub: { color: '#666', marginTop: 8, textAlign: 'center' },
  sBtn: { marginTop: 16, backgroundColor: '#111', paddingVertical: 12, paddingHorizontal: 18, borderRadius: 12 },
  sBtnText: { color: '#fff', fontWeight: '800' },
});
