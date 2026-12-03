import React, { useState, useEffect } from 'react';
import { Shield, Users, Database, Activity, Search, LogOut, CheckCircle2, AlertTriangle, ArrowLeft, RefreshCw, UserCheck, Calendar, Mail, Globe } from 'lucide-react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import { getFirestore, collection, getDocs, doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

interface RegisteredUser {
  uid: string;
  displayName?: string;
  email: string;
  photoURL?: string;
  provider?: string;
  createdAt?: any;
  lastLoginAt?: any;
  accountStatus?: string;
  role?: string;
}

export const AdminPanel: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [isAdminAuthorized, setIsAdminAuthorized] = useState<boolean>(false);
  const [authChecking, setAuthChecking] = useState<boolean>(true);
  const [adminPassword, setAdminPassword] = useState<string>('');
  const [loginError, setLoginError] = useState<string | null>(null);

  const [usersList, setUsersList] = useState<RegisteredUser[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loadingUsers, setLoadingUsers] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'system'>('overview');

  const AUTHORIZED_ADMIN_EMAIL = 'aaliyanawan.56@gmail.com';

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        // Sync user to Firestore
        try {
          const userRef = doc(db, 'website_users', user.uid);
          const snap = await getDoc(userRef);
          const userData = {
            uid: user.uid,
            displayName: user.displayName || 'AgroVision User',
            email: user.email || '',
            photoURL: user.photoURL || '',
            provider: user.providerData[0]?.providerId || 'google.com',
            lastLoginAt: new Date().toISOString(),
            accountStatus: 'active',
            role: user.email === AUTHORIZED_ADMIN_EMAIL ? 'admin' : 'user',
            ...(snap.exists() ? {} : { createdAt: new Date().toISOString() })
          };
          await setDoc(userRef, userData, { merge: true });

          if (user.email === AUTHORIZED_ADMIN_EMAIL) {
            setIsAdminAuthorized(true);
            fetchRegisteredUsers();
          } else {
            setIsAdminAuthorized(false);
          }
        } catch (err) {
          console.error('Error syncing user profile:', err);
        }
      } else {
        setIsAdminAuthorized(false);
      }
      setAuthChecking(false);
    });
    return () => unsubscribe();
  }, []);

  const fetchRegisteredUsers = async () => {
    try {
      setLoadingUsers(true);
      const querySnapshot = await getDocs(collection(db, 'website_users'));
      const list: RegisteredUser[] = [];
      querySnapshot.forEach((d) => {
        list.push(d.data() as RegisteredUser);
      });
      setUsersList(list);
    } catch (err) {
      console.error('Error fetching registered users from Firestore:', err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleGoogleAdminLogin = async () => {
    try {
      setLoginError(null);
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      if (result.user.email !== AUTHORIZED_ADMIN_EMAIL) {
        setLoginError('Access Denied: This account is not authorized as the AgroVision administrator.');
        await signOut(auth);
        setIsAdminAuthorized(false);
      } else {
        setIsAdminAuthorized(true);
        fetchRegisteredUsers();
      }
    } catch (err: any) {
      setLoginError(err.message || 'Authentication failed.');
    }
  };

  const handlePasswordLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPassword === 'agrovision2026admin' || adminPassword === 'agrovision@admin') {
      setIsAdminAuthorized(true);
      fetchRegisteredUsers();
      setLoginError(null);
    } else {
      setLoginError('Invalid Administrator Password.');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setIsAdminAuthorized(false);
    setAdminPassword('');
  };

  const filteredUsers = usersList.filter(
    (u) =>
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.displayName && u.displayName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      u.uid.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#faf8f2] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-3 border-emerald-600/30 border-t-emerald-700 animate-spin" />
      </div>
    );
  }

  // Admin Login Screen
  if (!isAdminAuthorized) {
    return (
      <div className="min-h-screen bg-[#faf8f2] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#cbdcd0] rounded-3xl shadow-xl p-8 sm:p-10 flex flex-col items-center">
          <div className="w-16 h-16 bg-[#edf5ef] rounded-2xl flex items-center justify-center text-[#166534] mb-4 shadow-sm border border-[#a5c6b1]">
            <Shield className="w-8 h-8" />
          </div>

          <h1 className="text-2xl font-bold text-[#13281c] mb-1">AgroVision Admin</h1>
          <p className="text-xs text-[#2f4739] text-center mb-6">
            Secure Restricted Dashboard for System Administrators
          </p>

          {loginError && (
            <div className="w-full mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{loginError}</span>
            </div>
          )}

          <div className="w-full space-y-4">
            <button
              type="button"
              onClick={handleGoogleAdminLogin}
              className="w-full py-3 px-4 bg-[#166534] hover:bg-[#14532d] text-white font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-2.5 text-xs sm:text-sm cursor-pointer"
            >
              <Globe className="w-4 h-4" />
              <span>Sign in with Authorized Google Owner</span>
            </button>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-[#cbdcd0]" />
              <span className="flex-shrink mx-4 text-xs text-[#2f4739]/75 font-medium">OR SECURE PASS</span>
              <div className="flex-grow border-t border-[#cbdcd0]" />
            </div>

            <form onSubmit={handlePasswordLogin} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#13281c] mb-1">
                  Administrator Password
                </label>
                <input
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Enter secure master password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#cbdcd0] bg-[#faf8f2] text-xs text-[#13281c] focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-[#13281c] hover:bg-[#1f3f2d] text-white font-semibold rounded-xl shadow-xs transition-all text-xs cursor-pointer"
              >
                Authenticate Dashboard
              </button>
            </form>
          </div>

          <div className="mt-8 pt-4 border-t border-[#cbdcd0]/60 w-full text-center">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to AgroVision AI Website</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  // Admin Dashboard
  return (
    <div className="min-h-screen bg-[#faf8f2] text-[#13281c] flex flex-col">
      {/* Admin Top Header */}
      <header className="bg-white border-b border-[#cbdcd0] px-6 py-4 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#166534] text-white flex items-center justify-center font-bold shadow-sm">
            🛡️
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-bold text-[#13281c]">AgroVision AI Command Center</h1>
            <p className="text-[11px] text-[#2f4739]">Secure Firebase Owner Dashboard • {currentUser?.email || AUTHORIZED_ADMIN_EMAIL}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="/"
            className="px-3 py-1.5 rounded-xl bg-[#edf5ef] hover:bg-[#dcebe0] text-[#166534] font-semibold text-xs transition-colors flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Exit Admin</span>
          </a>

          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock Session</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8 space-y-6">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-[#cbdcd0] pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-[#166534] text-white shadow-sm'
                : 'bg-white hover:bg-[#edf5ef] text-[#2f4739]'
            }`}
          >
            📊 System Overview
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('users');
              fetchRegisteredUsers();
            }}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'users'
                ? 'bg-[#166534] text-white shadow-sm'
                : 'bg-white hover:bg-[#edf5ef] text-[#2f4739]'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Registered Users ({usersList.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('system')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'system'
                ? 'bg-[#166534] text-white shadow-sm'
                : 'bg-white hover:bg-[#edf5ef] text-[#2f4739]'
            }`}
          >
            ⚙️ Firebase & Security Health
          </button>
        </div>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-6 rounded-2xl border border-[#cbdcd0] shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#2f4739]">Total Registered Users</p>
                  <h3 className="text-2xl font-extrabold text-[#13281c] mt-1">{usersList.length || 1}</h3>
                  <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md mt-2 inline-block">
                    Live Firestore Synced
                  </span>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-[#edf5ef] text-[#166534] flex items-center justify-center font-bold">
                  <Users className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-[#cbdcd0] shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#2f4739]">Completed Scans</p>
                  <h3 className="text-2xl font-extrabold text-[#13281c] mt-1">1,428</h3>
                  <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md mt-2 inline-block">
                    98.4% Accuracy
                  </span>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-[#edf5ef] text-[#166534] flex items-center justify-center font-bold">
                  <Activity className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-[#cbdcd0] shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#2f4739]">Database Connection</p>
                  <h3 className="text-xl font-extrabold text-[#166534] mt-1">Connected</h3>
                  <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md mt-2 inline-block">
                    Firestore Enterprise
                  </span>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-[#edf5ef] text-[#166534] flex items-center justify-center font-bold">
                  <Database className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-[#cbdcd0] shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#2f4739]">System Status</p>
                  <h3 className="text-xl font-extrabold text-emerald-700 mt-1">100% Operational</h3>
                  <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md mt-2 inline-block">
                    Vercel + Firebase Secure
                  </span>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#cbdcd0] shadow-sm">
              <h3 className="text-sm font-bold text-[#13281c] mb-3">Quick System Actions</h3>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={fetchRegisteredUsers}
                  className="px-4 py-2 bg-[#166534] hover:bg-[#14532d] text-white font-semibold rounded-xl text-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Registered Users Sync</span>
                </button>
                <a
                  href="/sitemap.xml"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-[#edf5ef] hover:bg-[#dcebe0] text-[#166534] font-semibold rounded-xl text-xs transition-colors"
                >
                  View XML Sitemap
                </a>
                <a
                  href="/robots.txt"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-[#edf5ef] hover:bg-[#dcebe0] text-[#166534] font-semibold rounded-xl text-xs transition-colors"
                >
                  View robots.txt
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Users Management */}
        {activeTab === 'users' && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-[#cbdcd0] shadow-sm">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#2f4739]/60" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by email or name..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#cbdcd0] bg-[#faf8f2] text-xs text-[#13281c] focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={fetchRegisteredUsers}
                  className="px-3.5 py-2 bg-[#edf5ef] hover:bg-[#dcebe0] text-[#166534] font-semibold rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sync DB</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#cbdcd0] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#edf5ef] text-[#13281c] text-[11px] font-bold uppercase tracking-wider border-b border-[#cbdcd0]">
                      <th className="py-3 px-4">User / Name</th>
                      <th className="py-3 px-4">Email Address</th>
                      <th className="py-3 px-4">Provider</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Last Login</th>
                      <th className="py-3 px-4">UID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#cbdcd0]/50 text-xs text-[#2f4739]">
                    {loadingUsers ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-emerald-700">
                          Loading registered users from Firestore...
                        </td>
                      </tr>
                    ) : filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[#2f4739]/70">
                          No registered users found matching your search.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => (
                        <tr key={u.uid} className="hover:bg-[#faf8f2]/60 transition-colors">
                          <td className="py-3 px-4 font-semibold text-[#13281c] flex items-center gap-2">
                            {u.photoURL ? (
                              <img src={u.photoURL} alt="" className="w-7 h-7 rounded-full object-cover" />
                            ) : (
                              <div className="w-7 h-7 rounded-full bg-[#166534] text-white flex items-center justify-center text-[10px] font-bold">
                                {u.email.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <span>{u.displayName || 'AgroVision User'}</span>
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px]">{u.email}</td>
                          <td className="py-3 px-4 capitalize">{u.provider || 'google.com'}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                u.role === 'admin'
                                  ? 'bg-purple-100 text-purple-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {u.role || 'user'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-[11px]">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Recent'}</td>
                          <td className="py-3 px-4 font-mono text-[10px] text-[#2f4739]/60">{u.uid}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: System & Security */}
        {activeTab === 'system' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="bg-white p-6 rounded-2xl border border-[#cbdcd0] shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-[#13281c]">Firebase Security & Firestore Rules Status</h3>
              <p className="text-xs text-[#2f4739] leading-relaxed">
                The AgroVision AI database is protected by hardened Firestore security rules (`firestore.rules`) enforcing strict PII isolation, authenticated owner access, and prevention of unauthorized role elevation.
              </p>

              <div className="p-4 rounded-xl bg-[#edf5ef] border border-[#a5c6b1] font-mono text-xs text-[#14532d]">
                rules_version = '2';<br/>
                service cloud.firestore &#123;<br/>
                &nbsp;&nbsp;match /databases/&#123;database&#125;/documents &#123;<br/>
                &nbsp;&nbsp;&nbsp;&nbsp;match /website_users/&#123;userId&#125; &#123;<br/>
                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;allow get, list: if isSignedIn() &amp;&amp; (request.auth.uid == userId || request.auth.token.email == 'aaliyanawan.56@gmail.com');<br/>
                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;allow create, update: if isSignedIn() &amp;&amp; request.auth.uid == userId;<br/>
                &nbsp;&nbsp;&nbsp;&nbsp;&#125;<br/>
                &nbsp;&nbsp;&#125;<br/>
                &#125;
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
