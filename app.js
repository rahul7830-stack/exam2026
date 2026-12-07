const BHARTI_POSTS = {
  DEFENCE: ['CRPF - Constable (Tradesmen)', 'BSF - Constable (Tradesmen)', 'CISF - Constable (Tradesmen)'],
  UK_GROUP_C: ['Patwari / Lekhpal', 'VDO / VPDO', 'Other Group C Posts'],
  RAILWAY: ['NTPC', 'Station Master', 'Other Railway Posts'],
  OTHER: ['General Competitive', 'Police / Constable', 'Other Posts']
};

const BHARTI_LABELS = {
  DEFENCE: 'BSF / CISF / CRPF ट्रेड्समैन',
  UK_GROUP_C: 'उत्तराखंड ग्रुप C भर्ती',
  RAILWAY: 'रेलवे भर्ती (Railway)',
  OTHER: 'अन्य सरकारी भर्तियाँ'
};

const urlP = new URLSearchParams(window.location.search);
const INIT_PARAMS = {
  admin: urlP.get('admin') || '',
  tab: urlP.get('tab') || '',
  roll: urlP.get('roll') || '',
  pass: urlP.get('pass') || '',
  mock: urlP.get('mock') || '',
  reg: urlP.get('reg') || '',
  name: urlP.get('name') || '',
  date: urlP.get('date') || '',
  bharti: urlP.get('bharti') || '',
  post: urlP.get('post') || ''
};

const SEC_META = [
  {key:'gk',name:'सामान्य ज्ञान (GK)'},
  {key:'math',name:'गणित (Math)'},
  {key:'reasoning',name:'तर्कशक्ति (Reasoning)'},
  {key:'hindi',name:'सामान्य हिंदी (Hindi)'}
];

let PUBLIC_STATE = null, ADMIN_PASS = '', ADMIN_DATA = null;
let CBT = null, CBT_TIMER = null, DAILY = null, DL_TIMER = null, LAST_KEY_DATA = null;

function populatePostSelect(selectEl, bhartiId, includeAllOption, selectedPost) {
  if (!selectEl) return;
  const list = BHARTI_POSTS[bhartiId] || [];
  let opts = includeAllOption ? '<option value="">सभी पोस्ट फोल्डर</option>' : '';
  if (!bhartiId && includeAllOption) {
    Object.values(BHARTI_POSTS).forEach(arr => {
      arr.forEach(p => { opts += `<option value="${p}">${p}</option>`; });
    });
  } else {
    list.forEach(p => { opts += `<option value="${p}">${p}</option>`; });
  }
  selectEl.innerHTML = opts;
  if (selectedPost && [...selectEl.options].some(o => o.value === selectedPost)) {
    selectEl.value = selectedPost;
  }
}

function onApplyBhartiChange() {
  const b = document.getElementById('f_bharti').value;
  populatePostSelect(document.getElementById('f_post'), b, false);
  updateNegHint();
}

function updateNegHint() {
  const b = document.getElementById('f_bharti').value;
  const p = document.getElementById('f_post').value;
  if (b === 'DEFENCE') {
    document.getElementById('negHint').innerHTML = p.indexOf('CRPF') !== -1
      ? '⚠️ <b>CRPF नियम:</b> 1/4 (-0.25) नेगेटिव मार्किंग लागू।'
      : `✅ <b>${p} नियम:</b> कोई नेगेटिव मार्किंग नहीं (0)।`;
  } else if (b === 'RAILWAY') {
    document.getElementById('negHint').innerHTML = `ℹ️ <b>${p} नियम:</b> 1/3 नेगेटिव मार्किंग लागू। आपको केवल <b>${p}</b> के मॉक व मिनी मॉक दिखेंगे।`;
  } else if (b === 'UK_GROUP_C') {
    document.getElementById('negHint').innerHTML = `ℹ️ <b>${p} नियम:</b> 1/4 (-0.25) नेगेटिव मार्किंग लागू। आपको केवल <b>${p}</b> के मॉक व मिनी मॉक दिखेंगे।`;
  } else {
    document.getElementById('negHint').innerHTML = `ℹ️ <b>${p} नियम:</b> आपको केवल <b>${p}</b> के मॉक व मिनी मॉक दिखेंगे।`;
  }
}

function onAdminBhartiChange(bIdEl, pIdEl, selPost) {
  populatePostSelect(document.getElementById(pIdEl), document.getElementById(bIdEl).value, false, selPost);
}

async function rpc(fnName, ...args) {
  if (!API_URL || API_URL.includes('APNA_EXEC_URL')) {
    alert('कृपया index.html की लाइन 11 में API_URL के अंदर अपना Apps Script /exec लिंक पेस्ट करें।');
    throw new Error('API_URL not set');
  }
  const loaderEl = document.getElementById('loader');
  if (loaderEl.classList.contains('hidden')) showLoader(true, 'सर्वर से जुड़ रहा है...');
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ fn: fnName, args: args })
    });
    const data = await res.json();
    showLoader(false);
    return data;
  } catch (err) {
    showLoader(false);
    alert('सर्वर कनेक्शन त्रुटि: ' + (err.message || err));
    throw err;
  }
}

function showLoader(on, msg) {
  if (msg) document.getElementById('loaderMsg').textContent = msg;
  else if (!on) document.getElementById('loaderMsg').textContent = 'सर्वर से जुड़ रहा है...';
  document.getElementById('loader').classList.toggle('hidden', !on);
}

function showTab(tab) {
  ['home','apply','admit','exam','daily','key','result','admin'].forEach(t =>
    document.getElementById('tab-' + t).classList.toggle('hidden', t !== tab)
  );
  document.querySelectorAll('#mainNav button').forEach(b =>
    b.classList.toggle('active', b.dataset.tab === tab)
  );
}

let tapCount = 0, tapTimer = null;
document.getElementById('emblemTap').addEventListener('click', () => {
  tapCount++; clearTimeout(tapTimer);
  tapTimer = setTimeout(() => tapCount = 0, 3000);
  if (tapCount >= 5) { tapCount = 0; openAdminLoginModal(); }
});
document.addEventListener('keydown', e => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') { e.preventDefault(); openAdminLoginModal(); }
});

function openAdminLoginModal() {
  openModal(`
    <h3>🔐 परीक्षा सेतु — एडमिन लॉगिन</h3>
    <label>एडमिन पासवर्ड दर्ज करें</label>
    <input type="password" id="adm_pwd_in" placeholder="डिफ़ॉल्ट: admin123">
    <div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end;">
      <button class="btn btn-outline" onclick="closeModal()">रद्द करें</button>
      <button class="btn btn-green" onclick="doAdminLogin()">लॉगिन करें</button>
    </div>
  `);
}

async function doAdminLogin() {
  const p = document.getElementById('adm_pwd_in').value.trim();
  const res = await rpc('adminGetDashboard', p);
  if (!res.ok) return alert(res.error);
  ADMIN_PASS = p; ADMIN_DATA = res; closeModal(); renderAdminAll(); showTab('admin');
}

function logoutAdmin() { ADMIN_PASS = ''; ADMIN_DATA = null; showTab('home'); initPortal(); }
function openModal(html) { document.getElementById('modalBox').innerHTML = html; document.getElementById('modalBg').classList.remove('hidden'); }
function closeModal() { document.getElementById('modalBg').classList.add('hidden'); }

async function initPortal() {
  onApplyBhartiChange();
  populatePostSelect(document.getElementById('ex_post'), '', true);
  populatePostSelect(document.getElementById('dl_post'), 'DEFENCE', false);
  populatePostSelect(document.getElementById('ai_post'), 'DEFENCE', false);
  populatePostSelect(document.getElementById('mk_post'), 'DEFENCE', false);
  populatePostSelect(document.getElementById('pdf_post'), 'DEFENCE', false);

  try {
    PUBLIC_STATE = await rpc('getPublicState');
    renderHome();
    applyLocks();
    renderSavedFullMocks();
    renderSavedDailyDates();

    if (INIT_PARAMS.admin === '1') { openAdminLoginModal(); return; }
    if (INIT_PARAMS.tab) {
      showTab(INIT_PARAMS.tab);
      if (INIT_PARAMS.tab === 'exam') {
        if (INIT_PARAMS.bharti) {
          document.getElementById('ex_bharti').value = INIT_PARAMS.bharti;
          populatePostSelect(document.getElementById('ex_post'), INIT_PARAMS.bharti, true, INIT_PARAMS.post);
        }
        if (INIT_PARAMS.roll) document.getElementById('ex_roll').value = INIT_PARAMS.roll;
        if (INIT_PARAMS.pass) document.getElementById('ex_pass').value = INIT_PARAMS.pass;
        if (INIT_PARAMS.mock) setMockDropdownValue(INIT_PARAMS.mock);
        if (INIT_PARAMS.roll && INIT_PARAMS.pass) {
          document.getElementById('autoFillNotice').classList.remove('hidden');
        }
      } else if (INIT_PARAMS.tab === 'daily') {
        if (INIT_PARAMS.bharti) {
          document.getElementById('dl_bharti').value = INIT_PARAMS.bharti;
          populatePostSelect(document.getElementById('dl_post'), INIT_PARAMS.bharti, false, INIT_PARAMS.post);
          await refreshDailyArchiveForSelection();
        }
        if (INIT_PARAMS.reg) document.getElementById('dl_reg').value = INIT_PARAMS.reg;
        if (INIT_PARAMS.name) document.getElementById('dl_name').value = INIT_PARAMS.name;
        if (INIT_PARAMS.date) {
          const sel = document.getElementById('dl_date');
          if ([...sel.options].some(o => o.value === INIT_PARAMS.date)) {
            sel.value = INIT_PARAMS.date;
            renderDailySubjectCards();
          }
        }
      }
    }
    if (typeof onPortalReadyCustom === 'function') onPortalReadyCustom();
  } catch (e) {}
}

function setMockDropdownValue(mockId) {
  const sel = document.getElementById('ex_mock');
  if (!sel || !mockId) return;
  const exists = [...sel.options].some(o => o.value === mockId);
  if (!exists) {
    const opt = document.createElement('option');
    opt.value = mockId;
    opt.textContent = mockId;
    sel.appendChild(opt);
  }
  sel.value = mockId;
}

async function onExamFilterChange() {
  const b = document.getElementById('ex_bharti').value;
  populatePostSelect(document.getElementById('ex_post'), b, true);
  await reloadFilteredArchiveForExam();
}

async function onExamPostChange() {
  await reloadFilteredArchiveForExam();
}

function reloadFilteredArchiveForExam() {
  const b = document.getElementById('ex_bharti').value;
  const p = document.getElementById('ex_post').value;
  const all = (PUBLIC_STATE && PUBLIC_STATE._allMocks) ? PUBLIC_STATE._allMocks : ((PUBLIC_STATE && PUBLIC_STATE.savedMocks) || []);
  if (PUBLIC_STATE && !PUBLIC_STATE._allMocks) PUBLIC_STATE._allMocks = all;
  PUBLIC_STATE.savedMocks = all.filter(m => (!b || m.Bharti === b) && (!p || m.PostFolder === p));
  renderSavedFullMocks();
}

function renderSavedFullMocks() {
  const mocks = (PUBLIC_STATE && PUBLIC_STATE.savedMocks) ? PUBLIC_STATE.savedMocks : [];
  const sel = document.getElementById('ex_mock');
  const box = document.getElementById('savedFullMockArchive');
  if (!mocks.length) {
    sel.innerHTML = '<option value="">इस भर्ती/पोस्ट का मॉक अभी उपलब्ध नहीं</option>';
    box.innerHTML = '<div class="alert a-warn">इस भर्ती/पोस्ट के लिए अभी कोई फुल मॉक टेस्ट सेव नहीं है।</div>';
    return;
  }
  sel.innerHTML = mocks.map(m =>
    `<option value="${m.MockId}">${m.MockId} — ${m.Title} (${m.ExamDate || '-'})</option>`
  ).join('');

  box.innerHTML = `
    <h3 style="margin:0 0 8px;color:var(--navy);font-size:15px;">📅 Date-Wise सेव्ड फुल मॉक टेस्ट (${mocks.length})</h3>
    <div class="tbl-wrap">
      <table>
        <tr><th>मॉक कोड</th><th>भर्ती / पोस्ट</th><th>तिथि</th><th>टेस्ट का नाम</th><th>कार्रवाई</th></tr>
        ${mocks.map(m => `
          <tr>
            <td><b>${m.MockId}</b></td>
            <td><span class="badge b-info">${m.PostFolder || m.Bharti || '-'}</span></td>
            <td>${m.ExamDate || '-'}</td>
            <td>${m.Title}</td>
            <td><button class="btn btn-blue btn-sm" onclick="selectSavedFullMock('${m.MockId}')">चुनें</button></td>
          </tr>
        `).join('')}
      </table>
    </div>`;
}

