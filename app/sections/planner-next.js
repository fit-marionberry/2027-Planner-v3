/* Version 3: private question bank, personal goals and daily reflections. */
(function(){
'use strict';
var A=App,e=C.esc;
var get=id=>document.getElementById(id);
var btn=(a,t,extra='',cls='btn-soft')=>'<button class="btn '+cls+'" data-act="'+a+'" '+extra+'>'+e(t)+'</button>';
var card=(title,body,leaf='L')=>({title,body,leaf,cls:'px-card'});
var questions=()=>C.store.arr('px_tripos');
var respect=()=>C.store.obj('px_respect');
var uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
var imageOk=s=>typeof s==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);
var pic=(s,alt)=>imageOk(s)?'<a class="rx-picture" href="'+e(s)+'" download="planner-image.jpg" title="Download image"><img src="'+e(s)+'" alt="'+e(alt)+'"></a>':'';
var label=(title,html)=>'<label class="px-field">'+e(title)+html+'</label>';
var input=(id,v,extra='')=>'<input id="'+id+'" value="'+e(v||'')+'" '+extra+'>';
var area=(id,v,extra='')=>'<textarea id="'+id+'" rows="3" '+extra+'>'+e(v||'')+'</textarea>';
var imageField=(id)=>'<input id="'+id+'" type="file" accept="image/jpeg,image/png,image/webp"'+(id==='rx-file'?' multiple':'')+'>';

function questionImages(q){
  return [q.image].concat(Array.isArray(q.images)?q.images:[]).filter(imageOk);
}

function questionPictures(q,alt){
  return questionImages(q).map((img,i)=>pic(img,alt+' '+(i+1))).join('');
}

function imageLength(images){
  return images.reduce((n,img)=>n+img.length,0);
}

function imageChars(){
  return questions().reduce((n,q)=>n+imageLength(questionImages(q)),0)
    +['goals','posture'].reduce((n,k)=>n+(respect()[k]||[]).reduce((m,x)=>m+((x||{}).image||'').length,0),0);
}

async function readImage(file,previous,pending=0){
  if(!file)return previous||'';
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>20*1024*1024)
    throw Error('Choose a JPEG, PNG or WebP under 20 MB.');

  var url=URL.createObjectURL(file);
  try{
    var img=new Image();
    img.src=url;
    await img.decode();
    var scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)),result='';
    var c=document.createElement('canvas'),ctx=c.getContext('2d');

    for(var i=0;i<10;i++){
      c.width=Math.max(1,Math.round(img.naturalWidth*scale));
      c.height=Math.max(1,Math.round(img.naturalHeight*scale));
      ctx.fillStyle='white';
      ctx.fillRect(0,0,c.width,c.height);
      ctx.drawImage(img,0,0,c.width,c.height);
      result=c.toDataURL('image/jpeg',Math.max(.55,.88-i*.045));
      if(result.length<=160000)break;
      if(i>=2)scale*=.8;
    }

    if(!imageOk(result)||result.length>160000)
      throw Error('Image could not be compressed.');

    if(imageChars()-(previous||'').length+result.length+pending>1000000)
      throw Error('Image space is full.');

    var extra=Math.max(0,result.length-(previous||'').length+pending),used=0;
    for(var j=0;j<localStorage.length;j++){
      var k=localStorage.key(j);
      used+=k.length+(localStorage.getItem(k)||'').length;
    }

    if(extra&&used+extra*3>4200000)
      throw Error('Browser storage is nearly full.');

    return result;
  }finally{
    URL.revokeObjectURL(url);
  }
}

function showError(err){
  A.toast(err.message||'Could not save image.');
}

function persist(){
  A.save();
  A.render();
}

function questionView(q){
  var title=[q.year,q.number?'Question '+q.number:''].filter(Boolean).join(' · ')||'Tripos question';

  return '<article class="rx-question"><h3>'+e(title)+'</h3>'
    +(q.text?'<p class="px-note">'+e(q.text)+'</p>':'')
    +questionPictures(q,title)+'</article>';
}

