import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  HelpCircle,
  ShieldAlert,
} from 'lucide-react';
import { TriageUrgency } from '../../types/eyecare';

interface UrgencyAlertProps {
  urgency: TriageUrgency;
  title: string;
  children?: React.ReactNode;
}

export function UrgencyAlert({ urgency, title, children }: UrgencyAlertProps) {
  const styles: Record<
    TriageUrgency,
    {
      wrapper: string;
      iconColor: string;
      labelText: string;
      Icon: React.ComponentType<{ className?: string }>;
    }
  > = {
    emergency: {
      wrapper: 'bg-[#FDECEC] border-[#E7B5B5] text-[#10242A]',
      iconColor: 'text-[#C62828]',
      labelText: 'Emergency',
      Icon: ShieldAlert,
    },
    same_day: {
      wrapper: 'bg-[#FDF4E5] border-[#E8CD9A] text-[#10242A]',
      iconColor: 'text-[#A65E0A]',
      labelText: 'Same-day professional assessment',
      Icon: Clock,
    },
    routine: {
      wrapper: 'bg-[#EAF5EF] border-[#BBDAC9] text-[#10242A]',
      iconColor: 'text-[#1D7A56]',
      labelText: 'Routine professional assessment',
      Icon: CheckCircle2,
    },
    uncertain: {
      wrapper: 'bg-[#EFF3F2] border-[#CAD6D4] text-[#10242A]',
      iconColor: 'text-[#4A5E64]',
      labelText: 'Unable to assess',
      Icon: HelpCircle,
    },
  };

  const current = styles[urgency] ?? styles.uncertain;
  const Icon = current.Icon;

  return (
    <div
      role={urgency === 'emergency' ? 'alert' : 'region'}
      aria-label={`${current.labelText}: ${title}`}
      className={`rounded-2xl border p-4 sm:p-5 ${current.wrapper}`}
    >
      <div className="flex items-start gap-3.5">
        <div className={`mt-0.5 shrink-0 ${current.iconColor}`}>
          <Icon className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-xs font-semibold tracking-wide ${current.iconColor}`}>
            {current.labelText}
          </p>
          <h2 className="text-lg sm:text-xl font-semibold text-[#10242A] mt-0.5 leading-snug">
            {title}
          </h2>
          {children && (
            <div className="mt-2 text-sm text-[#2D4047] leading-relaxed">{children}</div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ImmediateRedFlagBanner({
  reasons,
  onFindEmergencyCare,
}: {
  reasons: string[];
  onFindEmergencyCare: () => void;
}) {
  if (reasons.length === 0) return null;

  return (
    <div
      role="alert"
      className="rounded-2xl border border-[#E7B5B5] bg-[#FDECEC] p-4 space-y-2.5"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-[#C62828] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-[#9E1C1C]">
            Immediate medical warning detected
          </p>
          <ul className="mt-1.5 space-y-1 text-[13px] text-[#3B1818] list-disc pl-4">
            {reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={onFindEmergencyCare}
            className="mt-3 inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl bg-[#C62828] text-white text-xs font-semibold hover:bg-[#A81E1E] transition-colors cursor-pointer"
          >
            Find Nearest Emergency Eye Care
          </button>
        </div>
      </div>
    </div>
  );
}
