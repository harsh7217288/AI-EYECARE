import React from 'react';
import {
  ArrowRight,
  Camera,
  ClipboardCheck,
  Eye,
  Lock,
  MapPin,
  Ruler,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { ResilientImage } from '../components/ui/ResilientImage';
import { ASSET_IMAGES } from '../data/mockData';

export default function LandingPage() {
  const scrollToFeatures = () => {
    const el = document.getElementById('features');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const steps = [
    {
      num: '01.',
      title: 'Describe your symptoms',
      body: 'Answer one focused question at a time about discomfort, duration, and eye history.',
    },
    {
      num: '02.',
      title: 'Add optional eye photos',
      body: 'Follow natural-light framing prompts to capture clear photos with your phone camera.',
    },
    {
      num: '03.',
      title: 'Review urgency guidance',
      body: 'Receive a structured non-diagnostic summary showing whether care should be routine or urgent.',
    },
    {
      num: '04.',
      title: 'Connect with local care',
      body: 'Locate nearby optometrists, eye hospitals, and 24/7 emergency clinics for in-person exams.',
    },
  ];

  return (
    <AppShell>
      {/* Hero Section */}
      <section className="bg-white border-b border-[#DDE5E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 sm:py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <div className="flex items-center gap-2 text-xs sm:text-[13px] font-medium text-[#0D636A]">
                <span>EyeCare AI</span>
                <span aria-hidden="true" className="text-[#9BB8B9]">·</span>
                <span>Symptom Triage & Care Navigation</span>
              </div>

              <h1 className="text-[28px] sm:text-4xl lg:text-[44px] font-semibold tracking-tight text-[#10242A] leading-[1.15] text-balance">
                Understand Your Eye Health. Take the Right Next Step.
              </h1>

              <p className="text-[15px] sm:text-base text-[#4A5E64] leading-relaxed max-w-xl">
                Walk through a calm, guided eye symptom check, review clear photo capture tips,
                and learn how quickly to seek an in-person optometrist or ophthalmologist visit.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <Link
                  to="/screening"
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-[#0D636A] text-white text-[15px] font-medium hover:bg-[#094C52] transition-colors whitespace-nowrap"
                >
                  <span>Start Eye Screening</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={scrollToFeatures}
                  className="inline-flex items-center justify-center min-h-[48px] px-6 py-3 rounded-xl bg-[#E4F3F3] text-[#094C52] text-[15px] font-medium hover:bg-[#CBE7E8] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Explore Features
                </button>
              </div>

              <p className="text-xs text-[#697C82] leading-relaxed">
                Non-diagnostic screening tool · Built to help you prepare for professional care,
                never to replace a licensed eye doctor.
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-[#DDE5E4] bg-[#EFF3F2] aspect-[16/10] lg:aspect-auto lg:h-full min-h-[220px] sm:min-h-[300px]">
                <ResilientImage
                  src={ASSET_IMAGES.heroConsultation}
                  alt="Optometrist discussing eye health diagnostics with a patient in a bright modern clinic"
                  className="w-full h-full object-cover"
                  fallbackLabel="EyeCare AI Clinical Guidance"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="max-w-2xl mb-7">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#10242A]">
            How EyeCare AI works
          </h2>
          <p className="text-[15px] text-[#4A5E64] mt-2">
            Designed around mobile clarity so you can complete a check in under three minutes, even
            when your eyes feel tired or uncomfortable.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {steps.map((step) => (
            <div
              key={step.num}
              className="bg-white border border-[#DDE5E4] rounded-2xl p-5 flex flex-col justify-between"
            >
              <div>
                <span className="font-mono text-sm font-medium text-[#0D636A] tabular-nums">
                  {step.num}
                </span>
                <h3 className="text-[17px] font-semibold text-[#10242A] mt-2 leading-snug">
                  {step.title}
                </h3>
                <p className="text-sm text-[#4A5E64] mt-2 leading-relaxed">{step.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Core Features (Asymmetric Grid) */}
      <section id="features" className="bg-white border-y border-[#DDE5E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#10242A]">
                Built for calm, safe care navigation
              </h2>
              <p className="text-[15px] text-[#4A5E64] mt-2">
                Every workflow pairs plain-language patient education with immediate safety checks.
              </p>
            </div>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D636A] hover:text-[#094C52] whitespace-nowrap"
            >
              <span>Open Patient Dashboard</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Link
              to="/screening"
              className="lg:col-span-2 bg-[#F7F8F7] border border-[#DDE5E4] rounded-2xl p-5 sm:p-6 hover:border-[#0D636A] transition-colors flex flex-col justify-between group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#E4F3F3] text-[#0D636A] flex items-center justify-center shrink-0">
                  <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <ArrowRight
                  className="w-5 h-5 text-[#697C82] group-hover:text-[#0D636A] transition-colors"
                  aria-hidden="true"
                />
              </div>
              <div className="mt-5">
                <h3 className="text-lg font-semibold text-[#10242A]">
                  Guided Multi-Step Symptom Triage
                </h3>
                <p className="text-sm text-[#4A5E64] mt-1.5 leading-relaxed max-w-2xl">
                  Large, accessible tap targets ask one clear question at a time—covering symptoms,
                  affected eye, duration, and high-risk flags like trauma, chemical splashes, or
                  sudden vision changes with instant safety warnings.
                </p>
              </div>
            </Link>

            <Link
              to="/screening/upload"
              className="bg-[#F7F8F7] border border-[#DDE5E4] rounded-2xl p-5 sm:p-6 hover:border-[#0D636A] transition-colors flex flex-col justify-between group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#E4F3F3] text-[#0D636A] flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5" aria-hidden="true" />
                </div>
                <ArrowRight
                  className="w-5 h-5 text-[#697C82] group-hover:text-[#0D636A] transition-colors"
                  aria-hidden="true"
                />
              </div>
              <div className="mt-5">
                <h3 className="text-lg font-semibold text-[#10242A]">
                  Guided Eye Photo Capture
                </h3>
                <p className="text-sm text-[#4A5E64] mt-1.5 leading-relaxed">
                  Supports camera capture or gallery upload with natural-lighting tips, preview
                  review, and strict privacy defaults.
                </p>
              </div>
            </Link>

            <Link
              to="/dashboard"
              className="bg-[#F7F8F7] border border-[#DDE5E4] rounded-2xl p-5 sm:p-6 hover:border-[#0D636A] transition-colors flex flex-col justify-between group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#E4F3F3] text-[#0D636A] flex items-center justify-center shrink-0">
                  <Eye className="w-5 h-5" aria-hidden="true" />
                </div>
                <ArrowRight
                  className="w-5 h-5 text-[#697C82] group-hover:text-[#0D636A] transition-colors"
                  aria-hidden="true"
                />
              </div>
              <div className="mt-5">
                <h3 className="text-lg font-semibold text-[#10242A]">
                  Occupation & Environment Education
                </h3>
                <p className="text-sm text-[#4A5E64] mt-1.5 leading-relaxed">
                  Practical guidance tailored to daily screen hours, outdoor UV/dust exposure, and
                  contact lens habits.
                </p>
              </div>
            </Link>

            <Link
              to="/clinics"
              className="bg-[#F7F8F7] border border-[#DDE5E4] rounded-2xl p-5 sm:p-6 hover:border-[#0D636A] transition-colors flex flex-col justify-between group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#E4F3F3] text-[#0D636A] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                </div>
                <ArrowRight
                  className="w-5 h-5 text-[#697C82] group-hover:text-[#0D636A] transition-colors"
                  aria-hidden="true"
                />
              </div>
              <div className="mt-5">
                <h3 className="text-lg font-semibold text-[#10242A]">
                  Clinic & Emergency Discovery
                </h3>
                <p className="text-sm text-[#4A5E64] mt-1.5 leading-relaxed">
                  Search nearby optometry studios, ophthalmology centers, and walk-in trauma care by
                  city or pincode.
                </p>
              </div>
            </Link>

            <Link
              to="/ipd"
              className="bg-[#F7F8F7] border border-[#DDE5E4] rounded-2xl p-5 sm:p-6 hover:border-[#0D636A] transition-colors flex flex-col justify-between group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#E4F3F3] text-[#0D636A] flex items-center justify-center shrink-0">
                  <Ruler className="w-5 h-5" aria-hidden="true" />
                </div>
                <ArrowRight
                  className="w-5 h-5 text-[#697C82] group-hover:text-[#0D636A] transition-colors"
                  aria-hidden="true"
                />
              </div>
              <div className="mt-5">
                <h3 className="text-lg font-semibold text-[#10242A]">
                  Experimental IPD Lab
                </h3>
                <p className="text-sm text-[#4A5E64] mt-1.5 leading-relaxed">
                  Preview our camera-guided Interpupillary Distance calibration workflow with
                  transparent demonstration disclaimers.
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Benefits of Early Assessment + Clinic Discovery */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-white border border-[#DDE5E4] rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0D636A]">
                <Stethoscope className="w-4 h-4" aria-hidden="true" />
                <span>Clinical Rationale</span>
              </div>
              <h2 className="text-2xl font-semibold text-[#10242A] mt-2">
                Why timely professional eye exams matter
              </h2>
              <p className="text-[15px] text-[#4A5E64] mt-3 leading-relaxed">
                Many eye surface irritations look similar from the outside, yet corneal infections,
                elevated eye pressure, or retinal warning signs require specialized magnification
                and instruments that no phone camera can replicate.
              </p>
              <ul className="mt-5 space-y-3 text-sm text-[#10242A]">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#0D636A] mt-0.5">01</span>
                  <span>Distinguish benign digital dryness from contact-lens keratitis early.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#0D636A] mt-0.5">02</span>
                  <span>Avoid masking serious inflammation with unprescribed steroid or whitening drops.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#0D636A] mt-0.5">03</span>
                  <span>Arrive at your clinic appointment with organized symptom timelines and context.</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0D636A] text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#CBE7E8]">
                <MapPin className="w-4 h-4" aria-hidden="true" />
                <span>Clinic Discovery</span>
              </div>
              <h2 className="text-2xl font-semibold text-white mt-2">
                Find eye care near your area
              </h2>
              <p className="text-[15px] text-[#E4F3F3] mt-3 leading-relaxed">
                Search by city or pincode to explore optometry clinics, comprehensive ophthalmology
                centers, and walk-in emergency units.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-white/15 flex flex-col sm:flex-row gap-3">
              <Link
                to="/clinics"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-white text-[#094C52] text-sm font-semibold hover:bg-[#E4F3F3] transition-colors whitespace-nowrap"
              >
                <span>Find Nearby Clinics</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/screening"
                className="inline-flex items-center justify-center min-h-[46px] px-5 py-2.5 rounded-xl border border-white/30 text-white text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                Start Screening
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Privacy & Safety Information */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-10 sm:pb-14">
        <div className="bg-white border border-[#DDE5E4] rounded-2xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#E4F3F3] text-[#0D636A] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#10242A]">
                Privacy-first image handling
              </h3>
              <p className="text-sm text-[#4A5E64] mt-1 leading-relaxed">
                Eye photographs stay in transient session memory by default and are not permanently
                archived unless you explicitly opt in later.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#E4F3F3] text-[#0D636A] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#10242A]">
                Clear clinical boundaries
              </h3>
              <p className="text-sm text-[#4A5E64] mt-1 leading-relaxed">
                EyeCare AI never diagnoses eye diseases, prescribes medications, or rules out
                medical conditions. Always follow up with a qualified clinician.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[#DDE5E4] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#10242A]">EyeCare AI</p>
            <p className="text-xs text-[#697C82] mt-1">
              Patient screening & care-navigation platform · Demonstration preview
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-sm text-[#4A5E64]">
            <Link to="/dashboard" className="hover:text-[#0D636A]">
              Dashboard
            </Link>
            <Link to="/screening" className="hover:text-[#0D636A]">
              Screening
            </Link>
            <Link to="/clinics" className="hover:text-[#0D636A]">
              Clinics
            </Link>
            <Link to="/ipd" className="hover:text-[#0D636A]">
              IPD Lab
            </Link>
            <Link to="/profile" className="hover:text-[#0D636A]">
              Privacy & Profile
            </Link>
          </div>
        </div>
      </footer>
    </AppShell>
  );
}