function selectSavedFullMock(mockId) {
  setMockDropdownValue(mockId);
  document.getElementById('ex_roll').focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function onDailyFilterChange() {
  const b = document.getElementById('dl_bharti').value;
  populatePostSelect(document.getElementById('dl_post'), b, false);
  await refreshDailyArchiveForSelection();
}

async function refreshDailyArchiveForSelection() {
  const b = document.getElementById('dl_bharti').value;
  const p = document.getElementById('dl_post').value;
  const res = await rpc('getSavedTestsArchive', b, p);
  if (res.ok) {
    PUBLIC_STATE.savedDailyDates = res.savedDailyDates;
    renderSavedDailyDates();
  }
}

function renderSavedDailyDates() {
  const today = (PUBLIC_STATE && PUBLIC_STATE.today) ? PUBLIC_STATE.today : '';
  const savedDates = (PUBLIC_STATE && PUBLIC_STATE.savedDailyDates) ? PUBLIC_STATE.savedDailyDates : [];
  const sel = document.getElementById('dl_date');

  const dateMap = {};
  savedDates.forEach(d => { dateMap[d.dateKey] = d.subjects || []; });

  const allDates = [];
  if (today) allDates.push(today);
  savedDates.forEach(d => {
    if (d.dateKey && allDates.indexOf(d.dateKey) === -1) allDates.push(d.dateKey);
  });

  sel.innerHTML = allDates.map(dt => {
    const subs = dateMap[dt] || [];
    const tag = dt === today ? ' (आज)' : '';
    const info = subs.length ? ` — ${subs.length} विषय सेव्ड` : ' — नया/तैयार नहीं';
    return `<option value="${dt}">${dt}${tag}${info}</option>`;
  }).join('');

  renderDailySubjectCards();
}

function pickDailyDate(dt) {
  document.getElementById('dl_date').value = dt;
  renderDailySubjectCards();
}

function renderDailySubjectCards() {
  const today = (PUBLIC_STATE && PUBLIC_STATE.today) ? PUBLIC_STATE.today : '';
  const savedDates = (PUBLIC_STATE && PUBLIC_STATE.savedDailyDates) ? PUBLIC_STATE.savedDailyDates : [];
  const selDate = document.getElementById('dl_date').value || today;
  const selPost = document.getElementById('dl_post').value || '';

  const dateMap = {};
  savedDates.forEach(d => { dateMap[d.dateKey] = d.subjects || []; });
  const availSubs = dateMap[selDate] || [];

  const chipDates = [];
  if (today) chipDates.push(today);
  savedDates.slice(0, 12).forEach(d => {
    if (d.dateKey && chipDates.indexOf(d.dateKey) === -1) chipDates.push(d.dateKey);
  });
  document.getElementById('dailyDateQuickChips').innerHTML = chipDates.length > 1
    ? `<div style="font-size:12px;color:var(--gray);margin-bottom:4px;"><b>सेव्ड तारीखें (${selPost}):</b></div>` +
      chipDates.map(dt =>
        `<button type="button" class="archive-chip ${dt===selDate?'active':''}" onclick="pickDailyDate('${dt}')">📅 ${dt}${dt===today?' (आज)':''}</button>`
      ).join('')
    : '';

  const isToday = selDate === today;
  document.getElementById('dailySubjectCards').innerHTML = SEC_META.map(sec => {
    const hasSaved = availSubs.indexOf(sec.key) !== -1;
    const canStart = hasSaved || isToday;
    const statusBadge = hasSaved
      ? '<span class="badge b-on">✅ सेव्ड उपलब्ध</span>'
      : (isToday ? '<span class="badge b-info">⚡ आज का टेस्ट</span>' : '<span class="badge b-off">सेव्ड नहीं</span>');
    return `
      <div class="stat">
        <b>${sec.name}</b>
        <span>${selPost} • ${selDate} • 25 प्रश्न</span>
        <div style="margin:6px 0;">${statusBadge}</div>
        <button class="btn btn-blue btn-sm" ${canStart ? '' : 'disabled'} onclick="startDaily('${sec.key}')">
          ${hasSaved ? '🚀 सेव्ड टेस्ट शुरू करें' : (isToday ? '🚀 शुरू करें' : 'उपलब्ध नहीं')}
        </button>
      </div>`;
  }).join('');
}

function renderHome() {
  const s = PUBLIC_STATE;
  const bCounts = s.bhartiCounts || {};
  const badge = (label, on, txtOn, txtOff) => `<div class="stat" style="text-align:left;"><div style="font-size:12px;color:var(--gray);">${label}</div><div style="margin-top:6px;"><span class="badge ${on?'b-on':'b-off'}">${on?txtOn:txtOff}</span></div></div>`;
  document.getElementById('phaseBadges').innerHTML =
    badge('1. ऑनलाइन आवेदन', s.registrationOpen, '🟢 सक्रिय', '🔴 बंद') +
    badge('2. ई-एडमिट कार्ड', s.admitCardReleased, '🟢 जारी', '🔒 प्रतीक्षित') +
    badge('3. फुल CBT परीक्षा (Post-Wise)', true, `🟢 ${(s.savedMocks||[]).length} मॉक सक्रिय`, '') +
    badge('4. दैनिक मिनी मॉक (Date-Wise)', true, `⚡ ${(s.savedDailyDates||[]).length} दिन सेव्ड`, '') +
    badge('5. उत्तर कुंजी व आपत्ति', s.answerKeyPublished, '🟢 जारी', '🔒 एडमिन नियंत्रण में') +
    badge('6. फाइनल रिजल्ट', s.resultPublished, '🏆 घोषित', '🔒 प्रतीक्षित');

  document.getElementById('bhartiCards').innerHTML =
    `<div class="stat"><b>${bCounts.DEFENCE||0}</b><span>BSF / CISF / CRPF</span></div>` +
    `<div class="stat"><b>${bCounts.UK_GROUP_C||0}</b><span>उत्तराखंड ग्रुप C</span></div>` +
    `<div class="stat"><b>${bCounts.RAILWAY||0}</b><span>रेलवे (NTPC / Station Master)</span></div>` +
    `<div class="stat"><b>${bCounts.OTHER||0}</b><span>अन्य भर्तियाँ</span></div>`;

  document.getElementById('catCards').innerHTML =
    `<div class="stat"><b>${s.totalStudents}</b><span>कुल आवेदन</span></div>` +
    ['UR','OBC','EWS','SC','ST'].map(c => `<div class="stat"><b>${s.catCounts[c]||0}</b><span>${c}</span></div>`).join('');
}

function applyLocks() {
  const s = PUBLIC_STATE;
  document.getElementById('applyClosedMsg').classList.toggle('hidden', s.registrationOpen);
  document.getElementById('regForm').classList.toggle('hidden', !s.registrationOpen);
  document.getElementById('admitLockMsg').classList.toggle('hidden', s.admitCardReleased);
  document.getElementById('admitLoginBox').classList.toggle('hidden', !s.admitCardReleased);
  document.getElementById('keyLockMsg').classList.toggle('hidden', s.answerKeyPublished);
  document.getElementById('keyLoginBox').classList.toggle('hidden', !s.answerKeyPublished);
  document.getElementById('resLockMsg').classList.toggle('hidden', s.resultPublished);
  document.getElementById('resLoginBox').classList.toggle('hidden', !s.resultPublished);
}

async function handleRegister(e) {
  e.preventDefault();
  const emailVal = document.getElementById('f_email').value.trim();
  if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
    return alert('कृपया अपनी मेल सही भरें, अन्यथा आपको एग्जाम लिंक प्राप्त नहीं होगी।');
  }
  const bVal = document.getElementById('f_bharti').value;
  const pVal = document.getElementById('f_post').value;
  const res = await rpc('registerStudent', {
    bharti: bVal,
    postFolder: pVal,
    recruitment: pVal.indexOf('CRPF') !== -1 ? 'CRPF' : (pVal.indexOf('BSF') !== -1 ? 'BSF' : (pVal.indexOf('CISF') !== -1 ? 'CISF' : bVal)),
    trade: pVal,
    name: document.getElementById('f_name').value.trim(),
    fatherName: document.getElementById('f_father').value.trim(),
    dob: document.getElementById('f_dob').value,
    gender: document.getElementById('f_gender').value,
    category: document.getElementById('f_cat').value,
    mobile: document.getElementById('f_mobile').value.trim(),
    email: emailVal
  });
  if (!res.ok) return alert(res.error);
  const st = res.student;
  const mailBadge = res.emailStatus === 'SENT'
    ? `<span class="badge b-on">✅ आपके ईमेल (${st.Email}) पर Auto-Fill बटन भेज दिया गया है!</span>`
    : `<span class="badge b-warn">ℹ️ ईमेल स्थिति: ${res.emailStatus} (${res.emailDetail})</span>`;
  document.getElementById('regReceiptBody').innerHTML = `
    <div class="alert a-ok">${mailBadge}</div>
    <table>
      <tr><th>भर्ती / पोस्ट</th><td><b>${BHARTI_LABELS[st.Bharti]||st.Bharti}</b> — <b>${st.PostFolder}</b></td></tr>
      <tr><th>पंजीकरण संख्या</th><td><b style="color:var(--blue);font-size:16px;">${st.RegNo}</b></td></tr>
      <tr><th>रोल नंबर (${st.MockId})</th><td><b style="color:var(--green);font-size:16px;">${st.RollNo}</b></td></tr>
      <tr><th>लॉगिन पासवर्ड</th><td><b style="color:var(--red);font-size:16px;">${st.Password}</b></td></tr>
      <tr><th>नाम / पिता का नाम</th><td>${st.Name} / ${st.FatherName}</td></tr>
      <tr><th>श्रेणी / मोबाइल</th><td>${st.Category} / +91-${st.Mobile}</td></tr>
      <tr><th>पंजीकृत ईमेल</th><td><b>${st.Email}</b></td></tr>
      ${st.ExamLink ? `<tr><th>सीधा Auto-Fill परीक्षा बटन</th><td><a class="btn btn-green btn-sm" href="${st.ExamLink}" target="_blank">💻 अभी फुल मॉक शुरू करें</a></td></tr>` : ''}
    </table>`;
  document.getElementById('applyFormCard').classList.add('hidden');
  document.getElementById('regReceiptCard').classList.remove('hidden');
  PUBLIC_STATE = await rpc('getPublicState'); renderHome();
}

function resetApplyForm() {
  document.getElementById('regForm').reset();
  onApplyBhartiChange();
  document.getElementById('regReceiptCard').classList.add('hidden');
  document.getElementById('applyFormCard').classList.remove('hidden');
}

async function loadAdmitCard() {
  const id = document.getElementById('ad_id').value.trim(), pw = document.getElementById('ad_pass').value.trim();
  if (!id || !pw) return alert('पंजीकरण/रोल नंबर व पासवर्ड दोनों दर्ज करें।');
  const res = await rpc('fetchAdmitCard', id, pw);
  if (!res.ok) return alert(res.error);
  const st = res.student, rl = res.roll;
  document.getElementById('admitPrintBox').innerHTML = `
    <div style="border:2px solid var(--navy);padding:16px;border-radius:8px;">
      <div style="text-align:center;border-bottom:2px solid var(--navy);padding-bottom:8px;margin-bottom:12px;">
        <h2 style="margin:0;border:none;">परीक्षा सेतु — ई-प्रवेश पत्र</h2>
      </div>
      <table>
        <tr><th>पंजीकरण संख्या</th><td><b>${st.RegNo}</b></td><th>रोल नंबर</th><td><b style="color:var(--blue);">${rl.RollNo}</b></td></tr>
        <tr><th>अभ्यर्थी का नाम</th><td>${st.Name}</td><th>पिता का नाम</th><td>${st.FatherName}</td></tr>
        <tr><th>भर्ती / पोस्ट</th><td><b>${BHARTI_LABELS[st.Bharti]||st.Bharti}</b></td><td><b>${st.PostFolder}</b></td></tr>
        <tr><th>श्रेणी / जन्म तिथि</th><td><b>${st.Category}</b> / ${st.DOB}</td><th>मॉक कोड</th><td><b>${rl.MockId}</b></td></tr>
        <tr><th>परीक्षा तिथि</th><td><b>${rl.ExamDate}</b></td><th>समय</th><td>${rl.Shift}</td></tr>
      </table>
    </div>
    <button class="btn btn-blue no-print" style="margin-top:10px;" onclick="window.print()">🖨️ एडमिट कार्ड प्रिंट करें</button>`;
  document.getElementById('admitPrintBox').classList.remove('hidden');
}

