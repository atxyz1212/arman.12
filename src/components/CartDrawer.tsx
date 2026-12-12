import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { MenuItem } from '../data/defaultRestaurantData';
import { DishImage } from './DishImage';

export interface CartEntry {
  key: string;
  item: MenuItem;
  portion: 'Full' | 'Half';
  unitPrice: number;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartEntry[];
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  storeName: string;
  whatsappNumber: string;
  address: string;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  cart,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  storeName,
  whatsappNumber,
  address,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [orderType, setOrderType] = useState<'Takeaway' | 'Dine-in' | 'Delivery'>('Takeaway');
  const [notes, setNotes] = useState('');

  const subtotal = cart.reduce((sum, entry) => sum + entry.unitPrice * entry.quantity, 0);
  const totalCount = cart.reduce((sum, entry) => sum + entry.quantity, 0);

  const buildWhatsAppLink = () => {
    const lines = [
      `*New Order — ${storeName}*`,
      `Order Type: ${orderType}`,
      customerName.trim() ? `Customer: ${customerName.trim()}` : null,
      '',
      '*Items:*',
      ...cart.map(
        (c, idx) =>
          `${idx + 1}. ${c.item.name} (${c.portion}) x${c.quantity} = ₹${c.unitPrice * c.quantity}`
      ),
      '',
      `*Total: ₹${subtotal}*`,
      notes.trim() ? `Note: ${notes.trim()}` : null,
      `Location: ${address}`,
    ]
      .filter(Boolean)
      .join('\n');

    const cleanNum = whatsappNumber.replace(/\D/g, '');
    return `https://wa.me/${cleanNum}?text=${encodeURIComponent(lines)}`;
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="w-full max-w-md bg-[#fdf8f1] h-full flex flex-col shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Your Order Bag"
            onClick={(e) => e.stopPropagation()}
          >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#eadfd2] bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#C8102E]" />
            <h2 className="font-display text-lg font-bold text-[#1F1A15]">
              Your Order ({totalCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-[#fdf8f1] text-[#7A7067] transition-colors cursor-pointer"
            aria-label="Close order bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.length === 0 ? (
            <div className="text-center py-14 px-4">
              <div className="w-14 h-14 rounded-2xl bg-white border border-[#eadfd2] flex items-center justify-center mx-auto mb-3 text-[#7A7067]">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="font-display font-semibold text-[#1F1A15] text-base">
                Your order bag is empty
              </p>
              <p className="text-sm text-[#7A7067] mt-1">
                Add mutton, jhinga, machhi, chicken, or biryani items from the menu to send your order on WhatsApp.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {cart.map((entry) => (
                  <div
                    key={entry.key}
                    className="flex gap-3 p-3 rounded-2xl border border-[#eadfd2] bg-white"
                  >
                    <DishImage
                      src={entry.item.image}
                      alt={entry.item.name}
                      className="w-16 h-16 rounded-xl object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold text-sm text-[#1F1A15] leading-snug">
                            {entry.item.name}
                          </h3>
                          <p className="text-xs text-[#7A7067] mt-0.5">
                            {entry.portion} · ₹{entry.unitPrice} each
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(entry.key)}
                          className="p-1 text-[#7A7067] hover:text-[#C8102E] transition-colors cursor-pointer"
                          aria-label={`Remove ${entry.item.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between mt-2.5">
                        <div className="inline-flex items-center border border-[#eadfd2] rounded-full bg-[#fdf8f1] overflow-hidden">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(entry.key, -1)}
                            className="px-2.5 py-1 text-[#1F1A15] hover:bg-[#fbe7db] cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-bold tabular-nums">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(entry.key, 1)}
                            className="px-2.5 py-1 text-[#1F1A15] hover:bg-[#fbe7db] cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="font-bold text-sm text-[#1F1A15] tabular-nums">
                          ₹{entry.unitPrice * entry.quantity}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#eadfd2] space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4b433b] mb-1.5">
                    Order Type
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Takeaway', 'Dine-in', 'Delivery'] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setOrderType(type)}
                        className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                          orderType === type
                            ? 'bg-[#1F1A15] text-white border-[#1F1A15]'
                            : 'bg-white text-[#4b433b] border-[#eadfd2] hover:border-[#1F1A15]'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="order-customer-name" className="block text-xs font-semibold text-[#4b433b] mb-1">
                    Your Name (Optional)
                  </label>
                  <input
                    id="order-customer-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Imran Bhai"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-[#eadfd2] bg-white focus:outline-none focus:border-[#1F1A15]"
                  />
                </div>

                <div>
                  <label htmlFor="order-notes" className="block text-xs font-semibold text-[#4b433b] mb-1">
                    Cooking / Delivery Note (Optional)
                  </label>
                  <textarea
                    id="order-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Extra spicy, less oil, or Sihor delivery landmark..."
                    className="w-full px-3 py-2 text-sm rounded-xl border border-[#eadfd2] bg-white focus:outline-none focus:border-[#1F1A15] resize-none"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-5 border-t border-[#eadfd2] bg-white space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#7A7067] font-medium">Estimated Subtotal</span>
              <span className="font-display text-xl font-bold text-[#1F1A15] tabular-nums">
                ₹{subtotal}
              </span>
            </div>

            <a
              href={buildWhatsAppLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1fb055] text-white font-bold py-3.5 px-4 rounded-[14px] transition-colors shadow-sm"
            >
              <MessageCircle className="w-5 h-5" />
              <span>Send Order on WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={onClearCart}
              className="w-full text-xs font-medium text-[#7A7067] hover:text-[#1F1A15] py-1 transition-colors cursor-pointer"
            >
              Clear order bag
            </button>
          </div>
        )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
