import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { toast } from 'react-toastify';

export default function ForgotPassword() {
  const [email, setEmail]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [sent, setSent]         = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } catch {
      toast.error('Could not send reset email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#FDF8F0', fontFamily:"'Poppins', sans-serif", padding:24 }}>
      <div style={{ width:'100%', maxWidth:420, background:'#fff', borderRadius:16, padding:'40px 36px', boxShadow:'0 8px 40px rgba(0,0,0,0.08)' }}>

        <Link to="/login" style={{ display:'inline-flex', alignItems:'center', gap:6, fontSize:'0.78rem', fontWeight:600, color:'#9A6842', textDecoration:'none', marginBottom:28 }}>
          <i className="fa-solid fa-arrow-left" style={{ fontSize:'0.7rem' }} /> Back to login
        </Link>

        {sent ? (
          <div style={{ textAlign:'center', padding:'16px 0' }}>
            <div style={{ width:64, height:64, borderRadius:'50%', background:'#EAF5EE', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 20px' }}>
              <i className="fa-solid fa-envelope-circle-check" style={{ fontSize:'1.8rem', color:'#1B6B45' }} />
            </div>
            <h2 style={{ fontSize:'1.2rem', fontWeight:700, color:'#1C1410', marginBottom:10 }}>Check your inbox</h2>
            <p style={{ fontSize:'0.84rem', color:'#9A6842', lineHeight:1.6 }}>
              We sent a password reset link to <strong>{email}</strong>. Check your spam folder if you don't see it.
            </p>
          </div>
        ) : (
          <>
            <h1 style={{ fontSize:'1.5rem', fontWeight:700, color:'#1C1410', marginBottom:8 }}>Forgot password?</h1>
            <p style={{ fontSize:'0.84rem', color:'#9A6842', marginBottom:28, lineHeight:1.6 }}>
              Enter your email and we'll send you a link to reset your password.
            </p>

            <form onSubmit={handleSubmit}>
              <label style={{ display:'block', fontSize:'0.75rem', fontWeight:600, color:'#1C1410', marginBottom:6 }}>
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                style={{ width:'100%', boxSizing:'border-box', padding:'11px 14px', borderRadius:9, border:'1.5px solid #EAE2D8', fontFamily:"'Poppins', sans-serif", fontSize:'0.85rem', outline:'none', marginBottom:20 }}
              />
              <button
                type="submit"
                disabled={loading}
                style={{ width:'100%', padding:'12px', borderRadius:9, border:'none', background: loading ? '#A89A8A' : '#C8541A', color:'#fff', fontFamily:"'Poppins', sans-serif", fontSize:'0.88rem', fontWeight:700, cursor: loading ? 'not-allowed' : 'pointer' }}
              >
                {loading ? 'Sending…' : 'Send reset link'}
              </button>
            </form>
          </>
        )}

      </div>
    </div>
  );
}