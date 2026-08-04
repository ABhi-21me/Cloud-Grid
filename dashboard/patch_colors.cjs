const fs = require('fs');
const path = require('path');
const files = ['js/pages/settings.js', 'js/pages/scan.js', 'js/pages/threats.js', 'js/pages/remediation.js'];

files.forEach(f => {
  const p = path.join(__dirname, f);
  if (!fs.existsSync(p)) return;
  let content = fs.readFileSync(p, 'utf8');
  content = content.replace(/bg-\[\#0d1117\]/g, 'bg-slate-50');
  content = content.replace(/bg-\[\#161b22\]/g, 'bg-white');
  content = content.replace(/border-\[\#30363d\]/g, 'border-slate-200');
  content = content.replace(/border-\[\#21262d\]/g, 'border-slate-100');
  content = content.replace(/bg-\[\#21262d\]/g, 'bg-slate-100');
  content = content.replace(/hover:bg-\[\#1c2128\]/g, 'hover:bg-slate-50');
  content = content.replace(/hover:bg-\[\#2d333b\]/g, 'hover:bg-slate-200/50');
  
  content = content.replace(/text-slate-100/g, 'text-slate-900');
  content = content.replace(/text-slate-200/g, 'text-slate-900');
  content = content.replace(/text-slate-300/g, 'text-slate-700');
  content = content.replace(/text-slate-400/g, 'text-slate-500');
  
  content = content.replace(/style="background:#0d1117; min-height:100vh;"/g, 'style="min-height:100vh;" class="bg-slate-50"');
  
  fs.writeFileSync(p, content, 'utf8');
  console.log('Updated ' + f);
});
