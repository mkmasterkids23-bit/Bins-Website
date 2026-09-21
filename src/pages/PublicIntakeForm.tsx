import React, { useState } from 'react';
import {
  CheckCircle2,
  Send,
  ArrowRight,
  ShieldCheck,
  Building,
  Mail,
  Phone,
  MapPin,
  User,
  FileText,
  Globe,
  Briefcase,
  Users,
  Clock,
  Sparkles,
  Copy,
  Check,
  HelpCircle,
} from 'lucide-react';
import { LeadRegion } from '../types';

interface PublicIntakeFormProps {
  onGoToLogin: () => void;
  onGoToPortal?: () => void;
  isLoggedIn?: boolean;
}

export const PublicIntakeForm: React.FC<PublicIntakeFormProps> = ({
  onGoToLogin,
  onGoToPortal,
  isLoggedIn,
}) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role_title: '',
    company: '',
    company_website: '',
    company_size: '11-50',
    industry: 'B2B SaaS & Enterprise Technology',
    region: 'West' as LeadRegion,
    estimated_value: 25000,
    priority: 'Medium' as 'High' | 'Medium' | 'Low',
    preferred_channel: 'Email',
    message: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedLeadInfo, setSubmittedLeadInfo] = useState<any>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) errs.name = 'Full name is required';
    if (!formData.email.trim()) {
      errs.email = 'Business email address is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errs.email = 'Please enter a valid email address';
    }
    if (!formData.phone.trim()) {
      errs.phone = 'Contact phone number is required';
    }
    if (!formData.company.trim()) {
      errs.company = 'Company or organization name is required';
    }
    if (!formData.region) {
      errs.region = 'Please select your operating region';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      // Build comprehensive message payload including role, size, and preferred channel
      const richMessage = [
        formData.message ? formData.message.trim() : 'Prospective client inquiry.',
        formData.role_title ? `Role: ${formData.role_title}` : '',
        formData.company_website ? `Website: ${formData.company_website}` : '',
        `Company Size: ${formData.company_size} employees`,
        `Industry: ${formData.industry}`,
        `Preferred Contact: ${formData.preferred_channel}`,
      ]
        .filter(Boolean)
        .join(' | ');

      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        company: formData.company.trim(),
        region: formData.region,
        priority: formData.priority,
        estimated_value: formData.estimated_value,
        message: richMessage,
      };

      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        setSubmittedLeadInfo(data.lead);
        setIsSubmitted(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setErrors({ form: data.error || 'Failed to submit form. Please check your information and try again.' });
      }
    } catch (err) {
      setErrors({ form: 'Network connection issue. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFillDemo = () => {
    const timestamp = Math.floor(100 + Math.random() * 900);
    setFormData({
      name: 'Dr. Evelyn Vance',
      email: `evelyn.vance@vanguardbio${timestamp}.com`,
      phone: '(415) 892-3401',
      role_title: 'Chief Technology Officer',
      company: 'Vanguard Biometrics Global',
      company_website: 'https://vanguardbiometrics.com',
      company_size: '51-200',
      industry: 'B2B SaaS & Enterprise Technology',
      region: 'West',
      estimated_value: 50000,
      priority: 'High',
      preferred_channel: 'Video Meeting',
      message:
        'We are consolidating our enterprise operations across 3 regional hubs. Evaluating automated pipeline assignment, CRM data synchronization, and support handoff workflows for Q4 rollout.',
    });
    setErrors({});
  };

  const handleCopyLink = () => {
    const publicUrl = `${window.location.origin}?view=public-form`;
    navigator.clipboard.writeText(publicUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleReset = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      role_title: '',
      company: '',
      company_website: '',
      company_size: '11-50',
      industry: 'B2B SaaS & Enterprise Technology',
      region: 'West',
      estimated_value: 25000,
      priority: 'Medium',
      preferred_channel: 'Email',
      message: '',
    });
    setErrors({});
    setIsSubmitted(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* Top Header */}
      <header className="border-b border-slate-200 bg-white sticky top-0 z-30 shadow-2xs">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white font-bold text-sm shadow-xs">
              LT
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-slate-900 block leading-tight">
                LeadTrack Enterprise
              </span>
              <span className="text-[11px] text-slate-500 block leading-tight">
                Client Inquiry & Solutions Intake
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              id="copy-client-form-link-btn"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
              title="Copy shareable link to send to clients"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-slate-500" />}
              <span>{copiedLink ? 'Link Copied!' : 'Copy Form Link'}</span>
            </button>

            {isLoggedIn ? (
              <button
                type="button"
                onClick={onGoToPortal}
                id="intake-back-to-portal-btn"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
              >
                <span>Back to CRM</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoToLogin}
                id="intake-employee-login-btn"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors"
              >
                <span>Team Login</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Form Content */}
      <main className="mx-auto my-8 w-full max-w-3xl px-4 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 shadow-xs">
          {isSubmitted ? (
            /* Submission Confirmation Card */
            <div className="text-center py-4 space-y-6 animate-in fade-in duration-300">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 shadow-xs">
                <CheckCircle2 className="h-9 w-9" />
              </div>

              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Client Details Received
                </h2>
                <p className="mt-2 text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
                  Thank you, <strong className="text-slate-900">{formData.name}</strong>. Your inquiry has been logged into our CRM and routed to the territory specialist for your region.
                </p>
              </div>

              {/* Receipt / Routing Summary */}
              <div className="rounded-xl bg-slate-50 p-5 border border-slate-200 text-left text-xs text-slate-700 max-w-md mx-auto space-y-2.5">
                <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                  <span className="font-semibold text-slate-500 uppercase tracking-wider text-[10px]">Reference</span>
                  <span className="font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                    #LEAD-{submittedLeadInfo?.id || Math.floor(1000 + Math.random() * 9000)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Client / Contact:</span>
                  <span className="font-medium text-slate-900">{formData.name} ({formData.company})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Business Email:</span>
                  <span className="font-medium text-slate-900">{formData.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Territory / Region:</span>
                  <span className="font-medium text-slate-900">{formData.region} Territory</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Assigned Specialist:</span>
                  <span className="font-semibold text-emerald-700">
                    {submittedLeadInfo?.assigned_to_name || 'Sarah (West Regional Rep)'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Expected SLA:</span>
                  <span className="font-medium text-slate-900">Under 2 business hours</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleReset}
                  id="intake-submit-another-btn"
                  className="rounded-lg bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
                >
                  Submit Another Inquiry
                </button>
                {isLoggedIn && (
                  <button
                    type="button"
                    onClick={onGoToPortal}
                    className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
                  >
                    View in CRM Workspace
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Intake Form */
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6 pb-5 border-b border-slate-100">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Client Details Intake Form
                  </h1>
                  <p className="mt-1 text-xs text-slate-500">
                    Please provide your contact and company details. Our automated territory engine will assign a dedicated rep.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleFillDemo}
                  id="intake-fill-demo-btn"
                  className="self-start sm:self-center inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors shadow-2xs"
                  title="Auto-fill sample client data for testing"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Fill Sample Client</span>
                </button>
              </div>

              {errors.form && (
                <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  {errors.form}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6" id="lead-intake-form">
                {/* SECTION 1: CLIENT CONTACT DETAILS */}
                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    1. Client Contact Details
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Full Name */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="intake-name-input">
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                          <User className="h-4 w-4" />
                        </div>
                        <input
                          type="text"
                          id="intake-name-input"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="e.g. Jane Doe"
                          className={`w-full rounded-lg border bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 ${
                            errors.name
                              ? 'border-rose-400 focus:ring-rose-200'
                              : 'border-slate-300 focus:border-indigo-600 focus:ring-indigo-100'
                          }`}
                        />
                      </div>
                      {errors.name && (
                        <p className="mt-1 text-[11px] text-rose-600 font-medium">{errors.name}</p>
                      )}
                    </div>

                    {/* Job Title / Role */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="intake-role-input">
                        Job Title / Designation
                      </label>
                      <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                          <Briefcase className="h-4 w-4" />
                        </div>
                        <input
                          type="text"
                          id="intake-role-input"
                          value={formData.role_title}
                          onChange={(e) => setFormData({ ...formData, role_title: e.target.value })}
                          placeholder="e.g. VP of Operations / CTO"
                          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-hidden focus:ring-2 focus:ring-indigo-100"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Business Email */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="intake-email-input">
                        Business Email <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                          <Mail className="h-4 w-4" />
                        </div>
                        <input
                          type="email"
                          id="intake-email-input"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="jane@company.com"
                          className={`w-full rounded-lg border bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 ${
                            errors.email
                              ? 'border-rose-400 focus:ring-rose-200'
                              : 'border-slate-300 focus:border-indigo-600 focus:ring-indigo-100'
                          }`}
                        />
                      </div>
                      {errors.email && (
                        <p className="mt-1 text-[11px] text-rose-600 font-medium">{errors.email}</p>
                      )}
                    </div>

                    {/* Phone Number */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="intake-phone-input">
                        Contact Phone Number <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                          <Phone className="h-4 w-4" />
                        </div>
                        <input
                          type="tel"
                          id="intake-phone-input"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          placeholder="(555) 123-4567"
                          className={`w-full rounded-lg border bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 ${
                            errors.phone
                              ? 'border-rose-400 focus:ring-rose-200'
                              : 'border-slate-300 focus:border-indigo-600 focus:ring-indigo-100'
                          }`}
                        />
                      </div>
                      {errors.phone && (
                        <p className="mt-1 text-[11px] text-rose-600 font-medium">{errors.phone}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* SECTION 2: COMPANY INFORMATION */}
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    2. Organization Information
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Company Name */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="intake-company-input">
                        Company Name <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                          <Building className="h-4 w-4" />
                        </div>
                        <input
                          type="text"
                          id="intake-company-input"
                          value={formData.company}
                          onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                          placeholder="e.g. Acme Corp"
                          className={`w-full rounded-lg border bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 ${
                            errors.company
                              ? 'border-rose-400 focus:ring-rose-200'
                              : 'border-slate-300 focus:border-indigo-600 focus:ring-indigo-100'
                          }`}
                        />
                      </div>
                      {errors.company && (
                        <p className="mt-1 text-[11px] text-rose-600 font-medium">{errors.company}</p>
                      )}
                    </div>

                    {/* Company Website */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="intake-website-input">
                        Company Website
                      </label>
                      <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                          <Globe className="h-4 w-4" />
                        </div>
                        <input
                          type="text"
                          id="intake-website-input"
                          value={formData.company_website}
                          onChange={(e) => setFormData({ ...formData, company_website: e.target.value })}
                          placeholder="https://example.com"
                          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-hidden focus:ring-2 focus:ring-indigo-100"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Company Size */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="intake-size-select">
                        Company Size
                      </label>
                      <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                          <Users className="h-4 w-4" />
                        </div>
                        <select
                          id="intake-size-select"
                          value={formData.company_size}
                          onChange={(e) => setFormData({ ...formData, company_size: e.target.value })}
                          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-hidden focus:ring-2 focus:ring-indigo-100"
                        >
                          <option value="1-10">1 - 10 employees (Early Stage)</option>
                          <option value="11-50">11 - 50 employees (Growth)</option>
                          <option value="51-200">51 - 200 employees (Mid-Market)</option>
                          <option value="201-1000">201 - 1,000 employees (Enterprise)</option>
                          <option value="1000+">1,000+ employees (Global Enterprise)</option>
                        </select>
                      </div>
                    </div>

                    {/* Industry */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="intake-industry-select">
                        Industry Sector
                      </label>
                      <select
                        id="intake-industry-select"
                        value={formData.industry}
                        onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white py-2 px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-hidden focus:ring-2 focus:ring-indigo-100"
                      >
                        <option value="B2B SaaS & Enterprise Technology">B2B SaaS & Enterprise Technology</option>
                        <option value="Financial Services & Fintech">Financial Services & Fintech</option>
                        <option value="Healthcare & BioTech">Healthcare & BioTech</option>
                        <option value="Manufacturing & Supply Chain">Manufacturing & Supply Chain</option>
                        <option value="Renewable Energy & Cleantech">Renewable Energy & Cleantech</option>
                        <option value="Professional Services & Consulting">Professional Services & Consulting</option>
                        <option value="Other">Other Industry</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* SECTION 3: PROJECT & COMMERCIAL REQUIREMENTS */}
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    3. Commercial Requirements & Territory
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Geographic Region */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="intake-region-select">
                        Primary Region / Headquarters <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                          <MapPin className="h-4 w-4" />
                        </div>
                        <select
                          id="intake-region-select"
                          value={formData.region}
                          onChange={(e) => setFormData({ ...formData, region: e.target.value as LeadRegion })}
                          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-hidden focus:ring-2 focus:ring-indigo-100"
                        >
                          <option value="West">West Region (Assigned Rep: Sarah)</option>
                          <option value="East">East Region (Assigned Rep: Employee 2)</option>
                          <option value="North">North Region (Assigned Rep: Employee 3)</option>
                          <option value="South">South Region (Assigned Rep: Employee 3)</option>
                          <option value="Other">Other / International</option>
                        </select>
                      </div>
                      {errors.region && (
                        <p className="mt-1 text-[11px] text-rose-600 font-medium">{errors.region}</p>
                      )}
                    </div>

                    {/* Estimated Annual Budget Tier */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="intake-budget-select">
                        Estimated Annual Scope / Budget
                      </label>
                      <select
                        id="intake-budget-select"
                        value={formData.estimated_value}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          setFormData({
                            ...formData,
                            estimated_value: val,
                            priority: val >= 50000 ? 'High' : val >= 25000 ? 'Medium' : 'Low',
                          });
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white py-2 px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-hidden focus:ring-2 focus:ring-indigo-100"
                      >
                        <option value={10000}>Starter Scope ($10,000 / year)</option>
                        <option value={25000}>Professional Tier ($25,000 / year)</option>
                        <option value={50000}>Enterprise Expansion ($50,000 / year)</option>
                        <option value={100000}>Global Strategic Architecture ($100,000+ / year)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Urgency / Timeline */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="intake-urgency-select">
                        Implementation Timeline
                      </label>
                      <select
                        id="intake-urgency-select"
                        value={formData.priority}
                        onChange={(e) =>
                          setFormData({ ...formData, priority: e.target.value as 'High' | 'Medium' | 'Low' })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white py-2 px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-hidden focus:ring-2 focus:ring-indigo-100"
                      >
                        <option value="High">Immediate Need (Within 30 Days)</option>
                        <option value="Medium">Standard Rollout (Next Quarter)</option>
                        <option value="Low">Discovery & Preliminary Planning</option>
                      </select>
                    </div>

                    {/* Preferred Contact Channel */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="intake-channel-select">
                        Preferred Contact Method
                      </label>
                      <select
                        id="intake-channel-select"
                        value={formData.preferred_channel}
                        onChange={(e) => setFormData({ ...formData, preferred_channel: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 bg-white py-2 px-3 text-xs text-slate-900 focus:border-indigo-600 focus:outline-hidden focus:ring-2 focus:ring-indigo-100"
                      >
                        <option value="Email">Email Communication</option>
                        <option value="Phone Call">Direct Phone Call</option>
                        <option value="Video Meeting">Video Conference Meeting</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* SECTION 4: PROJECT REQUIREMENTS & DETAILS */}
                <div className="space-y-4 pt-4 border-t border-slate-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    4. Project Scope & Detailed Requirements
                  </h3>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1" htmlFor="intake-message-textarea">
                      Project Requirements / Client Notes
                    </label>
                    <textarea
                      rows={4}
                      id="intake-message-textarea"
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Please outline your key requirements, current tooling, team size, or expected milestones..."
                      className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 leading-relaxed"
                    />
                  </div>
                </div>

                {/* Submit Action */}
                <div className="pt-3 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    id="intake-submit-button"
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-3 px-4 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 transition-colors"
                  >
                    {isSubmitting ? (
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        <span>Submitting Details & Assigning Specialist...</span>
                      </div>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        <span>Submit Client Details</span>
                      </>
                    )}
                  </button>
                  <p className="mt-2 text-center text-[11px] text-slate-400">
                    Protected by LeadTrack Enterprise Rule Engine. Data encrypted in transit.
                  </p>
                </div>
              </form>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-400">
        LeadTrack Inbound Routing System &copy; 2026. Automated Assignment Rule Engine Active.
      </footer>
    </div>
  );
};