async function startCBT() {
  const roll = document.getElementById('ex_roll').value.trim(), pass = document.getElementById('ex_pass').value.trim(), mock = document.getElementById('ex_mock').value.trim();
  const errEl = document.getElementById('examErr'); errEl.classList.add('hidden');
  if (!roll || !pass) { errEl.textContent = 'रोल/पंजीकरण नंबर व पासवर्ड दर्ज करें।'; errEl.classList.remove('hidden'); return; }
  const res = await rpc('startSundayExam', roll, pass, mock);
  if (!res.ok) { errEl.textContent = res.error; errEl.classList.remove('hidden'); return; }
  CBT = { roll: res.roll, student: res.student, mockTitle: res.mockTitle, neg: res.negativeMarking, questions: res.questions, secIdx: 0, qIdx: 0, responses: {}, visited: {'gk_0':true}, marked: {}, secondsLeft: 120*60 };
  document.getElementById('examLoginCard').classList.add('hidden');
  document.getElementById('cbtHall').classList.remove('hidden');
  document.getElementById('cbtTitle').textContent = `${CBT.mockTitle} (${CBT.roll.MockId})`;
  document.getElementById('cbtUser').textContent = `${CBT.student.Name} | ${CBT.roll.RollNo} | ${CBT.student.PostFolder}`;
  document.getElementById('cbtNegBadge').textContent = CBT.neg > 0 ? `⚠️ नेगेटिव: -${CBT.neg}` : '✅ नेगेटिव: 0';
  renderCBTSecTabs(); renderCBTQuestion();
  clearInterval(CBT_TIMER);
  CBT_TIMER = setInterval(() => {
    CBT.secondsLeft--;
    const m = Math.floor(CBT.secondsLeft/60), s = CBT.secondsLeft%60;
    document.getElementById('cbtTimer').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    if (CBT.secondsLeft <= 0) { clearInterval(CBT_TIMER); finalSubmitCBT(); }
  }, 1000);
}

function renderCBTSecTabs() {
  document.getElementById('cbtSecTabs').innerHTML = SEC_META.map((s, i) =>
    `<button class="${i===CBT.secIdx?'active':''}" onclick="switchCBTSec(${i})">${i+1}. ${s.name} (${(CBT.questions[s.key]||[]).length})</button>`
  ).join('');
}
function switchCBTSec(i) { CBT.secIdx = i; CBT.qIdx = 0; renderCBTSecTabs(); renderCBTQuestion(); }
function renderCBTQuestion() {
  const sec = SEC_META[CBT.secIdx].key, list = CBT.questions[sec] || [], item = list[CBT.qIdx], k = `${sec}_${CBT.qIdx}`;
  CBT.visited[k] = true; const chosen = CBT.responses[k];
  document.getElementById('cbtQBox').innerHTML = `
    <div style="display:flex;justify-content:space-between;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-bottom:10px;">
      <b>${SEC_META[CBT.secIdx].name} — प्रश्न ${CBT.qIdx+1} / ${list.length}</b>
      <span class="badge b-info">+1 / ${CBT.neg>0?'-'+CBT.neg:'0'}</span>
    </div>
    <div style="font-size:15px;font-weight:600;margin-bottom:12px;">${item.q}</div>
    ${item.o.map((opt, idx) => `<div class="opt ${chosen===idx?'selected':''}" onclick="selectCBTOpt(${idx})"><input type="radio" name="cbtopt" ${chosen===idx?'checked':''} style="width:auto;"><span><b>(${idx+1})</b> ${opt}</span></div>`).join('')}`;
  document.getElementById('cbtPalette').innerHTML = list.map((_, idx) => {
    const pk = `${sec}_${idx}`, hasA = CBT.responses[pk] !== undefined, isM = !!CBT.marked[pk];
    let cls = 'p-btn';
    if (hasA && isM) cls += ' p-ansmark'; else if (isM) cls += ' p-mark'; else if (hasA) cls += ' p-ans'; else if (CBT.visited[pk]) cls += ' p-notans';
    if (idx === CBT.qIdx) cls += ' p-curr';
    return `<button class="${cls}" onclick="jumpCBTQ(${idx})">${idx+1}</button>`;
  }).join('');
}
function selectCBTOpt(idx) { CBT.responses[`${SEC_META[CBT.secIdx].key}_${CBT.qIdx}`] = idx; renderCBTQuestion(); }
function clearCurrAns() { const k = `${SEC_META[CBT.secIdx].key}_${CBT.qIdx}`; delete CBT.responses[k]; delete CBT.marked[k]; renderCBTQuestion(); }
function jumpCBTQ(idx) { CBT.qIdx = idx; renderCBTQuestion(); }
function saveAndNext() { delete CBT.marked[`${SEC_META[CBT.secIdx].key}_${CBT.qIdx}`]; nextCBTQ(); }
function markAndNext() { CBT.marked[`${SEC_META[CBT.secIdx].key}_${CBT.qIdx}`] = true; nextCBTQ(); }
function nextCBTQ() {
  const list = CBT.questions[SEC_META[CBT.secIdx].key] || [];
  if (CBT.qIdx < list.length - 1) CBT.qIdx++;
  else if (CBT.secIdx < SEC_META.length - 1) { CBT.secIdx++; CBT.qIdx = 0; renderCBTSecTabs(); }
  renderCBTQuestion();
}
function openSubmitModal() {
  let rows = '', totA = 0, totQ = 0;
  SEC_META.forEach(s => {
    const len = (CBT.questions[s.key]||[]).length; let ans = 0;
    for (let i=0;i<len;i++) if (CBT.responses[`${s.key}_${i}`] !== undefined) ans++;
    totA += ans; totQ += len;
    rows += `<tr><td>${s.name}</td><td>${len}</td><td>${ans}</td><td>${len-ans}</td></tr>`;
  });
  openModal(`<h3>📤 परीक्षा सबमिट पुष्टि</h3><table><tr><th>सेक्शन</th><th>कुल</th><th>उत्तर दिए</th><th>शेष</th></tr>${rows}<tr><th>कुल योग</th><th>${totQ}</th><th>${totA}</th><th>${totQ-totA}</th></tr></table><div class="alert a-warn">सबमिट करने के बाद आप दोबारा यह परीक्षा नहीं दे पाएँगे।</div><div style="display:flex;gap:8px;justify-content:flex-end;"><button class="btn btn-outline" onclick="closeModal()">वापस जाएँ</button><button class="btn btn-red" onclick="finalSubmitCBT()">✅ अंतिम सबमिट</button></div>`);
}
async function finalSubmitCBT() {
  closeModal(); clearInterval(CBT_TIMER);
  const res = await rpc('submitSundayExam', { rollNo: CBT.roll.RollNo, mockId: CBT.roll.MockId, responses: CBT.responses });
  if (!res.ok) return alert(res.error);
  document.getElementById('cbtHall').classList.add('hidden');
  document.getElementById('examDoneCard').innerHTML = `<h2>✅ परीक्षा सफलतापूर्वक एडमिन सर्वर पर जमा हो गई!</h2><div class="alert a-ok"><b>अभ्यर्थी:</b> ${CBT.student.Name} (${CBT.roll.RollNo})<br><b>पोस्ट:</b> ${CBT.student.PostFolder}<br><b>Attempt ID:</b> ${res.attemptId}<br>${res.message}</div><button class="btn btn-blue" onclick="showTab('home')">🏠 होम पर जाएँ</button>`;
  document.getElementById('examDoneCard').classList.remove('hidden'); CBT = null;
}

async function startDaily(subject) {
  const chosenDate = document.getElementById('dl_date').value || (PUBLIC_STATE ? PUBLIC_STATE.today : '');
  const bVal = document.getElementById('dl_bharti').value;
  const pVal = document.getElementById('dl_post').value;
  showLoader(true, `[${pVal}] दिनांक ${chosenDate} के 25 प्रश्न लोड हो रहे हैं...`);
  try {
    const res = await rpc('getDailyMiniTest', subject, chosenDate, bVal, pVal);
    if (!res.ok) return alert(res.error);
    const subName = SEC_META.find(s => s.key === subject)?.name || subject;
    DAILY = { subject, subName, dateKey: res.dateKey, bharti: bVal, postFolder: pVal, questions: res.questions, qIdx: 0, responses: {}, secondsLeft: 30*60 };
    document.getElementById('dailyMenuCard').classList.add('hidden');
    document.getElementById('dailyResultCard').classList.add('hidden');
    document.getElementById('dailyHall').classList.remove('hidden');
    document.getElementById('dlTitle').textContent = `⚡ ${pVal} — ${subName} (${res.dateKey})`;
    renderDailyQ();
    clearInterval(DL_TIMER);
    DL_TIMER = setInterval(() => {
      DAILY.secondsLeft--;
      const m = Math.floor(DAILY.secondsLeft/60), s = DAILY.secondsLeft%60;
      document.getElementById('dlTimer').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
      if (DAILY.secondsLeft <= 0) { clearInterval(DL_TIMER); submitDaily(); }
    }, 1000);
  } catch (e) {}
}
function renderDailyQ() {
  const item = DAILY.questions[DAILY.qIdx], ch = DAILY.responses[DAILY.qIdx];
  document.getElementById('dlQBox').innerHTML = `<div style="font-weight:700;margin-bottom:8px;">प्रश्न ${DAILY.qIdx+1} / ${DAILY.questions.length}</div><div style="font-size:15px;font-weight:600;margin-bottom:12px;">${item.q}</div>${item.o.map((opt, idx) => `<div class="opt ${ch===idx?'selected':''}" onclick="DAILY.responses[${DAILY.qIdx}]=${idx};renderDailyQ();"><input type="radio" ${ch===idx?'checked':''} style="width:auto;"><span><b>(${idx+1})</b> ${opt}</span></div>`).join('')}`;
  document.getElementById('dlPalette').innerHTML = DAILY.questions.map((_, i) => `<button class="p-btn ${DAILY.responses[i]!==undefined?'p-ans':''} ${i===DAILY.qIdx?'p-curr':''}" onclick="DAILY.qIdx=${i};renderDailyQ();">${i+1}</button>`).join('');
}
function dlMove(d) { const n = DAILY.qIdx + d; if (n >= 0 && n < DAILY.questions.length) { DAILY.qIdx = n; renderDailyQ(); } }
async function submitDaily() {
  clearInterval(DL_TIMER); let c = 0, w = 0;
  DAILY.questions.forEach((q, i) => { if (DAILY.responses[i] !== undefined) { if (Number(DAILY.responses[i]) === Number(q.ans)) c++; else w++; } });
  await rpc('submitDailyMiniTest', {
    regNo: document.getElementById('dl_reg').value.trim(),
    studentName: document.getElementById('dl_name').value.trim() || 'अभ्यर्थी',
    dateKey: DAILY.dateKey,
    subject: DAILY.subject,
    bharti: DAILY.bharti,
    postFolder: DAILY.postFolder,
    correct: c, wrong: w, score: c
  });
  document.getElementById('dailyHall').classList.add('hidden');
  const reviewHtml = DAILY.questions.map((q, i) => {
    const ch = DAILY.responses[i], ok = ch !== undefined && Number(ch) === Number(q.ans);
    return `<div style="border:1px solid var(--border);border-radius:8px;padding:10px;margin:8px 0;"><b>Q.${i+1}</b> ${q.q}<br><div style="margin-top:6px;">आपका उत्तर: <b>${ch!==undefined?q.o[ch]:'छोड़ा गया'}</b> | सही उत्तर: <b style="color:var(--green);">${q.o[q.ans]}</b> ${ch!==undefined?(ok?'✅':'❌'):'⚪'}</div><div class="sol-box"><b>📘 संपूर्ण हल:</b> ${q.sol || 'आधिकारिक उत्तर विकल्प '+(Number(q.ans)+1)+' है।'}</div></div>`;
  }).join('');
  document.getElementById('dailyResultCard').innerHTML = `<h2>⚡ परिणाम — ${DAILY.postFolder} (${DAILY.subName} • ${DAILY.dateKey})</h2><div class="grid g3"><div class="stat"><b>${c} / ${DAILY.questions.length}</b><span>सही</span></div><div class="stat"><b>${w}</b><span>गलत</span></div><div class="stat"><b>${DAILY.questions.length-c-w}</b><span>छोड़े गए</span></div></div><button class="btn btn-blue" style="margin:10px 0;" onclick="backToDailyMenu()">⬅ अन्य विषय या तारीख का टेस्ट दें</button>${reviewHtml}`;
  document.getElementById('dailyResultCard').classList.remove('hidden');
}
async function backToDailyMenu() {
  document.getElementById('dailyResultCard').classList.add('hidden');
  document.getElementById('dailyMenuCard').classList.remove('hidden');
  await refreshDailyArchiveForSelection();
}

