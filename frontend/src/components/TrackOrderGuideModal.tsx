import React from 'react';
import './TrackOrderGuideModal.css';

const TRACK_STEPS = [
  {
    phase: 'Step 01',
    title: 'Order Confirmed',
    detail: 'Payment is verified and your order appears in My Orders with the first tracking date.',
  },
  {
    phase: 'Step 02',
    title: 'Packed',
    detail: 'Warehouse staff checks stock, prepares the parcel, and updates the packed date.',
  },
  {
    phase: 'Step 03',
    title: 'Shipped',
    detail: 'Your parcel leaves the warehouse and the shipped date is saved to your order track.',
  },
  {
    phase: 'Step 04',
    title: 'Delivered',
    detail: 'The order arrives and the delivered date appears in your order tracking timeline.',
  },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function TrackOrderGuideModal({ open, onClose }: Props) {
  if (!open) return null;

  return (
    <div className="trackguide__overlay" onClick={onClose}>
      <div
        className="trackguide__modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="trackguide-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="trackguide__header">
          <div>
            <p className="trackguide__kicker">Support</p>
            <h3 id="trackguide-title" className="trackguide__title">Track Order</h3>
            <p className="trackguide__intro">
              The same 4-step order timeline from My Orders is shown here as a quick guide.
            </p>
          </div>
          <button type="button" className="trackguide__close" aria-label="Close track order guide" onClick={onClose}>
            x
          </button>
        </div>

        <div className="trackguide__roadmap">
          {TRACK_STEPS.map((step, index) => (
            <div key={step.title} className="trackguide__step">
              <div className="trackguide__rail">
                <span className="trackguide__dot">{index + 1}</span>
                {index < TRACK_STEPS.length - 1 && <span className="trackguide__line" />}
              </div>
              <article className="trackguide__card">
                <p className="trackguide__phase">{step.phase}</p>
                <h4 className="trackguide__card-title">{step.title}</h4>
                <p className="trackguide__detail">{step.detail}</p>
              </article>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
