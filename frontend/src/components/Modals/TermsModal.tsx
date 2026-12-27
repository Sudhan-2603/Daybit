import React from 'react';
import { X, FileText, CheckCircle2 } from 'lucide-react';
import { useEscapeKey } from '../../hooks/useEscapeKey';

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept?: () => void;
}

const SECTIONS: Array<{ title: string; body: string[] }> = [
  {
    title: '1. Introduction',
    body: [
      'Welcome to Daybit, a digital productivity platform designed to help users organize tasks, manage schedules, track progress and improve their daily productivity.',
      'Daybit is operated by Sudhan. Throughout these Terms and Conditions, the terms "Daybit," "we," "us," and "our" refer to the operator of the platform.',
      'By accessing or using Daybit, you agree to these Terms and Conditions. If you do not agree, please discontinue your use of the platform.',
    ],
  },
  {
    title: '2. Services Provided',
    body: [
      'Daybit provides productivity tools that may include daily task management, personal daily planner, task reminders and notifications, calendar and scheduling, progress tracking and analytics, habit tracking, goal management, notes and personal journals, focus timers and stopwatch, email and Gmail integration, file attachments, AI-powered productivity assistance, offline workspace, and cloud synchronization where available.',
      'Certain features may be introduced, modified or discontinued over time. Availability may depend on your device, account, location or subscription plan.',
    ],
  },
  {
    title: '3. Eligibility',
    body: [
      'You must have the legal capacity to agree to these Terms. If you are below the applicable legal age, you may use Daybit only where permitted by law and with any required permission from your parent or legal guardian.',
    ],
  },
  {
    title: '4. User Accounts',
    body: [
      'When creating a Daybit account, you agree to provide accurate account information, maintain the confidentiality of your login credentials, take reasonable steps to protect your account, notify us of suspected unauthorized access, and avoid impersonating another person or organization.',
      'You are responsible for activities you authorize through your account.',
    ],
  },
  {
    title: '5. Acceptable Use',
    body: [
      'Users must use Daybit for lawful purposes. You must not attempt to access another user\'s account without permission, upload malicious software or harmful files, disrupt the website, servers or connected services, exploit security vulnerabilities or bypass access restrictions, upload unlawful content, use the platform for fraudulent or abusive activities, or misuse automated systems to overload the service.',
    ],
  },
  {
    title: '6. User Data and Content Ownership',
    body: [
      'You retain ownership of the original content you create or upload to Daybit, including tasks and descriptions, notes and journal entries, habits and goals, uploaded documents, and schedules and productivity records.',
      'You grant Daybit a limited permission to process, store, display and synchronize your content as necessary to provide the requested services.',
    ],
  },
  {
    title: '7. Privacy and Data Protection',
    body: [
      'Daybit processes personal information to provide and maintain its services. Our separate Privacy Policy explains what information is collected, how it is processed and protected, data retention and deletion practices, and user privacy rights.',
      'Where consent is required by applicable law, Daybit will request it separately.',
    ],
  },
  {
    title: '8. Google Authentication and Gmail Integration',
    body: [
      'Daybit may allow users to sign in using Google or connect their Gmail accounts. Google-related features are subject to the permissions granted by the user and applicable Google policies.',
      'Users may revoke connected-account permissions through their Google Account settings. Daybit is an independent service and is not affiliated with or endorsed by Google unless expressly stated.',
    ],
  },
  {
    title: '9. Offline Workspace',
    body: [
      'Daybit may provide an offline workspace that stores information locally on your device or browser. Locally stored information may be lost if you clear browser data, reset or reinstall your browser, change devices, delete local storage, or experience device failure.',
      'Users are encouraged to maintain backups of important information using available export or backup features.',
    ],
  },
  {
    title: '10. Reminders and Notifications',
    body: [
      'Daybit provides reminders, deadline alerts, timers and notifications to assist users with productivity. Delivery may be affected by browser permissions, device settings, internet connectivity, OS restrictions or technical interruptions.',
      'Daybit does not guarantee that every reminder will arrive at the intended time. Do not rely exclusively on Daybit for emergencies or critical time-sensitive obligations.',
    ],
  },
  {
    title: '11. Artificial Intelligence Features',
    body: [
      'Where AI-powered features are available, they may provide automated suggestions, task breakdowns, scheduling recommendations and productivity summaries. AI-generated results may contain errors or incomplete information.',
      'Users should review AI-generated content before acting upon it. AI features do not replace professional advice or independent decision-making.',
    ],
  },
  {
    title: '12. Third-Party Services',
    body: [
      'Daybit may integrate with external services such as Google Authentication, Gmail, Google Calendar, cloud storage providers, AI service providers, and hosting and analytics services. Third-party services are governed by their own terms and privacy policies.',
    ],
  },
  {
    title: '13. Intellectual Property',
    body: [
      'Daybit\'s branding, logos, original designs, software, website interface and original content are protected by applicable intellectual property laws. This section does not affect users\' ownership of their personal content.',
    ],
  },
  {
    title: '14. Free and Premium Services',
    body: [
      'Daybit may offer free features and optional premium services. If paid subscriptions are introduced, users will be informed of pricing, billing frequency, available features, renewal conditions, cancellation procedures, and applicable refund policies before any charge.',
    ],
  },
  {
    title: '15. Service Availability and Maintenance',
    body: [
      'Temporary interruptions may occur due to scheduled maintenance, software updates, server issues, internet connectivity, third-party service interruptions, or security-related maintenance.',
    ],
  },
  {
    title: '16. Data Backup and Recovery',
    body: [
      'Users are encouraged to maintain independent backups of important tasks, notes, attachments and other records. Uninterrupted availability and complete recovery of all information cannot be guaranteed.',
    ],
  },
  {
    title: '17. Disclaimer of Warranties',
    body: [
      'To the extent permitted by applicable law, Daybit is provided on an "as is" and "as available" basis without guarantees that the service will always be uninterrupted, error-free, or that every notification or AI suggestion will be accurate.',
    ],
  },
  {
    title: '18. Limitation of Liability',
    body: [
      'To the extent permitted by applicable law, Daybit will not be liable for indirect or consequential losses resulting from missed deadlines, device failures, inaccurate automated suggestions or third-party service interruptions.',
    ],
  },
  {
    title: '19. Account Suspension and Termination',
    body: [
      'Daybit may restrict or suspend accounts where reasonably necessary due to violations of these Terms, fraudulent or unlawful activity, security threats, unauthorized use, or legal obligations. Users may discontinue using Daybit at any time.',
    ],
  },
  {
    title: '20. Account Deletion',
    body: [
      'Users may request deletion of their accounts and associated personal information through available account settings or by contacting Daybit support. Certain information may be retained where required by law.',
    ],
  },
  {
    title: '21. Security',
    body: [
      'Users must not attempt to bypass, disable or interfere with Daybit\'s security controls. Suspected vulnerabilities or security incidents should be reported responsibly to our contact email.',
    ],
  },
  {
    title: '22. Changes to These Terms',
    body: [
      'Daybit may update these Terms and Conditions to reflect changes in services, legal requirements or operating practices. The latest version will be available on the website together with its effective date.',
    ],
  },
  {
    title: '23. Governing Law and Dispute Resolution',
    body: [
      'These Terms shall be governed by applicable laws, subject to any mandatory legal protections available to users. Users are encouraged to contact Daybit support before pursuing formal dispute resolution.',
    ],
  },
  {
    title: '24. Severability',
    body: [
      'If any provision of these Terms is determined to be invalid or unenforceable, the remaining provisions will continue to apply to the extent permitted by law.',
    ],
  },
  {
    title: '25. Contact Information',
    body: [
      'Platform: Daybit · Website: https://daybit.sudhan.website/ · Operated by: Sudhan · Email: Sudhartsan@sudhan.website',
      '© 2026 Daybit. All rights reserved. Daybit — Plan better. Focus deeper. Achieve more.',
    ],
  },
];

export const TermsModal: React.FC<TermsModalProps> = ({ isOpen, onClose, onAccept }) => {
  useEscapeKey(isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-linear-enter"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-black dark:text-white" />
            <div>
              <h2 className="text-base font-bold text-black dark:text-white">Terms and Conditions</h2>
              <p className="text-[11px] text-zinc-500">Daybit — Personal Productivity Workspace</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close terms"
            className="p-1.5 rounded-full text-zinc-400 hover:text-black dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-[11px] text-zinc-600 dark:text-zinc-400">
            <p><strong>Website:</strong> https://daybit.sudhan.website/</p>
            <p><strong>Operated by:</strong> Sudhan · <strong>Contact:</strong> Sudhartsan@sudhan.website</p>
          </div>

          {SECTIONS.map((section) => (
            <section key={section.title} className="space-y-1.5">
              <h3 className="text-sm font-bold text-black dark:text-white">{section.title}</h3>
              {section.body.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </section>
          ))}
        </div>

        <div className="flex items-center justify-end gap-2 px-6 py-3.5 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
          >
            Close
          </button>
          {onAccept && (
            <button
              type="button"
              onClick={() => {
                onAccept();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-semibold hover:opacity-90"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>I Agree & Close</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
