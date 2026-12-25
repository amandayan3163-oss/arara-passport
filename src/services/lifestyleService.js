/**
 * ARARA GLOBAL 2.0 — Global Lifestyle (18 Cities) & Cost of Living Calculator Service
 */

export function calculateCityMonthlyCost(city, { household = 'single', tier = 'comfort', includeCoworking = true } = {}) {
  if (!city) return null;
  const isFamily = household === 'family';
  const isCouple = household === 'couple';
  const tierMult = tier === 'lean' ? 0.78 : tier === 'luxury' ? 1.48 : 1.0;

  const rentBase = isFamily ? city.rent3brUsd : isCouple ? Math.round(city.rent1brUsd * 1.25) : city.rent1brUsd;
  const foodMult = isFamily ? 2.4 : isCouple ? 1.75 : 1.0;
  const transitMult = isFamily ? 2.2 : isCouple ? 1.8 : 1.0;
  const utilMult = isFamily ? 1.65 : isCouple ? 1.25 : 1.0;
  const healthMult = isFamily ? 2.5 : isCouple ? 1.8 : 1.0;

  const rent = Math.round(rentBase * tierMult);
  const food = Math.round(city.foodUsd * foodMult * tierMult);
  const transit = Math.round(city.transitUsd * transitMult);
  const utilities = Math.round(city.utilitiesUsd * utilMult);
  const coworking = includeCoworking ? Math.round(city.coworkingUsd * (isCouple ? 1.6 : 1)) : 0;
  const health = Math.round(city.healthUsd * healthMult * (tier === 'luxury' ? 1.3 : 1));

  const totalUsd = rent + food + transit + utilities + coworking + health;
  return {
    cityId: city.id,
    rent,
    food,
    transit,
    utilities,
    coworking,
    health,
    totalUsd,
    annualUsd: totalUsd * 12,
    status: city.dataStatus || 'SECONDARY',
  };
}
