// Shared helpers for the package price graphs (PackageGraph + Packagestatistics)

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const PACKAGE_COLORS = ['#5e2e10', '#8B4513', '#A0522D', '#CD853F', '#D2691E', '#6B3A2A'];

export const UP_COLOR = '#16a34a';
export const DOWN_COLOR = '#dc2626';

export const formatPrice = (price) =>
    new Intl.NumberFormat('bn-BD', { style: 'currency', currency: 'BDT', minimumFractionDigits: 0, maximumFractionDigits: 0 })
        .format(parseFloat(price) || 0)
        .replace('BDT', '৳');

// "#abc" / "#aabbcc" → "#aabbcc" (so we can add an alpha suffix like "20")
const fullHex = (c) => {
    if (typeof c !== 'string' || !c.startsWith('#')) return null;
    if (c.length === 4) return '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
    return c.length === 7 ? c : null;
};

export const colorFor = (ds, idx, fallback) =>
    fullHex(ds.color) || fallback || PACKAGE_COLORS[idx % PACKAGE_COLORS.length];

const changeAt = (ds, i) => (ds.changes || []).find((c) => c.index === i);

/**
 * API history → Chart.js data.
 * history: { months, datasets: [{ label, color, data[12], final[12], changes[] }] }
 * opts.color: force one color for every line (monochrome design)
 */
export const toChartData = (history, opts = {}) => {
    const labels = history?.months || MONTHS;
    const datasets = (history?.datasets || []).map((ds, idx) => {
        const color = opts.color || colorFor(ds, idx);
        const data = ds.data || [];
        return {
            label: ds.label,
            data,
            borderColor: color,
            backgroundColor: color + '20',
            borderWidth: 3,
            fill: false,
            tension: 0,
            stepped: 'before',
            spanGaps: false,
            // bigger triangle point on the month the price changed
            pointRadius: data.map((v, i) => (v === null ? 0 : changeAt(ds, i) ? 8 : 4)),
            pointHoverRadius: data.map((v, i) => (v === null ? 0 : changeAt(ds, i) ? 10 : 6)),
            pointStyle: data.map((v, i) => {
                const c = changeAt(ds, i);
                return c ? (c.type === 'up' ? 'triangle' : 'rectRot') : 'circle';
            }),
            pointBackgroundColor: data.map((v, i) => {
                const c = changeAt(ds, i);
                return c ? (c.type === 'up' ? UP_COLOR : DOWN_COLOR) : color;
            }),
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
            // extra info for the tooltip
            _changes: ds.changes || [],
            _final: ds.final || [],
        };
    });
    return { labels, datasets };
};

// tooltip line under each price: change info + final price after discount
export const tooltipAfterLabel = (ctx) => {
    const ds = ctx.dataset;
    const lines = [];
    const final = ds._final ? ds._final[ctx.dataIndex] : null;
    if (final !== null && final !== undefined && final !== ctx.raw) {
        lines.push('   Final (after discount): ' + formatPrice(final));
    }
    const c = (ds._changes || []).find((x) => x.index === ctx.dataIndex);
    if (c) {
        const arrow = c.type === 'up' ? '📈 Increased' : '📉 Decreased';
        lines.push(`   ${arrow}: ${formatPrice(c.from)} → ${formatPrice(c.to)} (${c.diff > 0 ? '+' : ''}${formatPrice(c.diff)})`);
    }
    return lines;
};

// all price changes of the year, newest first: [{ label, color, month, from, to, diff, type }]
export const allChanges = (history) =>
    (history?.datasets || [])
        .flatMap((ds, idx) => (ds.changes || []).map((c) => ({ ...c, label: ds.label, color: colorFor(ds, idx) })))
        .sort((a, b) => b.index - a.index);

export const yAxisTick = (value) => {
    if (value >= 1000000) return '৳' + (value / 1000000).toFixed(1) + 'M';
    if (value >= 1000) return '৳' + (value / 1000).toFixed(0) + 'K';
    return '৳' + value;
};
