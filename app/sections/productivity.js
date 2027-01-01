/* Personal productivity pages. All entries use the existing planner backup store. */
(function () {
  'use strict';
  var A=App, esc=C.esc, T=A.T;
  var id = function(){return Date.now().toString(36)+Math.random().toString(36).slice(2,9);};
  var el = function(k){return document.getElementById(k);};
  var val = function(k){return (el(k).value||'').trim();};
  var btn = function(action,label,extra,cls){return '<button class="btn '+(cls||'btn-soft')+'" data-act="'+action+'" '+(extra||'')+'>'+esc(label)+'</button>';};
  var opt = function(list,value){return list.map(function(x){return '<option'+(x===value?' selected':'')+'>'+esc(x)+'</option>';}).join('');};
  var input = function(k,label,v,type){return '<label class="px-field">'+esc(label)+'<input id="'+k+'" type="'+(type||'text')+'" value="'+esc(v||'')+'"></label>';};
  var select = function(k,label,list,value){return '<label class="px-field">'+esc(label)+'<select id="'+k+'">'+opt(list,value)+'</select></label>';};
  var area = function(k,label,v){return '<label class="px-field">'+esc(label)+'<textarea id="'+k+'" rows="4">'+esc(v||'')+'</textarea></label>';};
  var link = function(url,label){return /^https:\/\//i.test(url||'') ? '<a class="btn btn-soft px-link" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+' ↗</a>' : '';};
  var card = function(title,body,leaf,sub){return {title:T(title),body:body,leaf:leaf,sub:sub,cls:'px-card'};};
  var save = function(){A.save();A.render();};
  var close = function(){A.save();A.act.closeModal();};
  var list = function(key){return C.store.arr('px_'+key);};
  var find = function(key,k){return list(key).find(function(x){return x.id===k;});};
  var attr = function(x){return 'data-id="'+esc(x.id)+'"';};
  var remove = function(key,k){var r=list(key),i=r.findIndex(function(x){return x.id===k;});if(i>=0 && confirm('Delete this entry?')){r.splice(i,1);save();}};
  var fields = function(content,action,label,extra){return '<div class="px-fields">'+content+btn(action,label||'Save',extra,'btn-on')+'</div>';};
  var empty = function(s){return A.empty(s);};
  var studyCategories = ['A1','A2','A3','A4'];
var categories = studyCategories.concat(['Career','Tidy Up']);

function allCategories() {
  return categories.concat(C.store.arr('px_focus_tags'));
}

function categoryName(value) {
  return value || 'A1';
}

function categoryClass(value) {
  return value === 'Career' ? 'career'
    : value === 'Tidy Up' ? 'personal'
    : 'study';
}

function categoryTag(value) {
  return '<span class="px-category px-category-'+categoryClass(value)+'">'+esc(categoryName(value))+'</span>';
}
  
function categoryButton(key, name, selected) {
  return btn('pxChooseTag', name,
    'data-field="'+esc(key)+'" data-name="'+esc(name)+'" aria-pressed="'+(name===selected)+'"',
    name===selected?'btn-on':'btn-soft');
}

function categoryField(key, value) {
  value=categoryName(value);
  var options=Array.from(new Set(allCategories().concat([value])));

  return '<div class="px-field">Category<input type="hidden" id="'+key+'" value="'+esc(value)+'">'
    +'<div style="display:flex;flex-wrap:wrap;gap:8px">'
    +options.map(function(name){
      return categoryButton(key,name,value);
    }).join('')
    +btn('pxAddTag','+ Add new tag','data-field="'+key+'"')
    +'</div></div>';
}

function chooseTag(key, name) {
  var field=el(key);
  field.value=name;

  field.parentElement.querySelectorAll('[data-act="pxChooseTag"]').forEach(function(b){
    var selected=b.dataset.name===name;
    b.classList.toggle('btn-on',selected);
    b.classList.toggle('btn-soft',!selected);
    b.setAttribute('aria-pressed',String(selected));
  });
}

A.act.pxChooseTag=function(e){
  chooseTag(e.dataset.field,e.dataset.name);
};

A.act.pxAddTag=function(e){
  var name=prompt('Enter your new tag:');
  if(!name||!name.trim())return;
  name=name.trim();

  var existing=allCategories().find(function(x){
    return x.toLowerCase()===name.toLowerCase();
  });

  if(existing)name=existing;
  else{
    C.store.arr('px_focus_tags').push(name);
    A.save();
  }

  var field=el(e.dataset.field);
  var buttons=Array.from(field.parentElement.querySelectorAll('[data-act="pxChooseTag"]'));

  if(!buttons.some(function(b){
    return b.dataset.name===name;
  }))e.insertAdjacentHTML('beforebegin',categoryButton(e.dataset.field,name,name));

  chooseTag(e.dataset.field,name);
};
  var statuses = ['To do','In progress','Done','Archived'];
  var appStatuses = ['Interested','Applied','Assessment','Interview','Offer','Rejected','Withdrawn'];

  function careerEdit(x) {
    x=x||{};
    A.modal('<h2 class="ct">'+(x.id?'Edit career entry':'Add career entry')+'</h2>'+fields(
      select('pc-type','Type',['Application','Networking','Interview prep','Career task'],x.type)+input('pc-name','Company / person / task',x.name)+input('pc-role','Role or detail',x.role)+
      select('pc-status','Status',appStatuses.concat(['To do','In progress','Done']),x.status||'Interested')+input('pc-date','Deadline / follow-up',x.date,'date')+input('pc-link','Link (optional)',x.url,'url')+area('pc-note','Notes / next action',x.note),
      'pxCareerSave','Save entry',x.id?attr(x):''));
  }
  A.act.pxCareerEdit=function(e){careerEdit(find('career',e.getAttribute('data-id')));};
  A.act.pxCareerSave=function(e){
    if(!val('pc-name')){el('pc-name').focus();return;}
    var x=find('career',e.getAttribute('data-id'))||{id:id()};
    ['type','name','role','status','date','note'].forEach(function(k){x[k]=val('pc-'+k);});x.url=val('pc-link');
    if(!find('career',x.id))list('career').push(x);close();
  };
  A.act.pxCareerDelete=function(e){remove('career',e.getAttribute('data-id'));};
  A.screen('career',{nav:'Career',title:'Career',icon:'goals',group:'plan',rank:4,when:A.on('career'),render:function(){
    var rows=list('career').slice().sort(function(a,b){return (a.date||'9999').localeCompare(b.date||'9999');});
    var apps=rows.filter(function(x){return x.type==='Application';});
    var live=apps.filter(function(x){return ['Rejected','Withdrawn','Offer'].indexOf(x.status)<0;}).length;
    var summary='<div class="px-metrics"><div><b>'+apps.length+'</b><span>Applications</span></div><div><b>'+live+'</b><span>Active</span></div><div><b>'+apps.filter(function(x){return x.status==='Interview';}).length+'</b><span>Interviews</span></div></div>'+btn('pxCareerEdit','+ Add entry','','btn-on');
    function entries(rs){return rs.length?rs.map(function(x){return '<article class="px-entry"><div class="px-entry-head"><strong>'+esc(x.name)+'</strong><span class="px-tag">'+esc(x.status)+'</span></div><p class="muted small">'+esc([x.type,x.role,x.date].filter(Boolean).join(' · '))+'</p>'+(x.note?'<p class="px-note">'+esc(x.note)+'</p>':'')+'<div class="px-actions">'+link(x.url,'Open link')+btn('pxCareerEdit','Edit',attr(x))+btn('pxCareerDelete','Delete',attr(x),'btn-quiet')+'</div></article>';}).join(''):empty('No entries yet.');}
    return A.page({title:T('Career'),cards:[card('Pipeline',summary,'L'),card('Career spreadsheet',link(C.store.obj('px_links').career,'Open career spreadsheet')+'<label class="px-field">Google Sheet URL<input type="url" id="career-sheet" value="'+esc(C.store.obj('px_links').career||'')+'" placeholder="Paste your spreadsheet link"></label>'+btn('pxCareerLink','Save link'),'L'),card('Applications',entries(apps),'R'),card('Networking & preparation',entries(rows.filter(function(x){return x.type!=='Application';})),'L')]});
  }});
  A.act.pxCareerLink=function(){var url=val('career-sheet'); if(url&&!/^https:\/\/docs\.google\.com\/spreadsheets\//i.test(url)){A.toast('Enter a Google Sheets link.');return;}C.store.obj('px_links').career=url;save();};
  A.screen('academic',{nav:'Academic',title:'Academic',icon:'book',group:'day',rank:2,when:A.on('academic'),render:function(P){
    return A.page({title:T('Academic'),cards:A.triposCards().concat([card('Study tracker','<p class="px-intro">Your Google Sheet remains the source of truth for revision and academic progress.</p>'+link(P.mod.academic.url,'Open my study spreadsheet'),'L'),card('Focus sessions',focusSummary(true)+'<a class="btn btn-soft" href="#/focus">Start a focus session</a>','R')])});
  }});

  function focus() {
    var s=C.store.obj('px_focus');
    if(!Array.isArray(s.logs))s.logs=[];
    if(!('duration' in s))s.duration=+(A.P.mod.focus||{}).minutes||25;
    if(!s.category)s.category=categories[0];
    return s;
  }
  function mode(s) { return s.mode==='stopwatch'?'stopwatch':'countdown'; }
  function running(s) { return mode(s)==='stopwatch'?!!s.swStartedAt:!!s.end; }
  function active(s) { return mode(s)==='stopwatch'?running(s)||s.swElapsed!=null:running(s)||s.remaining!=null; }
  function secs(s) {
    if(mode(s)==='stopwatch')return Math.max(0,(s.swElapsed||0)+(s.swStartedAt?Math.floor((Date.now()-s.swStartedAt)/1000):0));
    return s.end?Math.max(0,Math.ceil((s.end-Date.now())/1000)):s.remaining==null?s.duration*60:s.remaining;
  }
  function clock(n) {
    var hours=Math.floor(n/3600), mins=Math.floor(n/60)%60, seconds=n%60;
    return (hours?String(hours).padStart(2,'0')+':':'')+String(mins).padStart(2,'0')+':'+String(seconds).padStart(2,'0');
  }
  function clearTimer(s) {
    s.end=null; s.remaining=null; s.swStartedAt=null; s.swElapsed=null; s.swId=null;
  }
  function finish(s,minutes,ended) {
    var t=ended?new Date(ended):new Date();
    var logId=mode(s)==='stopwatch'?(s.swId||id()):(ended?'timer-'+ended:id());
    if(minutes>0&&!s.logs.some(function(x){return x.id===logId;})) {
      s.logs.unshift({id:logId,date:C.iso(t),time:t.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',hour12:false}),category:categoryName(s.category),task:s.task||'',minutes:minutes});
    }
    clearTimer(s); A.save();
  }
  function updateTimer() {
    if(!A.P||!A.P.mod.focus)return;
    var s=focus();
    if(mode(s)==='countdown'&&s.end&&secs(s)===0){
      finish(s,s.duration,s.end);
      if(A.current()==='focus')A.render();
      A.toast('Focus session complete — take a break.');
    }
    if(el('px-clock'))el('px-clock').textContent=clock(secs(s));
  }
  setInterval(updateTimer,500);
  function focusSummary(studyOnly) {
    var s=focus(),today=C.todayIso(),w=C.iso(C.weekStart(C.today()));
    var logs=s.logs.filter(function(x){return !studyOnly||studyCategories.includes(categoryName(x.category));});
    var sum=function(a){return Math.round(a.reduce(function(n,x){return n+(Number(x.minutes)||0);},0)*10)/10;};
    return '<div class="px-metrics"><div><b>'+sum(logs.filter(function(x){return x.date===today;}))+'</b><span>Today · min</span></div><div><b>'+sum(logs.filter(function(x){return x.date>=w&&x.date<=today;}))+'</b><span>This week · min</span></div><div><b>'+logs.length+'</b><span>Sessions</span></div></div>';
  }
   function focusCategoryButtons(value) {
    var selected = categoryName(value);
    return '<div class="px-field">'+
      '<span>Category</span>'+
      '<input type="hidden" id="pf-cat" value="'+esc(selected)+'">'+
      '<div class="px-focus-categories" role="group" aria-label="Category">'+
      categories.map(function(c){
        return '<button type="button" class="btn px-focus-category px-category-'+categoryClass(c)+'"'+
          ' data-act="pxFocusCategory" data-category="'+esc(c)+'"'+
          ' aria-pressed="'+(c===selected)+'">'+esc(c)+'</button>';
      }).join('')+'</div></div>';
  }

  A.act.pxFocusCategory=function(e) {
    var field=el('pf-cat');
    if(!field || active(focus()))return;
    field.value=categoryName(e.getAttribute('data-category'));
    e.parentElement.querySelectorAll('[data-category]').forEach(function(b){
      b.setAttribute('aria-pressed',String(b.getAttribute('data-category')===field.value));
    });
  };
  function readTimerFields(s) {
    s.category=categoryName(val('pf-cat')); s.task=val('pf-task');
    if(el('pf-min')){
      var v=+val('pf-min');
      if(Number.isFinite(v)&&v>=1&&v<=180)s.duration=Math.round(v);
    }
  }
  A.act.pxFocusMode=function(e) {
    var s=focus();
    if(active(s))return;
    readTimerFields(s);
    s.mode=e.getAttribute('data-mode')==='stopwatch'?'stopwatch':'countdown';
    save();
  };
  A.act.pxFocusStart=function() {
    var s=focus();
    if(running(s))return;
    if(!active(s)){
      if(mode(s)==='countdown'){
        var v=+val('pf-min');
        if(!Number.isFinite(v)||v<1||v>180){A.toast('Choose 1–180 minutes');return;}
      }
      readTimerFields(s);
      if(mode(s)==='stopwatch'){s.swElapsed=0;s.swId='stopwatch-'+id();}
      else s.remaining=s.duration*60;
    }
    if(mode(s)==='stopwatch')s.swStartedAt=Date.now();
    else s.end=Date.now()+s.remaining*1000;
    save();
  };
  A.act.pxFocusPause=function() {
    var s=focus();
    if(!running(s))return;
    if(mode(s)==='stopwatch'){s.swElapsed=secs(s);s.swStartedAt=null;}
    else {s.remaining=secs(s);s.end=null;}
    save();
  };
  A.act.pxFocusReset=function() {
    var s=focus(); if(active(s)&&!confirm('Reset this session without logging it?'))return;
    clearTimer(s);save();
  };
  A.act.pxFocusFinish=function() {
    var s=focus();
    if(!active(s))return;
    var worked=mode(s)==='stopwatch'?secs(s):Math.max(0,s.duration*60-secs(s));
    if(worked<1){A.toast('Start the timer before logging.');return;}
    finish(s,Math.max(0.1,Math.round(worked/6)/10)); A.render();
  };
  function timeValue(value) {
    var m=String(value||'').trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
    if(!m)return '';
    var h=+m[1];if(m[3])h=h%12+(m[3].toUpperCase()==='PM'?12:0);
    return h<24&&+m[2]<60?String(h).padStart(2,'0')+':'+m[2]:'';
  }
  A.act.pxFocusManual=function(e) {
    var key=e&&e.getAttribute('data-id'), x=key?focus().logs.find(function(y){return y.id===key;}):null;
    if(key&&!x){A.toast('This session no longer exists.');return;}
    x=x||{};
    A.modal('<h2 class="ct">'+(key?'Edit past session':'Log a past session')+'</h2>'+fields(
      input('pm-date','Date',x.date||C.todayIso(),'date')+
      input('pm-time','Time (optional)',timeValue(x.time),'time')+
      input('pm-min','Minutes',x.minutes,'number')+
      categoryField('pm-cat',key?categoryName(x.category):categories[0])+
      input('pm-task','What did you work on?',x.task),
      'pxFocusManualSave',key?'Save changes':'Log session',key?attr(x):''));
  };
  A.act.pxFocusManualSave=function(e) {
    var m=+val('pm-min'),date=val('pm-date'),key=e.getAttribute('data-id');
    if(!Number.isFinite(m)||m<=0||m>1440||!date||date>C.todayIso()){A.toast('Enter valid minutes and a date up to today.');return;}
    var logs=focus().logs,x=key?logs.find(function(y){return y.id===key;}):null;
    if(key&&!x){A.toast('This session no longer exists.');return;}
    var data={date:date,time:val('pm-time'),category:categoryName(val('pm-cat')),task:val('pm-task'),minutes:m};
    if(x)Object.assign(x,data);
    else logs.unshift(Object.assign({id:id()},data));
    close();
  };
  A.act.pxFocusDelete=function(e){var s=focus(),i=s.logs.findIndex(function(x){return x.id===e.getAttribute('data-id');});if(i>=0&&confirm('Delete this session?')){s.logs.splice(i,1);save();}};
  A.act.pxMusicAdd=function(){A.modal('<h2 class="ct">Add study music</h2>'+fields(input('pl-name','Name')+input('pl-url','Spotify or YouTube URL','','url'),'pxMusicSave','Add link'));};
  A.act.pxMusicSave=function(){var u=val('pl-url');if(!val('pl-name')||!/^https:\/\/(open\.spotify\.com|(?:www\.)?youtube\.com|youtu\.be)\//i.test(u)){A.toast('Enter a Spotify or YouTube link and a name.');return;}list('music').push({id:id(),name:val('pl-name'),url:u});close();};
  A.act.pxMusicRemove=function(e){remove('music',e.getAttribute('data-id'));};
  A.screen('focus',{nav:'Focus',title:'Focus timer',icon:'clock',group:'day',rank:2,when:A.on('focus'),render:function(P){
    var s=focus(),isActive=active(s),isRunning=running(s),stopwatch=mode(s)==='stopwatch';
    var modeButtons=isActive?'<p class="px-mode-label">'+(stopwatch?'Stopwatch':'Countdown')+'</p>':
      '<div class="px-mode-switch" aria-label="Timer mode">'+btn('pxFocusMode','Countdown','data-mode="countdown" aria-pressed="'+!stopwatch+'"',stopwatch?'btn-quiet':'btn-on')+
      btn('pxFocusMode','Stopwatch','data-mode="stopwatch" aria-pressed="'+stopwatch+'"',stopwatch?'btn-on':'btn-quiet')+'</div>';
    var timer=modeButtons+'<div class="px-clock" id="px-clock" role="timer">'+clock(secs(s))+'</div>'+
      (isActive?'<p class="px-focus-label">'+categoryTag(s.category)+(s.task?' · '+esc(s.task):'')+'</p>':
      '<div class="px-fields">'+(stopwatch?'':input('pf-min','Session minutes',s.duration,'number'))+categoryField('pf-cat',categoryName(s.category))+input('pf-task','Task (optional)',s.task)+'</div>')+
      '<div class="px-actions">'+(isRunning?btn('pxFocusPause','Pause','','btn-on'):btn('pxFocusStart',isActive?'Resume':'Start '+(stopwatch?'stopwatch':'focus'),'','btn-on'))+
      (isActive?btn('pxFocusFinish','Finish & log')+btn('pxFocusReset','Reset','','btn-quiet'):'')+'</div>';
    var music=(P.mod.focus.links||[]).concat(list('music')).map(function(x){return '<div class="px-music">'+link(x.url,x.name)+(x.id?btn('pxMusicRemove','Remove',attr(x),'btn-quiet'):'')+'</div>';}).join('');
    var history=s.logs.slice().sort(function(a,b){return (b.date||'').localeCompare(a.date||'');}).map(function(x){
      return '<article class="px-entry px-session px-session-'+categoryClass(x.category)+'"><div class="px-entry-head"><strong>'+esc(x.task||categoryName(x.category))+'</strong><span class="px-tag">'+esc(x.minutes)+' min</span></div><p class="muted small">'+esc([x.date,x.time].filter(Boolean).join(' · '))+'</p>'+categoryTag(x.category)+'<div class="px-actions">'+btn('pxFocusManual','Edit',attr(x))+btn('pxFocusDelete','Delete',attr(x),'btn-quiet')+'</div></article>';
    }).join('');
    return A.page({title:T('Focus'),cards:[card('Focus timer',timer,'L'),card('Study music',music+btn('pxMusicAdd','+ Add a playlist'),'L'),card('Your focused time',focusSummary()+btn('pxFocusManual','+ Log past session'),'R'),card('Session history',history||empty('Your completed sessions will appear here.'),'R')]});
  }});

  function noteEdit(key,x){
    x=x||{};var brain=key==='brain';
    A.modal('<h2 class="ct">'+(brain?'Capture a thought':'Add a reflection')+'</h2>'+fields(
      input('pn-title',brain?'Title (optional)':'Title',x.title)+select('pn-cat','Category',brain?['Idea','Task','Question','Reminder','Other']:['Learning','Conversation','Book insight','Reflection','Skill practice'],x.category)+
      (brain?select('pn-status','Status',statuses,x.status||'To do'):'')+area('pn-body',brain?'What is on your mind?':'What did you learn or practise?',x.body),
      brain?'pxBrainSave':'pxGrowthSave','Save',x.id?attr(x):''));
  }
  function noteSave(key,e){var x=find(key,e.getAttribute('data-id'))||{id:id(),date:C.todayIso()};if(!val('pn-title')&&!val('pn-body')){el('pn-body').focus();return;}x.title=val('pn-title');x.category=val('pn-cat');x.body=val('pn-body');if(key==='brain')x.status=val('pn-status');if(!find(key,x.id))list(key).unshift(x);close();}
  ['brain','growth'].forEach(function(key){var cap=key==='brain'?'Brain':'Growth';A.act['px'+cap+'Edit']=function(e){noteEdit(key,find(key,e.getAttribute('data-id')));};A.act['px'+cap+'Save']=function(e){noteSave(key,e);};A.act['px'+cap+'Delete']=function(e){remove(key,e.getAttribute('data-id'));};});
  A.act.pxBrainDone=function(e){var x=find('brain',e.getAttribute('data-id'));if(x){x.status=x.status==='Done'?'To do':'Done';save();}};
  A.act.pxBrainTask=function(e){var x=find('brain',e.getAttribute('data-id'));if(x){x.category='Task';x.status='To do';save();}};
  A.act.pxBrainFilter=function(e){A._pxBrainFilter=e.value;A.render();};
  function notesList(key,rows){var brain=key==='brain',cap=brain?'Brain':'Growth';return rows.map(function(x){return '<article class="px-entry"><div class="px-entry-head"><strong>'+esc(x.title||x.category)+'</strong><span class="px-tag">'+esc(brain?x.status:x.category)+'</span></div><p class="muted small">'+esc(x.date+' · '+x.category)+'</p><p class="px-note">'+esc(x.body)+'</p><div class="px-actions">'+(brain?btn('pxBrainDone',x.status==='Done'?'Reopen':'Mark done',attr(x))+(x.category!=='Task'?btn('pxBrainTask','Make task',attr(x)):''):'')+btn('px'+cap+'Edit','Edit',attr(x))+btn('px'+cap+'Delete','Delete',attr(x),'btn-quiet')+'</div></article>';}).join('')||empty('Nothing here yet.');}
  A.brainCards=function(){
    var f=A._pxBrainFilter||'All',rows=list('brain').filter(function(x){return f==='All'||x.status===f||x.category===f;});
    return [card('Brain dump — capture now','<div class="px-fields">'+input('pn-title','Title (optional)')+select('pn-cat','Category',['Idea','Task','Question','Reminder','Other'])+area('pn-body','Get it out of your head')+'<input type="hidden" id="pn-status" value="To do">'+btn('pxBrainSave','Capture','','btn-on')+'</div>','L'),card('Inbox','<label class="px-field">Show<select data-in="pxBrainFilter">'+opt(['All','To do','In progress','Done','Archived','Task','Idea','Question','Reminder','Other'],f)+'</select></label>'+notesList('brain',rows),'R')];
  };
  A.screen('growth',{nav:'Personal growth',title:'Personal development',icon:'sprout',group:'life',rank:7,when:A.on('growth'),render:function(){
    return A.page({title:T('Personal development'),cards:[card('Learning and skills','<p class="px-intro">Set a skill goal and track your practice in the Learning section.</p><a class="btn btn-soft" href="#/learning">Open learning tracker</a>','L'),card('Capture a lesson',btn('pxGrowthEdit','+ New reflection','','btn-on'),'L'),card('Lessons & reflections',notesList('growth',list('growth')),'R')]});
  }});
})();
