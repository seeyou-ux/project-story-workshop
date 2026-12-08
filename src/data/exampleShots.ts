const FONT = "font-family=\"'PingFang SC','Microsoft YaHei','Noto Sans SC',sans-serif\"";

/** 失物招领：发布 / 搜索列表 */
const LOST_LIST = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 520" ${FONT}>
  <rect width="760" height="520" fill="#f5f5f4"/>
  <rect x="24" y="24" width="712" height="472" rx="14" fill="#ffffff"/>
  <path d="M24 38a14 14 0 0 1 14-14h684a14 14 0 0 1 14 14v46H24z" fill="#1c1917"/>
  <text x="48" y="56" fill="#ffffff" font-size="19">校园失物招领</text>
  <rect x="628" y="34" width="84" height="30" rx="8" fill="#ffffff"/>
  <text x="648" y="55" fill="#1c1917" font-size="15">＋ 发布</text>
  <rect x="48" y="104" width="664" height="42" rx="10" fill="#f5f5f4"/>
  <circle cx="72" cy="125" r="9" fill="none" stroke="#a8a29e" stroke-width="2"/>
  <line x1="79" y1="132" x2="86" y2="139" stroke="#a8a29e" stroke-width="2"/>
  <text x="98" y="131" fill="#a8a29e" font-size="15">搜索丢失的物品，如「保温杯」</text>
  <g font-size="14">
    <rect x="48" y="162" width="58" height="30" rx="15" fill="#1c1917"/><text x="66" y="182" fill="#fff">全部</text>
    <rect x="114" y="162" width="72" height="30" rx="15" fill="#f5f5f4"/><text x="130" y="182" fill="#57534e">教学区</text>
    <rect x="194" y="162" width="58" height="30" rx="15" fill="#f5f5f4"/><text x="210" y="182" fill="#57534e">宿舍</text>
    <rect x="260" y="162" width="58" height="30" rx="15" fill="#f5f5f4"/><text x="276" y="182" fill="#57534e">操场</text>
  </g>
  <g>
    <rect x="48" y="212" width="664" height="84" rx="10" fill="#fafaf9" stroke="#e7e5e4"/>
    <rect x="64" y="228" width="52" height="52" rx="8" fill="#dbeafe"/>
    <text x="80" y="260" font-size="20">🥤</text>
    <text x="132" y="248" font-size="16" fill="#1c1917">蓝色保温杯 · 三教 205</text>
    <text x="132" y="274" font-size="13" fill="#a8a29e">2 天前 · 待认领</text>
    <rect x="620" y="238" width="76" height="32" rx="8" fill="#ffffff" stroke="#d6d3d1"/>
    <text x="640" y="259" font-size="14" fill="#44403c">查看</text>
  </g>
  <g>
    <rect x="48" y="308" width="664" height="84" rx="10" fill="#fafaf9" stroke="#e7e5e4"/>
    <rect x="64" y="324" width="52" height="52" rx="8" fill="#fef3c7"/>
    <text x="80" y="356" font-size="20">🎧</text>
    <text x="132" y="344" font-size="16" fill="#1c1917">白色耳机（右耳） · 体育馆</text>
    <text x="132" y="370" font-size="13" fill="#a8a29e">3 天前 · 待认领</text>
    <rect x="620" y="334" width="76" height="32" rx="8" fill="#ffffff" stroke="#d6d3d1"/>
    <text x="640" y="355" font-size="14" fill="#44403c">查看</text>
  </g>
  <g>
    <rect x="48" y="404" width="664" height="84" rx="10" fill="#fafaf9" stroke="#e7e5e4"/>
    <rect x="64" y="420" width="52" height="52" rx="8" fill="#dcfce7"/>
    <text x="80" y="452" font-size="20">💳</text>
    <text x="132" y="440" font-size="16" fill="#1c1917">校园卡（2022 级） · 一卡通中心</text>
    <text x="132" y="466" font-size="13" fill="#16a34a">已认领 · 2 小时前核对通过</text>
  </g>
