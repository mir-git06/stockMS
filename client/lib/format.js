// Prices are stored in paise (integer). Show them as rupees.
export function formatMoney(paise) {
    return (paise / 100).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
  }