var pair=[];

function randomPair(){
  var pool=questions().slice(),chosen=[];
  while(pool.length&&chosen.length<2)
    chosen.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0].id);
  return chosen;
}

A.triposCards=function(){
  var q=questions();
  if(A._same!=='academic'||!pair.length)pair=randomPair();
  pair=pair.filter(id=>q.some(x=>x.id===id));

  var rest=q.filter(x=>!pair.includes(x.id));
  while(pair.length<2&&rest.length)
    pair.push(rest.splice(Math.floor(Math.random()*rest.length),1)[0].id);

  return [
    card('Tripos — are you ready?',
      pair.map(id=>questionView(q.find(x=>x.id===id))).join('')
      ||A.empty('Add a question to start your random daily practice.'),'L'),

    card('Question bank',
      btn('rxQuestionEdit','+ Add question','','btn-on')
      +'<p class="muted small">'+q.length+' saved questions</p>'
      +q.map(x=>'<div class="rx-bank-row"><div><strong>'
      +e([x.year,x.number?'Question '+x.number:''].filter(Boolean).join(' · ')||'Tripos question')
      +'</strong><p class="muted small">'+e((x.text||'Image question').slice(0,90))
      +'</p></div><div class="px-actions">'
      +btn('rxQuestionEdit','Edit','data-id="'+e(x.id)+'"')
      +btn('rxQuestionDelete','Delete','data-id="'+e(x.id)+'"','btn-quiet')
      +'</div></div>').join(''),'R')
  ];
};

A.act.rxQuestionEdit=function(el){
  var q=questions().find(x=>x.id===el.dataset.id)||{};

  A.modal('<h2 class="ct">'+(q.id?'Edit Tripos question':'Add Tripos question')
    +'</h2><div class="px-fields">'
    +label('Year (optional)',input('rx-year',q.year,'maxlength="12"'))
    +label('Question number (optional)',input('rx-num',q.number,'maxlength="20"'))
    +label('Question text',area('rx-text',q.text,'placeholder="Paste the question here"'))
    +label('Question images — select multiple',imageField('rx-file'))
    +questionPictures(q,'Existing question image')
    +(questionImages(q).length?'<label><input type="checkbox" id="rx-remove"> Remove all existing images</label>':'')
    +btn('rxQuestionSave','Save question','data-id="'+e(q.id||'')+'"','btn-on')
    +'</div>');
};

A.act.rxQuestionSave=async function(el){
  if(el.disabled)return;
  el.disabled=true;

  var q=questions().find(x=>x.id===el.dataset.id);
  var old=q||{};
  var text=get('rx-text').value.trim();
  var year=get('rx-year').value.trim();
  var number=get('rx-num').value.trim();
  var files=Array.from(get('rx-file').files);
  var remove=get('rx-remove')?.checked;

  try{
    var oldImages=questionImages(old);
    var images=remove?[]:oldImages.slice();
    var pending=remove?-imageLength(oldImages):0;

    for(var file of files){
      var image=await readImage(file,'',pending);
      images.push(image);
      pending+=image.length;
    }

    if(!text&&!images.length)
      throw Error('Enter a question or upload at least one image.');

    var x={
      id:old.id||uid(),
      text,year,number,
      image:images[0]||'',
      images:images.slice(1)
    };

    if(q)Object.assign(q,x);
    else questions().push(x);

    A.save();
    A.act.closeModal();

  }catch(err){
    showError(err);
  }finally{
    el.disabled=false;
  }
};

A.act.rxQuestionDelete=function(el){
  var i=questions().findIndex(x=>x.id===el.dataset.id);
  if(i>=0&&confirm('Delete this question?')){
    questions().splice(i,1);
    persist();
  }
};
  function slots(k){var r=respect();if(!Array.isArray(r[k]))r[k]=[];return r[k];}
