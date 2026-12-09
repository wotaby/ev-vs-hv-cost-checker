(function (root) {
  'use strict';
  var PRESETS = {
    compact_kei: { label: 'コンパクト／軽クラス', evPrice: 2600000, cevSubsidy: 550000, evKwhKm: 7.5, evTaxBase: 10800, hvPrice: 2200000, hvKmL: 25.0, hvTaxBase: 10800, hvWeightDiscountPct: 50, gasCarPrice: 1750000, gasKmL: 18.0, gasTaxBase: 10800, weightTax3yr: 9900, weightTax2yr: 6600 },
    middle_suv: { label: 'ミドルSUV／セダン', evPrice: 4800000, cevSubsidy: 850000, evKwhKm: 6.0, evTaxBase: 25000, hvPrice: 3800000, hvKmL: 22.0, hvTaxBase: 36000, hvWeightDiscountPct: 100, gasCarPrice: 3300000, gasKmL: 14.0, gasTaxBase: 36000, weightTax3yr: 36900, weightTax2yr: 24600 },
    large_suv: { label: '大型SUV／ミニバン', evPrice: 6200000, cevSubsidy: 1000000, evKwhKm: 5.0, evTaxBase: 25000, hvPrice: 4900000, hvKmL: 18.0, hvTaxBase: 43500, hvWeightDiscountPct: 100, gasCarPrice: 4200000, gasKmL: 11.0, gasTaxBase: 43500, weightTax3yr: 49200, weightTax2yr: 32800 }
  };
  var DEFAULTS = {
    years: 5, annualKm: 10000, gasPrice: 171.8, homeChargeRatio: 80, homeKwhPrice: 31,
    publicPlan: 'visitor_normal', customPublicKwhPrice: 110, customPublicMonthly: 0,
    evWinterPenaltyPct: 0, homeChargerCost: 100000, cevActive: true, cevSubsidy: 850000,
    localSubsidy: 0, includeClawback: false,
    evPrice: 4800000, evKwhKm: 6.0, evTaxBase: 25000, evMaintAnnual: 30000, evResale: 0,
    hvPrice: 3800000, hvKmL: 22.0, hvTaxBase: 36000, hvWeightDiscountPct: 100, hvMaintAnnual: 45000, hvResale: 0,
    gasCarPrice: 3300000, gasKmL: 14.0, gasTaxBase: 36000, gasMaintAnnual: 50000, gasResale: 0,
    weightTax3yr: 36900, weightTax2yr: 24600
  };
  function merge(inp) { var o = {}, k; for (k in DEFAULTS) o[k] = DEFAULTS[k]; for (k in (inp || {})) o[k] = inp[k]; return o; }
  function perKm(energy, km) { return km > 0 ? Math.round((energy / km) * 100) / 100 : 0.0; }
  function calculate(inp) {
    var p = merge(inp), r = Math.round;
    var totalKm = p.annualKm * p.years;
    var contCount = Math.max(0, Math.floor((p.years - 1) / 2));
    var effCev = p.cevActive ? p.cevSubsidy : 0;
    var clawbackRisk = (p.cevActive && effCev > 0 && p.years < 4) ? r(effCev * (4 - p.years) / 4) : 0;
    var clawbackCost = p.includeClawback ? clawbackRisk : 0;
    var evInitial = p.evPrice - effCev - p.localSubsidy + p.homeChargerCost + clawbackCost;
    var hvInitial = p.hvPrice, gasInitial = p.gasCarPrice;
    var pubUnit, pubFixed;
    if (p.publicPlan === 'visitor_highway') { pubUnit = 143; pubFixed = 0; }
    else if (p.publicPlan === 'emp_light') { pubUnit = 66; pubFixed = p.homeChargeRatio < 100 ? (1650 * 12 * p.years + 1980) : 0; }
    else if (p.publicPlan === 'custom') { pubUnit = p.customPublicKwhPrice; pubFixed = p.homeChargeRatio < 100 ? p.customPublicMonthly * 12 * p.years : 0; }
    else { pubUnit = 110; pubFixed = 0; }
    var effEvKwhKm = p.evKwhKm * (1 - p.evWinterPenaltyPct / 100);
    var totalKwh = effEvKwhKm > 0 ? totalKm / effEvKwhKm : 0;
    var homeKwh = totalKwh * (p.homeChargeRatio / 100);
    var pubKwh = totalKwh * (1 - p.homeChargeRatio / 100);
    var evEnergyVar = r(homeKwh * p.homeKwhPrice + pubKwh * pubUnit);
    var evEnergy = evEnergyVar + pubFixed;
    var hvEnergy = r((totalKm / p.hvKmL) * p.gasPrice);
    var gasEnergy = r((totalKm / p.gasKmL) * p.gasPrice);
    var evAutoTax = p.years >= 2 ? (p.evTaxBase * (p.years - 1) + (p.evTaxBase - r(p.evTaxBase * 0.75))) : p.evTaxBase * p.years;
    var evWeightTax = Math.max(0, contCount - 1) * p.weightTax2yr;
    var evTax = evAutoTax + evWeightTax;
    var hvWeightTax = r(p.weightTax3yr * (1 - p.hvWeightDiscountPct / 100)) + contCount * p.weightTax2yr;
    var hvTax = p.hvTaxBase * p.years + hvWeightTax;
    var gasTax = p.gasTaxBase * p.years + p.weightTax3yr + contCount * p.weightTax2yr;
    var evMaint = p.evMaintAnnual * p.years, hvMaint = p.hvMaintAnnual * p.years, gasMaint = p.gasMaintAnnual * p.years;
    var evTotal = evInitial + evEnergy + evTax + evMaint - p.evResale;
    var hvTotal = hvInitial + hvEnergy + hvTax + hvMaint - p.hvResale;
    var gasTotal = gasInitial + gasEnergy + gasTax + gasMaint - p.gasResale;
    var cheapest = 'EV', m = evTotal;
    if (hvTotal < m) { cheapest = 'HV'; m = hvTotal; }
    if (gasTotal < m) { cheapest = 'GAS'; m = gasTotal; }
    var evVarPerKm = effEvKwhKm > 0 ? ((p.homeChargeRatio / 100) * p.homeKwhPrice + (1 - p.homeChargeRatio / 100) * pubUnit) / effEvKwhKm : 0;
    var hvVarPerKm = p.gasPrice / p.hvKmL;
    var savingPerKm = hvVarPerKm - evVarPerKm;
    var nonEnergyDiff = (evInitial + evTax + evMaint - p.evResale + pubFixed) - (hvInitial + hvTax + hvMaint - p.hvResale);
    var breakevenKm;
    if (nonEnergyDiff <= 0 && savingPerKm >= 0) breakevenKm = 0;
    else if (savingPerKm > 0) breakevenKm = r(nonEnergyDiff / (savingPerKm * p.years));
    else breakevenKm = null;
    var evPerKm = perKm(evEnergy, totalKm), hvPerKm = perKm(hvEnergy, totalKm), gasPerKm = perKm(gasEnergy, totalKm);
    return {
      totalKm: totalKm, contCount: contCount, evInitial: evInitial, hvInitial: hvInitial, gasInitial: gasInitial,
      evEnergy: evEnergy, hvEnergy: hvEnergy, gasEnergy: gasEnergy, evTax: evTax, hvTax: hvTax, gasTax: gasTax,
      evMaint: evMaint, hvMaint: hvMaint, gasMaint: gasMaint,
      evTotal: evTotal, hvTotal: hvTotal, gasTotal: gasTotal, cheapest: cheapest,
      evPerKm: evPerKm, hvPerKm: hvPerKm, gasPerKm: gasPerKm, breakevenKm: breakevenKm,
      clawbackRisk: clawbackRisk, pubUnit: pubUnit, pubFixed: pubFixed,
      fuelReversal: evPerKm > hvPerKm,
      empFixedLoss: p.publicPlan === 'emp_light' && (p.homeChargeRatio === 100 || p.annualKm < 5000)
    };
  }
  var api = { calculate: calculate, DEFAULTS: DEFAULTS, PRESETS: PRESETS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EVCalc = api;
})(typeof window !== 'undefined' ? window : this);