</svg>`;

/** 失物招领：认领确认弹窗 */
const LOST_CLAIM = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 520" ${FONT}>
  <rect width="760" height="520" fill="#f5f5f4"/>
  <rect x="24" y="24" width="712" height="472" rx="14" fill="#ffffff"/>
  <g opacity="0.35">
    <rect x="48" y="80" width="664" height="72" rx="10" fill="#e7e5e4"/>
    <rect x="48" y="168" width="664" height="72" rx="10" fill="#e7e5e4"/>
    <rect x="48" y="256" width="664" height="72" rx="10" fill="#e7e5e4"/>
    <rect x="48" y="344" width="664" height="72" rx="10" fill="#e7e5e4"/>
  </g>
  <rect x="24" y="24" width="712" height="472" fill="#1c1917" opacity="0.25"/>
  <rect x="180" y="96" width="400" height="330" rx="14" fill="#ffffff"/>
  <text x="208" y="136" font-size="19" fill="#1c1917">认领确认</text>
  <line x1="208" y1="152" x2="552" y2="152" stroke="#e7e5e4"/>
  <g font-size="15" fill="#44403c">
    <text x="208" y="186" fill="#a8a29e">物品</text><text x="280" y="186">蓝色保温杯</text>
    <text x="208" y="218" fill="#a8a29e">拾取</text><text x="280" y="218">三教 205 · 周一晚</text>
    <text x="208" y="250" fill="#a8a29e">认领人</text><text x="280" y="250">22 级 李同学</text>
  </g>
  <rect x="208" y="272" width="344" height="64" rx="10" fill="#fafaf9" stroke="#e7e5e4"/>
  <g font-size="14" fill="#44403c">
    <text x="224" y="296">✓ 描述了杯身贴纸（核对项 1/2）</text>
    <text x="224" y="322">✓ 说明了丢失时间段（核对项 2/2）</text>
  </g>
  <rect x="208" y="360" width="160" height="42" rx="9" fill="#1c1917"/>
  <text x="252" y="387" font-size="15" fill="#ffffff">通过认领</text>
  <rect x="392" y="360" width="160" height="42" rx="9" fill="#ffffff" stroke="#d6d3d1"/>
  <text x="444" y="387" font-size="15" fill="#78716c">驳回</text>
</svg>`;

/** 可视化小工具：CSV 导入 */
const CSV_IMPORT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 520" ${FONT}>
  <rect width="760" height="520" fill="#f5f5f4"/>
  <rect x="24" y="24" width="712" height="472" rx="14" fill="#ffffff"/>
  <path d="M24 38a14 14 0 0 1 14-14h684a14 14 0 0 1 14 14v34H24z" fill="#fafaf9"/>
  <line x1="24" y1="72" x2="736" y2="72" stroke="#e7e5e4"/>
  <circle cx="48" cy="50" r="6" fill="#f87171"/><circle cx="68" cy="50" r="6" fill="#fbbf24"/><circle cx="88" cy="50" r="6" fill="#34d399"/>
  <text x="330" y="56" font-size="14" fill="#78716c">实验数据可视化小工具</text>
  <rect x="48" y="96" width="400" height="150" rx="12" fill="#fafaf9" stroke="#a8a29e" stroke-dasharray="6 5"/>
  <text x="164" y="164" font-size="17" fill="#57534e">拖入实验数据 .csv</text>
  <text x="150" y="192" font-size="13" fill="#a8a29e">或点击选择文件（lab04.csv）</text>
  <g>
    <rect x="48" y="272" width="400" height="190" rx="10" fill="#ffffff" stroke="#e7e5e4"/>
    <g font-size="13" fill="#44403c">
      <rect x="48" y="272" width="400" height="34" rx="10" fill="#f5f5f4"/>
      <text x="68" y="294">时间/s</text><text x="188" y="294">通道 A</text><text x="318" y="294">通道 B</text>
      <text x="68" y="332">0.00</text><text x="188" y="332">1.02</text><text x="318" y="332">0.98</text>
      <text x="68" y="360">0.25</text><text x="188" y="360">0.87</text><text x="318" y="360">0.91</text>
      <text x="68" y="388">0.50</text><text x="188" y="388">0.65</text><text x="318" y="388">—</text>
      <text x="68" y="416">0.75</text><text x="188" y="416">0.41</text><text x="318" y="416">0.55</text>
    </g>
    <rect x="296" y="376" width="120" height="22" rx="6" fill="#fef3c7"/>
    <text x="304" y="391" font-size="11" fill="#92400e">缺失值 1 · 已标记</text>
  </g>
  <g>
    <rect x="480" y="96" width="232" height="46" rx="10" fill="#1c1917"/>
    <text x="546" y="125" font-size="15" fill="#ffffff">解析并生成图表</text>
    <rect x="480" y="158" width="232" height="96" rx="10" fill="#fafaf9" stroke="#e7e5e4"/>
    <g font-size="13" fill="#44403c">
      <text x="498" y="184">✓ 8 个数据点</text>
      <text x="498" y="210">✓ 2 列通道</text>
      <text x="498" y="236">✓ 单位：秒 / 伏</text>
    </g>
    <rect x="480" y="270" width="232" height="70" rx="10" fill="#f5f5f4"/>
    <text x="498" y="298" font-size="13" fill="#78716c">模板</text>
    <text x="498" y="324" font-size="14" fill="#1c1917">时域分析 · 一键套用 ▾</text>
  </g>