function slotCards(k){
  return '<div class="rx-image-grid">'+[0,1,2].map(i=>{
    var x=slots(k)[i]||{},extra='data-kind="'+k+'" data-index="'+i+'"';
    return '<div class="rx-image-slot">'+(pic(x.image,k+' image '+(i+1))||'<div class="rx-placeholder">Image '+(i+1)+'</div>')+
      label('Caption','<input value="'+e(x.caption||'')+'" maxlength="200" data-in="rxCaption" '+extra+'>')+
      '<div class="px-actions">'+btn('rxSlotEdit',x.image?'Replace image':'Add image',extra)+(x.image?btn('rxSlotRemove','Remove',extra,'btn-quiet'):'')+'</div></div>';
  }).join('')+'</div>';
}
A.act.rxCaption=function(el){var arr=slots(el.dataset.kind),i=+el.dataset.index;arr[i]=arr[i]||{};arr[i].caption=el.value;A.save();};
A.act.rxSlotEdit=function(el){A.modal('<h2 class="ct">Add image</h2><div class="px-fields">'+label('Choose an image',imageField('rx-slot-file'))+btn('rxSlotSave','Save image','data-kind="'+e(el.dataset.kind)+'" data-index="'+e(el.dataset.index)+'"','btn-on')+'</div>');};
A.act.rxSlotSave=async function(el){
  if(el.disabled)return;el.disabled=true;
  try{var arr=slots(el.dataset.kind),i=+el.dataset.index,old=arr[i]||{},file=get('rx-slot-file').files[0];if(!file)throw Error('Choose an image first.');var image=await readImage(file,old.image);arr[i]={...old,image};A.save();A.act.closeModal();}catch(err){showError(err);}finally{el.disabled=false;}
};
A.act.rxSlotRemove=function(el){var arr=slots(el.dataset.kind),i=+el.dataset.index;if(arr[i]&&confirm('Remove this image?')){delete arr[i].image;persist();}};
A.act.rxRespectNote=function(el){respect()[el.dataset.kind]=el.value;A.save();};
A.screen('respect',{nav:'Respect, Now',title:'Respect, Now',icon:'heart',group:'plan',rank:5,render:function(){
  return '<div class="rx-respect"><header class="ph"><h1 class="pt">Respect, Now</h1></header>'+
    A.card(card('My goals',slotCards('goals')))+
    '<div class="rx-note-grid">'+['nutrition','articulation'].map(k=>A.card(card(k[0].toUpperCase()+k.slice(1),label('Notes','<textarea rows="5" data-live="rxRespectNote" data-kind="'+k+'">'+e(respect()[k]||'')+'</textarea>')))).join('')+'</div>'+
    A.card(card('Posture',slotCards('posture')))+'</div>';
}});
var loveDate='';
A.act.rxLoveDate=function(el){loveDate=el.value||C.todayIso();A.render();};
A.act.rxLove=function(el){var d=A.day(el.dataset.date,true);d.love=d.love||{};d.love[el.dataset.kind]=el.value;A.save();};
function loveCard(){
  var iso=loveDate||C.todayIso(),d=A.day(iso)||{},v=d.love||{};
  return card('Reflection: 3 of 5 love languages',label('Date','<input type="date" data-in="rxLoveDate" value="'+e(iso)+'" max="'+C.todayIso()+'">')+
    '<div class="rx-love">'+[['service','Acts of service'],['time','Quality time'],['touch','Physical touch']].map(([k,t])=>label(t,'<textarea rows="2" data-live="rxLove" data-date="'+e(iso)+'" data-kind="'+k+'">'+e(v[k]||'')+'</textarea>')).join('')+'</div>','R');
}
A.screen('reflections',{nav:'Reflections',title:'Reflections',icon:'pen',group:'day',rank:4,render:function(P){
  var gratitude=A.gratitudeCards(P),brain=A.brainCards();
  gratitude[1].leaf='R';gratitude[2].leaf='L';
  return A.page({title:'Reflections',cards:[gratitude[0],loveCard(),...brain,gratitude[2],gratitude[1],gratitude[3]]});
}});
})();
