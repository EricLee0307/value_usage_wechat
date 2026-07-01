function clampNumber(value, fallback) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function average(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function daysBetween(dateText, now) {
  if (!dateText) return 1;
  const start = new Date(`${dateText}T00:00:00`);
  if (Number.isNaN(start.getTime())) return 1;
  const diff = now.getTime() - start.getTime();
  return Math.max(1, Math.ceil(diff / 86400000));
}

function getSatisfactionSeries(item) {
  const logs = Array.isArray(item.logs) ? item.logs : [];
  const series = logs
    .slice()
    .reverse()
    .map((log) => Number(log.satisfaction))
    .filter((value) => Number.isFinite(value) && value >= 1 && value <= 5);

  if (series.length) return series;

  const current = Number(item.currentSatisfaction);
  return Number.isFinite(current) && current >= 1 && current <= 5 ? [current] : [];
}

function buildSatisfactionMetrics(item) {
  const series = getSatisfactionSeries(item);
  const satisfactionAverage = average(series);
  const satisfactionScore = satisfactionAverage > 0 ? satisfactionAverage / 5 : 0;
  const latestSatisfaction = series.length ? series[series.length - 1] : 0;
  const previousSatisfaction = series.length > 1 ? series[series.length - 2] : latestSatisfaction;
  const marginalUtility = latestSatisfaction - previousSatisfaction;

  let decayRate = 0;
  if (series.length >= 4) {
    const windowSize = Math.min(3, Math.floor(series.length / 2));
    const early = average(series.slice(0, windowSize));
    const recent = average(series.slice(-windowSize));
    decayRate = early > 0 ? ((early - recent) / early) * 100 : 0;
  }

  return {
    satisfactionAverage,
    satisfactionScore,
    latestSatisfaction,
    marginalUtility,
    decayRate: clamp(decayRate, -100, 100)
  };
}

function useLogRecovered(item, valuePerUse) {
  const logs = Array.isArray(item.logs) ? item.logs : [];
  if (!logs.length) return Number(item.useCount || 0) * valuePerUse;
  return logs.reduce((sum, log) => {
    const satisfaction = Number(log.satisfaction || item.currentSatisfaction || 3);
    const multiplier = clamp(0.7 + satisfaction * 0.12, 0.8, 1.3);
    return sum + valuePerUse * multiplier;
  }, 0);
}

function estimateNextUseGain(item, valuePerUse) {
  const satisfaction = Number(item.currentSatisfaction || 3);
  const multiplier = clamp(0.7 + satisfaction * 0.12, 0.8, 1.3);
  return valuePerUse * multiplier;
}

function buildMetrics(item) {
  const now = new Date();
  const ownedDays = daysBetween(item.purchaseDate, now);
  const weeksOwned = Math.max(1 / 7, ownedDays / 7);
  const price = clampNumber(item.price, 0);
  const resalePrice = clampNumber(item.resalePrice, 0);
  const uses = clampNumber(item.useCount, 0);
  const weeklyTarget = clampNumber(item.weeklyTarget, 1);
  const valuePerUse = clampNumber(item.valuePerUse, price > 0 ? Math.max(10, Math.round(price * 0.02)) : 0);
  const timeSavedHoursPerWeek = clampNumber(item.timeSavedHoursPerWeek, 0);
  const hourlyValue = clampNumber(item.hourlyValue, 0);
  const experienceCount = clampNumber(item.experienceCount, 0);
  const experienceScore = clampNumber(item.experienceScore, 0);
  const sharedUseCount = clampNumber(item.sharedUseCount, 0);
  const relationScore = clampNumber(item.relationScore, 0);
  const expectedLifeDays = clampNumber(item.expectedLifeDays, 1095);

  const expectedUses = weeklyTarget > 0 ? weeklyTarget * weeksOwned : 0;
  const usageRate = expectedUses > 0 ? Math.min(999, (uses / expectedUses) * 100) : 0;
  const useFrequencyPerWeek = uses / weeksOwned;
  const costPerUse = uses > 0 ? price / uses : price;
  const netCost = Math.max(0, price - resalePrice);
  const netCostPerUse = uses > 0 ? netCost / uses : netCost;
  const recovered = useLogRecovered(item, valuePerUse);
  const nextUseGain = estimateNextUseGain(item, valuePerUse);
  const nextPaybackGain = price > 0 ? (nextUseGain / price) * 100 : 0;
  const timeValue = timeSavedHoursPerWeek * hourlyValue * weeksOwned;
  const experienceValue = experienceCount * (experienceScore / 5) * Math.max(valuePerUse, price * 0.02);
  const socialValue = sharedUseCount * (relationScore / 5) * Math.max(valuePerUse, price * 0.015);
  const totalRecovered = recovered + timeValue + experienceValue + socialValue;
  const paybackRate = price > 0 ? Math.min(999, (totalRecovered / price) * 100) : 0;
  const resaleRate = price > 0 ? Math.min(999, (resalePrice / price) * 100) : 0;
  const remaining = Math.max(0, price - totalRecovered - resalePrice);
  const satisfaction = buildSatisfactionMetrics(item);

  const useRateScore = clamp(usageRate / 100, 0, 1);
  const paybackScore = price > 0 ? clamp((totalRecovered + resalePrice) / price, 0, 1) : 0;
  const timeScore = price > 0 ? clamp(timeValue / price, 0, 1) : clamp(timeSavedHoursPerWeek / 5, 0, 1);
  const experienceScoreNormalized = clamp(experienceScore / 5, 0, 1);
  const socialScore = clamp(relationScore / 5, 0, 1);
  const resaleScore = price > 0 ? clamp(resalePrice / price, 0, 1) : 0;

  const valueScore = Math.round(100 * (
    0.25 * useRateScore +
    0.20 * paybackScore +
    0.20 * satisfaction.satisfactionScore +
    0.15 * timeScore +
    0.05 * experienceScoreNormalized +
    0.05 * socialScore +
    0.10 * resaleScore
  ));

  let valueLevel = "待观察";
  if (valueScore >= 85) valueLevel = "超值";
  else if (valueScore >= 70) valueLevel = "值得";
  else if (valueScore >= 50) valueLevel = "一般";
  else if (uses > 0 || price > 0) valueLevel = "不太值";

  return {
    ownedDays,
    uses,
    expectedUses,
    usageRate,
    useFrequencyPerWeek,
    costPerUse,
    netCost,
    netCostPerUse,
    recovered,
    nextUseGain,
    nextPaybackGain,
    timeValue,
    experienceValue,
    socialValue,
    totalRecovered,
    paybackRate,
    resaleRate,
    remaining,
    price,
    resalePrice,
    valuePerUse,
    expectedLifeDays,
    timeSavedHoursPerWeek,
    hourlyValue,
    experienceCount,
    experienceScore,
    sharedUseCount,
    relationScore,
    valueScore,
    valueLevel,
    satisfactionAverage: satisfaction.satisfactionAverage,
    satisfactionScore: satisfaction.satisfactionScore,
    latestSatisfaction: satisfaction.latestSatisfaction,
    marginalUtility: satisfaction.marginalUtility,
    decayRate: satisfaction.decayRate
  };
}

function money(value) {
  return `¥${Number(value || 0).toFixed(0)}`;
}

function percent(value) {
  return `${Number(value || 0).toFixed(0)}%`;
}

function fixed(value, digits) {
  return Number(value || 0).toFixed(digits);
}

function score(value) {
  return `${Math.round(Number(value || 0))}`;
}

module.exports = {
  buildMetrics,
  money,
  percent,
  fixed,
  score
};
