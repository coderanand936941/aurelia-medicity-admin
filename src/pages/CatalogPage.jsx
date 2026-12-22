import React, { useState } from 'react';
import { Plus, Edit3, Database, Stethoscope, Building2, PackageCheck, Lock, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { saveDoctor, saveDepartment, saveHealthPackage, seedSampleHospitalCatalog } from '../services/dataService';
import { DOCTOR_STATUSES } from '../config/hospitalConfig';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import { formatINR, getInitials } from '../utils/format';

export default function CatalogPage({ data, onDataChange }) {
  const { user, isAdmin, isStaffOrAdmin } = useAuth();
  const { toast } = useToast();
  const { doctors = [], departments = [], packages = [] } = data;

  const [tab, setTab] = useState('doctors');
  const [seeding, setSeeding] = useState(false);

  // Doctor modal
  const [docModal, setDocModal] = useState(false);
  const [docForm, setDocForm] = useState({});

  // Department modal
  const [deptModal, setDeptModal] = useState(false);
  const [deptForm, setDeptForm] = useState({});

  // Package modal
  const [pkgModal, setPkgModal] = useState(false);
  const [pkgForm, setPkgForm] = useState({});

  const openNewDoctor = () => {
    setDocForm({
      name: '',
      title: '',
      departmentId: departments[0]?.id || 'cardiology',
      specialty: '',
      qualifications: '',
      experienceYears: 10,
      consultationFee: 1000,
      roomNumber: '',
      availableDays: 'Mon, Tue, Wed, Thu, Fri, Sat',
      availableSlots: '09:00, 09:30, 10:00, 10:30, 11:00, 14:00, 15:00, 16:00',
      languages: 'English, Hindi',
      acceptsTelemedicine: true,
      active: true,
      status: 'available',
      bio: '',
    });
    setDocModal(true);
  };

  const openEditDoctor = (doc) => {
    setDocForm({
      ...doc,
      specialty: doc.specialty || doc.specialization || '',
      availableDays: Array.isArray(doc.availableDays || doc.workingDays) ? (doc.availableDays || doc.workingDays).join(', ') : '',
      availableSlots: Array.isArray(doc.availableSlots || doc.slots) ? (doc.availableSlots || doc.slots).join(', ') : '',
      languages: Array.isArray(doc.languages) ? doc.languages.join(', ') : '',
    });
    setDocModal(true);
  };

  const handleSaveDoctor = async (e) => {
    e.preventDefault();
    try {
      const dept = departments.find((d) => d.id === docForm.departmentId);
      await saveDoctor(user, { ...docForm, departmentName: dept?.name || docForm.departmentId });
      toast(`Doctor "${docForm.name}" saved.`, 'success');
      setDocModal(false);
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Failed to save doctor.', 'error');
    }
  };

  const toggleDoctorActive = async (doc) => {
    try {
      await saveDoctor(user, { ...doc, active: doc.active === false });
      toast(`${doc.name} is now ${doc.active === false ? 'active' : 'hidden'}.`, 'info');
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Update failed.', 'error');
    }
  };

  const openNewDept = () => {
    setDeptForm({
      name: '',
      code: '',
      floor: 'Floor 1',
      building: 'Tower A',
      extension: '',
      email: '',
      bedCount: 40,
      opdHours: 'Mon–Sat · 9:00 AM – 6:00 PM',
      shortDescription: '',
      services: '',
      emergencyAvailable: false,
      active: true,
    });
    setDeptModal(true);
  };

  const openEditDept = (dept) => {
    setDeptForm({
      ...dept,
      building: dept.building || dept.wing || 'Tower A',
      extension: dept.extension || dept.phoneExt || '',
      services: Array.isArray(dept.services) ? dept.services.join(', ') : '',
    });
    setDeptModal(true);
  };

  const handleSaveDept = async (e) => {
    e.preventDefault();
    try {
      await saveDepartment(user, deptForm);
      toast(`Department "${deptForm.name}" saved.`, 'success');
      setDeptModal(false);
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Failed to save department.', 'error');
    }
  };

  const openNewPkg = () => {
    setPkgForm({
      name: '',
      category: 'Preventive',
      price: 3999,
      originalPrice: 6999,
      durationHours: 3,
      testsCount: 50,
      reportTime: 'Same Day',
      shortDescription: '',
      tests: 'CBC & HbA1c\nLipid Profile\nLiver & Kidney Panel\nECG',
      fastingRequired: true,
      popular: false,
      active: true,
    });
    setPkgModal(true);
  };

  const openEditPkg = (pkg) => {
    setPkgForm({
      ...pkg,
      tests: Array.isArray(pkg.tests || pkg.highlights) ? (pkg.tests || pkg.highlights).join('\n') : '',
      durationHours: typeof pkg.durationHours === 'number' ? pkg.durationHours : 3,
    });
    setPkgModal(true);
  };

  const handleSavePkg = async (e) => {
    e.preventDefault();
    try {
      await saveHealthPackage(user, pkgForm);
      toast(`Package "${pkgForm.name}" saved.`, 'success');
      setPkgModal(false);
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Failed to save package.', 'error');
    }
  };

  const handleSeedCatalog = async () => {
    if (!isAdmin) {
      toast('Only Admins can seed the hospital catalog.', 'warning');
      return;
    }
    setSeeding(true);
    try {
      const res = await seedSampleHospitalCatalog(user);
      toast(
        `Seeded ${res.departments} departments, ${res.doctors} doctors, ${res.packages} packages, stats & announcements!`,
        'success',
        'Catalog Seeded'
      );
      await onDataChange?.();
    } catch (err) {
      toast(err.message || 'Seeding failed. Check Firestore rules & Admin role.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Tabs + Seeder */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 card-admin rounded-3xl p-4">
        <div className="flex flex-wrap gap-1.5 rounded-xl bg-sand p-1">
          {[
            { id: 'doctors', label: `Doctors (${doctors.length})`, icon: Stethoscope },
            { id: 'departments', label: `Departments (${departments.length})`, icon: Building2 },
            { id: 'packages', label: `Health Packages (${packages.length})`, icon: PackageCheck },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
                tab === t.id ? 'bg-white text-brand-900 shadow-sm' : 'text-slate-600 hover:text-brand-900'
              }`}
            >
              <t.icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              onClick={handleSeedCatalog}
              disabled={seeding}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gold-400/50 bg-gold-400/15 px-3.5 py-2 text-xs font-bold text-gold-600 transition hover:bg-gold-400/25 disabled:opacity-50"
            >
              <Database className="h-3.5 w-3.5" />
              {seeding ? 'Seeding…' : 'One-Click Seed Sample Catalog'}
            </button>
          )}
          {tab === 'doctors' && isStaffOrAdmin && (
            <button onClick={openNewDoctor} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-800 px-4 py-2 text-xs font-bold text-white hover:bg-brand-900">
              <Plus className="h-3.5 w-3.5" /> Add Doctor
            </button>
          )}
          {tab === 'departments' && isAdmin && (
            <button onClick={openNewDept} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-800 px-4 py-2 text-xs font-bold text-white hover:bg-brand-900">
              <Plus className="h-3.5 w-3.5" /> Add Department
            </button>
          )}
          {tab === 'packages' && isAdmin && (
            <button onClick={openNewPkg} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-800 px-4 py-2 text-xs font-bold text-white hover:bg-brand-900">
              <Plus className="h-3.5 w-3.5" /> Add Package
            </button>
          )}
        </div>
      </div>

      {/* Doctors Grid */}
      {tab === 'doctors' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {doctors.map((doc) => (
            <div key={doc.id} className={`card-admin rounded-3xl p-5 flex flex-col ${doc.active === false ? 'opacity-60' : ''}`}>
              <div className="flex items-start gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-800 to-brand-600 text-sm font-bold text-white shrink-0">
                  {getInitials(doc.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-brand-900 truncate">{doc.name}</h3>
                    <StatusBadge value={doc.status || 'available'} />
                  </div>
                  <p className="text-xs font-medium text-brand-700 truncate">{doc.departmentName}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{doc.title}</p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-ivory p-2.5 border border-slate-100">
                  <p className="text-[10px] font-bold uppercase text-slate-400">OPD Fee</p>
                  <p className="font-bold text-brand-900">{formatINR(doc.consultationFee)}</p>
                </div>
                <div className="rounded-xl bg-ivory p-2.5 border border-slate-100">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Slots / Day</p>
                  <p className="font-bold text-brand-900">{(doc.availableSlots || doc.slots || []).length} slots</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1">
                {(doc.availableDays || doc.workingDays || []).map((day) => (
                  <span key={day} className="rounded-md bg-sand px-2 py-0.5 text-[10px] font-semibold text-brand-800">
                    {day}
                  </span>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-500">
                  {doc.active === false ? 'Hidden on site' : 'Visible on Main Site'}
                </span>
                {isStaffOrAdmin && (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => toggleDoctorActive(doc)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-sand"
                    >
                      {doc.active === false ? 'Activate' : 'Deactivate'}
                    </button>
                    <button
                      onClick={() => openEditDoctor(doc)}
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-800 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-brand-900"
                    >
                      <Edit3 className="h-3 w-3" /> Edit
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Departments Table */}
      {tab === 'departments' && (
        <div className="space-y-3">
          {!isAdmin && (
            <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
              <Lock className="h-4 w-4" /> Admin-only editing per firestore.rules. Read-only view active for your role.
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {departments.map((dept) => (
              <div key={dept.id} className="card-admin rounded-3xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold bg-brand-900 text-gold-400 px-2 py-0.5 rounded-md">
                        {dept.code || dept.id.slice(0, 4).toUpperCase()}
                      </span>
                      <h3 className="font-display text-lg font-semibold text-brand-900">{dept.name}</h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{dept.shortDescription}</p>
                  </div>
                  {isAdmin && (
                    <button onClick={() => openEditDept(dept)} className="rounded-xl border border-slate-200 p-2 text-brand-900 hover:bg-sand">
                      <Edit3 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-slate-600">
                  <span className="rounded-lg bg-ivory border border-slate-100 px-2.5 py-1">{dept.building || dept.wing} · {dept.floor}</span>
                  <span className="rounded-lg bg-ivory border border-slate-100 px-2.5 py-1">{dept.bedCount || 0} beds</span>
                  <span className="rounded-lg bg-ivory border border-slate-100 px-2.5 py-1">{dept.email || 'care@aureliamedicity.com'}</span>
                  {dept.emergencyAvailable && (
                    <span className="rounded-lg bg-red-50 border border-red-200 text-red-700 font-bold px-2.5 py-1">24×7 ER</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Packages Grid */}
      {tab === 'packages' && (
        <div className="space-y-3">
          {!isAdmin && (
            <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
              <Lock className="h-4 w-4" /> Admin-only editing per firestore.rules.
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {packages.map((pkg) => (
              <div key={pkg.id} className="card-admin rounded-3xl p-5 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <StatusBadge value="event" label={pkg.category} />
                    <h3 className="font-display text-lg font-semibold text-brand-900 mt-2">{pkg.name}</h3>
                  </div>
                  {isAdmin && (
                    <button onClick={() => openEditPkg(pkg)} className="rounded-xl border border-slate-200 p-2 text-brand-900 hover:bg-sand">
                      <Edit3 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-display text-3xl font-semibold text-brand-900">{formatINR(pkg.price)}</span>
                  {pkg.originalPrice > pkg.price && (
                    <span className="text-xs text-slate-400 line-through">{formatINR(pkg.originalPrice)}</span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">{pkg.testsCount} tests · {pkg.duration || `${pkg.durationHours} hrs`}</p>
                <ul className="mt-3 space-y-1 flex-1">
                  {(pkg.tests || pkg.highlights || []).slice(0, 4).map((t, i) => (
                    <li key={i} className="flex items-center gap-1.5 text-xs text-slate-600">
                      <CheckCircle2 className="h-3.5 w-3.5 text-brand-600 shrink-0" /> {t}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Doctor Modal */}
      <Modal
        open={docModal}
        onClose={() => setDocModal(false)}
        title={docForm.id ? 'Edit Doctor Profile' : 'Add New Doctor'}
        size="lg"
        footer={
          <>
            <button onClick={() => setDocModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700">Cancel</button>
            <button onClick={handleSaveDoctor} className="rounded-xl bg-brand-800 px-5 py-2 text-xs font-bold text-white hover:bg-brand-900">Save Doctor</button>
          </>
        }
      >
        <form onSubmit={handleSaveDoctor} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input required placeholder="Full Name (Dr. ...)" value={docForm.name || ''} onChange={(e) => setDocForm((f) => ({ ...f, name: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input placeholder="Title (e.g. Senior Consultant)" value={docForm.title || ''} onChange={(e) => setDocForm((f) => ({ ...f, title: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <select value={docForm.departmentId || ''} onChange={(e) => setDocForm((f) => ({ ...f, departmentId: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm">
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select value={docForm.status || 'available'} onChange={(e) => setDocForm((f) => ({ ...f, status: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm">
            {DOCTOR_STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <input type="number" placeholder="Consultation Fee (₹)" value={docForm.consultationFee ?? ''} onChange={(e) => setDocForm((f) => ({ ...f, consultationFee: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input type="number" placeholder="Experience (Years)" value={docForm.experienceYears ?? ''} onChange={(e) => setDocForm((f) => ({ ...f, experienceYears: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input placeholder="Specialty" value={docForm.specialty || ''} onChange={(e) => setDocForm((f) => ({ ...f, specialty: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input placeholder="Room Number (e.g. 304-A)" value={docForm.roomNumber || ''} onChange={(e) => setDocForm((f) => ({ ...f, roomNumber: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input placeholder="Qualifications (e.g. MD, DM Cardiology)" value={docForm.qualifications || ''} onChange={(e) => setDocForm((f) => ({ ...f, qualifications: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input placeholder="Languages (comma sep)" value={docForm.languages || ''} onChange={(e) => setDocForm((f) => ({ ...f, languages: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input placeholder="Working Days (comma sep)" value={docForm.availableDays || ''} onChange={(e) => setDocForm((f) => ({ ...f, availableDays: e.target.value }))} className="sm:col-span-2 rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input placeholder="OPD Slots (e.g. 09:00, 10:00, 11:30)" value={docForm.availableSlots || ''} onChange={(e) => setDocForm((f) => ({ ...f, availableSlots: e.target.value }))} className="sm:col-span-2 rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <textarea rows={2} placeholder="Short Bio" value={docForm.bio || ''} onChange={(e) => setDocForm((f) => ({ ...f, bio: e.target.value }))} className="sm:col-span-2 rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <div className="sm:col-span-2 flex flex-wrap gap-4 text-xs font-semibold text-slate-700 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={docForm.acceptsTelemedicine !== false} onChange={(e) => setDocForm((f) => ({ ...f, acceptsTelemedicine: e.target.checked }))} />
              Accepts Video Consults
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={Boolean(docForm.featured)} onChange={(e) => setDocForm((f) => ({ ...f, featured: e.target.checked }))} />
              Featured on Main Site
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={docForm.active !== false} onChange={(e) => setDocForm((f) => ({ ...f, active: e.target.checked }))} />
              Active / Visible
            </label>
          </div>
        </form>
      </Modal>

      {/* Department Modal */}
      <Modal
        open={deptModal}
        onClose={() => setDeptModal(false)}
        title={deptForm.id ? 'Edit Department' : 'Add Department'}
        footer={
          <>
            <button onClick={() => setDeptModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700">Cancel</button>
            <button onClick={handleSaveDept} className="rounded-xl bg-brand-800 px-5 py-2 text-xs font-bold text-white hover:bg-brand-900">Save Department</button>
          </>
        }
      >
        <form onSubmit={handleSaveDept} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input required placeholder="Department Name" value={deptForm.name || ''} onChange={(e) => setDeptForm((f) => ({ ...f, name: e.target.value }))} className="sm:col-span-2 rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input placeholder="Code (e.g. CARD)" value={deptForm.code || ''} onChange={(e) => setDeptForm((f) => ({ ...f, code: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input type="email" placeholder="Desk Email" value={deptForm.email || ''} onChange={(e) => setDeptForm((f) => ({ ...f, email: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input placeholder="Building (Tower A)" value={deptForm.building || ''} onChange={(e) => setDeptForm((f) => ({ ...f, building: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input placeholder="Floor (Floor 3)" value={deptForm.floor || ''} onChange={(e) => setDeptForm((f) => ({ ...f, floor: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input type="number" placeholder="Bed Count" value={deptForm.bedCount ?? ''} onChange={(e) => setDeptForm((f) => ({ ...f, bedCount: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input placeholder="OPD Hours" value={deptForm.opdHours || ''} onChange={(e) => setDeptForm((f) => ({ ...f, opdHours: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input placeholder="Key Services (comma sep)" value={deptForm.services || ''} onChange={(e) => setDeptForm((f) => ({ ...f, services: e.target.value }))} className="sm:col-span-2 rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <textarea rows={2} placeholder="Short Description" value={deptForm.shortDescription || ''} onChange={(e) => setDeptForm((f) => ({ ...f, shortDescription: e.target.value }))} className="sm:col-span-2 rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <div className="sm:col-span-2 flex flex-wrap gap-4 text-xs font-semibold text-slate-700 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={Boolean(deptForm.emergencyAvailable)} onChange={(e) => setDeptForm((f) => ({ ...f, emergencyAvailable: e.target.checked }))} />
              24×7 Emergency Wing
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={Boolean(deptForm.featured)} onChange={(e) => setDeptForm((f) => ({ ...f, featured: e.target.checked }))} />
              Featured
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={deptForm.active !== false} onChange={(e) => setDeptForm((f) => ({ ...f, active: e.target.checked }))} />
              Active
            </label>
          </div>
        </form>
      </Modal>

      {/* Package Modal */}
      <Modal
        open={pkgModal}
        onClose={() => setPkgModal(false)}
        title={pkgForm.id ? 'Edit Health Package' : 'Add Health Package'}
        footer={
          <>
            <button onClick={() => setPkgModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700">Cancel</button>
            <button onClick={handleSavePkg} className="rounded-xl bg-brand-800 px-5 py-2 text-xs font-bold text-white hover:bg-brand-900">Save Package</button>
          </>
        }
      >
        <form onSubmit={handleSavePkg} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input required placeholder="Package Name" value={pkgForm.name || ''} onChange={(e) => setPkgForm((f) => ({ ...f, name: e.target.value }))} className="sm:col-span-2 rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input placeholder="Category (Preventive / Cardiac)" value={pkgForm.category || ''} onChange={(e) => setPkgForm((f) => ({ ...f, category: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input type="number" placeholder="Price (₹)" value={pkgForm.price ?? ''} onChange={(e) => setPkgForm((f) => ({ ...f, price: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input type="number" placeholder="Original Price (₹)" value={pkgForm.originalPrice ?? ''} onChange={(e) => setPkgForm((f) => ({ ...f, originalPrice: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input type="number" placeholder="Tests Count" value={pkgForm.testsCount ?? ''} onChange={(e) => setPkgForm((f) => ({ ...f, testsCount: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input type="number" min={0} max={168} placeholder="Duration (Hours)" value={pkgForm.durationHours ?? 3} onChange={(e) => setPkgForm((f) => ({ ...f, durationHours: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input placeholder="Report Time (e.g. Same Day)" value={pkgForm.reportTime || ''} onChange={(e) => setPkgForm((f) => ({ ...f, reportTime: e.target.value }))} className="rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <input placeholder="Short Description" value={pkgForm.shortDescription || ''} onChange={(e) => setPkgForm((f) => ({ ...f, shortDescription: e.target.value }))} className="sm:col-span-2 rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <textarea rows={4} placeholder="Included tests (one per line)" value={pkgForm.tests || ''} onChange={(e) => setPkgForm((f) => ({ ...f, tests: e.target.value }))} className="sm:col-span-2 rounded-xl border border-slate-200 bg-ivory px-3 py-2 text-sm" />
          <div className="sm:col-span-2 flex flex-wrap gap-4 text-xs font-semibold text-slate-700 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={pkgForm.fastingRequired !== false} onChange={(e) => setPkgForm((f) => ({ ...f, fastingRequired: e.target.checked }))} />
              Fasting Required
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={Boolean(pkgForm.popular)} onChange={(e) => setPkgForm((f) => ({ ...f, popular: e.target.checked }))} />
              Popular Badge
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={pkgForm.active !== false} onChange={(e) => setPkgForm((f) => ({ ...f, active: e.target.checked }))} />
              Active
            </label>
          </div>
        </form>
      </Modal>
    </div>
  );
}
