// Shared with the web admin so CRM staff see the same customer profile,
// account status and direct-booking history. Padding keeps the table off the sidebar edge.
import LiveCustomers from '../../admin/pages/LiveCustomers.jsx';

export default function CustomerMaster() {
  return <div className="px-5 py-4 sm:px-7"><LiveCustomers /></div>;
}