async function loadAnswerKey() {
  const roll = document.getElementById('ak_roll').value.trim(), pass = document.getElementById('ak_pass').value.trim();
  if (!roll || !pass) return alert('रोल नंबर व पासवर्ड दर्ज करें।');
  const res = await rpc('fetchAnswerKeyAndResponse', roll, pass);
  if (!res.ok) return alert(res.error);
  LAST_KEY_DATA = res; renderAnswerKeyUI();
}
function renderAnswerKeyUI() {
  const d = LAST_KEY_DATA, att = d.attempt, objMap = {};
  d.myObjections.forEach(o => objMap[`${o.Section}_${o.QIndex}`] = o);
  let html = `<div class="card"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;"><h2 style="margin:0;border:none;">📄 रिस्पॉन्स शीट व फाइनल उत्तर कुंजी (${att.MockId})</h2><button class="btn btn-blue btn-sm no-print" onclick="window.print()">🖨️ प्रिंट करें</button></div><p><b>नाम:</b> ${att.StudentName} | <b>रोल:</b> ${att.RollNo} | <b>पोस्ट:</b> ${att.PostFolder||att.Recruitment} | <b>श्रेणी:</b> ${att.Category}</p><div class="grid g5"><div class="stat"><b>${att.Correct}</b><span>सही</span></div><div class="stat"><b>${att.Wrong}</b><span>गलत</span></div><div class="stat"><b>${att.Unattempted}</b><span>छोड़े</span></div><div class="stat"><b>-${att.NegativeMarks}</b><span>नेगेटिव</span></div><div class="stat"><b style="color:var(--green);">${att.FinalScore}</b><span>अंतिम अंक</span></div></div></div>`;
  if (d.myObjections.length) {
    html += `<div class="card"><h2>📋 मेरी दर्ज आपत्तियाँ</h2><div class="tbl-wrap"><table><tr><th>Obj ID</th><th>प्रश्न</th><th>आपत्ति</th><th>स्थिति</th><th>टिप्पणी</th></tr>${d.myObjections.map(o => `<tr><td><b>${o.ObjId}</b></td><td>${o.Section.toUpperCase()} Q.${Number(o.QIndex)+1}</td><td>${o.Nature}</td><td><span class="badge b-info">${o.Status}</span></td><td>${o.AdminRemark||'-'}</td></tr>`).join('')}</table></div></div>`;
  }
  SEC_META.forEach(sec => {
    const list = d.questions[sec.key] || [];
    html += `<div class="card"><h2>📚 ${sec.name}</h2>`;
    list.forEach((item, idx) => {
      const k = `${sec.key}_${idx}`, ch = att.Responses[k], existingObj = objMap[k];
      const statusBadge = item.bonus === true ? '<span class="badge b-warn">🎁 बोनस (+1)</span>'
        : (ch === undefined ? '<span class="badge">⚪ छोड़ा गया</span>'
        : (Number(ch) === Number(item.ans) ? '<span class="badge b-on">✅ सही</span>' : '<span class="badge b-off">❌ गलत</span>'));
      const revBadge = item.fromMiniMock ? ' <span class="badge b-purp">🔁 मिनी-मॉक रिविज़न</span>' : '';
      html += `<div style="border:1px solid var(--border);border-radius:8px;padding:12px;margin-bottom:10px;"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;"><b>Q.${idx+1}. ${item.q}</b> <div>${revBadge} ${statusBadge}</div></div><ol style="margin:6px 0 6px 18px;">${item.o.map((op, oi) => `<li style="${oi===Number(item.ans)?'color:var(--green);font-weight:700;':''}">${op} ${oi===Number(item.ans)?'✔ (सही उत्तर)':''} ${ch!==undefined && Number(ch)===oi?' 👈 (आपका उत्तर)':''}</li>`).join('')}</ol><div class="sol-box"><b>📘 संपूर्ण हल / व्याख्या:</b> ${item.sol || 'आधिकारिक उत्तर विकल्प '+(Number(item.ans)+1)+' है।'}</div>${d.objectionWindowOpen ? (existingObj ? `<div style="margin-top:8px;"><span class="badge b-info">✅ आपत्ति दर्ज (${existingObj.ObjId} — ${existingObj.Status})</span></div>` : `<button class="btn btn-amber btn-sm no-print" style="margin-top:8px;" onclick="openObjModal('${sec.key}',${idx})">⚠️ इस प्रश्न पर आपत्ति दर्ज करें</button>`) : ''}</div>`;
    });
    html += `</div>`;
  });
  const el = document.getElementById('keyContent'); el.innerHTML = html; el.classList.remove('hidden');
}
function openObjModal(sec, qIdx) {
  const item = LAST_KEY_DATA.questions[sec][qIdx];
  openModal(`<h3>⚠️ प्रश्न आपत्ति (${sec.toUpperCase()} — Q.${qIdx+1})</h3><div class="alert a-info">${item.q}<br><b>आधिकारिक उत्तर:</b> विकल्प ${Number(item.ans)+1} (${item.o[item.ans]})</div><label>आपत्ति का प्रकार</label><select id="ob_nat"><option>उत्तर कुंजी में उत्तर गलत है</option><option>प्रश्न गलत / अस्पष्ट है</option><option>एक से अधिक विकल्प सही हैं</option><option>सभी विकल्प गलत हैं</option><option>टाइपिंग / अनुवाद त्रुटि</option></select><label>आपके अनुसार सही विकल्प</label><select id="ob_claim"><option value="0">विकल्प 1 (${item.o[0]})</option><option value="1">विकल्प 2 (${item.o[1]})</option><option value="2">विकल्प 3 (${item.o[2]})</option><option value="3">विकल्प 4 (${item.o[3]})</option><option value="BONUS">प्रश्न रद्द करें (+1 बोनस अंक)</option></select><label>कारण व प्रमाण / संदर्भ *</label><textarea id="ob_rem" rows="3" placeholder="पुस्तक संदर्भ या हल लिखें..."></textarea><div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end;"><button class="btn btn-outline" onclick="closeModal()">रद्द करें</button><button class="btn btn-amber" onclick="submitObj('${sec}',${qIdx})">✅ आपत्ति सबमिट करें</button></div>`);
}
async function submitObj(sec, qIdx) {
  const rem = document.getElementById('ob_rem').value.trim();
  if (!rem) return alert('कृपया आपत्ति का कारण/प्रमाण लिखें।');
  const att = LAST_KEY_DATA.attempt, item = LAST_KEY_DATA.questions[sec][qIdx];
  const res = await rpc('raiseObjection', { mockId: att.MockId, rollNo: att.RollNo, regNo: att.RegNo, studentName: att.StudentName, section: sec, qIndex: qIdx, officialAns: item.ans, claimedAns: document.getElementById('ob_claim').value, nature: document.getElementById('ob_nat').value, remarks: rem });
  if (!res.ok) return alert(res.error);
  closeModal(); alert('आपत्ति दर्ज हो गई! ID: ' + res.objId + (res.note || '')); loadAnswerKey();
}

async function loadFinalResult() {
  const res = await rpc('fetchFinalResult', document.getElementById('rs_id').value.trim());
  if (!res.ok) return alert(res.error);
  let html = '';
  if (res.mine) {
    const m = res.mine;
    html += `<div class="card"><h2>🎖️ व्यक्तिगत स्कोरकार्ड — ${m.StudentName}</h2><table><tr><th>पंजीकरण / रोल</th><td>${m.RegNo} / <b>${m.RollNo}</b></td><th>पोस्ट / श्रेणी</th><td>${m.PostFolder||m.Recruitment} / <b>${m.Category}</b></td></tr><tr><th>सही / गलत / नेगेटिव</th><td>${m.Correct} / ${m.Wrong} / -${m.NegativeMarks}</td><th>अंतिम प्राप्तांक</th><td><b style="font-size:18px;">${m.FinalScore}</b> (कट-ऑफ: ${m.Cutoff})</td></tr><tr><th>परिणाम स्थिति</th><td colspan="3"><span class="badge ${m.Status==='QUALIFIED'?'b-on':'b-off'}">${m.Status}</span></td></tr></table></div>`;
  }
  html += `<div class="card"><h2>🏆 मेरिट लिस्ट</h2><div class="tbl-wrap"><table><tr><th>रैंक</th><th>रोल नंबर</th><th>नाम</th><th>पोस्ट</th><th>श्रेणी</th><th>अंक</th><th>स्थिति</th></tr>${res.merit.map((m, i) => `<tr><td><b>#${i+1}</b></td><td>${m.RollNo}</td><td>${m.StudentName}</td><td>${m.PostFolder||m.Recruitment}</td><td>${m.Category}</td><td><b>${m.FinalScore}</b></td><td><span class="badge ${m.Status==='QUALIFIED'?'b-on':'b-off'}">${m.Status}</span></td></tr>`).join('')}</table></div></div>`;
  const el = document.getElementById('resultContent'); el.innerHTML = html; el.classList.remove('hidden');
}

function showAdminSub(id, btn) {
  ['tracker','ai','controls','mocks','objs','email'].forEach(s => document.getElementById('adsub-' + s).classList.toggle('hidden', s !== id));
  document.querySelectorAll('#adminSubNav button').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}
async function refreshAdmin() {
  const res = await rpc('adminGetDashboard', ADMIN_PASS);
  if (!res.ok) return alert(res.error);
  ADMIN_DATA = res; renderAdminAll();
}
function renderAdminAll() {
  const d = ADMIN_DATA, s = d.settings, doneSet = new Set(d.attempts.map(a => a.RegNo));
  document.getElementById('adTrackerStats').innerHTML = `<div class="stat"><b>${d.students.length}</b><span>कुल फॉर्म भरे</span></div><div class="stat"><b style="color:var(--green);">${doneSet.size}</b><span>✅ एग्जाम पूर्ण</span></div><div class="stat"><b style="color:var(--amber);">${d.students.length - doneSet.size}</b><span>⏳ एग्जाम बाकी</span></div>`;
  renderAdminStudents();

  document.getElementById('aiHistCount').textContent = d.historyCount || 0;
  document.getElementById('aiDailyCount').textContent = (d.dailyBanks || []).length;
  document.getElementById('aiMockCount').textContent = (d.mocks || []).length;
  document.getElementById('ai_key').value = s.geminiApiKey || '';
  document.getElementById('ai_model').value = (s.geminiModel && s.geminiModel !== 'gemini-2.0-flash') ? s.geminiModel : 'gemini-3.8-flash';
  document.getElementById('ai_obj').value = s.aiAutoObjection || 'true';
  document.getElementById('ai_sun_date').value = PUBLIC_STATE.nextSunday;
  document.getElementById('adDailyTable').innerHTML = (d.dailyBanks && d.dailyBanks.length)
    ? `<table><tr><th>तिथि</th><th>भर्ती / पोस्ट</th><th>विषय</th><th>तैयार समय</th></tr>${d.dailyBanks.map(b => `<tr><td><b>${b.DateKey}</b></td><td>${b.PostFolder||b.Bharti||'-'}</td><td>${b.Subject.toUpperCase()}</td><td>${b.CreatedAt}</td></tr>`).join('')}</table>`
    : '<div class="alert a-info">अभी कोई दैनिक मिनी-मॉक बैंक नहीं बना है।</div>';

  if (document.getElementById('adBlueprintTable')) {
    document.getElementById('adBlueprintTable').innerHTML = (d.blueprints && d.blueprints.length)
      ? `<table><tr><th>भर्ती / पोस्ट</th><th>PDF फाइल</th><th>अपडेट समय</th><th>AI लेवल सारांश</th></tr>${d.blueprints.map(bp => `<tr><td><b>${bp.PostFolder}</b><br><small>${bp.Bharti}</small></td><td>${bp.FileName}</td><td>${bp.UpdatedAt}</td><td style="font-size:12px;">${String(bp.LevelAnalysis||'').slice(0,180)}...</td></tr>`).join('')}</table>`
      : '<div class="alert a-info" style="margin-top:8px;">अभी कोई सैंपल PDF अपलोड नहीं किया गया है।</div>';
  }

  document.getElementById('st_reg').value = s.registrationOpen || 'true';
  document.getElementById('st_admit').value = s.admitCardReleased || 'false';
  document.getElementById('st_key').value = s.answerKeyPublished || 'false';
  document.getElementById('st_obj').value = s.objectionWindowOpen || 'false';
  document.getElementById('st_res').value = s.resultPublished || 'false';
  document.getElementById('st_test').value = 'true';
  document.getElementById('st_url').value = s.portalUrl || 'https://rahul7830-stack.github.io/exam2026/';
  document.getElementById('st_pass').value = s.adminPassword || 'admin123';
  ['UR','OBC','EWS','SC','ST'].forEach(c => document.getElementById('c_'+c).value = s['cutoff_'+c] || 60);

  document.getElementById('emQuota').textContent = d.remainingEmailQuota >= 0 ? d.remainingEmailQuota : 'उपलब्ध';
  document.getElementById('em_on').value = s.emailEnabled || 'true';
  document.getElementById('em_daily').value = s.dailyAutoSend || 'true';
  document.getElementById('em_sender').value = s.senderName || 'Pariksha Setu';
  document.getElementById('adLogTable').innerHTML = (d.logs && d.logs.length)
    ? `<table><tr><th>समय</th><th>ईमेल</th><th>RegNo</th><th>उद्देश्य</th><th>स्थिति</th><th>विवरण</th></tr>${d.logs.map(l => `<tr><td>${l.SentAt}</td><td>${l.Email}</td><td>${l.RegNo}</td><td>${l.Purpose}</td><td><span class="badge ${l.Status==='SENT'?'b-on':'b-warn'}">${l.Status}</span></td><td style="font-size:11px;">${l.Detail}</td></tr>`).join('')}</table>`
    : '<div class="alert a-info">अभी कोई ईमेल लॉग नहीं है।</div>';

  document.getElementById('mk_date').value = PUBLIC_STATE.nextSunday;
  document.getElementById('mk_date2').value = PUBLIC_STATE.nextSunday;
  document.getElementById('adMockList').innerHTML = `<h4>सर्वर पर सेव्ड फुल मॉक (${d.mocks.length})</h4><table><tr><th>Mock ID</th><th>भर्ती / पोस्ट</th><th>शीर्षक</th><th>तिथि</th></tr>${d.mocks.map(m => `<tr><td><b>${m.MockId}</b></td><td>${m.PostFolder||m.Bharti||'-'}</td><td>${m.Title}</td><td>${m.ExamDate}</td></tr>`).join('')}</table>`;

  document.getElementById('adObjTable').innerHTML = d.objections.length
    ? `<table><tr><th>Obj ID</th><th>छात्र / रोल</th><th>प्रश्न</th><th>दावा व प्रमाण</th><th>स्थिति</th><th>कार्रवाई</th></tr>${d.objections.map(o => `<tr><td><b>${o.ObjId}</b></td><td>${o.StudentName}<br><small>${o.RollNo}</small></td><td>${o.MockId} | ${o.Section.toUpperCase()} Q.${Number(o.QIndex)+1}</td><td><b>${o.Nature}</b><br>दावा: ${o.ClaimedAns==='BONUS'?'+1 बोनस':'विकल्प '+(Number(o.ClaimedAns)+1)}<br><small>${o.Remarks}</small></td><td><span class="badge b-info">${o.Status}</span><br><small>${o.AdminRemark||''}</small></td><td style="display:flex;flex-wrap:wrap;gap:4px;"><button class="btn btn-blue btn-sm" onclick="aiReviewObj('${o.ObjId}')">🤖 AI जाँच</button><button class="btn btn-green btn-sm" onclick="adminActObj('${o.ObjId}','CHANGE_KEY')">उत्तर बदलें</button><button class="btn btn-purple btn-sm" onclick="adminActObj('${o.ObjId}','BONUS')">+1 बोनस</button><button class="btn btn-red btn-sm" onclick="adminActObj('${o.ObjId}','REJECT')">अस्वीकार</button></td></tr>`).join('')}</table>`
    : '<div class="alert a-info">अभी कोई प्रश्न आपत्ति प्राप्त नहीं हुई है।</div>';
}

