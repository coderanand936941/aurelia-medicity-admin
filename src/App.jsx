import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import LoginScreen from './components/LoginScreen';
import AdminShell from './components/AdminShell';
import OverviewPage from './pages/OverviewPage';
import AppointmentsPage from './pages/AppointmentsPage';
import EmergencyPage from './pages/EmergencyPage';
import CatalogPage from './pages/CatalogPage';
import RecordsPage from './pages/RecordsPage';
import BillingPage from './pages/BillingPage';
import MailboxPage from './pages/MailboxPage';
import UsersPage from './pages/UsersPage';
import ModerationPage from './pages/ModerationPage';
import {
  getHospitalStats,
  getAnnouncements,
  getDepartments,
  getDoctors,
  getHealthPackages,
  getAllUsers,
  getAppointments,
  getEmergencyRequests,
  getMedicalRecords,
  getInvoices,
  getPackageBookings,
  getAllMailMessages,
  getReviews,
  getInquiries,
  getAuditLogs,
} from './services/dataService';

const ROUTES = ['overview', 'appointments', 'emergency', 'catalog', 'records', 'billing', 'mailbox', 'users', 'moderation'];

function readHashRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].trim().toLowerCase();
  return ROUTES.includes(raw) ? raw : 'overview';
}

function AdminAppInner() {
  const { user, loading, isAdmin, isStaffOrAdmin } = useAuth();
  const { toast } = useToast();
  const [route, setRoute] = useState(readHashRoute);
  const [refreshing, setRefreshing] = useState(false);

  const [data, setData] = useState({
    stats: null,
    announcements: [],
    departments: [],
    doctors: [],
    packages: [],
    users: [],
    appointments: [],
    emergencyRequests: [],
    medicalRecords: [],
    invoices: [],
    packageBookings: [],
    mailMessages: [],
    reviews: [],
    inquiries: [],
    auditLogs: [],
  });

  useEffect(() => {
    const onHash = () => setRoute(readHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((id) => {
    window.location.hash = `#/${id}`;
    setRoute(id);
  }, []);

  const loadAll = useCallback(
    async (silent = false) => {
      if (!user) return;
      setRefreshing(true);
      try {
        const safe = (p, fallback) => p.catch(() => fallback);
        const [
          stats,
          announcements,
          departments,
          doctors,
          packages,
          users,
          appointments,
          emergencyRequests,
          medicalRecords,
          invoices,
          packageBookings,
          mailMessages,
          reviews,
          inquiries,
          auditLogs,
        ] = await Promise.all([
          safe(getHospitalStats(), null),
          safe(getAnnouncements(), []),
          safe(getDepartments(), []),
          safe(getDoctors(), []),
          safe(getHealthPackages(), []),
          safe(getAllUsers(), []),
          safe(getAppointments(), []),
          safe(getEmergencyRequests(), []),
          safe(getMedicalRecords(), []),
          isStaffOrAdmin ? safe(getInvoices(), []) : Promise.resolve([]),
          isStaffOrAdmin ? safe(getPackageBookings(), []) : Promise.resolve([]),
          safe(getAllMailMessages(user), []),
          safe(getReviews(isStaffOrAdmin), []),
          isStaffOrAdmin ? safe(getInquiries(), []) : Promise.resolve([]),
          isAdmin ? safe(getAuditLogs(), []) : Promise.resolve([]),
        ]);

        setData({
          stats,
          announcements,
          departments,
          doctors,
          packages,
          users,
          appointments,
          emergencyRequests,
          medicalRecords,
          invoices,
          packageBookings,
          mailMessages,
          reviews,
          inquiries,
          auditLogs,
        });
      } catch (err) {
        if (!silent) toast(err.message || 'Unable to sync some collections.', 'warning');
      } finally {
        setRefreshing(false);
      }
    },
    [user, isAdmin, isStaffOrAdmin, toast]
  );

  useEffect(() => {
    if (user) loadAll(true);
  }, [user, loadAll]);

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 rounded-full border-4 border-brand-200 border-t-brand-800 animate-spin" />
          <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-brand-800">
            Initializing Aurelia Command…
          </p>
        </div>
      </div>
    );
  }

  if (!user) return <LoginScreen />;

  const badges = {
    pendingApts: data.appointments.filter((a) => ['pending', 'checked-in'].includes(a.status)).length,
    activeEr: data.emergencyRequests.filter((e) => !['resolved', 'cancelled'].includes(e.status)).length,
    pendingPayments: data.invoices.filter((i) => i.status === 'pending_verification').length,
    unreadMail: data.mailMessages.filter(
      (m) =>
        m.recipientDepartment &&
        m.status !== 'draft' &&
        !m.isRead &&
        !m.read &&
        m.senderUid !== user.uid &&
        !(Array.isArray(m.trashedBy) && m.trashedBy.includes(user.uid)) &&
        !(Array.isArray(m.archivedBy) && m.archivedBy.includes(user.uid))
    ).length,
    pendingMod: data.reviews.filter((r) => !r.approved).length + data.inquiries.filter((i) => i.status === 'new').length,
  };

  const renderPage = () => {
    switch (route) {
      case 'appointments':
        return <AppointmentsPage data={data} onDataChange={() => loadAll(true)} />;
      case 'emergency':
        return <EmergencyPage data={data} onDataChange={() => loadAll(true)} />;
      case 'catalog':
        return <CatalogPage data={data} onDataChange={() => loadAll(true)} />;
      case 'records':
        return <RecordsPage data={data} onDataChange={() => loadAll(true)} />;
      case 'billing':
        return <BillingPage data={data} onDataChange={() => loadAll(true)} />;
      case 'mailbox':
        return <MailboxPage data={data} onDataChange={() => loadAll(true)} />;
      case 'users':
        return <UsersPage data={data} onDataChange={() => loadAll(true)} />;
      case 'moderation':
        return <ModerationPage data={data} onDataChange={() => loadAll(true)} />;
      case 'overview':
      default:
        return <OverviewPage data={data} onNavigate={navigate} onDataChange={() => loadAll(true)} />;
    }
  };

  return (
    <AdminShell
      activeRoute={route}
      onNavigate={navigate}
      badges={badges}
      stats={data.stats}
      onRefresh={() => loadAll(false)}
      refreshing={refreshing}
    >
      {renderPage()}
    </AdminShell>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AdminAppInner />
      </AuthProvider>
    </ToastProvider>
  );
}
