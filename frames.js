// 便條主題的外框：用座標畫的圖（座標 0–1000，跟筆畫一樣），網頁和 widget 都照這份畫。
// ⚠︎ widgets/scriptable/our-note.js 裡有一份一模一樣的，改這裡的話那邊也要貼過去。
// ---- FRAMES 開始
const FRAMES = (() => {
  const r = Math.round;
  const rect = (x, y, w, h) => `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`;
  const circle = (cx, cy, rad) => {
    const k = r(rad * 0.5523);
    return `M${cx - rad} ${cy} C${cx - rad} ${cy - k} ${cx - k} ${cy - rad} ${cx} ${cy - rad} ` +
      `C${cx + k} ${cy - rad} ${cx + rad} ${cy - k} ${cx + rad} ${cy} ` +
      `C${cx + rad} ${cy + k} ${cx + k} ${cy + rad} ${cx} ${cy + rad} ` +
      `C${cx - k} ${cy + rad} ${cx - rad} ${cy + k} ${cx - rad} ${cy} Z`;
  };
  const pairs = (d, f) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => f(+x, +y));
  const shift = (d, dx, dy) => pairs(d, (x, y) => `${x + dx} ${y + dy}`);
  const mirror = (d) => pairs(d, (x, y) => `${1000 - x} ${y}`);
  const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => {
    const v = r(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t);
    return v.toString(16).padStart(2, '0');
  }).join('');
  const range = (n) => [...Array(n).keys()];

  // ---- 舞台：綠色布簾、粉紅窗簾綁小花、黃色舞台
  const ink = '#2a1f1c';
  const curtain = 'M0 0 L250 0 C230 260 160 400 85 470 C160 560 200 780 190 1000 L0 1000 Z';
  const fold = 'M95 240 C85 330 70 410 55 465 M55 490 C70 600 80 720 80 880';
  const petals = (cx, cy) => range(5).map((i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return circle(r(cx + 40 * Math.cos(a)), r(cy + 40 * Math.sin(a)), 36);
  });
  const flower = (cx, cy) => [
    ...petals(cx, cy).map((d) => ({ d, stroke: ink, w: 14 })), // 先描外框，再蓋上花瓣
    ...petals(cx, cy).map((d) => ({ d, fill: '#e8604c' })),
    { d: circle(cx, cy, 20), fill: '#fbf1e8', stroke: ink, w: 7 },
  ];
  const stage = [
    { d: rect(0, 0, 1000, 1000), fill: '#fbf1e8' },
    { d: rect(0, 900, 1000, 100), fill: '#f6d55a', stroke: ink, w: 8 },
    { d: curtain, fill: '#ec9dbf', stroke: ink, w: 8 },
    { d: mirror(curtain), fill: '#ec9dbf', stroke: ink, w: 8 },
    { d: fold, stroke: ink, w: 6 },
    { d: mirror(fold), stroke: ink, w: 6 },
    {
      d: 'M0 0 L1000 0 L1000 120 Q917 190 833 120 Q750 190 667 120 Q583 190 500 120 ' +
        'Q417 190 333 120 Q250 190 167 120 Q83 190 0 120 Z',
      fill: '#5a9a4a', stroke: ink, w: 8,
    },
    ...flower(85, 470),
    ...flower(915, 470),
  ];

  // ---- 吐司：格子餐巾上一片吐司
  const crust = 'M110 900 L110 310 C30 290 20 130 150 85 C340 20 660 20 850 85 ' +
    'C980 130 970 290 890 310 L890 900 Q890 930 860 930 L140 930 Q110 930 110 900 Z';
  const bread = [
    { d: rect(0, 0, 1000, 1000), fill: '#fbf3e4' },
    ...range(10).map((i) => ({ d: rect(i * 100, 0, 50, 1000), fill: '#e8a537', alpha: 0.5 })),
    ...range(10).map((i) => ({ d: rect(0, i * 100, 1000, 50), fill: '#eca88c', alpha: 0.45 })),
    { d: shift(crust, 34, 18), fill: '#8a5a2b' },
    { d: crust, fill: '#b97a35' },
    {
      d: 'M150 870 L150 275 C80 255 80 150 180 120 C360 65 640 65 820 120 ' +
        'C920 150 920 255 850 275 L850 870 Q850 892 828 892 L172 892 Q150 892 150 870 Z',
      fill: '#fbf3e1',
    },
  ];

  // ---- 復古視窗：灰色視窗、藍色標題列、白色畫布、下面一條狀態列
  const button = (x) => [
    { d: rect(x, 28, 52, 44), fill: '#c0c0c0', stroke: '#0a0a0a', w: 3 },
    { d: rect(x + 3, 31, 46, 3), fill: '#ffffff' },
    { d: rect(x + 3, 31, 3, 38), fill: '#ffffff' },
  ];
  const retro = [
    { d: rect(0, 0, 1000, 1000), fill: '#c0c0c0' },
    { d: rect(0, 0, 1000, 6), fill: '#ffffff' },
    { d: rect(0, 0, 6, 1000), fill: '#ffffff' },
    { d: rect(6, 988, 988, 6), fill: '#808080' },
    { d: rect(988, 6, 6, 982), fill: '#808080' },
    { d: rect(0, 994, 1000, 6), fill: '#0a0a0a' },
    { d: rect(994, 0, 6, 1000), fill: '#0a0a0a' },
    // 標題列：深藍到淺藍
    ...range(10).map((i) => ({
      d: rect(16 + r(i * 96.8), 16, 98, 68),
      fill: mix('#000080', '#1084d0', i / 9),
    })),
    { text: 'our note', x: 34, y: 31, size: 38, fill: '#ffffff', bold: true },
    ...button(796),
    { d: rect(810, 57, 22, 6), fill: '#0a0a0a' },
    ...button(852),
    { d: rect(866, 38, 24, 22), stroke: '#0a0a0a', w: 5 },
    ...button(920),
    { d: 'M935 39 L957 61 M957 39 L935 61', stroke: '#0a0a0a', w: 6 },
    ...['File', 'Edit', 'View', 'Help'].map((text, i) => (
      { text, x: 34 + i * 100, y: 102, size: 30, fill: '#0a0a0a' }
    )),
    // 凹下去的白色畫布
    { d: rect(30, 148, 940, 752), fill: '#ffffff' },
    { d: rect(30, 148, 940, 5), fill: '#808080' },
    { d: rect(30, 148, 5, 752), fill: '#808080' },
    { d: rect(35, 153, 930, 4), fill: '#0a0a0a' },
    { d: rect(35, 153, 4, 747), fill: '#0a0a0a' },
    // 狀態列
    { d: rect(16, 920, 968, 3), fill: '#808080' },
    { d: rect(16, 920, 3, 60), fill: '#808080' },
    { d: rect(16, 977, 968, 3), fill: '#ffffff' },
    { d: rect(981, 920, 3, 60), fill: '#ffffff' },
  ];

  return {
    // retired：畫板不再提供，但以前畫的舞台、吐司便條照樣顯示
    stage: { label: 'Stage', bg: '#fbf1e8', foot: '#2a1f1c', shapes: stage, retired: true },
    bread: { label: 'Toast', bg: '#fbf3e4', foot: '#4b3222', shapes: bread, retired: true },
    retro: { label: 'Retro window', bg: '#c0c0c0', foot: '#0a0a0a', shapes: retro },
  };
})();
// ---- FRAMES 結束

export { FRAMES };
