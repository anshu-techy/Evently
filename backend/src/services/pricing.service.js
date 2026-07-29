const calculateDynamicPrice = (basePrice, soldCount, totalCapacity) => {
  if (totalCapacity <= 0) return basePrice;
  const soldPercent = (soldCount / totalCapacity) * 100;

  let multiplier = 1;
  if (soldPercent >= 90) multiplier = 1.35;
  else if (soldPercent >= 70) multiplier = 1.20;
  else if (soldPercent >= 40) multiplier = 1.10;

  return Math.round(basePrice * multiplier * 100) / 100;
};

const calculateGroupDiscount = (ticketCount, subtotal) => {
  let discountPercent = 0;
  if (ticketCount >= 15) discountPercent = 30;
  else if (ticketCount >= 10) discountPercent = 20;
  else if (ticketCount >= 5) discountPercent = 10;

  return Math.round(subtotal * (discountPercent / 100) * 100) / 100;
};

const calculatePromoDiscount = (promoCode, subtotal) => {
  if (!promoCode) return 0;

  if (promoCode.discountType === 'PERCENTAGE') {
    return Math.round(subtotal * (promoCode.discountValue / 100) * 100) / 100;
  }
  if (promoCode.discountType === 'FIXED') {
    return Math.min(promoCode.discountValue, subtotal);
  }
  return 0;
};

const calculateBookingTotal = ({ items, event, promoCode }) => {
  let subtotal = 0;
  let dynamicPricingTotal = 0;
  let ticketCount = 0;

  const totalSold = event.ticketTypes.reduce((sum, tt) => sum + tt.soldCount, 0);
  const totalCapacity = event.capacity;

  for (const item of items) {
    const ticketType = event.ticketTypes.find((tt) => tt.id === item.ticketTypeId);
    if (!ticketType) continue;

    const dynamicPrice = calculateDynamicPrice(ticketType.price, totalSold, totalCapacity);
    const itemTotal = dynamicPrice * item.quantity;
    subtotal += itemTotal;
    dynamicPricingTotal += (dynamicPrice - ticketType.price) * item.quantity;
    ticketCount += item.quantity;
  }

  const groupDiscount = calculateGroupDiscount(ticketCount, subtotal);
  const afterGroup = subtotal - groupDiscount;
  const promoDiscount = calculatePromoDiscount(promoCode, afterGroup);
  const total = Math.max(0, afterGroup - promoDiscount);

  return {
    subtotal,
    groupDiscount,
    discount: promoDiscount,
    dynamicPricing: dynamicPricingTotal,
    total,
    ticketCount,
  };
};

module.exports = {
  calculateDynamicPrice,
  calculateGroupDiscount,
  calculatePromoDiscount,
  calculateBookingTotal,
};
