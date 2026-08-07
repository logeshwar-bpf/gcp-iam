'use client';

import React, { useEffect, useState } from 'react';
import {
  Shield,
  LogOut,
  Users,
  CheckCircle2,
  Plus,
  Trash2,
  Check,
  X,
  RefreshCw,
  FolderPlus,
  Zap,
  Clock,
  Layers,
  Sparkles,
  Cloud,
  Search,
  Key
} from 'lucide-react';
import { UserSession } from '@/lib/auth';
import { AccessRequestItem, UserProvision, RequestCategory } from '@/lib/gcp-store';
import { ThemeToggle } from './ThemeToggle';

interface DashboardProps {
  user: UserSession;
  gcpTokenConfigured?: boolean;
  gcpTokenPreview?: string | null;
  onLogout: () => void;
}

const OFFICIAL_GCP_ROLES = [
  { value: 'roles/owner', label: 'roles/owner (Project Owner - Full Access)' },
  { value: 'roles/editor', label: 'roles/editor (Project Editor - Read & Write)' },
  { value: 'roles/viewer', label: 'roles/viewer (Project Viewer - Read Only)' },
  { value: 'roles/storage.admin', label: 'roles/storage.admin (Cloud Storage Admin)' },
  { value: 'roles/storage.objectViewer', label: 'roles/storage.objectViewer (GCS Object Reader)' },
  { value: 'roles/bigquery.admin', label: 'roles/bigquery.admin (BigQuery Admin)' },
  { value: 'roles/bigquery.user', label: 'roles/bigquery.user (BigQuery Data User)' },
  { value: 'roles/compute.admin', label: 'roles/compute.admin (Compute Engine Admin)' },
  { value: 'roles/run.admin', label: 'roles/run.admin (Cloud Run Admin)' },
  { value: 'roles/container.admin', label: 'roles/container.admin (Kubernetes Engine Admin)' },
  { value: 'roles/pubsub.admin', label: 'roles/pubsub.admin (Pub/Sub Admin)' },
  { value: 'roles/artifactregistry.admin', label: 'roles/artifactregistry.admin (Artifact Registry Admin)' },
];

const OFFICIAL_GCP_SERVICES = [
  { value: 'BigQuery Analytics', label: 'BigQuery Analytics Engine' },
  { value: 'Cloud Storage (GCS)', label: 'Cloud Storage (GCS Buckets)' },
  { value: 'Cloud Run Services', label: 'Cloud Run Serverless Containers' },
  { value: 'Google Kubernetes Engine (GKE)', label: 'Google Kubernetes Engine (GKE)' },
  { value: 'Compute Engine (VMs)', label: 'Compute Engine Virtual Machines' },
  { value: 'Cloud SQL Databases', label: 'Cloud SQL Relational Databases' },
  { value: 'Pub/Sub Messaging', label: 'Pub/Sub Event Streaming' },
  { value: 'Artifact Registry', label: 'Artifact Registry Containers' },
  { value: 'Cloud Functions', label: 'Cloud Functions Serverless Code' },
  { value: 'Cloud Spanner', label: 'Cloud Spanner Distributed DB' },
];

function initials(name = '') {
  return name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';
}

function avatarBg(email = '') {
  const COLORS = ['#5B5BD6', '#0E9D63', '#C77C0A', '#2A7FFF', '#DD3E45', '#7C3AED', '#0891B2', '#D97706'];
  let h = 0;
  for (let i = 0; i < email.length; i++) h = (h << 5) - h + email.charCodeAt(i);
  return COLORS[Math.abs(h) % COLORS.length];
}

