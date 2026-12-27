import React from 'react';
import { Coffee } from 'lucide-react';

interface BuyMeCoffeeButtonProps {
  className?: string;
  paymentButtonId?: string;
}

/**
 * Clean "Buy Me a Coffee" capsule button (icon-only on mobile).
 * Clicking opens the Razorpay checkout page directly in a centered popup window.
 */
export const BuyMeCoffeeButton: React.FC<BuyMeCoffeeButtonProps> = ({
  className = '',
  paymentButtonId = 'pl_UGwy6CqnkvLXR7',
}) => {
  const handleOpenPayment = () => {
    const url = `https://pages.razorpay.com/${paymentButtonId}/view`;
    const width = 480;
    const height = 700;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;
    const popup = window.open(
      url,
      'daybit_razorpay_checkout',
      `width=${width},height=${height},left=${left},top=${top},scrollbars=yes,resizable=yes`
    );
    if (!popup) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <button
      type="button"
      onClick={handleOpenPayment}
      aria-label="Buy Me a Coffee"
      title="Buy Me a Coffee"
      className={`inline-flex items-center justify-center gap-1.5 p-1.5 sm:px-3 sm:py-1.5 rounded-full bg-amber-400 hover:bg-amber-300 active:scale-95 text-zinc-950 text-[11px] sm:text-xs font-bold shadow-xs transition-all duration-150 shrink-0 ${className}`}
    >
      <Coffee className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />
      <span className="hidden lg:inline">Buy Me a Coffee</span>
      <span className="hidden sm:inline lg:hidden">Coffee</span>
    </button>
  );
};
