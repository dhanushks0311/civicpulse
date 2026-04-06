// client/src/pages/Auth.jsx
import React, { useState } from 'react';
import { useAuth } from '../AuthContext';
import { register, login, forgotPass, resetPass } from '../api';
import { Button, Input, Select, FormGroup, toast } from '../components/UI';

// Which form to show
const VIEWS = { REGISTER: 'register', LOGIN: 'login', FORGOT: 'forgot', RESET: 'reset' };

export default function Auth() {
  const { setUser }     = useAuth();
  const [view, setView] = useState(VIEWS.REGISTER);
  const [loading, setLoading] = useState(false);
  const [otpEmail, setOtpEmail] = useState('');
  const [devOtp, setDevOtp]     = useState('');   // shown in dev mode

  // ── Register ──────────────────────────────────────────────────────────────
  const [reg, setReg] = useState({ firstname:'', lastname:'', email:'', phone:'', ward:'', password:'', adminCode:'' });

  const handleRegister = async () => {
    if (!reg.firstname || !reg.lastname || !reg.email || !reg.phone || !reg.ward || !reg.password)
      return toast('Please fill in all required fields.', 'error');
    if (reg.password.length < 6) return toast('Password must be 6+ characters.', 'error');
    setLoading(true);
    try {
      const res = await register(reg);
      setUser(res.data.user);
      toast('Welcome to CivicPulse! 🎉', 'success');
    } catch (e) {
      toast(e.response?.data?.error || 'Registration failed.', 'error');
    } finally { setLoading(false); }
  };

  // ── Login ─────────────────────────────────────────────────────────────────
  const [creds, setCreds] = useState({ email:'', password:'' });

  const handleLogin = async () => {
    if (!creds.email || !creds.password) return toast('Email and password required.', 'error');
    setLoading(true);
    try {
      const res = await login(creds);
      setUser(res.data.user);
    } catch (e) {
      toast(e.response?.data?.error || 'Login failed.', 'error');
    } finally { setLoading(false); }
  };

  // ── Forgot password ───────────────────────────────────────────────────────
  const [forgotEmail, setForgotEmail] = useState('');
  const handleForgot = async () => {
    if (!forgotEmail) return toast('Please enter your email.', 'error');
    setLoading(true);
    try {
      const res = await forgotPass(forgotEmail);
      setOtpEmail(forgotEmail);
      if (res.data.devOtp) {
        setDevOtp(res.data.devOtp);
        toast(`Dev mode OTP: ${res.data.devOtp}`, 'info');
      } else {
        toast('OTP sent to your email!', 'success');
      }
      setView(VIEWS.RESET);
    } catch (e) {
      toast(e.response?.data?.error || 'Failed.', 'error');
    } finally { setLoading(false); }
  };

  // ── Reset password ────────────────────────────────────────────────────────
  const [reset, setReset] = useState({ otp:'', newPassword:'', confirm:'' });
  const handleReset = async () => {
    if (!reset.otp || !reset.newPassword) return toast('Fill all fields.', 'error');
    if (reset.newPassword !== reset.confirm) return toast('Passwords do not match.', 'error');
    setLoading(true);
    try {
      await resetPass({ email: otpEmail, otp: reset.otp, newPassword: reset.newPassword });
      toast('Password reset! Please sign in.', 'success');
      setView(VIEWS.LOGIN);
    } catch (e) {
      toast(e.response?.data?.error || 'Failed.', 'error');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-[#0e1117] flex items-center justify-center p-4">
      {/* Background glow */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-80 h-80 bg-emerald-600/8 rounded-full blur-3xl pointer-events-none" />

      <div className="bg-[#161b27] border border-white/8 rounded-2xl p-8 w-full max-w-md relative z-10 shadow-2xl">

        {/* Logo */}
        <div className="text-center mb-7">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-emerald-500 rounded-2xl flex items-center justify-center text-xl mx-auto mb-3">🏛️</div>
          <h1 className="text-xl font-bold text-white">CivicPulse</h1>
          <p className="text-xs text-gray-500 mt-1">Municipal Complaint Management</p>
        </div>

        {/* ── REGISTER ── */}
        {view === VIEWS.REGISTER && (
          <>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <FormGroup label="First Name *">
                <Input placeholder="John" value={reg.firstname} onChange={e => setReg({...reg, firstname: e.target.value})} />
              </FormGroup>
              <FormGroup label="Last Name *">
                <Input placeholder="Doe" value={reg.lastname} onChange={e => setReg({...reg, lastname: e.target.value})} />
              </FormGroup>
            </div>
            <FormGroup label="Email *">
              <Input type="email" placeholder="you@example.com" value={reg.email} onChange={e => setReg({...reg, email: e.target.value})} />
            </FormGroup>
            <FormGroup label="Phone *">
              <Input type="tel" placeholder="+91 98765 43210" value={reg.phone} onChange={e => setReg({...reg, phone: e.target.value})} />
            </FormGroup>
            <FormGroup label="Ward / Area *">
              <Input placeholder="Ward 12" value={reg.ward} onChange={e => setReg({...reg, ward: e.target.value})} />
            </FormGroup>
            <FormGroup label="Password *">
              <Input type="password" placeholder="Min 6 characters" value={reg.password} onChange={e => setReg({...reg, password: e.target.value})} onKeyDown={e => e.key === 'Enter' && handleRegister()} />
            </FormGroup>
            <FormGroup label="Admin Code (leave blank if citizen)">
              <Input placeholder="Enter code if you are an officer" value={reg.adminCode} onChange={e => setReg({...reg, adminCode: e.target.value})} />
            </FormGroup>
            <Button variant="success" className="w-full" loading={loading} onClick={handleRegister}>🚀 Create Account</Button>
            <p className="text-center text-sm text-gray-500 mt-4">
              Already have an account?{' '}
              <button onClick={() => setView(VIEWS.LOGIN)} className="text-blue-400 font-semibold hover:underline">Sign In</button>
            </p>
          </>
        )}

        {/* ── LOGIN ── */}
        {view === VIEWS.LOGIN && (
          <>
            <FormGroup label="Email *">
              <Input type="email" placeholder="you@example.com" value={creds.email} onChange={e => setCreds({...creds, email: e.target.value})} />
            </FormGroup>
            <FormGroup label="Password *">
              <Input type="password" placeholder="••••••••" value={creds.password} onChange={e => setCreds({...creds, password: e.target.value})} onKeyDown={e => e.key === 'Enter' && handleLogin()} />
            </FormGroup>
            <Button variant="primary" className="w-full" loading={loading} onClick={handleLogin}>Sign In →</Button>
            <p className="text-center text-sm text-gray-500 mt-4">
              New here?{' '}
              <button onClick={() => setView(VIEWS.REGISTER)} className="text-emerald-400 font-semibold hover:underline">Create account</button>
            </p>
            <p className="text-center mt-2">
              <button onClick={() => setView(VIEWS.FORGOT)} className="text-xs text-gray-600 hover:text-gray-400">Forgot password?</button>
            </p>
          </>
        )}

        {/* ── FORGOT ── */}
        {view === VIEWS.FORGOT && (
          <>
            <div className="text-center mb-6">
              <div className="text-4xl mb-2">🔐</div>
              <p className="text-white font-semibold">Forgot Password</p>
              <p className="text-xs text-gray-500 mt-1">Enter your email to receive an OTP</p>
            </div>
            <FormGroup label="Registered Email *">
              <Input type="email" placeholder="you@example.com" value={forgotEmail} onChange={e => setForgotEmail(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleForgot()} />
            </FormGroup>
            <Button variant="primary" className="w-full" loading={loading} onClick={handleForgot}>📧 Send OTP</Button>
            <p className="text-center mt-4">
              <button onClick={() => setView(VIEWS.LOGIN)} className="text-xs text-gray-600 hover:text-gray-400">← Back to Sign In</button>
            </p>
          </>
        )}

        {/* ── RESET ── */}
        {view === VIEWS.RESET && (
          <>
            <div className="text-center mb-6">
              <div className="text-4xl mb-2">✉️</div>
              <p className="text-white font-semibold">Enter OTP</p>
              <p className="text-xs text-gray-500 mt-1">Sent to <strong>{otpEmail}</strong></p>
              {devOtp && (
                <div className="mt-2 bg-blue-500/10 border border-blue-500/20 rounded-lg px-3 py-2 text-sm text-blue-300">
                  Dev OTP: <strong className="tracking-widest">{devOtp}</strong>
                </div>
              )}
            </div>
            <FormGroup label="6-Digit OTP *">
              <Input placeholder="000000" maxLength={6} className="text-center text-2xl tracking-widest" value={reset.otp} onChange={e => setReset({...reset, otp: e.target.value.replace(/\D/g,'')})} />
            </FormGroup>
            <FormGroup label="New Password *">
              <Input type="password" placeholder="Min 6 characters" value={reset.newPassword} onChange={e => setReset({...reset, newPassword: e.target.value})} />
            </FormGroup>
            <FormGroup label="Confirm Password *">
              <Input type="password" placeholder="Re-enter password" value={reset.confirm} onChange={e => setReset({...reset, confirm: e.target.value})} onKeyDown={e => e.key === 'Enter' && handleReset()} />
            </FormGroup>
            <Button variant="success" className="w-full" loading={loading} onClick={handleReset}>🔒 Reset Password</Button>
            <p className="text-center mt-4 flex gap-4 justify-center text-xs text-gray-600">
              <button onClick={() => setView(VIEWS.FORGOT)} className="hover:text-gray-400">← Change email</button>
              <button onClick={() => { setView(VIEWS.FORGOT); }} className="hover:text-gray-400">Resend OTP</button>
            </p>
          </>
        )}

        {/* Demo hint */}
        <div className="mt-6 pt-4 border-t border-white/5 text-center text-xs text-gray-600">
          Demo: citizen@demo.com / demo123 &nbsp;·&nbsp; admin@demo.com / admin123
        </div>
      </div>
    </div>
  );
}