export default function Dashboard({
  user,
  gcpTokenConfigured = false,
  gcpTokenPreview = null,
  onLogout,
}: DashboardProps) {
  const isAdmin = user.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState<string>(isAdmin ? 'iam_users' : 'my_provisions');
  const [requests, setRequests] = useState<AccessRequestItem[]>([]);
  const [userProvisions, setUserProvisions] = useState<UserProvision[]>([]);
  const [myProvision, setMyProvision] = useState<UserProvision | null>(null);
  const [gcpProjects, setGcpProjects] = useState<any[]>([
    { projectId: 'bye-32507', name: 'Bye 32507' },
    { projectId: 'hello-20954', name: 'Hello 20954' },
    { projectId: 'my-project-82180212', name: 'my-project-82180212' },
  ]);
  const [loadingData, setLoadingData] = useState(true);

  // Member request form
  const [requestCategory, setRequestCategory] = useState<RequestCategory>('ROLE');
  const [requestTarget, setRequestTarget] = useState(OFFICIAL_GCP_ROLES[0].value);
  const [requestProjectId, setRequestProjectId] = useState('my-project-82180212');
  const [requestJustification, setRequestJustification] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [requestSuccessMsg, setRequestSuccessMsg] = useState<string | null>(null);

  // Admin Grant Form
  const [grantEmail, setGrantEmail] = useState('logeshwar2424@gmail.com');
  const [grantType, setGrantType] = useState<'role' | 'service' | 'project'>('role');
  const [grantValue, setGrantValue] = useState(OFFICIAL_GCP_ROLES[0].value);
  const [grantingStatusMsg, setGrantingStatusMsg] = useState<string | null>(null);

  // GCP Token State
  const [tokenStatus, setTokenStatus] = useState<{ configured: boolean; valid: boolean; error?: string }>({ configured: false, valid: false });
  const [showTokenModal, setShowTokenModal] = useState(false);
  const [inputToken, setInputToken] = useState('');
  const [tokenSaving, setTokenSaving] = useState(false);
  const [tokenMsg, setTokenMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoadingData(true);
    try {
      if (isAdmin) {
        const resToken = await fetch('/api/gcp/token');
        if (resToken.ok) {
          const dataToken = await resToken.json();
          setTokenStatus(dataToken);
        }
      }

      const resReq = await fetch('/api/requests');
      if (resReq.ok) {
        const dataReq = await resReq.json();
        if (dataReq.requests) setRequests(dataReq.requests);
      }

      const resUsers = await fetch('/api/admin/users');
      if (resUsers.ok) {
        const dataUsers = await resUsers.json();
        if (dataUsers.users) setUserProvisions(dataUsers.users);
        if (dataUsers.userProvision) setMyProvision(dataUsers.userProvision);
      }

      const resProj = await fetch('/api/gcp/projects');
      if (resProj.ok) {
        const dataProj = await resProj.json();
        if (dataProj.projects && dataProj.projects.length > 0) {
          setGcpProjects(dataProj.projects);
          if (dataProj.projects[0]?.projectId) {
            setRequestProjectId((prev) => prev || dataProj.projects[0].projectId);
          }
        }
      }
    } catch (error) {
      console.error('Failed to load GCP dashboard data:', error);
    } finally {
      setLoadingData(false);
    }
  };

  const handleSaveToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputToken) return;
    setTokenSaving(true);
    setTokenMsg(null);
    try {
      const res = await fetch('/api/gcp/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: inputToken }),
      });
      const data = await res.json();
      if (res.ok) {
        setTokenMsg(data.message || 'Token saved successfully!');
        if (data.valid) {
          setTimeout(() => {
            setShowTokenModal(false);
            setTokenMsg(null);
            setInputToken('');
            fetchData();
          }, 1200);
        }
      } else {
        setTokenMsg(data.error || 'Failed to update token');
      }
    } catch (err) {
      setTokenMsg('Error saving token');
    } finally {
      setTokenSaving(false);
    }
  };

  const handleMemberSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestTarget || !requestJustification) return;

    setSubmittingRequest(true);
    setRequestSuccessMsg(null);

    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: requestCategory,
          requestTarget,
          justification: requestJustification,
          projectId: requestCategory === 'ROLE' ? requestProjectId : undefined,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setRequestSuccessMsg(`Submitted ${requestCategory} request for '${requestTarget}' to Admin.`);
        setRequestJustification('');
        fetchData();
      } else {
        setRequestSuccessMsg(`Error: ${data.error || 'Failed to submit request'}`);
      }
    } catch (err) {
      setRequestSuccessMsg('Error submitting request to server');
    } finally {
      setSubmittingRequest(false);
    }
  };

  const handleAdminDecision = async (requestId: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      const res = await fetch('/api/requests', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId, status }),
      });

      if (res.ok) {
        fetchData();
      } else {
        const data = await res.json();
        setGrantingStatusMsg(`Error: ${data.error || 'Action failed'}`);
      }
    } catch (error) {
      setGrantingStatusMsg('Error updating request status');
    }
  };

  const handleAdminRevoke = async (targetEmail: string, type: 'role' | 'service' | 'project', value: string) => {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'revoke', targetEmail, type, value }),
      });

      if (res.ok) {
        setGrantingStatusMsg(`Revoked ${type.toUpperCase()} '${value}' for ${targetEmail}`);
        fetchData();
      } else {
        const data = await res.json();
        setGrantingStatusMsg(`Error: ${data.error || 'Failed to revoke permission'}`);
      }
    } catch (error) {
      setGrantingStatusMsg('Error revoking permission');
    }
  };

  const handleAdminGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantEmail || !grantValue) return;

    setGrantingStatusMsg(null);

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'grant', targetEmail: grantEmail, type: grantType, value: grantValue }),
      });

      if (res.ok) {
        setGrantingStatusMsg(`Successfully granted ${grantType.toUpperCase()} '${grantValue}' to ${grantEmail}`);
        fetchData();
      } else {
        const data = await res.json();
        setGrantingStatusMsg(`Error: ${data.error || 'Failed to grant permission'}`);
      }
    } catch (error) {
      setGrantingStatusMsg('Error granting permission');
    }
  };

  const pendingRequestsCount = requests.filter((r) => r.status === 'PENDING').length;

  return (
    <div className="app">
      {/* ── SIDEBAR ── */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">◆</div>
          <div>
            <div className="brand-name">GCP IAM</div>
            <div className="brand-sub">Google Cloud Platform</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="nav">
          {isAdmin ? (
            <>
              <div
                className={`nav-item ${activeTab === 'iam_users' ? 'active' : ''}`}
                onClick={() => setActiveTab('iam_users')}
              >
                <Users style={{ width: 18, height: 18 }} />
                <span>IAM Users & Details</span>
              </div>

              <div
                className={`nav-item ${activeTab === 'access_requests' ? 'active' : ''}`}
                onClick={() => setActiveTab('access_requests')}
              >
                <Clock style={{ width: 18, height: 18 }} />
                <span>Access Requests</span>
                {pendingRequestsCount > 0 && (
                  <span className="nav-count warn">{pendingRequestsCount}</span>
                )}
              </div>

              <div
                className={`nav-item ${activeTab === 'live_gcp_account' ? 'active' : ''}`}
                onClick={() => setActiveTab('live_gcp_account')}
              >
                <Cloud style={{ width: 18, height: 18 }} />
                <span>Live GCP Account</span>
                <span className="nav-count warn">{gcpProjects.length}</span>
              </div>
            </>
          ) : (
            <>
              <div
                className={`nav-item ${activeTab === 'my_provisions' ? 'active' : ''}`}
                onClick={() => setActiveTab('my_provisions')}
              >
                <Layers style={{ width: 18, height: 18 }} />
                <span>My Provisions</span>
              </div>

              <div
                className={`nav-item ${activeTab === 'request_to_admin' ? 'active' : ''}`}
                onClick={() => setActiveTab('request_to_admin')}
              >
                <Sparkles style={{ width: 18, height: 18 }} />
                <span>Request to Admin</span>
              </div>
            </>
          )}
        </nav>

        {/* Sidebar Footer */}
        <div className="sidebar-foot">
          <ThemeToggle />
          <div className="user-card">
            <div className="avatar sm" style={{ background: avatarBg(user.email) }}>
              {initials(user.name || user.email)}
            </div>
            <div className="user-meta">
              <div className="user-email">{user.email}</div>
              <div className="user-roles">{isAdmin ? 'super_admin' : 'gcp_member'}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* ── MAIN CONTENT AREA ── */}
      <main className="main">
        {/* Topbar */}
        <div className="topbar">
          <div>
            <h1 className="topbar-title">
              {isAdmin
                ? activeTab === 'iam_users'
                  ? 'IAM Users & Provisions'
                  : activeTab === 'access_requests'
                  ? 'Access Requests'
                  : 'Live GCP Account'
                : activeTab === 'my_provisions'
                ? 'My Granted Provisions'
                : 'Request GCP Access'}
            </h1>
            <p className="topbar-sub">Google Cloud Platform Security & Identity Governance</p>
          </div>

          <div className="topbar-actions">
            {/* GCP Token Status button */}
            <button
              onClick={() => setShowTokenModal(true)}
              className={`btn btn-sm ${tokenStatus.valid ? 'btn-ghost' : 'btn-ghost'}`}
              style={{ color: tokenStatus.valid ? 'var(--ok)' : 'var(--warn)', borderColor: tokenStatus.valid ? 'var(--ok)' : 'var(--warn)' }}
            >
              <Shield style={{ width: 14, height: 14 }} />
              {tokenStatus.valid ? 'GCP Token Active' : 'Configure GCP Token'}
            </button>

            {/* Sync */}
            <button onClick={fetchData} disabled={loadingData} className="btn btn-ghost btn-sm">
              <RefreshCw style={{ width: 14, height: 14 }} />
              Sync
            </button>

            {/* Logout */}
            <button onClick={onLogout} className="btn btn-danger btn-sm">
              <LogOut style={{ width: 14, height: 14 }} />
              Logout
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="content">
          {/* Stat grid */}
          <div className="stat-grid" style={{ marginBottom: 24 }}>
            <div className="stat-card">
              <div className="stat-top">
                <span>Provisions</span>
                <div className="stat-chip primary"><Users style={{ width: 15, height: 15 }} /></div>
              </div>
              <div className="stat-num">{userProvisions.length}</div>
              <div className="stat-foot">active identity profiles</div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Pending Requests</span>
                <div className="stat-chip warn"><Clock style={{ width: 15, height: 15 }} /></div>
              </div>
              <div className="stat-num">{pendingRequestsCount}</div>
              <div className="stat-foot warn">awaiting admin decision</div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>GCP Projects</span>
                <div className="stat-chip ok"><Cloud style={{ width: 15, height: 15 }} /></div>
              </div>
              <div className="stat-num">{gcpProjects.length}</div>
              <div className="stat-foot ok">discovered scopes</div>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>GCP Token</span>
                <div className="stat-chip risk"><Key style={{ width: 15, height: 15 }} /></div>
              </div>
              <div className="stat-num" style={{ fontSize: 20, marginTop: 16 }}>
                {tokenStatus.valid ? 'Active' : 'Unset'}
              </div>
              <div className={tokenStatus.valid ? 'stat-foot ok' : 'stat-foot risk'}>
                {tokenStatus.valid ? 'REST API Connected' : 'Configuration required'}
              </div>
            </div>
          </div>

          {/* ── ADMIN TAB 1: IAM Users & Details ── */}
          {isAdmin && activeTab === 'iam_users' && (
            <>
              {/* Direct Grant Form */}
              <div className="card" style={{ marginBottom: 24 }}>
                <div className="panel-head">
                  <span className="section-title" style={{ margin: 0 }}>
                    Direct Grant GCP Permission to Member
                  </span>
                  <span className="badge admin">Admin Action</span>
                </div>

                {grantingStatusMsg && (
                  <div className="note" style={{ background: 'var(--ok-soft)', color: 'var(--ok)', marginBottom: 16 }}>
                    {grantingStatusMsg}
                  </div>
                )}

                <form onSubmit={handleAdminGrant} style={{ display: 'grid', gridTemplateColumns: '1.4fr 1.2fr 2fr 1fr', gap: 12, alignItems: 'end' }}>
                  <label className="field" style={{ margin: 0 }}>
                    <span>Select GCP Member</span>
                    <select value={grantEmail} onChange={(e) => setGrantEmail(e.target.value)}>
                      {Array.from(
                        new Set([
                          'logeshwar2424@gmail.com',
                          '1092945188165-compute@developer.gserviceaccount.com',
                          ...userProvisions.map((m) => m.userEmail),
                        ])
                      ).map((email) => (
                        <option key={email} value={email}>
                          {email}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="field" style={{ margin: 0 }}>
                    <span>Category</span>
                    <select
                      value={grantType}
                      onChange={(e) => {
                        const t = e.target.value as 'role' | 'service' | 'project';
                        setGrantType(t);
                        if (t === 'role') setGrantValue(OFFICIAL_GCP_ROLES[0].value);
                        else if (t === 'service') setGrantValue(OFFICIAL_GCP_SERVICES[0].value);
                        else setGrantValue(gcpProjects[0]?.projectId || 'hello-20954');
                      }}
                    >
                      <option value="role">Official GCP Role</option>
                      <option value="service">Official GCP Service</option>
                      <option value="project">Official GCP Project Scope</option>
                    </select>
                  </label>

                  <label className="field" style={{ margin: 0 }}>
                    <span>Select Resource Target</span>
                    <select value={grantValue} onChange={(e) => setGrantValue(e.target.value)}>
                      {grantType === 'role' &&
                        OFFICIAL_GCP_ROLES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))}
                      {grantType === 'service' &&
                        OFFICIAL_GCP_SERVICES.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      {grantType === 'project' &&
                        gcpProjects.map((p) => (
                          <option key={p.projectId} value={p.projectId}>
                            {p.projectId} ({p.name || p.projectId})
                          </option>
                        ))}
                    </select>
                  </label>

                  <button type="submit" className="btn btn-primary" style={{ height: 42, justifyContent: 'center' }}>
                    <Plus style={{ width: 15, height: 15 }} />
                    Grant Provision
                  </button>
                </form>
              </div>

              {/* Members List */}
              <h3 className="section-title">Identity Provisions Directory</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {userProvisions.length === 0 ? (
                  <div className="empty">
                    <div className="empty-ic"><Users style={{ width: 30, height: 30 }} /></div>
                    <div style={{ fontSize: 18, fontWeight: 800 }}>No Active Provisions Found</div>
                    <div className="muted" style={{ marginTop: 4 }}>
                      Use the Direct Grant form above to assign GCP roles, services, or projects.
                    </div>
                  </div>
                ) : (
                  userProvisions.map((member) => (
                    <div className="card" key={member.userEmail}>
                      <div className="panel-head" style={{ borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div className="avatar sq" style={{ background: avatarBg(member.userEmail) }}>
                            {initials(member.userName)}
                          </div>
                          <div>
                            <div style={{ fontSize: 15, fontWeight: 800 }}>{member.userName}</div>
                            <div className="muted" style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>{member.userEmail}</div>
                          </div>
                        </div>
                        <span className="badge member">MEMBER ACCOUNT</span>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginTop: 12 }}>
                        {/* Roles */}
                        <div style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)', borderRadius: 12, padding: 12 }}>
                          <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--warn)', textTransform: 'uppercase', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Shield style={{ width: 13, height: 13 }} />
                            Roles ({member.roles.length})
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {member.roles.map((r) => (
                              <div key={r} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--card)', padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)' }}>
                                <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--primary)', fontWeight: 700 }}>{r}</span>
                                <button onClick={() => handleAdminRevoke(member.userEmail, 'role', r)} className="btn btn-danger btn-sm" style={{ padding: 4 }}>
                                  <Trash2 style={{ width: 12, height: 12 }} />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Services */}
                        <div style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)', borderRadius: 12, padding: 12 }}>
                          <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--ok)', textTransform: 'uppercase', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Zap style={{ width: 13, height: 13 }} />
                            Services ({member.services.length})
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {member.services.map((s) => (
                              <div key={s} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--card)', padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)' }}>
                                <span style={{ fontSize: 12, fontWeight: 600 }}>{s}</span>
                                <button onClick={() => handleAdminRevoke(member.userEmail, 'service', s)} className="btn btn-danger btn-sm" style={{ padding: 4 }}>
                                  <Trash2 style={{ width: 12, height: 12 }} />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Projects */}
                        <div style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)', borderRadius: 12, padding: 12 }}>
                          <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--info)', textTransform: 'uppercase', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <FolderPlus style={{ width: 13, height: 13 }} />
                            Projects ({member.projects.length})
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {member.projects.map((p) => (
                              <div key={p} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--card)', padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)' }}>
                                <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--text-2)' }}>{p}</span>
                                <button onClick={() => handleAdminRevoke(member.userEmail, 'project', p)} className="btn btn-danger btn-sm" style={{ padding: 4 }}>
                                  <Trash2 style={{ width: 12, height: 12 }} />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {/* ── ADMIN TAB 2: Access Requests ── */}
          {isAdmin && activeTab === 'access_requests' && (
            <div className="card">
              <div className="panel-head">
                <span className="section-title" style={{ margin: 0 }}>
                  Pending Member Access Requests · {requests.length}
                </span>
              </div>

              {requests.length === 0 ? (
                <div className="empty">
                  <div className="empty-ic"><CheckCircle2 style={{ width: 30, height: 30 }} /></div>
                  <div style={{ fontSize: 18, fontWeight: 800 }}>No Requests Pending</div>
                  <div className="muted" style={{ marginTop: 4 }}>
                    All access requests have been processed by administrators.
                  </div>
                </div>
              ) : (
                <div className="reqtable">
                  <div className="reqtable-head">
                    <span>Member Email</span>
                    <span>Category</span>
                    <span>Requested Resource</span>
                    <span>Justification</span>
                    <span className="cell-right">Admin Actions</span>
                  </div>

                  {requests.map((req) => (
                    <div className="reqtable-row" key={req.id}>
                      <div>
                        <div className="cell-strong">{req.userName}</div>
                        <div className="cell-sub" style={{ fontFamily: 'var(--mono)' }}>{req.userEmail}</div>
                      </div>
                      <div>
                        <span className={`badge ${req.category.toLowerCase()}`}>{req.category}</span>
                      </div>
                      <div style={{ fontFamily: 'var(--mono)', fontWeight: 700, color: 'var(--primary)' }}>
                        {req.requestTarget}
                      </div>
                      <div className="cell-sub">{req.justification}</div>
                      <div className="cell-right">
                        {req.status === 'PENDING' ? (
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                            <button
                              onClick={() => handleAdminDecision(req.id, 'APPROVED')}
                              className="btn btn-primary btn-sm"
                            >
                              <Check style={{ width: 13, height: 13 }} /> Accept
                            </button>
                            <button
                              onClick={() => handleAdminDecision(req.id, 'REJECTED')}
                              className="btn btn-ghost btn-sm"
                            >
                              <X style={{ width: 13, height: 13 }} /> Ignore
                            </button>
                          </div>
                        ) : (
                          <span className={`pill ${req.status}`}>{req.status}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── ADMIN TAB 3: Live GCP Account ── */}
          {isAdmin && activeTab === 'live_gcp_account' && (
            <div className="card">
              <div className="panel-head">
                <span className="section-title" style={{ margin: 0 }}>
                  Live Connected GCP Account ({gcpProjects.length} Projects)
                </span>
                <span className="badge admin">LIVE REST API CONNECTED</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
                <div style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)', padding: 16, borderRadius: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase' }}>
                    Authenticated GCP Account
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--primary)', fontFamily: 'var(--mono)', marginTop: 4 }}>
                    logeshwar2525@gmail.com
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ok)', fontWeight: 700, marginTop: 4 }}>
                    ✓ Token Configured (.env.local)
                  </div>
                </div>

                <div style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)', padding: 16, borderRadius: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase' }}>
                    Total GCP Projects
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)', fontFamily: 'var(--mono)', marginTop: 4 }}>
                    {gcpProjects.length} Projects Discovered
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 4 }}>
                    Active Scopes: hello-20954, my-project-82180212
                  </div>
                </div>
              </div>

              <h4 style={{ fontSize: 14, fontWeight: 800, marginBottom: 12 }}>
                Discovered GCP Projects (Resource Manager REST API)
              </h4>

              <div className="svc-grid">
                {gcpProjects.map((proj) => (
                  <div className="svc-card" key={proj.projectId}>
                    <div className="svc-head">
                      <div className="svc-badge" style={{ width: 38, height: 38, fontSize: 14, background: 'var(--primary)' }}>
                        <Cloud style={{ width: 20, height: 20 }} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div className="svc-name">{proj.name || proj.projectId}</div>
                        <div className="svc-type auto" style={{ fontFamily: 'var(--mono)' }}>{proj.projectId}</div>
                      </div>
                      <div className="svc-dot ok" />
                    </div>
                    <div className="svc-stats">
                      <div>
                        <div className="svc-mini-num">ACTIVE</div>
                        <div className="svc-mini-lbl">Status</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── MEMBER TAB 1: My Provisions ── */}
          {!isAdmin && activeTab === 'my_provisions' && (
            <div className="card">
              <div className="panel-head">
                <span className="section-title" style={{ margin: 0 }}>
                  Granted Provisions for {user.name} ({user.email})
                </span>
                <span className="badge member">LIVE GCP DATA</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginTop: 16 }}>
                <div style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)', borderRadius: 14, padding: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--warn)', textTransform: 'uppercase', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Shield style={{ width: 14, height: 14 }} />
                    Granted Roles ({(myProvision?.roles || []).length})
                  </div>
                  {(myProvision?.roles || []).map((r) => (
                    <div key={r} className="pill role" style={{ display: 'block', marginBottom: 6, fontFamily: 'var(--mono)' }}>
                      {r}
                    </div>
                  ))}
                  {(!myProvision?.roles || myProvision.roles.length === 0) && (
                    <div className="muted" style={{ fontSize: 13 }}>No roles assigned</div>
                  )}
                </div>

                <div style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)', borderRadius: 14, padding: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--ok)', textTransform: 'uppercase', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Zap style={{ width: 14, height: 14 }} />
                    Granted Services ({(myProvision?.services || []).length})
                  </div>
                  {(myProvision?.services || []).map((s) => (
                    <div key={s} className="pill approved" style={{ display: 'block', marginBottom: 6 }}>
                      {s}
                    </div>
                  ))}
                  {(!myProvision?.services || myProvision.services.length === 0) && (
                    <div className="muted" style={{ fontSize: 13 }}>No services assigned</div>
                  )}
                </div>

                <div style={{ background: 'var(--bg-elev)', border: '1px solid var(--border)', borderRadius: 14, padding: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--info)', textTransform: 'uppercase', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <FolderPlus style={{ width: 14, height: 14 }} />
                    Granted Projects ({(myProvision?.projects || []).length})
                  </div>
                  {(myProvision?.projects || []).map((p) => (
                    <div key={p} className="pill info" style={{ display: 'block', marginBottom: 6, fontFamily: 'var(--mono)' }}>
                      {p}
                    </div>
                  ))}
                  {(!myProvision?.projects || myProvision.projects.length === 0) && (
                    <div className="muted" style={{ fontSize: 13 }}>No project scope assigned</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── MEMBER TAB 2: Request to Admin ── */}
          {!isAdmin && activeTab === 'request_to_admin' && (
            <div className="card">
              <div className="panel-head">
                <span className="section-title" style={{ margin: 0 }}>
                  Request GCP Permission to Admin
                </span>
              </div>

              {requestSuccessMsg && (
                <div className="note" style={{ background: 'var(--ok-soft)', color: 'var(--ok)', marginBottom: 16 }}>
                  {requestSuccessMsg}
                </div>
              )}

              <form onSubmit={handleMemberSubmitRequest} style={{ maxWidth: 640 }}>
                <label className="field">
                  <span>Permission Category</span>
                  <select
                    value={requestCategory}
                    onChange={(e) => {
                      const c = e.target.value as RequestCategory;
                      setRequestCategory(c);
                      if (c === 'ROLE') setRequestTarget(OFFICIAL_GCP_ROLES[0].value);
                      else if (c === 'SERVICE') setRequestTarget(OFFICIAL_GCP_SERVICES[0].value);
                      else setRequestTarget(gcpProjects[0]?.projectId || 'hello-20954');
                    }}
                  >
                    <option value="ROLE">Official GCP Role</option>
                    <option value="SERVICE">Official GCP Service</option>
                    <option value="PROJECT">GCP Project Access Scope</option>
                  </select>
                </label>

                <label className="field">
                  <span>Select Target Resource</span>
                  <select value={requestTarget} onChange={(e) => setRequestTarget(e.target.value)}>
                    {requestCategory === 'ROLE' &&
                      OFFICIAL_GCP_ROLES.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    {requestCategory === 'SERVICE' &&
                      OFFICIAL_GCP_SERVICES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    {requestCategory === 'PROJECT' &&
                      gcpProjects.map((p) => (
                        <option key={p.projectId} value={p.projectId}>
                          {p.projectId} ({p.name || p.projectId})
                        </option>
                      ))}
                  </select>
                </label>

                {requestCategory === 'ROLE' && (
                  <label className="field">
                    <span>Target GCP Project</span>
                    <select value={requestProjectId} onChange={(e) => setRequestProjectId(e.target.value)}>
                      {gcpProjects.map((p) => (
                        <option key={p.projectId} value={p.projectId}>
                          {p.projectId} ({p.name || p.projectId})
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="field">
                  <span>Business Justification</span>
                  <textarea
                    rows={3}
                    required
                    value={requestJustification}
                    onChange={(e) => setRequestJustification(e.target.value)}
                    placeholder="Describe why you need this GCP role/resource access..."
                  />
                </label>

                <button type="submit" disabled={submittingRequest} className="btn btn-primary">
                  {submittingRequest ? <><span className="spinner" /> Submitting…</> : <><Sparkles style={{ width: 15, height: 15 }} /> Submit Request to Admin</>}
                </button>
              </form>
            </div>
          )}
        </div>
      </main>

      {/* GCP Token Modal */}
      {showTokenModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div className="signin-card" style={{ maxWidth: 500, margin: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <div style={{ fontSize: 18, fontWeight: 800 }}>Configure GCP OAuth Access Token</div>
              <button onClick={() => setShowTokenModal(false)} className="btn btn-ghost btn-sm" style={{ padding: 4 }}>
                <X style={{ width: 16, height: 16 }} />
              </button>
            </div>

            <p style={{ fontSize: 13, color: 'var(--text-2)', margin: 0, textAlign: 'left', width: '100%' }}>
              Paste a fresh GCP OAuth 2.0 access token generated via <code>gcloud auth print-access-token</code> to execute live GCP IAM REST API calls.
            </p>

            {tokenMsg && (
              <div className="note" style={{ margin: 0, width: '100%' }}>
                {tokenMsg}
              </div>
            )}

            <form onSubmit={handleSaveToken} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <label className="field" style={{ margin: 0 }}>
                <span>OAuth 2.0 Access Token</span>
                <textarea
                  rows={4}
                  required
                  placeholder="ya29.a0AXooC9..."
                  value={inputToken}
                  onChange={(e) => setInputToken(e.target.value)}
                />
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setShowTokenModal(false)} className="btn btn-ghost">
                  Cancel
                </button>
                <button type="submit" disabled={tokenSaving} className="btn btn-primary">
                  {tokenSaving ? <><span className="spinner" /> Saving…</> : 'Save Token & Verify'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
