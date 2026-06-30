const { listItems } = require("../../utils/storage");
const { getCategoryNames } = require("../../utils/categories");
const { buildMetrics, money, percent, fixed, score } = require("../../utils/metrics");
const themeTools = require("../../utils/theme");

Page({
  data: {
    themeClass: "theme-business",
    activeCategory: "全部",
    categoryNames: getCategoryNames(),
    items: [],
    chartItems: [],
    summary: {
      totalValue: "¥0",
      avgValueScore: "0",
      avgUsageRate: "0%",
      avgPaybackRate: "0%"
    }
  },

  onShow() {
    this.setData({ themeClass: themeTools.getThemeClass() });
    this.refresh();
  },

  refresh() {
    const activeCategory = this.data.activeCategory;
    const rawItems = listItems();
    const decorated = rawItems.map((item) => {
      const metrics = buildMetrics(item);
      return {
        ...item,
        metrics,
        valueScoreWidth: Math.max(4, Math.min(100, metrics.valueScore)),
        usageRateText: percent(metrics.usageRate),
        paybackRateText: percent(metrics.paybackRate),
        costPerUseText: money(metrics.costPerUse),
        netCostPerUseText: money(metrics.netCostPerUse),
        valueScoreText: score(metrics.valueScore),
        frequencyText: fixed(metrics.useFrequencyPerWeek, 1)
      };
    });
    const items = activeCategory === "全部"
      ? decorated
      : decorated.filter((item) => item.category === activeCategory);
    const summary = this.buildSummary(decorated);
    const chartItems = this.buildChart(items);
    this.setData({ items, summary, chartItems });
  },

  buildSummary(items) {
    if (!items.length) {
      return {
        totalValue: "¥0",
        avgValueScore: "0",
        avgUsageRate: "0%",
        avgPaybackRate: "0%"
      };
    }
    const totalValue = items.reduce((sum, item) => sum + Number(item.price || 0), 0);
    const avgValueScore = items.reduce((sum, item) => sum + item.metrics.valueScore, 0) / items.length;
    const avgUsage = items.reduce((sum, item) => sum + item.metrics.usageRate, 0) / items.length;
    const avgPayback = items.reduce((sum, item) => sum + item.metrics.paybackRate, 0) / items.length;
    return {
      totalValue: money(totalValue),
      avgValueScore: score(avgValueScore),
      avgUsageRate: percent(avgUsage),
      avgPaybackRate: percent(avgPayback)
    };
  },

  buildChart(items) {
    return items.slice(0, 8).map((item) => {
      const maxAmount = Math.max(1, item.metrics.price, item.metrics.totalRecovered);
      const timelineBase = Math.max(30, item.metrics.expectedLifeDays || item.metrics.ownedDays || 1);
      const timeProgress = Math.round(item.metrics.ownedDays / timelineBase * 100);
      const recoveredProgress = Math.round(item.metrics.totalRecovered / maxAmount * 100);
      const costProgress = Math.round(item.metrics.price / maxAmount * 100);

      return {
        id: item.id,
        name: item.name,
        ownedDays: item.metrics.ownedDays,
        timeProgress: Math.max(6, Math.min(100, timeProgress)),
        recoveredProgress: Math.max(4, Math.min(100, recoveredProgress)),
        costProgress: Math.max(4, Math.min(100, costProgress)),
        recoveredText: money(item.metrics.totalRecovered),
        costText: money(item.metrics.price),
        remainingText: money(item.metrics.remaining),
        paybackRateText: percent(item.metrics.paybackRate)
      };
    });
  },

  switchCategory(event) {
    this.setData({ activeCategory: event.currentTarget.dataset.name }, () => this.refresh());
  },

  goAdd() {
    wx.navigateTo({ url: "/pages/item-form/item-form" });
  },

  goSettings() {
    wx.navigateTo({ url: "/pages/settings/settings" });
  },

  goDetail(event) {
    wx.navigateTo({ url: `/pages/item-detail/item-detail?id=${event.currentTarget.dataset.id}` });
  }
});
