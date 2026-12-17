import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Button } from '../components/ui/Button';
import {
  FormField,
  SelectInput,
  TextArea,
  TextInput,
} from '../components/ui/FormControls';
import { useEyeCare } from '../context/EyeCareContext';
import { WORK_ENVIRONMENT_OPTIONS } from '../data/mockData';
import { PatientProfile } from '../types/eyecare';

interface FormErrors {
  fullName?: string;
  age?: string;
  occupation?: string;
  city?: string;
  pincode?: string;
}

export default function ProfileFormPage() {
  const navigate = useNavigate();
  const { profile, updateProfile } = useEyeCare();

  const [form, setForm] = useState<PatientProfile>({ ...profile });
  const [errors, setErrors] = useState<FormErrors>({});
  const [savedBanner, setSavedBanner] = useState(false);

  const validate = (): boolean => {
    const next: FormErrors = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name (at least 2 characters).';
    }
    const numericAge = Number(form.age);
    if (form.age === '' || Number.isNaN(numericAge) || numericAge < 1 || numericAge > 120) {
      next.age = 'Enter a valid age between 1 and 120.';
    }
    if (!form.city.trim()) {
      next.city = 'Enter your city for local clinic discovery.';
    }
    if (!/^[A-Za-z0-9\-\s]{4,10}$/.test(form.pincode.trim())) {
      next.pincode = 'Enter a valid 4–10 character pincode or postal code.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    updateProfile({
      ...form,
      fullName: form.fullName.trim(),
      occupation: form.occupation.trim(),
      city: form.city.trim(),
      pincode: form.pincode.trim(),
      additionalContext: form.additionalContext.trim(),
    });
    setSavedBanner(true);
    setTimeout(() => {
      navigate('/profile');
    }, 650);
  };

  return (
    <AppShell mobileTitle="Edit Profile" backTo="/profile">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-5 sm:py-8">
        <div className="mb-6">
          <p className="text-xs font-medium text-[#0D636A]">Patient Profile</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#10242A] mt-1">
            Personal & Visual Environment Details
          </h1>
          <p className="text-sm text-[#4A5E64] mt-1.5 leading-relaxed">
            We collect only the details needed to tailor eye-care education, triage context, and
            nearby clinic results.
          </p>
        </div>

        {savedBanner && (
          <div
            role="status"
            className="mb-5 rounded-2xl border border-[#BBDAC9] bg-[#EAF5EF] p-4 flex items-center gap-3 text-sm font-medium text-[#1D7A56]"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Profile saved. Returning to your account settings…</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white border border-[#DDE5E4] rounded-2xl p-5 sm:p-7 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="sm:col-span-2">
              <FormField
                id="fullName"
                label="Full name"
                required
                error={errors.fullName}
              >
                <TextInput
                  id="fullName"
                  type="text"
                  autoComplete="name"
                  value={form.fullName}
                  hasError={Boolean(errors.fullName)}
                  onChange={(e) => {
                    setForm({ ...form, fullName: e.target.value });
                    if (errors.fullName) setErrors({ ...errors, fullName: undefined });
                  }}
                  placeholder="e.g. Maya Lin"
                />
              </FormField>
            </div>

            <div>
              <FormField id="age" label="Age" required error={errors.age}>
                <TextInput
                  id="age"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={120}
                  value={form.age}
                  hasError={Boolean(errors.age)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm({ ...form, age: val === '' ? '' : Number(val) });
                    if (errors.age) setErrors({ ...errors, age: undefined });
                  }}
                  placeholder="32"
                />
              </FormField>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField
              id="occupation"
              label="Occupation (optional)"
              description="Tailors daily eye comfort guidance (e.g. Developer, Student, Driver, Designer, Outdoor)."
              error={errors.occupation}
            >
              <TextInput
                id="occupation"
                type="text"
                value={form.occupation}
                hasError={Boolean(errors.occupation)}
                onChange={(e) => {
                  setForm({ ...form, occupation: e.target.value });
                  if (errors.occupation) setErrors({ ...errors, occupation: undefined });
                }}
                placeholder="e.g. Software Developer, Student, Driver"
              />
            </FormField>

            <FormField
              id="workEnvironment"
              label="Primary work environment"
              description="Helps tailor indoor airflow, glare, and safety tips."
            >
              <SelectInput
                id="workEnvironment"
                value={form.workEnvironment || 'mixed'}
                onChange={(e) =>
                  setForm({
                    ...form,
                    workEnvironment: e.target.value as PatientProfile['workEnvironment'],
                  })
                }
              >
                {WORK_ENVIRONMENT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </SelectInput>
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <FormField
              id="city"
              label="City"
              description="Pre-fills local clinic search."
              required
              error={errors.city}
            >
              <TextInput
                id="city"
                type="text"
                autoComplete="address-level2"
                value={form.city}
                hasError={Boolean(errors.city)}
                onChange={(e) => {
                  setForm({ ...form, city: e.target.value });
                  if (errors.city) setErrors({ ...errors, city: undefined });
                }}
                placeholder="e.g. Bengaluru"
              />
            </FormField>

            <FormField
              id="pincode"
              label="Pincode / Postal code"
              description="Helps sort nearby clinics."
              required
              error={errors.pincode}
            >
              <TextInput
                id="pincode"
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                value={form.pincode}
                hasError={Boolean(errors.pincode)}
                onChange={(e) => {
                  setForm({ ...form, pincode: e.target.value });
                  if (errors.pincode) setErrors({ ...errors, pincode: undefined });
                }}
                placeholder="e.g. 560038"
              />
            </FormField>
          </div>

          <div className="pt-2 border-t border-[#EFF3F2] grid grid-cols-1 sm:grid-cols-3 gap-5">
            <FormField
              id="dailyScreenHours"
              label="Daily screen exposure"
              description="Average hours across phone & monitor."
            >
              <SelectInput
                id="dailyScreenHours"
                value={form.dailyScreenHours}
                onChange={(e) =>
                  setForm({
                    ...form,
                    dailyScreenHours: e.target.value as PatientProfile['dailyScreenHours'],
                  })
                }
              >
                <option value="under_2">Under 2 hours</option>
                <option value="2_to_4">2 to 4 hours</option>
                <option value="5_to_8">5 to 8 hours</option>
                <option value="over_8">More than 8 hours</option>
              </SelectInput>
            </FormField>

            <FormField
              id="outdoorExposure"
              label="Outdoor exposure"
              description="Time spent in sun, wind, or dust."
            >
              <SelectInput
                id="outdoorExposure"
                value={form.outdoorExposure}
                onChange={(e) =>
                  setForm({
                    ...form,
                    outdoorExposure: e.target.value as PatientProfile['outdoorExposure'],
                  })
                }
              >
                <option value="minimal">Minimal (mostly indoors)</option>
                <option value="moderate">Moderate (daily commute)</option>
                <option value="high">High (frequent outdoor work)</option>
              </SelectInput>
            </FormField>

            <FormField
              id="contactLensUsage"
              label="Contact lens usage"
              description="Important for red-eye triage."
            >
              <SelectInput
                id="contactLensUsage"
                value={form.contactLensUsage}
                onChange={(e) =>
                  setForm({
                    ...form,
                    contactLensUsage: e.target.value as PatientProfile['contactLensUsage'],
                  })
                }
              >
                <option value="none">No contact lenses</option>
                <option value="occasional">Occasional wear</option>
                <option value="daily">Daily wear</option>
              </SelectInput>
            </FormField>
          </div>

          <FormField
            id="additionalContext"
            label="Optional additional context"
            description="Relevant eye allergies, glasses usage, or workspace lighting notes."
          >
            <TextArea
              id="additionalContext"
              value={form.additionalContext}
              onChange={(e) => setForm({ ...form, additionalContext: e.target.value })}
              placeholder="e.g. Seasonal allergies in spring, wears prescription glasses for reading"
            />
          </FormField>

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => navigate('/profile')}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button type="submit" size="lg" className="w-full sm:w-auto">
              Save Profile
            </Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
