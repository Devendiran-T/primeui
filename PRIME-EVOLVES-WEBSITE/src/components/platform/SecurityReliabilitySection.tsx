import React from 'react';
import { FileText, KeyRound, Lock, Shield, UserCog } from 'lucide-react';

const SECURITY_PRINCIPLES = [
  {
    title: 'Secure Account Access',
    badge: 'Planned Capability',
    desc: 'Designed around structured authentication flows and protected user sign-in.',
    Icon: KeyRound,
  },
  {
    title: 'Data Protection',
    badge: 'Platform Design Principle',
    desc: 'Strict separation between market data feeds and user preferences without exposing credentials.',
    Icon: Shield,
  },
  {
    title: 'Session Management',
    badge: 'Planned Capability',
    desc: 'Controlled session lifetimes and clear visibility into active workspace connectivity.',
    Icon: Lock,
  },
  {
    title: 'Transparent Account Information',
    badge: 'Platform Design Principle',
    desc: 'Clear presentation of market status, provider health, and account state without hidden assumptions.',
    Icon: UserCog,
  },
  {
    title: 'Clear Transaction Records',
    badge: 'Planned Capability',
    desc: 'Structured auditability for future account activity and historical reporting.',
    Icon: FileText,
  },
];

export const SecurityReliabilitySection: React.FC = () => {
  return (
    <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          TRUST ARCHITECTURE
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          SECURITY. TRANSPARENCY. CONTROL.
        </h2>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {SECURITY_PRINCIPLES.map(({ title, badge, desc, Icon }) => (
          <article key={title} className="feature-card-surface rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2">
              <Icon className="h-5 w-5 text-[#D79EFF]" />
              <span className="rounded-full border border-[#9B46FF]/40 bg-[#8B20FF]/15 px-2 py-0.5 text-[9px] font-semibold text-[#D79EFF] uppercase">
                {badge}
              </span>
            </div>
            <h3 className="font-display mt-4 text-xs font-bold text-white uppercase">
              {title}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8]">{desc}</p>
          </article>
        ))}
      </div>
    </section>
  );
};