</svg>`;

/** 可视化小工具：图表界面 */
const CHART_VIEW = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 520" ${FONT}>
  <rect width="760" height="520" fill="#f5f5f4"/>
  <rect x="24" y="24" width="712" height="472" rx="14" fill="#ffffff"/>
  <g font-size="15">
    <rect x="48" y="52" width="88" height="34" rx="8" fill="#1c1917"/><text x="66" y="75" fill="#fff">折线图</text>
    <rect x="144" y="52" width="88" height="34" rx="8" fill="#f5f5f4"/><text x="164" y="75" fill="#57534e">柱状图</text>
  </g>
  <g font-size="13">
    <rect x="470" y="52" width="112" height="34" rx="17" fill="#f5f5f4"/><text x="486" y="74" fill="#57534e">实验次数 1-4</text>
    <rect x="590" y="52" width="64" height="34" rx="17" fill="#dbeafe"/><text x="606" y="74" fill="#1d4ed8">通道 A</text>
    <rect x="662" y="52" width="64" height="34" rx="17" fill="#f5f5f4"/><text x="678" y="74" fill="#57534e">通道 B</text>
  </g>
  <g stroke="#e7e5e4">
    <line x1="88" y1="120" x2="88" y2="400"/><line x1="88" y1="400" x2="700" y2="400"/>
    <line x1="88" y1="190" x2="700" y2="190" stroke-dasharray="3 5"/>
    <line x1="88" y1="260" x2="700" y2="260" stroke-dasharray="3 5"/>
    <line x1="88" y1="330" x2="700" y2="330" stroke-dasharray="3 5"/>
  </g>
  <g font-size="12" fill="#a8a29e">
    <text x="60" y="126">1.0</text><text x="60" y="196">0.7</text><text x="60" y="266">0.4</text><text x="60" y="336">0.1</text>
    <text x="84" y="422">0</text><text x="234" y="422">0.25</text><text x="384" y="422">0.5</text><text x="534" y="422">0.75</text><text x="676" y="422">1.0 s</text>
  </g>
  <polyline points="88,130 176,168 264,214 352,268 440,300 528,340 616,368 700,384"
    fill="none" stroke="#1d4ed8" stroke-width="3"/>
  <polyline points="88,136 176,186 264,230 352,256 440,318 528,352 616,378 700,392"
    fill="none" stroke="#f59e0b" stroke-width="3" stroke-dasharray="7 6"/>
  <g>
    <rect x="520" y="104" width="176" height="52" rx="9" fill="#fafaf9" stroke="#e7e5e4"/>
    <circle cx="540" cy="124" r="5" fill="#1d4ed8"/><text x="552" y="129" font-size="13" fill="#44403c">通道 A · 衰减</text>
    <circle cx="540" cy="146" r="5" fill="#f59e0b"/><text x="552" y="151" font-size="13" fill="#44403c">通道 B · 对照</text>
  </g>
  <rect x="88" y="440" width="612" height="36" rx="9" fill="#f5f5f4"/>
  <text x="106" y="463" font-size="13" fill="#78716c">模板：时域分析 · 同学导入 CSV 后可一键套用</text>
</svg>`;

function toDataUrl(svg: string): string {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

export const EXAMPLE_SHOTS = {
  lostList: toDataUrl(LOST_LIST),
  lostClaim: toDataUrl(LOST_CLAIM),
  csvImport: toDataUrl(CSV_IMPORT),
  chartView: toDataUrl(CHART_VIEW),
};