function uploadSamplePdf() {
  const fileInput = document.getElementById('pdf_file');
  const file = fileInput && fileInput.files ? fileInput.files[0] : null;
  if (!file) return alert('कृपया पहले कोई PDF फाइल चुनें।');
  const b = document.getElementById('pdf_bharti').value;
  const p = document.getElementById('pdf_post').value;
  showLoader(true, `[${p}] के सैंपल PDF का AI स्तर विश्लेषण हो रहा है... कृपया 30–60 सेकंड प्रतीक्षा करें।`);
  const reader = new FileReader();
  reader.onload = async function(ev) {
    try {
      const res = await rpc('adminUploadSamplePdf', ADMIN_PASS, b, p, file.name, ev.target.result);
      alert(res.ok ? '✅ ' + res.message : '❌ ' + res.error);
      if (res.ok) { fileInput.value = ''; refreshAdmin(); }
    } catch (e) {}
  };
  reader.readAsDataURL(file);
}
```[cite: 2]

इसे कमिट करने के बाद 1–2 मिनट में `Ctrl + Shift + R` करके चेक कर लें—Admin Panel के **🤖 AI ऑटो-प्रश्न** टैब में सैंपल PDF अपलोड और तेज़ स्पीड दोनों काम करने लगेंगे।
function renderAdminStudents() {
  const d = ADMIN_DATA, q = (document.getElementById('adSearch').value||'').toLowerCase(), bFilt = document.getElementById('adFilterBharti').value, cat = document.getElementById('adFilterCat').value, ex = document.getElementById('adFilterExam').value;
  const attMap = {}, rollMap = {};
  d.attempts.forEach(a => attMap[a.RegNo] = a); d.rolls.forEach(r => rollMap[r.RegNo] = r);
  const list = d.students.filter(st => {
    const done = !!attMap[st.RegNo];
    if (bFilt && st.Bharti !== bFilt) return false;
    if (cat && st.Category !== cat) return false;
    if (ex === 'DONE' && !done) return false;
    if (ex === 'PENDING' && done) return false;
    if (q && !`${st.Name} ${st.RegNo} ${st.Mobile} ${st.Email} ${st.PostFolder||''} ${rollMap[st.RegNo]?.RollNo||''}`.toLowerCase().includes(q)) return false;
    return true;
  });
  document.getElementById('adStudentTable').innerHTML = `<table><tr><th>RegNo</th><th>रोल / पासवर्ड</th><th>नाम / पोस्ट</th><th>श्रेणी</th><th>मोबाइल / ईमेल</th><th>एग्जाम स्थिति</th><th>कार्रवाई</th></tr>${list.map(st => {
    const att = attMap[st.RegNo], rl = rollMap[st.RegNo];
    return `<tr><td><b>${st.RegNo}</b></td><td>${rl?rl.RollNo:'-'}<br><small>🔑 ${st.Password}</small></td><td><b>${st.Name}</b><br><small>${st.PostFolder||st.Recruitment}</small></td><td>${st.Category}</td><td>${st.Mobile}<br><small>${st.Email||'-'}</small></td><td>${att?`<span class="badge b-on">✅ पूर्ण (अंक: ${att.FinalScore})</span>`:`<span class="badge b-warn">⏳ बाकी</span>`}</td><td><button class="btn btn-red btn-sm" onclick="delStudent('${st.RegNo}')">🗑️ डिलीट</button></td></tr>`;
  }).join('')}</table>`;
}

async function delStudent(regNo) { if (!confirm(`छात्र ${regNo} को सर्वर से स्थायी रूप से हटाएँ?`)) return; const res = await rpc('adminDeleteStudent', ADMIN_PASS, regNo); if (res.ok) { alert('छात्र स्थायी रूप से डिलीट हो गया।'); refreshAdmin(); } }
async function saveAISettings() {
  const key = document.getElementById('ai_key').value.trim();
  if (!key) return alert('कृपया अपनी Gemini API Key पेस्ट करें।');
  const res = await rpc('adminSaveSettings', ADMIN_PASS, { geminiApiKey: key, geminiModel: document.getElementById('ai_model').value, aiAutoObjection: document.getElementById('ai_obj').value });
  if (res.ok) { alert('✅ Gemini API Key सर्वर पर सेव हो गई!'); refreshAdmin(); }
}
async function runDailyAI(force) {
  const b = document.getElementById('ai_bharti').value, p = document.getElementById('ai_post').value;
  showLoader(true, `[${p}] के 4 विषयों के नए प्रश्न तैयार हो रहे हैं... कृपया 30–60 सेकंड प्रतीक्षा करें।`);
  try { const res = await rpc('adminGenerateDailyNow', ADMIN_PASS, force, b, p); alert(res.ok ? '✅ '+res.message : '❌ '+res.error); refreshAdmin(); } catch (e) {}
}
async function runSundayAI() {
  const dt = document.getElementById('ai_sun_date').value || PUBLIC_STATE.nextSunday;
  const b = document.getElementById('ai_bharti').value, p = document.getElementById('ai_post').value;
  showLoader(true, `[${p}] का नया फुल मॉक तैयार हो रहा है... 45–90 सेकंड प्रतीक्षा करें।`);
  try { const res = await rpc('adminGenerateSundayNow', ADMIN_PASS, dt, b, p); alert(res.ok ? '✅ '+res.message : '❌ '+res.error); refreshAdmin(); } catch (e) {}
}
async function aiReviewObj(objId) { const res = await rpc('adminAIReviewObjection', ADMIN_PASS, objId); alert(res.ok ? '✅ AI निर्णय लागू: '+res.status : '❌ '+res.error); refreshAdmin(); }
async function saveAdminSettings() {
  const u = { registrationOpen: document.getElementById('st_reg').value, admitCardReleased: document.getElementById('st_admit').value, answerKeyPublished: document.getElementById('st_key').value, objectionWindowOpen: document.getElementById('st_obj').value, resultPublished: document.getElementById('st_res').value, testingMode: 'true', portalUrl: document.getElementById('st_url').value.trim(), adminPassword: document.getElementById('st_pass').value.trim() || 'admin123', cutoff_UR: document.getElementById('c_UR').value, cutoff_OBC: document.getElementById('c_OBC').value, cutoff_EWS: document.getElementById('c_EWS').value, cutoff_SC: document.getElementById('c_SC').value, cutoff_ST: document.getElementById('c_ST').value };
  const res = await rpc('adminSaveSettings', ADMIN_PASS, u);
  if (res.ok) { ADMIN_PASS = u.adminPassword; alert('✅ सेटिंग्स सेव हो गईं!'); PUBLIC_STATE = await rpc('getPublicState'); renderHome(); applyLocks(); }
}
async function saveEmailSettings() {
  const res = await rpc('adminSaveSettings', ADMIN_PASS, { emailEnabled: document.getElementById('em_on').value, dailyAutoSend: document.getElementById('em_daily').value, senderName: document.getElementById('em_sender').value.trim() || 'Pariksha Setu' });
  if (res.ok) alert('✅ फ्री Gmail ईमेल सेटिंग्स सेव हो गईं!');
}
async function sendTestEmail() {
  const to = document.getElementById('em_test_to').value.trim();
  if (!to) return alert('कृपया टेस्ट के लिए अपना ईमेल पता लिखें।');
  const res = await rpc('adminSendTestEmail', ADMIN_PASS, to);
  alert(res.ok ? '✅ टेस्ट बटन ईमेल सफलतापूर्वक भेजा गया!' : '❌ त्रुटि: ' + (res.detail || res.error));
  refreshAdmin();
}
async function enableTriggers() { const res = await rpc('setupAutoServerTriggers', ADMIN_PASS); alert(res.ok ? '✅ '+res.message : '❌ '+res.error); }
async function manualDailySend() { if (!confirm('सभी छात्रों को अभी दैनिक टेस्ट बटन ईमेल भेजें?')) return; const res = await rpc('adminTriggerDailyManual', ADMIN_PASS); alert(res.ok ? `कुल: ${res.total} | भेजे गए: ${res.sent}` : res.error); refreshAdmin(); }
async function manualSatSend() { if (!confirm('सभी छात्रों को अभी फुल मॉक Auto-Fill बटन ईमेल भेजें?')) return; const res = await rpc('adminTriggerSaturdayManual', ADMIN_PASS); alert(res.ok ? `कुल ${res.total} | भेजे गए: ${res.sent}` : res.error); refreshAdmin(); }
async function uploadSet1ToServer() { const dt = document.getElementById('mk_date').value || PUBLIC_STATE.nextSunday; const res = await rpc('adminCreateMock', ADMIN_PASS, 'CRPF ट्रेड्समैन — फुल मॉक #1 (Set 1)', dt, SET1_QUESTIONS, 'DEFENCE', 'CRPF - Constable (Tradesmen)'); if (res.ok) { alert(`✅ Set 1 लोड हो गया (${res.mockId})!`); refreshAdmin(); } }
async function uploadCustomMock() {
  try {
    const qObj = JSON.parse(document.getElementById('mk_json').value.trim());
    const b = document.getElementById('mk_bharti').value, p = document.getElementById('mk_post').value;
    const res = await rpc('adminCreateMock', ADMIN_PASS, document.getElementById('mk_title').value.trim(), document.getElementById('mk_date2').value||PUBLIC_STATE.nextSunday, qObj, b, p);
    if (res.ok) { alert(`✅ नया मॉक (${res.mockId}) [${p}] फोल्डर में जुड़ गया!`); refreshAdmin(); }
  } catch (e) { alert('JSON गलत है: '+e.message); }
}
async function adminActObj(objId, action) {
  let newAns = 0;
  if (action === 'CHANGE_KEY') { const v = prompt('नया सही विकल्प (1, 2, 3 या 4):'); if (!['1','2','3','4'].includes(v)) return; newAns = Number(v) - 1; }
  const rem = prompt('एडमिन टिप्पणी:') || '';
  const res = await rpc('adminResolveObjection', ADMIN_PASS, objId, action, newAns, rem);
  if (res.ok) { alert('✅ आपत्ति निस्तारित और अंक अपडेट!'); refreshAdmin(); }
}
function exportStudentsCSV() {
  const rows = [['RegNo','Bharti','PostFolder','Name','FatherName','Category','Mobile','Email','Password']];
  ADMIN_DATA.students.forEach(s => rows.push([s.RegNo,s.Bharti,s.PostFolder,s.Name,s.FatherName,s.Category,s.Mobile,s.Email,s.Password]));
  const csv = '\uFEFF' + rows.map(r => r.map(x => `"${String(x||'').replace(/"/g,'""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8;'})); a.download = 'pariksha_setu_students.csv'; a.click();
}

