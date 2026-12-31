import React, { useContext, useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import API_BASE_URL from '../config/api';
import '../style/profile.css';

const EditIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none">
    <path d="M12 20h9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="m16.5 3.5 4 4L8 20l-5 1 1-5L16.5 3.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

const Profile = () => {
  const { user, login } = useContext(AuthContext);
  const fileInput = useRef(null);
  const [profile, setProfile] = useState(user || {});
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/profile`, {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || 'Could not load profile.');
        if (active) setProfile({ ...user, ...data });
      } catch (requestError) {
        if (active) setError(requestError.message || 'Could not load profile from the server.');
      }
    };
    if (user?.token) loadProfile();
    return () => { active = false; };
  }, [user]);

  if (!user) return <Navigate to="/login" replace state={{ from: '/profile' }} />;

  const initials = (profile.name || profile.email || 'S')
    .trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');

  const handlePhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file.');
      return;
    }
    if (file.size > 1024 * 1024) {
      setError('Choose an image smaller than 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setProfile((current) => ({ ...current, profilePhoto: String(reader.result) }));
      setError('');
    };
    reader.onerror = () => setError('Could not read that image. Try another file.');
    reader.readAsDataURL(file);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/profile`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${user.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: profile.name,
          mobileNumber: profile.mobileNumber || '',
          address: profile.address || '',
          profilePhoto: profile.profilePhoto || ''
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Could not save profile.');
      const updatedUser = { ...user, ...data.user };
      login(updatedUser);
      setProfile(updatedUser);
      setEditing(false);
      setNotice('Your profile has been updated.');
    } catch (requestError) {
      setError(requestError.message || 'Could not connect to the server.');
    } finally {
      setSaving(false);
    }
  };

  const cancelEdit = () => {
    setProfile(user);
    setEditing(false);
    setError('');
    setNotice('');
  };

  return (
    <main className="profile-page">
      <header className="profile-page__header">
        <span className="profile-page__eyebrow">Your ShopHosh account</span>
        <h1>My profile</h1>
        <p>Manage your contact details and profile photo.</p>
      </header>

      <section className="profile-card" aria-label="Profile details">
        <div className="profile-card__top">
          <div className="profile-card__identity">
            <div className="profile-avatar-wrap">
              {profile.profilePhoto ? (
                <img className="profile-avatar profile-avatar--photo" src={profile.profilePhoto} alt="Profile" />
              ) : (
                <span className="profile-avatar" aria-hidden="true">{initials}</span>
              )}
              {editing && (
                <button className="profile-photo-edit" type="button" onClick={() => fileInput.current?.click()} aria-label="Upload profile photo">
                  <EditIcon />
                </button>
              )}
              <input ref={fileInput} className="profile-photo-input" type="file" accept="image/*" onChange={handlePhoto} />
            </div>
            <div>
              <h2>{profile.name || 'ShopHosh customer'}</h2>
              <span className="profile-card__role">{profile.role || 'Customer'}</span>
            </div>
          </div>
          {!editing && (
            <button className="profile-edit-button" type="button" onClick={() => { setEditing(true); setError(''); setNotice(''); }}>
              <EditIcon /> Edit profile
            </button>
          )}
        </div>

        <form onSubmit={saveProfile}>
          <dl className="profile-details">
            <div>
              <dt>Name</dt>
              {editing ? <input value={profile.name || ''} onChange={(event) => setProfile({ ...profile, name: event.target.value })} required maxLength={100} /> : <dd>{profile.name || 'Not provided'}</dd>}
            </div>
            <div>
              <dt>Email address</dt>
              <dd>{profile.email || 'Not provided'}</dd>
            </div>
            <div>
              <dt>Mobile number</dt>
              {editing ? <input type="tel" autoComplete="tel" placeholder="Add mobile number" value={profile.mobileNumber || ''} onChange={(event) => setProfile({ ...profile, mobileNumber: event.target.value })} maxLength={30} /> : <dd>{profile.mobileNumber || 'Not added'}</dd>}
            </div>
            <div className="profile-details__address">
              <dt>Address</dt>
              {editing ? <textarea autoComplete="street-address" placeholder="Add your address" value={profile.address || ''} onChange={(event) => setProfile({ ...profile, address: event.target.value })} maxLength={500} rows={3} /> : <dd>{profile.address || 'Not added'}</dd>}
            </div>
          </dl>

          {error && <p className="profile-feedback profile-feedback--error" role="alert">{error}</p>}
          {notice && <p className="profile-feedback" role="status">{notice}</p>}
          {editing && (
            <div className="profile-card__actions">
              <button className="profile-action profile-action--primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
              <button className="profile-action" type="button" onClick={cancelEdit} disabled={saving}>Cancel</button>
            </div>
          )}
        </form>

        {!editing && (
          <div className="profile-card__actions">
            <Link className="profile-action profile-action--primary" to="/shop">Browse the shop</Link>
            <Link className="profile-action" to="/cart">View your cart</Link>
          </div>
        )}
      </section>
    </main>
  );
};

export default Profile;
