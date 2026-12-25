import React from 'react';
import OceanTicketVoucher from './OceanTicketVoucher';
import PastelBoardVoucher from './PastelBoardVoucher';
import RoyalSiamVoucher from './RoyalSiamVoucher';
import TripPlannerVoucher from './TripPlannerVoucher';
import { VOUCHER_DESIGN_DEFAULTS } from './voucherData';

/** The voucher designs besides the Confirmation Itinerary. Settings, preview, print and download all read this list. */
export const VOUCHER_DESIGNS = [
  { type: 'ocean-ticket', name: 'Ocean Ticket Voucher', label: 'Ticket', about: 'Tear-off coupons in sea green', color: '#0b5563', tint: '#e7f5f6', component: OceanTicketVoucher },
  { type: 'pastel-board', name: 'Pastel Board Voucher', label: 'Board', about: 'Rounded tiles in soft colours', color: '#2b2650', tint: '#ece8fd', component: PastelBoardVoucher },
  { type: 'royal-siam', name: 'Royal Siam Voucher', label: 'Formal', about: 'Wine and gold with arched photos', color: '#6b1d30', tint: '#fbf5e8', component: RoyalSiamVoucher },
  { type: 'trip-planner', name: 'Trip Planner Voucher', label: 'Planner', about: 'Calendar with a daily timetable', color: '#3a3d9c', tint: '#eef0fc', component: TripPlannerVoucher },
];
export const voucherDesign = (type) => VOUCHER_DESIGNS.find((design) => design.type === type);
export { VOUCHER_DESIGN_DEFAULTS };

export function DesignVoucher({ type, ...props }) {
  const Design = voucherDesign(type)?.component || OceanTicketVoucher;
  return <Design {...props} />;
}

/** On-screen sheet. The designs are drawn at 595 units wide, the same width the PDF uses, and enlarged to A4. */
export function DesignVoucherPreview(props) {
  return <div style={{ width: 595, zoom: 793.7 / 595, background: '#fff' }}><DesignVoucher {...props} /></div>;
}
