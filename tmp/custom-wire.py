from pathlib import Path
def edit(name, pairs):
 p=Path(name);s=p.read_text(encoding='utf8')
 for a,b in pairs:s=s.replace(a,b)
 p.write_text(s,encoding='utf8')
edit('index.html', [('<body>', '<link rel="stylesheet" href="custom.css?v=1"><body>'),('</body>', '<script src="custom.js?v=1"></script></body>'),('engine.js?v=3','engine.js?v=4'),('waiting.js?v=3','waiting.js?v=4'),('models-ui.js?v=2','models-ui.js?v=3'),('calculator.js?v=5','calculator.js?v=6'),('enhancements.js?v=5','enhancements.js?v=6')])
edit('models-ui.js', [
 ("profile.expected ? 'sequence' : 'single'","(profile.expected || activeProfileId === 'custom') ? 'sequence' : 'single'"),
 ("profile.arrivals[0];","profile.arrivals[0] ?? 100;"),
 ("الحساب يبدأ من الأحمر عند t=0 بطلب واحد، وبأزمنة النموذج المحدد.","الحساب يبدأ من الحالة الابتدائية بطلب واحد، وبإعدادات النموذج المحدد."),
 ("const { red, green, yellow } = trafficProfiles[activeProfileId];","const { red, green, yellow, pending = green, rates } = trafficProfiles[activeProfileId];"),
 ('x="629" y="420">count ≥ ${green}', 'x="629" y="420">count ≥ ${pending}'),
 ('الأصفر · انتظار ${yellow}s</span></div>', 'الأصفر · حد x = ${yellow}</span></div>${rates ? `<p dir="ltr">ẋ · RED ${rates.red} / GREEN ${rates.green} / PENDING ${rates.pending} / YELLOW ${rates.yellow}</p>` : \'\'}'),
 ('${r}s أحمر · ${g}s أخضر كحد أدنى · ${y}s أصفر','${r}${profile.rates ? \' x\' : \'s\'} أحمر · ${g}${profile.rates ? \' x\' : \'s\'} أخضر · ${y}${profile.rates ? \' x\' : \'s\'} أصفر')])
edit('calculator.js', [('عند ${r.arrival+r.profile.red-r.count} ثانية',"${r.profile.rates?.red === 0 && r.count < r.profile.red ? 'العداد ثابت' : 'عند ' + (r.arrival + Math.max(1, Math.ceil((r.profile.red-r.count)/(r.profile.rates?.red || 1)))) + ' ثانية'}")])
edit('enhancements.js',[("model.state==='green'&&model.count===60&&![...schedule].some(t=>t>model.t)", "((model.state==='green')||(model.rate()===0&&model.count<model.limit()))&&![...schedule].some(t=>t>model.t)")])
