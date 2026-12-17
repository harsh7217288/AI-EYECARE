import React, { useState } from 'react';
import {
  Check,
  ChevronRight,
  Edit3,
  HelpCircle,
  Lock,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ToggleSwitch } from '../components/ui/FormControls';
import { ResilientImage } from '../components/ui/ResilientImage';
import { useEyeCare } from '../context/EyeCareContext';
import { ASSET_IMAGES } from '../data/mockData';

const SCREEN_LABEL: Record<string, string> = {
  under_2: 'Under 2 hrs/day',
  '2_to_4': '2–4 hrs/day',
  '5_to_8': '5–8 hrs/day',
  over_8: '8+ hrs/day',
};

const OUTDOOR_LABEL: Record<string, string> = {
  minimal: 'Minimal outdoor',
  moderate: 'Moderate outdoor',
  high: 'High outdoor',
};

const LENS_LABEL: Record<string, string> = {
  none: 'No contact lenses',
  occasional: 'Occasional lenses',
  daily: 'Daily lenses',
};

export default function ProfileSettingsPage() {
  const navigate = useNavigate();
  const { profile, consent, updateConsent, history, signOutDemo } = useEyeCare();
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signedOutNotice, setSignedOutNotice] = useState(false);

  const handleSignOut = () => {
    signOutDemo();
    setConfirmSignOut(false);
    setSignedOutNotice(true);
    setTimeout(() => setSignedOutNotice(false), 3000);
  };

  return (
    <AppShell mobileTitle="Profile & Settings">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-6">
        {signedOutNotice && (
          <div
            role="status"
            className="rounded-2xl border border-[#BBDAC9] bg-[#EAF5EF] p-4 flex items-center gap-2.5 text-sm font-medium text-[#1D7A56]"
          >
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Session reset to default demonstration profile.</span>
          </div>
        )}

        {/* Personal Details Card */}
        <section className="bg-white border border-[#DDE5E4] rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EFF3F2]">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#E4F3F3] border border-[#DDE5E4] shrink-0">
                <ResilientImage
                  src={ASSET_IMAGES.patientAvatar}
                  alt={profile.fullName}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5E64]">
                  <span>Patient Profile</span>
                  {profile.isDemoData && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#0D636A] font-medium">Demonstration data</span>
                    </>
                  )}
                </div>
                <h1 className="text-xl sm:text-2xl font-semibold text-[#10242A] truncate">
                  {profile.fullName}
                </h1>
                <p className="text-sm text-[#4A5E64]">
                  Age {profile.age || '—'} · {profile.occupation}
                </p>
              </div>
            </div>

            <Button
              variant="secondary"
              iconLeft={<Edit3 className="w-4 h-4" />}
              onClick={() => navigate('/profile/edit')}
              className="w-full sm:w-auto"
            >
              Edit Profile
            </Button>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5 text-sm">
            <div>
              <dt className="text-xs text-[#697C82]">Location</dt>
              <dd className="font-medium text-[#10242A] mt-0.5">
                {profile.city}, {profile.pincode}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#697C82]">Screen Exposure</dt>
              <dd className="font-medium text-[#10242A] mt-0.5">
                {SCREEN_LABEL[profile.dailyScreenHours]}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#697C82]">Outdoor Exposure</dt>
              <dd className="font-medium text-[#10242A] mt-0.5">
                {OUTDOOR_LABEL[profile.outdoorExposure]}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#697C82]">Contact Lenses</dt>
              <dd className="font-medium text-[#10242A] mt-0.5">
                {LENS_LABEL[profile.contactLensUsage]}
              </dd>
            </div>
          </dl>

          {profile.additionalContext && (
            <div className="mt-4 pt-4 border-t border-[#EFF3F2]">
              <p className="text-xs text-[#697C82]">Additional context</p>
              <p className="text-sm text-[#2D4047] mt-1">{profile.additionalContext}</p>
            </div>
          )}
        </section>

        {/* Consent & Privacy Controls */}
        <section className="bg-white border border-[#DDE5E4] rounded-2xl p-5 sm:p-6">
          <div className="flex items-start gap-3 pb-4 border-b border-[#EFF3F2]">
            <Lock className="w-5 h-5 text-[#0D636A] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-semibold text-[#10242A]">
                Consent & Privacy Settings
              </h2>
              <p className="text-xs text-[#4A5E64] mt-0.5">
                Eye photos are never saved permanently by default. Adjust how your local session
                handles context and education preferences.
              </p>
            </div>
          </div>

          <div className="mt-1">
            <ToggleSwitch
              id="consent-temp-processing"
              checked={consent.temporaryImageProcessing}
              onChange={(val) =>
                updateConsent({ ...consent, temporaryImageProcessing: val })
              }
              label="Allow temporary session photo review"
              description="Processes uploaded eye photos only during the active screening session."
            />
            <ToggleSwitch
              id="consent-store-images"
              checked={consent.storeImagesAfterScreening}
              onChange={(val) =>
                updateConsent({ ...consent, storeImagesAfterScreening: val })
              }
              label="Save eye images after screening (disabled in preview)"
              description="Off by default. Eye photographs are cleared automatically when you leave or reset."
            />
            <ToggleSwitch
              id="consent-education"
              checked={consent.personalizedEducation}
              onChange={(val) =>
                updateConsent({ ...consent, personalizedEducation: val })
              }
              label="Personalised eye-care education"
              description="Uses your occupation, screen hours, and lens habits to highlight relevant guides."
            />
          </div>

          <div className="mt-4 rounded-xl bg-[#F7F8F7] border border-[#DDE5E4] p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#0D636A] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs text-[#4A5E64] leading-relaxed">
              <strong className="text-[#10242A]">Medical Boundary Notice:</strong> EyeCare AI is a
              non-diagnostic screening and care-navigation tool. Screening summaries do not establish
              or rule out eye conditions and never replace an optometrist or ophthalmologist exam.
            </div>
          </div>
        </section>

        {/* Previous Screening History */}
        <section className="bg-white border border-[#DDE5E4] rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#EFF3F2]">
            <h2 className="text-lg font-semibold text-[#10242A]">
              Screening History ({history.length})
            </h2>
            <Link
              to="/screening"
              className="text-sm font-medium text-[#0D636A] hover:text-[#094C52]"
            >
              New check
            </Link>
          </div>

          <div className="divide-y divide-[#EFF3F2]">
            {history.map((report) => {
              const dateLabel = new Date(report.createdAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
              return (
                <Link
                  key={report.id}
                  to={`/screening/results/${report.id}`}
                  className="py-3.5 flex items-center justify-between gap-4 hover:bg-[#FAFBFB] -mx-2 px-2 rounded-xl transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[#4A5E64] tabular-nums">
                      {dateLabel}
                      {report.isDemoData && ' · Demo record'}
                    </p>
                    <p className="text-sm font-semibold text-[#10242A] mt-0.5 truncate">
                      {report.urgencyTitle}
                    </p>
                    <p className="text-xs text-[#4A5E64] truncate">
                      {report.symptomsReported.join(', ')}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#697C82] shrink-0" aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        </section>

        {/* Help & Support + Sign Out */}
        <section className="bg-white border border-[#DDE5E4] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <HelpCircle className="w-5 h-5 text-[#0D636A] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-semibold text-[#10242A]">Help & Support</h2>
              <p className="text-sm text-[#4A5E64] mt-1 leading-relaxed">
                If you are experiencing severe eye pain, a chemical splash, direct trauma, or
                sudden loss of vision, stop using this app and seek immediate emergency medical care.
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                <Link
                  to="/clinics"
                  className="text-sm font-semibold text-[#0D636A] hover:text-[#094C52]"
                >
                  Locate Emergency Eye Care
                </Link>
                <span aria-hidden="true" className="text-[#CAD6D4]">·</span>
                <Link
                  to="/ipd"
                  className="text-sm font-semibold text-[#0D636A] hover:text-[#094C52]"
                >
                  Open Experimental IPD Lab
                </Link>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#EFF3F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#10242A]">Sign out</p>
              <p className="text-xs text-[#4A5E64]">
                Ends your session and clears your data from this browser.
              </p>
            </div>
            <Button
              variant="outline"
              iconLeft={<LogOut className="w-4 h-4" />}
              onClick={() => setConfirmSignOut(true)}
              className="w-full sm:w-auto"
            >
              Sign Out
            </Button>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={confirmSignOut}
        title="Sign out?"
        description="Your saved profile and reports stay in your account. Unfinished drafts are cleared."
        confirmLabel="Sign Out"
        variant="danger"
        onConfirm={handleSignOut}
        onCancel={() => setConfirmSignOut(false)}
      />
    </AppShell>
  );
}