const SET1_QUESTIONS = {
  gk: [
    {q:"ध्वनि उत्पन्न होने का मुख्य कारण क्या है?",o:["चुंबकत्व","प्रकाश","ऊष्मा","कंपन"],ans:3,sol:"किसी वस्तु में कंपन (Vibration) से माध्यम के कणों में ध्वनि तरंगें उत्पन्न होती हैं।"},
    {q:"बेकिंग सोडा (सोडियम हाइड्रोजन कार्बोनेट) के औद्योगिक विनिर्माण के लिए कौन-सा प्रक्रम उत्तरदायी है?",o:["सॉल्वे प्रक्रम (Solvay process)","हाबर प्रक्रम","संपर्क प्रक्रम","हॉल-हेरॉल्ट प्रक्रम"],ans:0,sol:"सॉल्वे प्रक्रम द्वारा NaCl, NH₃, H₂O और CO₂ से बेकिंग सोडा बनाया जाता है।"},
    {q:"24 से 26 अप्रैल 2026 तक आयोजित 'नेशनल फेडरेशन कप' के 24वें संस्करण की मेजबानी किस राज्य ने की थी?",o:["गुजरात","कर्नाटक","केरल","तमिलनाडु"],ans:1,sol:"24वें नेशनल फेडरेशन कप (अप्रैल 2026) की मेजबानी कर्नाटक ने की थी।"},
    {q:"आदिवासी समुदायों के बीच 1922-23 में हुआ 'देवी आंदोलन' मुख्य रूप से किस राज्य में हुआ था?",o:["गुजरात","ओडिशा","मध्य प्रदेश","राजस्थान"],ans:0,sol:"देवी आंदोलन 1922-23 में दक्षिण गुजरात के आदिवासी क्षेत्रों में हुआ था।"},
    {q:"1998 में आरंभ की गई किसान क्रेडिट कार्ड (KCC) स्कीम का प्राथमिक उद्देश्य क्या है?",o:["कृषि उपज के लिए गारंटीकृत मूल्य","निःशुल्क कृषि निविष्टियाँ","सिंगल-विंडो से किसानों को पर्याप्त व यथासमय बैंक ऋण","ग्रामीण रोजगार गारंटी"],ans:2,sol:"KCC योजना अगस्त 1998 में किसानों को समय पर सस्ता व पर्याप्त बैंक ऋण देने हेतु शुरू हुई।"},
    {q:"19वीं शताब्दी के आरंभ में भारत में 'आत्मीय सभा' की स्थापना किसने की थी?",o:["ईश्वर चंद्र विद्यासागर","दयानंद सरस्वती","देबेंद्रनाथ टैगोर","राजा राम मोहन राय"],ans:3,sol:"राजा राम मोहन राय ने 1815 में कलकत्ता में आत्मीय सभा की स्थापना की थी।"},
    {q:"भारत के किस शास्त्रीय नृत्य की उत्पत्ति केरल में हुई और यह लास्य परंपरा के लिए प्रसिद्ध है?",o:["सत्रिया","मोहिनीअट्टम","मणिपुरी","भरतनाट्यम"],ans:1,sol:"मोहिनीअट्टम केरल का शास्त्रीय नृत्य है जो कोमल लास्य शैली हेतु प्रसिद्ध है।"},
    {q:"किस विधान के अंतर्गत लोक अदालतों को वैधानिक दर्जा प्रदान किया गया है?",o:["सिविल प्रक्रिया संहिता, 1908","माध्यस्थम् अधिनियम, 1996","विधिक सेवा प्राधिकरण अधिनियम, 1987","उपभोक्ता संरक्षण अधिनियम, 2019"],ans:2,sol:"विधिक सेवा प्राधिकरण अधिनियम, 1987 द्वारा लोक अदालतों को वैधानिक दर्जा मिला।"},
    {q:"भारत में प्रथम राष्ट्रीय कृषि नीति (NAP) किस वर्ष घोषित की गई थी?",o:["2000","2003","1999","1997"],ans:0,sol:"भारत की पहली राष्ट्रीय कृषि नीति (NAP) जुलाई 2000 में घोषित की गई थी।"},
    {q:"पिथौरा चित्रकला पारंपरिक रूप से गुजरात के किस समुदाय से संबंधित है?",o:["राठवा समुदाय","वारली समुदाय","मधुबनी समुदाय","गोंड समुदाय"],ans:0,sol:"पिथौरा चित्रकला गुजरात के राठवा आदिवासी समुदाय की पारंपरिक लोक कला है।"},
    {q:"भारतीय संविधान की आठवीं अनुसूची का प्राथमिक संबंध किससे है?",o:["क्षेत्रीय भाषाओं के संवैधानिक अधिकार","सरकारी नौकरियों में भाषा कोटा","आधिकारिक प्रयोजनों के लिए भाषाओं की मान्यता","शिक्षा का माध्यम विनियमित करना"],ans:2,sol:"आठवीं अनुसूची में आधिकारिक प्रयोजनों हेतु मान्यता प्राप्त 22 भारतीय भाषाएँ हैं।"},
    {q:"स्वतंत्र भारत की प्रथम बहुउद्देशीय नदी घाटी परियोजना कौन-सी है?",o:["टिहरी परियोजना","सरदार सरोवर परियोजना","नाथपा झाकड़ी परियोजना","दामोदर घाटी परियोजना"],ans:3,sol:"दामोदर घाटी परियोजना (1948) स्वतंत्र भारत की प्रथम बहुउद्देशीय नदी घाटी परियोजना है।"},
    {q:"भीतरी स्तंभ शिलालेख के अनुसार हूणों को हराने का श्रेय किस गुप्त शासक को है?",o:["समुद्रगुप्त","कुमारगुप्त प्रथम","चंद्रगुप्त द्वितीय","स्कंदगुप्त"],ans:3,sol:"भीतरी स्तंभ लेख में स्कंदगुप्त द्वारा हूणों को पराजित करने का उल्लेख है।"},
    {q:"मटर के पादपों पर प्रयोगों के लिए किसे 'आनुवंशिकी का जनक' कहा जाता है?",o:["जेम्स वॉटसन","ग्रेगोर मेंडल","लुई पाश्चर","चार्ल्स डार्विन"],ans:1,sol:"ग्रेगोर मेंडल ने मटर के पौधों पर प्रयोग कर आनुवंशिकता के नियम दिए।"},
    {q:"भारत में राज्य मंत्रियों को पद की शपथ कौन दिलाता है?",o:["उच्च न्यायालय का मुख्य न्यायाधीश","राज्य का राज्यपाल","भारत का प्रधानमंत्री","भारत का राष्ट्रपति"],ans:1,sol:"अनुच्छेद 164(3) के अनुसार राज्य मंत्रियों को पद की शपथ राज्यपाल दिलाता है।"},
    {q:"निम्नलिखित में से कौन-सा लैगून भारत के पूर्वी तटीय मैदान के किनारे स्थित है?",o:["लोकटक झील","पुलिकट झील","डल झील","वुलर झील"],ans:1,sol:"पुलिकट झील पूर्वी तट (आंध्र प्रदेश–तमिलनाडु सीमा) पर स्थित खारे पानी की लैगून झील है।"},
    {q:"जुलाई 2026 में किस भारतीय संगठन ने गगनयान क्रू मॉड्यूल के प्रमुख योग्यता परीक्षण पूरे किए?",o:["DRDO","ISRO","BARC","HAL"],ans:1,sol:"गगनयान मानव अंतरिक्ष मिशन के क्रू मॉड्यूल परीक्षण ISRO द्वारा संचालित होते हैं।"},
    {q:"तमिलनाडु में पोंगल का कौन-सा दिन मवेशियों के सम्मान व जल्लीकट्टू के लिए मनाया जाता है?",o:["थाई पोंगल","मट्टू पोंगल","कानुम पोंगल","भोगी"],ans:1,sol:"मट्टू पोंगल के दिन मवेशियों की पूजा और जल्लीकट्टू का आयोजन होता है।"},
    {q:"भारत के राष्ट्रीय प्रतीक के रूप में किस स्मारक की मूर्ति को अपनाया गया था?",o:["वडनगर का कीर्ति तोरण","सारनाथ में अशोक का सिंह स्तंभ","महाबलीपुरम का रथ मंदिर","सांची का स्तूप"],ans:1,sol:"26 जनवरी 1950 को सारनाथ के अशोक सिंह स्तंभ शीर्ष को राष्ट्रीय प्रतीक अपनाया गया।"},
    {q:"भारत सरकार अधिनियम, 1858 के तहत गवर्नर-जनरल को कौन-सी नई उपाधि दी गई थी?",o:["भारत के वायसराय","भारत के उच्चायुक्त","प्रेसीडेंट ऑफ बोर्ड ऑफ कंट्रोल","सेक्रेटरी ऑफ स्टेट"],ans:0,sol:"1858 के अधिनियम के तहत गवर्नर-जनरल को 'भारत का वायसराय' कहा गया।"},
    {q:"भारतीय संविधान के अनुच्छेद 51A के अंतर्गत किस विषय को शामिल किया गया है?",o:["मौलिक अधिकार","नीति निर्देशक सिद्धांत","मौलिक कर्तव्य","आपात उपबंध"],ans:2,sol:"42वें संविधान संशोधन (1976) द्वारा अनुच्छेद 51A में मौलिक कर्तव्य जोड़े गए।"},
    {q:"1867 में बॉम्बे में 'प्रार्थना समाज' की स्थापना किसने की थी?",o:["के.टी. तेलंग","आर.जी. भंडारकर","न्यायमूर्ति एम.जी. रानाडे","डॉ. आत्माराम पांडुरंग"],ans:3,sol:"प्रार्थना समाज की स्थापना 1867 में बॉम्बे में डॉ. आत्माराम पांडुरंग ने की थी।"},
    {q:"प्लासी के युद्ध (1757) के बाद बंगाल का गवर्नर किसे नियुक्त किया गया था?",o:["वॉरेन हेस्टिंग्स","लॉर्ड कॉर्नवालिस","रॉबर्ट क्लाइव","लॉर्ड डलहौजी"],ans:2,sol:"1757 के प्लासी युद्ध के बाद रॉबर्ट क्लाइव बंगाल के पहले गवर्नर बने।"},
    {q:"जुलाई 2026 में उत्तर रेलवे के किस खंड पर भारत की पहली स्वदेशी हाइड्रोजन ट्रेन का उद्घाटन हुआ?",o:["रेवाड़ी-रोहतक खंड","पानीपत-करनाल खंड","जींद-सोनीपत खंड","अम्बाला-कालका खंड"],ans:2,sol:"उत्तर रेलवे के जींद–सोनीपत खंड पर भारत की पहली स्वदेशी हाइड्रोजन ट्रेन चली।"},
    {q:"2022 में प्रत्येक जिले में 75 जल निकायों के कायाकल्प के लिए कौन-सा मिशन शुरू हुआ?",o:["अटल भूजल योजना","जल जीवन मिशन","मिशन अमृत सरोवर","नमामि गंगे"],ans:2,sol:"24 अप्रैल 2022 को प्रत्येक जिले में 75 जल निकायों हेतु 'मिशन अमृत सरोवर' शुरू हुआ।"}
  ],
  math: [
    {q:"A किसी कार्य को 11 दिन में पूरा कर सकता है। 4 दिन कार्य करने के बाद कितना भाग शेष रहेगा?",o:["4/11","7/11","6/11","5/11"],ans:1,sol:"4 दिन का कार्य = 4/11। शेष कार्य = 1 - 4/11 = 7/11।"},
    {q:"एक कुआँ 21 m गहरा और व्यास 6 m है। ₹19/m² की दर से आंतरिक वक्र पृष्ठ पर प्लास्टर की लागत क्या होगी? (π=22/7)",o:["₹7,542","₹6,524","₹7,524","₹5,324"],ans:2,sol:"r=3 m, h=21 m। वक्र पृष्ठ = 2×(22/7)×3×21 = 396 m²। लागत = 396×19 = ₹7,524।"},
    {q:"10² + √(7²) - 5√16 - 2 का मान ज्ञात कीजिए।",o:["80","85","76","78"],ans:1,sol:"100 + 7 - 20 - 2 = 85।"},
    {q:"₹18/kg वाली 4 kg चीनी को ₹22/kg वाली 6 kg चीनी में मिलाने पर मिश्रण का प्रति kg मूल्य क्या होगा?",o:["₹21.2","₹19.5","₹20.4","₹22"],ans:2,sol:"कुल लागत = 72 + 132 = ₹204। कुल वजन = 10 kg। औसत = 204/10 = ₹20.4।"},
    {q:"एक स्कूल चुनाव में कुल 500 वोट हैं। यदि उम्मीदवार A को 60% वोट मिले, तो उसे कितने वोट मिले?",o:["300","100","250","200"],ans:0,sol:"500 × 60 / 100 = 300 वोट।"},
    {q:"एक कार 4 घंटे में 240 km चलती है। चाल 20 km/h बढ़ाने पर वही दूरी कितने समय में तय होगी?",o:["6 घंटे","4 घंटे","3 घंटे","5 घंटे"],ans:2,sol:"चाल = 240/4 = 60 km/h। नई चाल = 80 km/h। समय = 240/80 = 3 घंटे।"},
    {q:"एक शंकु की त्रिज्या 10 cm व वक्र पृष्ठीय क्षेत्रफल 260π cm² है। आयतन (cm³ में) ज्ञात कीजिए।",o:["900π","850π","800π","750π"],ans:2,sol:"π×10×l = 260π ⇒ l=26। h = √(26²-10²) = 24। आयतन = (1/3)π×100×24 = 800π।"},
    {q:"रवि और सिमरन क्रमशः ₹6,000 और ₹9,000 निवेश करते हैं। ₹4,500 के लाभ में सिमरन का हिस्सा कितना है?",o:["₹3,000","₹1,800","₹2,250","₹2,700"],ans:3,sol:"अनुपात 2:3 ⇒ सिमरन = (3/5) × 4500 = ₹2,700।"},
    {q:"8 पैंट (₹300 प्रत्येक) की कीमत में 6 शर्ट खरीदकर प्रत्येक शर्ट ₹400 में बेची जाती है। 1 शर्ट पर लाभ?",o:["₹200","₹250","न लाभ, न हानि","₹150"],ans:2,sol:"1 शर्ट का क्रय मूल्य = 2400/6 = ₹400; विक्रय मूल्य = ₹400 ⇒ न लाभ, न हानि।"},
    {q:"एक टैंक में 80 लीटर जल है। मात्रा 25% बढ़कर फिर 20% घट जाए, तो अंतिम मात्रा कितनी होगी?",o:["80 लीटर","70 लीटर","100 लीटर","60 लीटर"],ans:0,sol:"80 × 1.25 × 0.80 = 80 लीटर।"},
    {q:"यदि किसी घन का आयतन 1331 cm³ है, तो उसका संपूर्ण पृष्ठीय क्षेत्रफल ज्ञात कीजिए।",o:["724 cm²","720 cm²","722 cm²","726 cm²"],ans:3,sol:"भुजा a = ∛1331 = 11 cm। क्षेत्रफल = 6 × 11² = 726 cm²।"},
    {q:"किस मूलधन पर 12% वार्षिक दर से 4 वर्ष में साधारण ब्याज ₹840 प्राप्त होगा?",o:["₹403.2","₹875","₹3,500","₹1,750"],ans:3,sol:"P = (840 × 100) / (12 × 4) = ₹1,750।"},
    {q:"'1 खरीदें, 3 निःशुल्क' ऑफर में 1 नोटबुक ₹15 की है। 12 नोटबुक की क्रय लागत क्या होगी?",o:["₹30","₹15","₹60","₹45"],ans:3,sol:"₹15 में 4 नोटबुक ⇒ 12 नोटबुक = 3 सेट = 3 × 15 = ₹45।"},
    {q:"तीन सिग्नल 40, 50 और 100 सेकंड पर लाल होते हैं। 10:15:20 AM के बाद वे अगली बार कब एक साथ लाल होंगे?",o:["10:17:00 AM","10:15:40 AM","10:16:00 AM","10:18:40 AM"],ans:3,sol:"LCM(40,50,100) = 200 सेकंड = 3 मि 20 से। 10:15:20 + 3:20 = 10:18:40 AM।"},
    {q:"एक चतुर्भुज के विकर्ण समकोण पर काटते हैं और लंबाई 12 cm व 16 cm है। क्षेत्रफल ज्ञात कीजिए।",o:["96 cm²","14 cm²","98 cm²","16 cm²"],ans:0,sol:"क्षेत्रफल = (1/2) × 12 × 16 = 96 cm²।"},
    {q:"दो मिश्रातुओं (60 यूनिट प्रत्येक) में टिन व लोहा 1:2 और 2:3 है। टिन की कुल मात्रा?",o:["44 यूनिट","41 यूनिट","42 यूनिट","43 यूनिट"],ans:0,sol:"60×(1/3) + 60×(2/5) = 20 + 24 = 44 यूनिट।"},
    {q:"यदि विक्रय मूल्य तीन गुना कर दें तो लाभ पाँच गुना हो जाता है। मूल लाभ प्रतिशत?",o:["100%","75%","50%","80%"],ans:0,sol:"3SP - CP = 5(SP - CP) ⇒ 4CP = 2SP ⇒ SP = 2CP ⇒ 100% लाभ।"},
    {q:"5/2 + [1 / (1 + 5/9)] - 2/3 का मान ज्ञात कीजिए।",o:["52/21","45/29","55/26","59/13"],ans:0,sol:"5/2 + 9/14 - 2/3 = (105 + 27 - 28)/42 = 104/42 = 52/21।"},
    {q:"200 m ट्रेन X खंभे को 10 s में व 150 m ट्रेन Y 15 s में पार करती है। एक ही दिशा में X, Y को कितने समय में पार करेगी?",o:["20 सेकंड","40 सेकंड","35 सेकंड","10 सेकंड"],ans:2,sol:"सापेक्ष चाल = 20 - 10 = 10 m/s। दूरी = 350 m। समय = 350/10 = 35 सेकंड।"},
    {q:"₹5,000 पर 8% वार्षिक दर से 2 वर्ष के चक्रवृद्धि व साधारण ब्याज का अंतर कितना है?",o:["₹58","₹32","₹25","₹80"],ans:1,sol:"अंतर = 5000 × (8/100)² = ₹32।"},
    {q:"₹4,000 के बिल पर 75% एकल छूट और 50% व 25% की क्रमागत छूट की राशि में अंतर?",o:["₹400","₹600","₹700","₹500"],ans:3,sol:"क्रमागत छूट = 62.5%। अंतर = 12.5%। 4000 का 12.5% = ₹500।"},
    {q:"एक ट्रेन 1 घंटे 20 मिनट में 96 km चलती है, फिर चाल 25% बढ़ाकर 2 घंटे चलती है। कुल दूरी?",o:["266 km","260 km","276 km","192 km"],ans:2,sol:"चाल = 96/(4/3) = 72 km/h। नई चाल = 90 km/h। कुल दूरी = 96 + 180 = 276 km।"},
    {q:"30% हानि पर जैकेट बेचने की बजाय ₹210 अधिक में बेचने पर 5% लाभ होता। क्रय मूल्य?",o:["₹900","₹700","₹800","₹600"],ans:3,sol:"35% = ₹210 ⇒ 100% = (210/35)×100 = ₹600।"},
    {q:"मासिक आय ₹5,500 में से 18% बचत होती है। मासिक व्यय कितना है?",o:["₹4,600","₹4,700","₹4,510","₹4,320"],ans:2,sol:"व्यय = 5500 × 82% = ₹4,510।"},
    {q:"₹1,200 की जैकेट पर पहले 10% वृद्धि और फिर 20% छूट दी जाती है। अंतिम कीमत?",o:["₹960","₹1,200","₹1,056","₹1,296"],ans:2,sol:"1200 × 1.10 × 0.80 = ₹1,056।"}
  ],
  reasoning: [
    {q:"श्रृंखला में '?' के स्थान पर क्या आएगा? 1, 4, 10, 19, 31, ?",o:["55","46","49","42"],ans:1,sol:"अंतर +3, +6, +9, +12, +15 ⇒ 31 + 15 = 46।"},
    {q:"किसी कूट में 'BEAM' = '4187' और 'SAME' = '1247' है। 'S' का कूट क्या है?",o:["2","1","7","4"],ans:0,sol:"E, A, M के कूट 4, 1, 7 हैं; अतः 'S' का कूट 2 है।"},
    {q:"अंग्रेजी वर्णमाला क्रम के आधार पर असंगत अक्षर-समूह चुनिए:",o:["MNP","JLM","STV","DEG"],ans:1,sol:"बाकी में (+1,+2) पैटर्न है, जबकि JLM में (+2,+1) है।"},
    {q:"PQRN : QRSO :: YZAW : ZABX :: TUVR : ?",o:["UVVS","UVWS","UWVA","UUVS"],ans:1,sol:"हर अक्षर में +1 जोड़ने पर TUVR → UVWS।"},
    {q:"वर्णमाला क्रम के आधार पर असंगत चुनिए:",o:["RQT","HGJ","JIL","LLN"],ans:3,sol:"बाकी में (-1,+3) है, जबकि LLN में (0,+2) है।"},
    {q:"12 : 41 :: 18 : 59 :: 25 : ?",o:["75","80","78","85"],ans:1,sol:"(n × 3) + 5 ⇒ 25 × 3 + 5 = 80।"},
    {q:"कथन: सभी पतंग बग हैं। कोई पतंग पेंसिल नहीं है। निष्कर्ष (I): कुछ पेंसिल बग नहीं हैं। (II): कुछ बग पेंसिल नहीं हैं।",o:["न तो (I) न ही (II)","केवल निष्कर्ष (II)","दोनों","केवल निष्कर्ष (I)"],ans:1,sol:"बग का पतंग वाला भाग पेंसिल नहीं हो सकता, अतः केवल (II) सत्य है।"},
    {q:"श्रृंखला TKLMNSTUAKCDZNBIEHIL में बाएं से 6ठे और दाएं से 7वें अक्षर के बीच वर्णमाला में कितने अक्षर हैं?",o:["छह","सात","चार","पाँच"],ans:2,sol:"बाएं से 6ठा S(19), दाएं से 7वां N(14)। बीच में O, P, Q, R (4 अक्षर) हैं।"},
    {q:"श्रृंखला में '?' के स्थान पर क्या आएगा? 10, 15, 22, 32, 46, ?",o:["60","62","64","65"],ans:3,sol:"अंतर 5, 7, 10, 14, 19 ⇒ 46 + 19 = 65।"},
    {q:"SH 18 : VG 9 :: MU 29 : PT 20 :: PM 5 : ?",o:["SK -8","RK -4","SL -4","RL -8"],ans:2,sol:"P+3=S, M-1=L, 5-9=-4 ⇒ SL -4।"},
    {q:"P, Q की बहन है। Q, R का पुत्र है। R, S का पति है। S, T की पुत्री है। P का T से क्या संबंध है?",o:["पुत्र की पुत्री","पुत्री का पुत्र","पुत्री की पुत्री","पुत्र का पुत्र"],ans:2,sol:"P, S की पुत्री है और S, T की पुत्री है ⇒ पुत्री की पुत्री।"},
    {q:"सोम से रवि 7 परीक्षाएँ: M रविवार, M व C के बीच 2, L व C के बीच 2, K की N से पहले व D की N के ठीक बाद, E व D के बीच 2। बुधवार को किसकी परीक्षा है?",o:["L","M","E","C"],ans:2,sol:"क्रम: सोम-L, मंगल-K, बुध-E, गुरु-C, शुक्र-N, शनि-D, रवि-M ⇒ बुधवार को E।"},
    {q:"C, D, E, F, G, H, I गोल मेज पर केंद्र की ओर बैठे हैं। G, H व C का पड़ोसी; C, I के बाएँ तीसरे; D, I के ठीक बाएँ; F, C का पड़ोसी नहीं। E के दाएँ दूसरे कौन है?",o:["H","C","I","F"],ans:2,sol:"दक्षिणावर्त क्रम: I-D-E-C-G-H-F। E के दाएँ दूसरे स्थान पर I है।"},
    {q:"शब्द TRIPTAN में स्वर (+1) व व्यंजन (-1) बदलें, तो कितने अक्षर ठीक दो बार आएँगे?",o:["3","1","0","2"],ans:1,sol:"नया शब्द: SQJOSBM। केवल 'S' (1 अक्षर) दो बार आया है।"},
    {q:"यदि A = ÷, B = ×, C = +, D = -, तो 70 A 7 C 14 B 5 D 15 = ?",o:["65","50","41","80"],ans:0,sol:"70÷7 + 14×5 - 15 = 10 + 70 - 15 = 65।"},
    {q:"COW WIG FIN POD में दाएँ से दूसरे शब्द के पहले अक्षर (F) व बाएँ से पहले शब्द के दूसरे अक्षर (O) के बीच वर्णमाला में कितने अक्षर हैं?",o:["7","11","8","9"],ans:2,sol:"F(6) और O(15) के बीच 15 - 6 - 1 = 8 अक्षर हैं।"},
    {q:"श्रृंखला पूर्ण करें: SXP 7, QVN 10, OTL 13, MRJ 16, ?",o:["KPH 19","MPF 18","IPH 22","LQJ 19"],ans:0,sol:"अक्षर -2 और संख्या +3 ⇒ KPH 19।"},
    {q:"251, 473, 346, 744, 976 में सबसे बड़ी संख्या के तीसरे अंक व सबसे छोटी के पहले अंक का योग?",o:["7","8","9","11"],ans:1,sol:"976 का तीसरा अंक 6 + 251 का पहला अंक 2 = 8।"},
    {q:"रोहन उत्तर 10 m, दाएँ 5 m, दाएँ 10 m, बाएँ 5 m चलता है। प्रारंभिक बिंदु से दूरी व दिशा?",o:["पश्चिम 10 m","पूर्व 10 m","पूर्व 20 m","पश्चिम 20 m"],ans:1,sol:"उत्तर-दक्षिण निरस्त; पूर्व में 5 + 5 = 10 m।"},
    {q:"6 : 36 :: 11 : 71 :: 14 : ?",o:["92","94","97","90"],ans:0,sol:"(n × 7) - 6 ⇒ 14 × 7 - 6 = 92।"},
    {q:"5213764 के सम अंकों में 3 व विषम में 2 जोड़ने पर पहले और अंतिम अंक का योग?",o:["14","12","16","18"],ans:0,sol:"(5+2) + (4+3) = 7 + 7 = 14।"},
    {q:"67529841 के अंकों को आरोही क्रम में सजाने पर बाएँ से तीसरे और दाएँ से दूसरे अंक का योग?",o:["10","12","9","11"],ans:1,sol:"1,2,4,5,6,7,8,9 ⇒ 4 + 8 = 12।"},
    {q:"श्रृंखला में '?' के स्थान पर क्या आएगा? 37, 66, 95, 124, 153, ?",o:["180","181","182","184"],ans:2,sol:"हर पद में +29 ⇒ 153 + 29 = 182।"},
    {q:"51 : 148 :: 49 : 142 :: 70 : ?",o:["203","205","208","201"],ans:1,sol:"(n × 3) - 5 ⇒ 70 × 3 - 5 = 205।"},
    {q:"8 : 43 :: 13 : 68 :: 18 : ?",o:["103","98","93","107"],ans:2,sol:"(n × 5) + 3 ⇒ 18 × 5 + 3 = 93।"}
  ],
  hindi: [
    {q:"'ठाठ' के पर्यायवाची शब्द कौन-से हैं?",o:["साधन, साधना, सेवा","झगड़ा, विवाद, संघर्ष","आडम्बर, सजावट, वैभव","परिश्रम, लगन, ईमानदारी"],ans:2,sol:"'ठाठ' के पर्यायवाची आडम्बर, सजावट और वैभव हैं।"},
    {q:"'रीना बाजार जा रही थी।' का भविष्य काल में सही रूप है—",o:["रीना बाजार जाएगी।","रीना बाजार जा रही है।","रीना बाजार जाती है।","रीना बाजार गई।"],ans:0,sol:"भविष्य काल में 'जाएगी' क्रिया रूप प्रयुक्त होता है।"},
    {q:"इनमें से 'फूल' के अर्थ में किसका प्रयोग नहीं होगा?",o:["पल्लवी","सुमन","पुष्प","गुल"],ans:0,sol:"पल्लवी का अर्थ नई कोपल/पत्ता होता है, फूल नहीं।"},
    {q:"'महिलाएँ त्योहार के लिए गीत गा रही हैं।' का शुद्ध एकवचन रूप चुनिए—",o:["महिला त्योहार के लिए गीत गा रही है।","महिलाओं त्योहार के लिए गीत गा रही हैं।","महिला त्योहार के लिए गीत गा रहे हैं।","महिलाएँ त्योहार के लिए गीत गा रही है।"],ans:0,sol:"'महिलाएँ' का एकवचन 'महिला' तथा 'हैं' का 'है' होगा।"},
    {q:"इनमें से किस शब्द का एक अर्थ 'देह' नहीं होता है?",o:["शरीर","गात","काया","विभूति"],ans:3,sol:"'विभूति' का अर्थ ऐश्वर्य या भस्म होता है।"},
    {q:"'जड़' का तत्सम रूप क्या होगा?",o:["जड़ित","जटा","जाल","जट"],ans:1,sol:"'जड़' तद्भव शब्द का तत्सम रूप 'जटा' है।"},
    {q:"'भारतेन्दु' शब्द में कौन-सी संधि है?",o:["यण संधि","दीर्घ संधि","वृद्धि संधि","गुण संधि"],ans:3,sol:"भारत + इन्दु = भारतेन्दु (अ + इ = ए) गुण संधि है।"},
    {q:"सही विशेषण चुनकर वाक्य पूरा करें: 'वह आदमी ______ काम का है।'",o:["यहाँ","उधर","बहुत","कहीं"],ans:2,sol:"'बहुत' उपयुक्त परिमाणवाचक विशेषण है।"},
    {q:"विराम चिह्न की दृष्टि से शुद्ध वाक्य का चयन कीजिए—",o:["सत्यम ने कहा, \"मैं कल आऊँगा।\"","सत्यम ने कहा। \"मैं कल आऊँगा।\"","सत्यम ने कहा \"मैं कल आऊँगा।\"","सत्यम ने कहा; \"मैं कल आऊँगा.\""],ans:0,sol:"उद्धरण चिह्न से पहले अल्पविराम (,) का प्रयोग शुद्ध है।"},
    {q:"'राम कल विद्यालय जाएगा।' यह किस प्रकार का भविष्य काल है?",o:["संदिग्ध भविष्यत् काल","हेतुहेतुमद् भविष्यत् काल","सामान्य भविष्यत् काल","संभाव्य भविष्यत् काल"],ans:2,sol:"क्रिया का सामान्य रूप से भविष्य में होना सामान्य भविष्यत् काल है।"},
    {q:"'आसरा' शब्द का तत्सम रूप क्या है?",o:["ठौर","निराश्रय","ठिकाना","आश्रय"],ans:3,sol:"'आसरा' का तत्सम रूप 'आश्रय' होता है।"},
    {q:"वाक्यांश 'विरोधी पक्ष में रहने वाला' के लिए एक शब्द बताइए—",o:["प्रत्यक्ष","प्रतारित","प्रतिपक्षी","प्रतिवादी"],ans:2,sol:"विरोधी पक्ष में रहने वाले को 'प्रतिपक्षी' कहते हैं।"},
    {q:"'झाड़ू फिरना' मुहावरे का सही अर्थ क्या होगा?",o:["झाड़ू चलाना","साफ-सफाई करना","सब बर्बाद हो जाना","चोरी हो जाना"],ans:2,sol:"'झाड़ू फिरना' का अर्थ सब कुछ बर्बाद या नष्ट हो जाना है।"},
    {q:"'गरजे सो बरसे नहीं' लोकोक्ति का सही अर्थ क्या होगा?",o:["बिना मौसम के बादल आना","कठिन परिश्रम न करना","शोर मचाने वाला कुछ करता नहीं है","गरजने और बरसने के बादल अलग होते हैं"],ans:2,sol:"अधिक डींगें हाँकने वाला व्यक्ति वास्तव में कुछ नहीं करता।"},
    {q:"निम्नलिखित में से कौन-सा वाक्य शुद्ध है?",o:["यह पानी बहुत ठंडी है।","वह एक अच्छी कवि है।","उसका आँख बहुत सुंदर है।","आकांक्षा हिन्दी की पुस्तक पढ़ती है।"],ans:3,sol:"विकल्प 4 लिंग, वचन व क्रिया की दृष्टि से पूर्णतः शुद्ध है।"},
    {q:"'निस्संदेह' में समास का सही प्रकार कौन-सा है?",o:["तत्पुरुष समास","अव्ययीभाव समास","द्वंद्व समास","कर्मधारय समास"],ans:1,sol:"'निः' उपसर्ग/अव्यय पूर्वपद होने के कारण अव्ययीभाव समास है।"},
    {q:"दिए गए विकल्पों में से 'मूढ़' शब्द का विलोम पहचानिए—",o:["लायक","मुलायम","ज्ञानी","तीव्र"],ans:2,sol:"'मूढ़' (अज्ञानी) का विलोम 'ज्ञानी' है।"},
    {q:"'न्यूनतम' का सही विलोम शब्द क्या होगा?",o:["अधिकतम","न्यूनता","आधिक्य","न्यूनाधिक"],ans:0,sol:"'न्यूनतम' (सबसे कम) का विलोम 'अधिकतम' है।"},
    {q:"'हम इतना कष्ट नहीं सह सकते।' इस कर्तृवाच्य वाक्य का सही भाववाच्य रूप चुनिए—",o:["इतना नहीं सहा जाता हमसे कष्ट।","कष्ट कैसे सहा जाएगा इतना हमसे।","हमसे इतना कष्ट कैसे सहा जाएगा।","हमसे इतना कष्ट नहीं सहा जाता।"],ans:3,sol:"भाववाच्य में कर्ता के साथ 'से' व अकर्मक क्रिया 'नहीं सहा जाता' प्रयुक्त होती है।"},
    {q:"'बाण अस्त्र कहलाता है किन्तु तलवार ______।' उपयुक्त शब्द चुनिए—",o:["शस्त्र","शास्त्र","शिरस्त्र","त्रस्त्र"],ans:0,sol:"हाथ में पकड़कर चलाया जाने वाला हथियार 'शस्त्र' कहलाता है।"},
    {q:"वाक्यांश 'जो अक्षरों को पढ़ना-लिखना जानता हो' के लिए एक शब्द होगा—",o:["अक्षधर","निरक्षर","साक्षर","अक्षज"],ans:2,sol:"अक्षरों को पढ़ने-लिखने का ज्ञान रखने वाला 'साक्षर' कहलाता है।"},
    {q:"'ऊँट के मुँह में जीरा' लोकोक्ति का सही अर्थ क्या है?",o:["मसाले महँगे हैं","ऊँट जीरा खाता है","ऊँट बड़ा जानवर है","बहुत कम मात्रा होना"],ans:3,sol:"आवश्यकता की तुलना में बहुत कम वस्तु मिलना।"},
    {q:"दिए गए विकल्पों में से दीर्घ संधि का सही विकल्प चुनिए—",o:["महा + उत्सव = महोत्सव","नौ + इक = नाविक","मत + ऐक्य = मतैक्य","मत + अनुसार = मतानुसार"],ans:3,sol:"मत + अनुसार = मतानुसार (अ + अ = आ) दीर्घ स्वर संधि है।"},
    {q:"वाक्य के किस भाग में वर्तनी त्रुटि है? 'समसान में जाकर उन्होंने दिवंगत आत्मा के लिए श्रद्धांजलि अर्पित की।'",o:["अर्पित","समसान","श्रद्धांजलि","दिवंगत"],ans:1,sol:"'समसान' अशुद्ध है; शुद्ध वर्तनी 'श्मशान' होती है।"},
    {q:"'मैं रमेश बाबू से ______ था।' उपयुक्त एकार्थी शब्द चुनिए—",o:["अलौकिक","अदेख्य","अज्ञात","अपरिचित"],ans:3,sol:"व्यक्ति से परिचय न होने के लिए 'अपरिचित' प्रयुक्त होता है।"}
  ]
};

// =========================================================================
// FUTURE CUSTOM EXTENSIONS (भविष्य में नए फीचर यहाँ जोड़ें — पुराना कोड सुरक्षित रहेगा)
// =========================================================================
function onPortalReadyCustom() {
  // भविष्य के अतिरिक्त फीचर यहाँ जोड़े जा सकते हैं
}

window.addEventListener('DOMContentLoaded', initPortal);
