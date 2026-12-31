'use strict';
(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const views = $$('.view');
  const sidebar = $('#sidebar');
  const toggle = $('#menu-toggle');
  const toc = $('#section-toc');
  const printButton = $('#print-button');
  const search = $('#search');
  const results = $('#search-results');
  let currentView = 'inicio';
  let storedTheme;
  try { storedTheme = localStorage.getItem('fundamentos-theme'); } catch (_) {}
  const theme = storedTheme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const setTheme = value => {
    document.documentElement.dataset.theme = value;
    $('#theme-toggle').setAttribute('aria-label', value === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');
    try { localStorage.setItem('fundamentos-theme', value); } catch (_) {}
  };
  setTheme(theme);
  $('#theme-toggle').addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
  const closeMenu = () => { sidebar.classList.remove('open'); toggle.setAttribute('aria-expanded','false'); toggle.setAttribute('aria-label','Abrir índice'); };
  toggle.addEventListener('click', () => {
    const open = sidebar.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar índice' : 'Abrir índice');
  });
  sidebar.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  const viewFor = target => target ? target.closest('.view') : null;
  function buildToc(view) {
    toc.replaceChildren();
    printButton.hidden = view.id === 'inicio';
    if (view.id === 'inicio') return;
    const isChapter = view.classList.contains('chapter');
    const header = document.createElement('p'); header.textContent = isChapter ? 'En este capítulo' : 'En este apartado'; toc.appendChild(header);
    toc.parentElement.setAttribute('aria-label', header.textContent);
    printButton.textContent = isChapter ? 'Imprimir capítulo' : 'Imprimir apartado';
    $$('h2[id]',view).forEach(h => { const link = document.createElement('a'); link.href = '#'+h.id; link.textContent = h.textContent; toc.appendChild(link); });
  }
  function navigate() {
    let id = 'inicio';
    try { id = decodeURIComponent(location.hash.slice(1)) || 'inicio'; } catch (_) {}
    if (id === 'contenido') return;
    const target = document.getElementById(id);
    const view = viewFor(target) || $('#inicio');
    currentView = view.id;
    views.forEach(v => { v.hidden = v !== view; });
    $$('.sidebar a[href^="#"]').forEach(a => {
      if (a.getAttribute('href') === '#'+currentView) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
    });
    buildToc(view);
    const heading = $('h1', view);
    document.title = (view.id === 'inicio' ? 'Fundamentos de Programación · Manual de aprendizaje' : heading.textContent + ' · Fundamentos de Programación');
    closeMenu(); hideResults();
    requestAnimationFrame(() => {
      if (target && target !== view && viewFor(target)) target.scrollIntoView({block:'start',behavior:'instant'});
      else window.scrollTo({top:0,behavior:'instant'});
    });
  }
  window.addEventListener('hashchange',navigate);
  // A same-hash click still scrolls to the relevant section.
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && a.getAttribute('href') === location.hash && location.hash !== '#contenido') { e.preventDefault(); navigate(); }
  });
  printButton.addEventListener('click', () => window.print());
  // Search the actual text of every section, including chapters not currently displayed.
  const norm = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const index = $$('.chapter, .resources-view, .about-view').flatMap(ch => {
    const name = $('h1',ch).textContent;
    return $$('h2[id]', ch).map(h => {
      let text = h.textContent;
      let node = h.nextElementSibling;
      while(node && node.tagName !== 'H2' && !node.classList.contains('summary') && !node.classList.contains('chapter-nav')) { text += ' '+node.textContent; node = node.nextElementSibling; }
      const clean = text.replace(/\s+/g,' ').trim();
      return {id:h.id, title:h.textContent, chapter:name, body:clean, haystack:norm(name+' '+clean), heading:norm(h.textContent)};
    });
  });
  function hideResults() { results.hidden = true; search.setAttribute('aria-expanded','false'); }
  function showResults() {
    const query = norm(search.value.trim());
    results.replaceChildren();
    if(query.length < 2) { hideResults(); return; }
    const terms = query.split(/\s+/);
    const matches = index.filter(i => terms.every(t => i.haystack.includes(t)))
      .sort((a,b) => Number(b.heading.includes(query))-Number(a.heading.includes(query))).slice(0,12);
    if (!matches.length) { const p=document.createElement('div'); p.className='search-empty'; p.textContent='No se encontraron coincidencias.'; results.appendChild(p); }
    for(const match of matches) {
      const a=document.createElement('a'); a.className='search-result'; a.href='#'+match.id;
      const strong=document.createElement('strong'); strong.textContent=match.title;
      const sub=document.createElement('span'); sub.textContent=match.chapter;
      a.append(strong,sub); a.addEventListener('click',()=>{search.value='';hideResults();}); results.appendChild(a);
    }
    results.hidden=false; search.setAttribute('aria-expanded','true');
  }
  search.addEventListener('input',showResults);
  search.addEventListener('focus',showResults);
  search.addEventListener('keydown',e=>{if(e.key==='ArrowDown'&&!results.hidden){e.preventDefault();$('a',results)?.focus();}if(e.key==='Escape'){hideResults();}if(e.key==='Enter'&&!results.hidden){const first=$('a',results);if(first){e.preventDefault();first.click();search.blur();}}});
  results.addEventListener('keydown',e=>{if(e.key==='Escape'){hideResults();search.focus();}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const items=$$('a',results);const n=items.indexOf(document.activeElement);items[(n+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();}});
  document.addEventListener('click',e=>{if(!e.target.closest('.search-wrap')) hideResults();if(innerWidth<=720&&!e.target.closest('#sidebar')&&!e.target.closest('#menu-toggle'))closeMenu();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
  // Copyable code examples. Clipboard fallback also works from a local HTML file.
  $$('pre').forEach(pre=>{
    const code=$('code',pre); if(!code)return;
    const original=code.textContent;
    const wrap=document.createElement('div'); wrap.className='code-wrap';pre.replaceWith(wrap);wrap.appendChild(pre);
    const button=document.createElement('button');button.className='copy-code';button.type='button';button.textContent='Copiar';button.setAttribute('aria-label','Copiar código');wrap.appendChild(button);
    // Basic local syntax highlighting for Python; textContent is used to prevent markup injection.
    if(code.classList.contains('language-python')||code.classList.contains('language-pseint')){
      const regex=code.classList.contains('language-pseint')?/(\/\/[^\n]*|"(?:\\.|[^"\\])*"|\b(?:Proceso|FinProceso|Escribir|Definir|Como|Leer|Entero|Real|Caracter|Logico|Si|Entonces|SiNo|FinSi|Segun|FinSegun|De Otro Modo|Hacer|Y|O|NO|Verdadero|Falso|MOD|Para|FinPara|Con Paso|Mientras|FinMientras|Repetir|Hasta|Que)\b|\b\d+(?:\.\d+)?\b)/gi:/(#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:print|input|int|float|str|bool|if|elif|else|for|while|def|return|in|True|False|None)\b|\b\d+(?:\.\d+)?\b)/g;
      const fragment=document.createDocumentFragment();let last=0;
      for(const m of original.matchAll(regex)){fragment.append(document.createTextNode(original.slice(last,m.index)));const span=document.createElement('span');span.className=(m[0].startsWith('#')||m[0].startsWith('//'))?'syntax-comment':/^['"]/.test(m[0])?'syntax-string':/^\d/.test(m[0])?'syntax-number':'syntax-keyword';span.textContent=m[0];fragment.append(span);last=m.index+m[0].length;}fragment.append(document.createTextNode(original.slice(last)));code.replaceChildren(fragment);
    }
    button.addEventListener('click',async()=>{
      const current=code.textContent;
      try { if(navigator.clipboard?.writeText) await navigator.clipboard.writeText(current);else throw Error('Clipboard unavailable');button.textContent='Copiado'; }
      catch(_){ const area=document.createElement('textarea');area.value=current;area.style.position='fixed';area.style.opacity='0';document.body.appendChild(area);area.select();const success=document.execCommand('copy');area.remove();button.textContent=success?'Copiado':'Selecciona el código'; }
      setTimeout(()=>{button.textContent='Copiar';},1800);
    });
  });
  // Algorithm and real-time simulations: no network or external service is needed.
  const decimal = n => n.toLocaleString('es-CL',{minimumFractionDigits:1,maximumFractionDigits:2});
  const normalNote = n=>n.toLocaleString('es-CL',{minimumFractionDigits:1,maximumFractionDigits:1});
  const noteInputs = ['nota-1','nota-2','nota-3'].map(id=>document.getElementById(id));
  function updateAverage(){const values=noteInputs.map(input=>Number(input.value));values.forEach((value,i)=>{document.getElementById(`nota-${i+1}-out`).textContent=normalNote(value);});$('#promedio-formula').textContent='('+values.map(normalNote).join(' + ')+') ÷ 3';$('#promedio-out').textContent=decimal(values.reduce((a,b)=>a+b,0)/3);}
  if(noteInputs.every(Boolean)){noteInputs.forEach(input=>input.addEventListener('input',updateAverage));$('#promedio-reset').addEventListener('click',()=>{[5,6,7].forEach((n,i)=>{noteInputs[i].value=n;});updateAverage();});updateAverage();}
  const price=$('#precio-producto');
  const money=n=>'$'+n.toLocaleString('es-CL',{maximumFractionDigits:0});
  function updateDiscount(){const original=Number(price.value);const qualifies=original>=20000;const discount=qualifies?original*.1:0;$('#precio-out').textContent=money(original);$('#precio-original').textContent=money(original);$('#descuento-out').textContent=money(discount);$('#precio-final').textContent=money(original-discount);$('#descuento-condition').textContent=qualifies?'Cumple la condición':'No cumple la condición';$('#descuento-message').textContent=qualifies?'Se aplica un descuento del 10 %.':'Se mantiene el precio original.';$('#descuento-status').classList.toggle('good',qualifies);}
  if(price){price.addEventListener('input',updateDiscount);$('#descuento-reset').addEventListener('click',()=>{price.value=28000;updateDiscount();});updateDiscount();}
  // Case testing: distinguish validation from the calculation itself.
  const reservation=$('#reserva-caso');
  function reservationResult(hours) {
    const valid=Number.isInteger(hours)&&hours>=1&&hours<=6;
    return {valid,total:valid?hours*2500+1000:null,
      reason:!Number.isInteger(hours)?'La cantidad de horas debe ser un número entero.':hours<1?'La duración es inferior al mínimo de 1 hora.':hours>6?'La duración supera el máximo de 6 horas.':`${hours} es un número entero entre 1 y 6.`};
  }
  function updateReservation() {
    const hours=Number(reservation.value);
    const result=reservationResult(hours);
    $('#reserva-condition').textContent=result.valid?'Duración válida':'Duración no válida';
    $('#reserva-reason').textContent=result.reason;
    $('#reserva-status').classList.toggle('good',result.valid);
    $('#reserva-status').classList.toggle('bad',!result.valid);
    $('#reserva-formula').textContent=result.valid?`(${hours} × $2.500) + $1.000`:'No se realiza el cálculo';
    $('#reserva-resultado-label').textContent=result.valid?'Importe total: ':'Resultado: ';
    $('#reserva-resultado').textContent=result.valid?money(result.total):'Reserva no válida.';
  }
  if(reservation){reservation.addEventListener('change',updateReservation);$('#reserva-reset').addEventListener('click',()=>{reservation.value='3';updateReservation();});updateReservation();}
  // A fixed PSeInt example: make the order of execution visible.
  const traceNext=$('#pseint-trace-next');
  const traceFrames=[
    {label:'Preparado para ejecutar',detail:'El proceso todavía no se ha iniciado.',lines:[]},
    {label:'Paso 1 · Inicio del proceso',detail:'Proceso Bienvenida identifica el inicio del algoritmo.',lines:[]},
    {label:'Paso 2 · Primera instrucción',detail:'Escribir muestra el primer mensaje.',lines:['Bienvenido al programa']},
    {label:'Paso 3 · Segunda instrucción',detail:'Escribir muestra el segundo mensaje sin cambiar el anterior.',lines:['Bienvenido al programa','Estamos aprendiendo a programar']},
    {label:'Paso 4 · Fin del proceso',detail:'El algoritmo ha terminado y no quedan instrucciones por ejecutar.',lines:['Bienvenido al programa','Estamos aprendiendo a programar']}
  ];
  let traceStep=0;
  function updateTrace() {
    const frame=traceFrames[traceStep];
    $('#pseint-trace-step').textContent=frame.label;
    $('#pseint-trace-detail').textContent=frame.detail;
    $$('.trace-line[data-step]').forEach(line=>{
      const active=Number(line.dataset.step)===traceStep;
      line.classList.toggle('current',active);
      if(active)line.setAttribute('aria-current','step');else line.removeAttribute('aria-current');
    });
    const output=$('#pseint-trace-output');
    output.replaceChildren();
    if(!frame.lines.length){const placeholder=document.createElement('span');placeholder.className='terminal-placeholder';placeholder.textContent='Todavía no hay mensajes.';output.append(placeholder);}
    else output.textContent=frame.lines.join('\n');
    traceNext.disabled=traceStep===traceFrames.length-1;
    traceNext.textContent=traceNext.disabled?'Ejecución finalizada':'Siguiente paso';
    $('#pseint-trace-status').classList.toggle('good',traceNext.disabled);
  }
  if(traceNext){
    traceNext.addEventListener('click',()=>{if(traceStep<traceFrames.length-1){traceStep++;updateTrace();}});
    $('#pseint-trace-reset').addEventListener('click',()=>{traceStep=0;updateTrace();traceNext.focus();});
    updateTrace();
  }
  // Type explorer: literal representations are not inferred from visual appearance alone.
  const typeSelector=$('#tipo-caso');
  const typeExamples={
    'integer': {literal:'25',name:'Entero',explanation:'Es un número sin parte decimal.',use:'Contar unidades o realizar cálculos aritméticos.'},
    'numeric-text': {literal:'"25"',name:'Caracter',explanation:'Las comillas delimitan texto compuesto por los dígitos 2 y 5; no es una representación numérica.',use:'Conservar una referencia textual o un código.'},
    'decimal': {literal:'5.8',name:'Real',explanation:'Es un valor numérico con parte decimal. En el pseudocódigo se utiliza el punto como separador decimal.',use:'Almacenar calificaciones, mediciones o resultados fraccionarios.'},
    'name': {literal:'"Camila"',name:'Caracter',explanation:'Las comillas delimitan una cadena de caracteres.',use:'Almacenar un nombre o un mensaje.'},
    'identifier': {literal:'"00125"',name:'Caracter',explanation:'El contenido es texto y conserva los ceros iniciales.',use:'Representar un identificador cuyo formato debe mantenerse.'},
    'boolean': {literal:'Verdadero',name:'Logico',explanation:'Sin comillas, representa uno de los dos valores de verdad del tipo lógico.',use:'Representar si un estado o una condición se cumple.'},
    'boolean-text': {literal:'"Verdadero"',name:'Caracter',explanation:'Las comillas hacen que el valor sea texto, aunque su contenido coincida con el nombre de un valor lógico.',use:'Mostrar o almacenar una palabra como texto.'}
  };
  function updateTypeExplorer() {
    const selected=typeExamples[typeSelector.value];
    if(!selected)return;
    $('#tipo-representacion').textContent=selected.literal;
    $('#tipo-nombre').textContent=selected.name;
    $('#tipo-explicacion').textContent=selected.explanation;
    $('#tipo-uso').textContent=selected.use;
  }
  if(typeSelector){typeSelector.addEventListener('change',updateTypeExplorer);$('#tipo-reinicio').addEventListener('click',()=>{typeSelector.value='integer';updateTypeExplorer();typeSelector.focus();});updateTypeExplorer();}
  // Scalar variable memory trace: fixed example, not a general interpreter.
  const variablesNext=$('#variables-next');
  const variableFrames=[
    {label:'Preparado para ejecutar',detail:'El proceso todavía no se ha iniciado.',declared:false,edad:null,copia:null,output:[]},
    {label:'Paso 1 · Inicio del proceso',detail:'Comienza la ejecución del algoritmo.',declared:false,edad:null,copia:null,output:[]},
    {label:'Paso 2 · Declarar las variables',detail:'Se establecen los nombres y el tipo Entero. Aún no les hemos asignado los valores de este ejemplo.',declared:true,edad:null,copia:null,output:[]},
    {label:'Paso 3 · Primera asignación',detail:'edad recibe el valor 25.',declared:true,edad:25,copia:null,output:[]},
    {label:'Paso 4 · Copiar un valor',detail:'copia recibe el valor que edad tiene actualmente: 25.',declared:true,edad:25,copia:25,output:[]},
    {label:'Paso 5 · Modificar una variable',detail:'edad cambia a 26. copia conserva su propio valor, 25.',declared:true,edad:26,copia:25,output:[]},
    {label:'Paso 6 · Mostrar edad',detail:'Escribir obtiene el valor actual de edad y muestra 26.',declared:true,edad:26,copia:25,output:['26']},
    {label:'Paso 7 · Mostrar copia',detail:'Escribir muestra 25 en una nueva línea. Los valores de las variables no cambian.',declared:true,edad:26,copia:25,output:['26','25']},
    {label:'Paso 8 · Fin del proceso',detail:'La ejecución ha terminado. Se conserva en pantalla una representación del último estado observado.',declared:true,edad:26,copia:25,output:['26','25']}
  ];
  let variablesStep=0;
  function updateVariablesTrace(){
    const frame=variableFrames[variablesStep];
    $('#variables-step-title').textContent=frame.label;
    $('#variables-step-detail').textContent=frame.detail;
    $$('.trace-line[data-variable-step]').forEach(line=>{const active=Number(line.dataset.variableStep)===variablesStep;line.classList.toggle('current',active);if(active)line.setAttribute('aria-current','step');else line.removeAttribute('aria-current');});
    for(const name of ['edad','copia']){
      const value=frame[name];
      $('#trace-'+name).textContent=value===null?'—':String(value);
      $('#trace-'+name+'-state').textContent=!frame.declared?'No declarada':value===null?'Sin asignación explícita':variablesStep===8?'Último valor observado':'Valor almacenado';
      $('#trace-'+name+'-cell').classList.toggle('got-value',value!==null);
    }
    const output=$('#variables-output');output.replaceChildren();
    if(!frame.output.length){const placeholder=document.createElement('span');placeholder.className='terminal-placeholder';placeholder.textContent='Todavía no hay mensajes.';output.append(placeholder);}else output.textContent=frame.output.join('\n');
    variablesNext.disabled=variablesStep===variableFrames.length-1;
    variablesNext.textContent=variablesNext.disabled?'Ejecución finalizada':'Siguiente paso';
    $('#variables-status').classList.toggle('good',variablesNext.disabled);
  }
  if(variablesNext){variablesNext.addEventListener('click',()=>{if(variablesStep<variableFrames.length-1){variablesStep++;updateVariablesTrace();}});$('#variables-reset').addEventListener('click',()=>{variablesStep=0;updateVariablesTrace();variablesNext.focus();});updateVariablesTrace();}
  // Fixed interactive example for Leer/Escribir; no arbitrary code execution or network use.
  const ioForm=$('#io-form');
  const initialIOState=()=>({stage:0,name:null,number:null,lines:['Ingrese su nombre:']});
  function advanceIO(state,raw){
    const value=raw.trim();
    if(state.stage===0){
      if(!value)return {error:'Ingresa un nombre para esta demostración.'};
      if(value.length>60)return {error:'Utiliza un nombre de hasta 60 caracteres en esta demostración.'};
      return {state:{stage:1,name:value,number:null,lines:[...state.lines,'› '+value,'Ingrese su número favorito (entero):']}};
    }
    if(state.stage===1){
      if(!/^[+-]?\d+$/.test(value)||!Number.isSafeInteger(Number(value))||Math.abs(Number(value))>999999)return {error:'Para esta demostración, ingresa un número entero entre −999999 y 999999.'};
      const number=Number(value);
      return {state:{stage:2,name:state.name,number,lines:[...state.lines,'› '+value,'Hola, '+state.name+'.','Tu número favorito es '+number+'.']}};
    }
    return {state};
  }
  let ioState=initialIOState();
  function renderIO(){
    const waitingName=ioState.stage===0,waitingNumber=ioState.stage===1,done=ioState.stage===2;
    $('#io-instruction').textContent=waitingName?'Leer nombre;':waitingNumber?'Leer numeroFavorito;':'FinProceso';
    $('#io-nombre').textContent=ioState.name===null?'—':ioState.name;
    $('#io-numero').textContent=ioState.number===null?'—':String(ioState.number);
    $('#io-nombre-state').textContent=ioState.name===null?'Esperando dato':'Valor almacenado';
    $('#io-numero-state').textContent=waitingName?'Sin asignación explícita':waitingNumber?'Esperando dato':'Valor almacenado';
    $('#io-nombre-cell').classList.toggle('got-value',ioState.name!==null);$('#io-numero-cell').classList.toggle('got-value',ioState.number!==null);
    const output=$('#io-console');output.textContent=ioState.lines.join('\n');output.scrollTop=output.scrollHeight;
    $('#io-status-title').textContent=done?'Ejecución finalizada':'Esperando el dato';
    $('#io-status-detail').textContent=done?'El algoritmo utilizó los valores almacenados para construir los mensajes.':waitingName?'Leer nombre detiene temporalmente la ejecución hasta recibir el texto.':'Leer numeroFavorito espera un número entero; el nombre ya está almacenado.';
    $('#io-status').classList.toggle('good',done);
    ioForm.hidden=done;
    const input=$('#io-input');input.value='';input.removeAttribute('aria-invalid');input.placeholder=waitingName?'Ejemplo: Camila':'Número entero de −999999 a 999999';input.maxLength=waitingName?60:7;
    $('#io-input-label').textContent=waitingName?'Nombre':'Número favorito (entero)';
    $('#io-input-feedback').textContent='';
  }
  if(ioForm){
    ioForm.addEventListener('submit',event=>{event.preventDefault();const input=$('#io-input');const result=advanceIO(ioState,input.value);if(result.error){input.setAttribute('aria-invalid','true');$('#io-input-feedback').textContent=result.error;input.focus();return;}ioState=result.state;renderIO();if(ioState.stage!==2)input.focus();else $('#io-reset').focus();});
    $('#io-reset').addEventListener('click',()=>{ioState=initialIOState();renderIO();$('#io-input').focus();});
    renderIO();
  }
  // Preset arithmetic traces. No dynamic evaluation of user-defined code.
  const precedenceSelect=$('#precedencia-caso');
  const arithmeticExamples={
    simple:[['2 + 3 * 4','Identificar la primera operación','La multiplicación tiene prioridad sobre la suma.'],['2 + 12','Resolver la multiplicación','3 * 4 = 12. Ahora queda una suma.'],['14','Resultado final','2 + 12 = 14.']],
    parentheses:[['(2 + 3) * 4','Identificar la primera operación','El contenido de los paréntesis se evalúa primero.'],['5 * 4','Resolver el paréntesis','2 + 3 = 5. Ahora queda una multiplicación.'],['20','Resultado final','5 * 4 = 20.']],
    nested:[['(10 - (2 + 3)) * 4','Identificar la primera operación','Comenzamos por el paréntesis más interno.'],['(10 - 5) * 4','Resolver el paréntesis interno','2 + 3 = 5.'],['5 * 4','Resolver el paréntesis exterior','10 - 5 = 5.'],['20','Resultado final','5 * 4 = 20.']],
    average:[['(5 + 7) / 2','Identificar la primera operación','El paréntesis agrupa la suma de ambas notas.'],['12 / 2','Resolver la suma','5 + 7 = 12.'],['6','Resultado final','12 / 2 = 6.']],
    division:[['20 / 5 * 2','Identificar la primera operación','División y multiplicación tienen la misma prioridad; comenzamos desde la izquierda.'],['4 * 2','Resolver la división','20 / 5 = 4.'],['8','Resultado final','4 * 2 = 8.']],
    subtraction:[['18 - 6 - 2','Identificar la primera operación','Las restas tienen la misma prioridad; evaluamos desde la izquierda.'],['12 - 2','Resolver la primera resta','18 - 6 = 12.'],['10','Resultado final','12 - 2 = 10.']],
    power:[['2 ^ 3 + 5','Identificar la primera operación','La potencia tiene prioridad sobre la suma.'],['8 + 5','Resolver la potencia','2 ^ 3 = 8.'],['13','Resultado final','8 + 5 = 13.']],
    mod:[['17 MOD 5 + 4','Identificar la primera operación','El módulo tiene prioridad sobre la suma.'],['2 + 4','Resolver el módulo','17 MOD 5 = 2.'],['6','Resultado final','2 + 4 = 6.']]
  };
  let arithmeticStep=0;
  function updatePrecedence(){
    const frames=arithmeticExamples[precedenceSelect.value];
    if(!frames)return;
    const frame=frames[arithmeticStep],finished=arithmeticStep===frames.length-1;
    $('#precedencia-expression').textContent=frame[0];
    $('#precedencia-step').textContent=frame[1];
    $('#precedencia-detail').textContent=frame[2];
    $('#precedencia-next').disabled=finished;
    $('#precedencia-next').textContent=finished?'Cálculo finalizado':'Siguiente paso';
    $('#precedencia-status').classList.toggle('good',finished);
    $('#precedencia-expression').parentElement.classList.toggle('complete',finished);
  }
  if(precedenceSelect){precedenceSelect.addEventListener('change',()=>{arithmeticStep=0;updatePrecedence();});$('#precedencia-next').addEventListener('click',()=>{if(arithmeticStep<arithmeticExamples[precedenceSelect.value].length-1){arithmeticStep++;updatePrecedence();}});$('#precedencia-reset').addEventListener('click',()=>{arithmeticStep=0;updatePrecedence();$('#precedencia-next').focus();});updatePrecedence();}
  // Comparison explorer: finite integer operands and a fixed set of operators.
  const relationalOperators={
    gt:{symbol:'>',label:'mayor que',test:(a,b)=>a>b},
    lt:{symbol:'<',label:'menor que',test:(a,b)=>a<b},
    eq:{symbol:'=',label:'igual que',test:(a,b)=>a===b},
    ne:{symbol:'<>',label:'distinto de',test:(a,b)=>a!==b},
    ge:{symbol:'>=',label:'mayor o igual que',test:(a,b)=>a>=b},
    le:{symbol:'<=',label:'menor o igual que',test:(a,b)=>a<=b}
  };
  function compareValues(a,b,op){
    const rule=relationalOperators[op];
    const result=rule.test(a,b);
    const relation=a===b?'ambos valores son iguales':a>b?'el primer valor es mayor que el segundo':'el primer valor es menor que el segundo';
    return {expression:a+' '+rule.symbol+' '+b,result,detail:(result?'Se cumple':'No se cumple')+' la relación «'+rule.label+'»: '+relation+'.'};
  }
  const relOp=$('#rel-op');
  if(relOp){
    const left=$('#rel-left'),right=$('#rel-right');
    function renderComparison(){
      const a=Number(left.value),b=Number(right.value);
      const comparison=compareValues(a,b,relOp.value);
      $('#rel-left-value').textContent=String(a);
      $('#rel-right-value').textContent=String(b);
      $('#rel-expression').textContent=comparison.expression;
      $('#rel-result').textContent=comparison.result?'Verdadero':'Falso';
      $('#rel-status').classList.toggle('good',comparison.result);
      $('#rel-detail').textContent=comparison.detail;
    }
    left.addEventListener('input',renderComparison);
    right.addEventListener('input',renderComparison);
    relOp.addEventListener('change',renderComparison);
    $('#rel-reset').addEventListener('click',()=>{left.value='18';right.value='18';relOp.value='ge';renderComparison();});
    renderComparison();
  }
  // Conditional routes: a fixed example that compares simple and double selection.
  function conditionalPurchase(price,mode){
    const double=mode==='double';
    const qualifies=price>=20000;
    const discount=qualifies?price*10/100:0;
    return {double,qualifies,discount,total:price-discount};
  }
  const condMode=$('#cond-mode');
  if(condMode){
    const price=$('#cond-price');
    const formatMoney=value=>'$'+value.toLocaleString('es-CL');
    function renderConditional(){
      const amount=Number(price.value);
      const {double,qualifies,discount,total}=conditionalPurchase(amount,condMode.value);
      $('#cond-price-value').textContent=formatMoney(amount);
      $('#cond-before').textContent=double?'El descuento se asignará en uno de los bloques.':'descuento <- 0;';
      $('#cond-before-desc').textContent=double?'Todavía no se ha asignado explícitamente el descuento.':'El descuento comienza en cero.';
      $('#cond-expression').textContent=amount+' >= 20000';
      $('#cond-bool').textContent=qualifies?'Verdadero':'Falso';
      $('#cond-true').classList.toggle('selected',qualifies);
      $('#cond-false').classList.toggle('selected',double&&!qualifies);
      $('#cond-true-status').textContent=qualifies?'Se ejecuta':'Se omite';
      $('#cond-false-title').textContent=double?'Si es falso · Sino':'Si es falso · Sin Sino';
      $('#cond-false-status').textContent=qualifies?'No se utiliza':double?'Se ejecuta':'Continúa sin ejecutar un bloque';
      $('#cond-false-code').textContent=double?'descuento <- 0;':'No hay bloque alternativo.';
      $('#cond-discount').textContent=formatMoney(discount);
      $('#cond-total').textContent=formatMoney(total);
      $('#cond-explanation').classList.toggle('good',qualifies);
      $('#cond-explanation').textContent=qualifies?'Se cumple la condición. Se calcula el descuento y después se obtiene el total.':double?'No se cumple la condición. Se ejecuta Sino, que asigna cero al descuento. Después se obtiene el total.':'No se cumple la condición. Se omite el bloque Entonces, se conserva el descuento inicial de cero y después se obtiene el total.';
    }
    price.addEventListener('input',renderConditional);
    condMode.addEventListener('change',renderConditional);
    $('#cond-reset').addEventListener('click',()=>{price.value='20000';condMode.value='simple';renderConditional();});
    renderConditional();
  }
  // Step-by-step trace of a fixed nested decision; no evaluation of arbitrary code.
  function nestedScoreFrames(score){
    const initial={line:0,outer:'Pendiente',inner:'Pendiente',category:null,output:null,title:'Preparado para ejecutar',detail:'El puntaje ya fue ingresado. La categoría aún no se ha asignado.'};
    const frames=[initial];
    const add=(line,title,detail,changes={})=>frames.push({...frames[frames.length-1],line,title,detail,...changes});
    const outer=score>=90;
    add(1,'Evaluar la condición exterior',score+' >= 90 es '+(outer?'Verdadero. Se selecciona el bloque Entonces exterior.':'Falso. Se debe entrar en el Sino exterior.'),{outer:outer?'Verdadero':'Falso',inner:outer?'No se evalúa':'Pendiente'});
    if(outer){
      add(2,'Asignar categoría','La categoría Oro se almacena. La estructura interior está en el bloque que se omite.',{category:'Oro'});
    }else{
      add(3,'Entrar en el Sino exterior','La condición exterior fue falsa. Ahora se alcanza la decisión interior.');
      const inner=score>=60;
      add(4,'Evaluar la condición interior',score+' >= 60 es '+(inner?'Verdadero. Se selecciona el Entonces interior.':'Falso. Se selecciona el Sino interior.'),{inner:inner?'Verdadero':'Falso'});
      if(inner){
        add(5,'Asignar categoría','Se almacena Plata. Se omite el Sino interior.',{category:'Plata'});
      }else{
        add(6,'Entrar en el Sino interior','La segunda condición también fue falsa.');
        add(7,'Asignar categoría','Se almacena Bronce.',{category:'Bronce'});
      }
      add(8,'Cerrar la estructura interior','Finaliza la decisión que estaba dentro del Sino exterior.');
    }
    add(9,'Cerrar la estructura exterior','La decisión completa ha terminado. Se mantiene la categoría asignada.');
    const category=frames[frames.length-1].category;
    add(10,'Mostrar la categoría','Escribir muestra '+category+'. Esta instrucción está después de ambos FinSi.',{output:category});
    return frames;
  }
  const nestedInput=$('#nested-score');
  if(nestedInput){
    let position=0;
    let frames=nestedScoreFrames(Number(nestedInput.value));
    const next=$('#nested-next');
    function renderNested(){
      const score=Number(nestedInput.value),frame=frames[position],finished=position===frames.length-1;
      const visited=new Set(frames.slice(1,position).map(f=>f.line));
      $('#nested-score-value').textContent=String(score);
      $('#nested-outer-expr').textContent=score+' >= 90';
      $('#nested-inner-expr').textContent=score+' >= 60';
      $('#nested-outer-state').textContent=frame.outer;
      $('#nested-inner-state').textContent=frame.inner;
      $('#nested-category').textContent=frame.category??'—';
      const output=$('#nested-output');
      if(frame.output===null){
        output.replaceChildren();
        const p=document.createElement('span');p.className='terminal-placeholder';p.textContent='Todavía no hay mensajes.';output.append(p);
      }else output.textContent=frame.output;
      $$('.trace-line[data-nested-line]').forEach(row=>{
        const line=Number(row.dataset.nestedLine),active=line===frame.line;
        row.classList.toggle('current',active);
        row.classList.toggle('visited',visited.has(line));
        if(active)row.setAttribute('aria-current','step');else row.removeAttribute('aria-current');
      });
      $('#nested-step').textContent=position===0?frame.title:'Paso '+position+' · '+frame.title;
      $('#nested-detail').textContent=frame.detail;
      $('#nested-status').classList.toggle('good',finished);
      next.disabled=finished;
      next.textContent=finished?'Recorrido finalizado':'Siguiente paso';
    }
    function resetNested(){position=0;frames=nestedScoreFrames(Number(nestedInput.value));renderNested();}
    nestedInput.addEventListener('input',resetNested);
    next.addEventListener('click',()=>{if(position<frames.length-1){position++;renderNested();}});
    $('#nested-reset').addEventListener('click',()=>{resetNested();next.focus();});
    renderNested();
  }
  // Logic explorer: boolean operands and two fixed parenthesis groupings.
  const logicLabel=value=>value?'Verdadero':'Falso';
  function logicValues(a,b){return {and:a&&b,or:a||b,notA:!a,notB:!b};}
  function groupedLogic(a,b,c){return {bc:b||c,ab:a&&b,correct:a&&(b||c),other:(a&&b)||c};}
  const logicA=$('#logic-a');
  if(logicA){
    const logicB=$('#logic-b');
    function renderLogic(){
      const a=logicA.value==='true',b=logicB.value==='true',r=logicValues(a,b);
      for(const [id,value] of [['and',r.and],['or',r.or],['not-a',r.notA],['not-b',r.notB]]){
        $('#logic-'+id).textContent=logicLabel(value);
        $('#logic-'+id+'-card').classList.toggle('is-true',value);
      }
      $$('[data-logic-row]').forEach(row=>{
        const active=row.dataset.logicRow===String(a)+','+String(b);
        row.classList.toggle('logic-current',active);
        if(active)row.setAttribute('aria-current','true');else row.removeAttribute('aria-current');
      });
      $('#logic-explanation').textContent=a&&b?'Ambas condiciones son verdaderas. Y y O producen Verdadero.':!a&&!b?'Ambas condiciones son falsas. Y y O producen Falso.':'Solo '+(a?'A':'B')+' es verdadera. Y produce Falso y O produce Verdadero.';
    }
    logicA.addEventListener('change',renderLogic);
    logicB.addEventListener('change',renderLogic);
    $('#logic-reset').addEventListener('click',()=>{logicA.value='true';logicB.value='false';renderLogic();});
    renderLogic();
  }
  const logicGroupA=$('#logic-g-a');
  if(logicGroupA){
    const bInput=$('#logic-g-b'),cInput=$('#logic-g-c');
    function renderLogicGroup(){
      const a=logicGroupA.checked,b=bInput.checked,c=cInput.checked,r=groupedLogic(a,b,c);
      for(const [id,value] of [['a-value',a],['b-value',b],['c-value',c],['bc',r.bc],['ab',r.ab],['correct',r.correct],['other',r.other]]){
        $('#logic-g-'+id).textContent=logicLabel(value);
        if(id==='correct'||id==='other')$('#logic-g-'+id).classList.toggle('is-true',value);
      }
      $('#logic-g-explanation').textContent=r.correct!==r.other?'Las expresiones producen resultados diferentes. La agrupación alternativa permite el préstamo aunque la herramienta no está disponible.':r.correct?'Las dos expresiones son verdaderas para estos valores. En la regla del problema hay disponibilidad y se cumple al menos una alternativa.':'Las dos expresiones son falsas para estos valores. No se cumplen los requisitos de la regla del problema.';
    }
    [logicGroupA,bInput,cInput].forEach(input=>input.addEventListener('change',renderLogicGroup));
    $('#logic-g-reset').addEventListener('click',()=>{logicGroupA.checked=false;bInput.checked=false;cInput.checked=true;renderLogicGroup();});
    renderLogicGroup();
  }
  // A fixed Segun example: one case is selected and one common instruction follows.
  function selectedConversion(meters,option){
    const conversion={
      1:{unit:'centímetros',label:'Centimetros',value:meters*100},
      2:{unit:'milímetros',label:'Milimetros',value:meters*1000},
      3:{unit:'kilómetros',label:'Kilometros',value:meters/1000}
    }[option];
    return conversion?{caseId:String(option),...conversion}:{caseId:'default'};
  }
  const selectionOption=$('#selection-option');
  if(selectionOption){
    const metersInput=$('#selection-meters');
    const meterFormat=new Intl.NumberFormat('es-CL',{useGrouping:false,maximumFractionDigits:4});
    function renderSelection(){
      const meters=Number(metersInput.value),option=Number(selectionOption.value),r=selectedConversion(meters,option);
      $('#selection-meters-value').textContent=meterFormat.format(meters)+' m';
      $('#selection-expression').textContent='opcion = '+option;
      for(const id of ['1','2','3','default']){
        const active=id===r.caseId;
        const row=$('#selection-case-'+id);
        row.classList.toggle('selected',active);
        row.classList.toggle('other',active&&id==='default');
        $('#selection-status-'+id).textContent=active?'Se ejecuta':'Se omite';
        if(active)row.setAttribute('aria-current','true');else row.removeAttribute('aria-current');
      }
      $('#selection-output').textContent=(r.caseId==='default'?'Opcion no valida.':r.label+': '+meterFormat.format(r.value))+'\nConsulta finalizada.';
      $('#selection-explanation').classList.toggle('good',r.caseId!=='default');
      $('#selection-explanation').textContent=r.caseId==='default'?'El valor '+option+' no coincide con ningún caso numérico. Se ejecuta De Otro Modo y luego se muestra el mensaje final.':'El valor '+option+' coincide con el caso '+option+'. Solo se ejecuta la conversión a '+r.unit+'; luego se muestra el mensaje final.';
    }
    selectionOption.addEventListener('change',renderSelection);
    metersInput.addEventListener('input',renderSelection);
    $('#selection-reset').addEventListener('click',()=>{metersInput.value='2.5';selectionOption.value='2';renderSelection();});
    renderSelection();
  }
  // Finite, illustrative traces for a prior continuation check and a posterior exit check.
  function buildLoopIntroTrace(goal,mode){
    const frames=[];
    let emitted=0,checks=0;
    function add(phase,title,detail,condition,status){
      frames.push({phase,title,detail,condition,status,emitted,checks});
    }
    add('init','Estado inicial','Se inicia el algoritmo: todavía no se ha emitido ningún comprobante.','La condición aún no se ha evaluado.','El cuerpo todavía no se ha ejecutado.');
    function emit(){
      const before=emitted;
      emitted++;
      add('body','Ejecutar iteración '+emitted,'Se emite un comprobante y se actualiza la variable emitidos.','emitidos: '+before+' → '+emitted,emitted>goal?'Se emitió un comprobante adicional a la cantidad solicitada.':'Se completó la iteración '+emitted+'.');
    }
    if(mode==='pre'){
      while(true){
        const go=emitted<goal;
        checks++;
        add('check','Comprobar condición de continuación',go?'La condición es verdadera: corresponde ejecutar otra iteración.':'La condición es falsa: el cuerpo no se vuelve a ejecutar.',emitted+' < '+goal+' → '+(go?'Verdadero':'Falso'),go?'El ciclo continúa.':'El ciclo debe finalizar.');
        if(!go)break;
        emit();
      }
    }else{
      do{
        emit();
        const stop=emitted>=goal;
        checks++;
        add('check','Comprobar condición de salida',stop?'La condición es verdadera: corresponde finalizar la repetición.':'La condición es falsa: corresponde ejecutar otra iteración.',emitted+' >= '+goal+' → '+(stop?'Verdadero':'Falso'),stop?'El ciclo debe finalizar.':'El ciclo continúa.');
      }while(emitted<goal);
    }
    const exact=emitted===goal;
    add('end','Salir del ciclo','El programa continúa con las instrucciones que están después de la estructura repetitiva.','Comprobaciones: '+checks+' · Iteraciones: '+emitted,exact?'Se completó el proceso con '+emitted+' '+(emitted===1?'comprobante emitido.':'comprobantes emitidos.'):'Se emitió 1 comprobante aunque la cantidad solicitada era 0. Para este problema conviene comprobar antes o validar la cantidad antes de comenzar.');
    return frames;
  }
  const loopIntroCount=$('#loop-intro-count');
  if(loopIntroCount){
    const modeInput=$('#loop-intro-mode');
    const indicator=$('#loop-intro-indicator');
    const next=$('#loop-intro-next'),prev=$('#loop-intro-prev'),finish=$('#loop-intro-finish');
    let loopFrames=[],loopPosition=0;
    function renderLoopIntro(){
      const goal=Number(loopIntroCount.value),mode=modeInput.value,f=loopFrames[loopPosition];
      $('#loop-intro-count-value').textContent=goal;
      $('#loop-intro-mode-print').textContent=mode==='pre'?'Control previo: continuar mientras emitidos < cantidad.':'Control posterior: salir cuando emitidos >= cantidad.';
      $('#loop-intro-phases').classList.toggle('post',mode==='post');
      for(const phase of ['init','check','body','end']){
        const element=$('#loop-intro-'+phase),active=f.phase===phase;
        element.classList.toggle('active',active);
        if(active)element.setAttribute('aria-current','step');else element.removeAttribute('aria-current');
      }
      $('#loop-intro-goal').textContent=goal;
      $('#loop-intro-iterations').textContent=f.emitted;
      $('#loop-intro-emitted').textContent=f.emitted;
      $('#loop-intro-checks').textContent=f.checks;
      $('#loop-intro-step').textContent='Paso '+loopPosition+' · '+f.title;
      $('#loop-intro-description').textContent=f.detail;
      $('#loop-intro-condition').textContent=f.condition;
      indicator.textContent='';
      indicator.setAttribute('aria-label',f.emitted+' comprobantes emitidos de '+goal+' solicitados');
      if(Math.max(goal,f.emitted)===0){
        const span=document.createElement('span');span.className='loop-none';span.textContent='No se solicitaron comprobantes.';indicator.appendChild(span);
      }
      for(let i=1;i<=Math.max(goal,f.emitted);i++){
        const span=document.createElement('span');
        const extra=i>goal,emitted=i<=f.emitted;
        span.className='loop-ticket '+(extra?'extra':emitted?'emitted':'pending');
        span.textContent=extra?'Comprobante adicional':(emitted?'✓ ':'')+i;
        span.setAttribute('aria-label','Comprobante '+i+': '+(extra?'adicional no solicitado':emitted?'emitido':'pendiente'));
        indicator.appendChild(span);
      }
      const status=$('#loop-intro-status');
      status.textContent=f.status;
      status.classList.toggle('good',f.phase==='end'&&f.emitted===goal);
      status.classList.toggle('bad',f.emitted>goal);
      prev.disabled=loopPosition===0;
      next.disabled=finish.disabled=loopPosition===loopFrames.length-1;
    }
    function resetLoopIntro(){
      loopFrames=buildLoopIntroTrace(Number(loopIntroCount.value),modeInput.value);
      loopPosition=0;renderLoopIntro();
    }
    loopIntroCount.addEventListener('input',resetLoopIntro);
    modeInput.addEventListener('change',resetLoopIntro);
    next.addEventListener('click',()=>{if(loopPosition<loopFrames.length-1){loopPosition++;renderLoopIntro();}});
    prev.addEventListener('click',()=>{if(loopPosition>0){loopPosition--;renderLoopIntro();}});
    finish.addEventListener('click',()=>{loopPosition=loopFrames.length-1;renderLoopIntro();});
    $('#loop-intro-reset').addEventListener('click',resetLoopIntro);
    resetLoopIntro();
  }
  // Model a finite integer Para with explicit nonzero step. The candidate
  // checked after the last iteration is not presented as a variable after FinPara.
  function buildForTrace(start,limit,step){
    const frames=[],values=[];
    if(step===0){
      return {values,frames:[{line:'header',title:'Recorrido no simulado',detail:'El paso cero no permite avanzar hacia el límite. Selecciona un paso distinto de cero.',condition:'Con Paso 0 → sin avance',candidate:null,iterations:0,output:[],status:'No se ejecuta la demostración con paso cero.',kind:'invalid'}],invalid:true};
    }
    const within=value=>step>0?value<=limit:value>=limit;
    for(let n=start;within(n);n+=step)values.push(n);
    let candidate=null,iterations=0,output=[];
    function add(line,title,detail,condition,status,kind=''){
      frames.push({line,title,detail,condition,candidate,iterations,output:[...output],status,kind});
    }
    add(null,'Preparado','El algoritmo está listo para comenzar.','El recorrido todavía no ha empezado.','Avanza para seguir el algoritmo.');
    output.push('Inicio');
    add('before','Instrucción anterior al ciclo','Se muestra Inicio una sola vez, antes de comenzar la repetición.','Escribir "Inicio";','Todavía no se completa ninguna iteración.');
    candidate=start;
    add('header','Preparar el recorrido','La variable de control recibe el valor inicial.','i <- '+start,'El ciclo está preparado para evaluar el primer valor.');
    const comparison=step>0?' <= ':' >= ';
    while(true){
      const can=within(candidate);
      add('header','Comprobar el límite',can?'El valor está dentro del límite en el sentido del paso. Corresponde ejecutar el cuerpo.':'El valor examinado está fuera del límite. No se ejecuta el cuerpo.',candidate+comparison+limit+' → '+(can?'Verdadero':'Falso'),can?'Se permite la siguiente iteración.':'El recorrido ha terminado.');
      if(!can)break;
      iterations++;
      output.push(String(candidate));
      add('body','Ejecutar iteración '+iterations,'El cuerpo muestra el valor actual de i.','Escribir '+candidate+';','Se completó la iteración '+iterations+'.');
      const previous=candidate;
      candidate+=step;
      add('end','Aplicar el paso','La estructura actualiza automáticamente el valor que se examinará a continuación.',previous+' + ('+step+') = '+candidate,'Todavía no se ha ejecutado una nueva iteración.');
    }
    candidate=null;
    output.push('Fin');
    add('after','Continuar después de FinPara','Se muestra Fin una sola vez, tras concluir el recorrido.','Escribir "Fin";',iterations===0?'El cuerpo no se ejecutó; la instrucción posterior sí se ejecutó.':'El ciclo finalizó tras '+iterations+' '+(iterations===1?'iteración.':'iteraciones.'),'complete');
    return {values,frames,invalid:false};
  }
  const forStart=$('#for-start');
  if(forStart){
    const limitInput=$('#for-limit'),stepInput=$('#for-step');
    const prev=$('#for-prev'),next=$('#for-next'),finish=$('#for-finish');
    let run=null,position=0;
    function renderForTrace(){
      const start=Number(forStart.value),limit=Number(limitInput.value),step=Number(stepInput.value),f=run.frames[position];
      for(const [name,value] of [['start',start],['limit',limit],['step',step]]){
        $('#for-'+name+'-value').textContent=value;
        $('#for-code-'+name).textContent=value;
      }
      for(const line of ['before','header','body','end','after']){
        const el=$('#for-line-'+line),active=f.line===line;
        el.classList.toggle('current',active);
        if(active)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
      }
      $('#for-current').textContent=f.candidate===null?'—':f.candidate;
      $('#for-iterations').textContent=f.iterations;
      $('#for-expected').textContent=run.invalid?'—':run.values.length;
      $('#for-frame-title').textContent='Paso '+position+' · '+f.title;
      $('#for-frame-detail').textContent=f.detail;
      $('#for-frame-condition').textContent=f.condition;
      const values=$('#for-values');values.textContent='';
      if(run.values.length===0){
        const span=document.createElement('span');span.className='for-value-note';span.textContent=run.invalid?'Paso cero: no se muestra un recorrido.':'No hay valores válidos en este recorrido.';values.appendChild(span);
      }
      run.values.forEach((value,index)=>{
        const span=document.createElement('span'),done=index<f.iterations,active=value===f.candidate&&!done;
        span.className='for-value'+(done?' done':active?' next':'');
        span.textContent=done?'✓ '+value:String(value);
        span.setAttribute('aria-label','Valor '+value+': '+(done?'procesado':active?'en comprobación':'pendiente'));values.appendChild(span);
      });
      $('#for-output').textContent=f.output.length?f.output.join('\n'):'Todavía no hay salida.';
      const status=$('#for-status');status.textContent=f.status;
      status.classList.toggle('good',f.kind==='complete');status.classList.toggle('bad',f.kind==='invalid');
      prev.disabled=position===0;next.disabled=finish.disabled=position===run.frames.length-1;
    }
    function resetForTrace(){run=buildForTrace(Number(forStart.value),Number(limitInput.value),Number(stepInput.value));position=0;renderForTrace();}
    forStart.addEventListener('input',resetForTrace);limitInput.addEventListener('input',resetForTrace);stepInput.addEventListener('change',resetForTrace);
    prev.addEventListener('click',()=>{if(position>0){position--;renderForTrace();}});
    next.addEventListener('click',()=>{if(position<run.frames.length-1){position++;renderForTrace();}});
    finish.addEventListener('click',()=>{position=run.frames.length-1;renderForTrace();});
    $('#for-reset').addEventListener('click',resetForTrace);
    resetForTrace();
  }
  // Compare a single input outside of a loop with the same input inside.
  function forReadValues(mode,prices){
    const reads=mode==='inside'?3:1;
    const valid=prices.slice(0,reads).every(value=>value!==null&&Number.isInteger(value)&&value>=0&&value<=100000);
    return {valid,reads,values:valid?(reads===1?[prices[0],prices[0],prices[0]]:prices.slice(0,3)):[]};
  }
  const forInputMode=$('#for-input-mode');
  if(forInputMode){
    const inputs=[1,2,3].map(i=>$('#for-price-'+i));
    const inputCode=$('#for-input-code'),inputStatus=$('#for-input-status');
    function renderForInputs(){
      const inside=forInputMode.value==='inside';
      const readings=inputs.map(input=>input.value.trim()===''?null:Number(input.value));
      const r=forReadValues(forInputMode.value,readings);
      inputCode.textContent=inside?'Para i <- 1 Hasta 3 Hacer\n    Escribir "Ingrese precio:";\n    Leer precio;\n    Escribir precio;\nFinPara':'Escribir "Ingrese precio:";\nLeer precio;\nPara i <- 1 Hasta 3 Hacer\n    Escribir precio;\nFinPara';
      inputs.forEach((input,index)=>{
        input.disabled=!inside&&index>0;
        const n=readings[index],invalid=!input.disabled&&(n===null||!Number.isInteger(n)||n<0||n>100000);
        if(invalid)input.setAttribute('aria-invalid','true');else input.removeAttribute('aria-invalid');
        $('#for-read-'+(index+1)).textContent=inside?'Sí':'No: leído antes';
        $('#for-price-used-'+(index+1)).textContent=r.valid?r.values[index]:'—';
        $('#for-price-out-'+(index+1)).textContent=r.valid?r.values[index]:'—';
      });
      inputStatus.classList.toggle('good',r.valid&&inside);inputStatus.classList.toggle('bad',!r.valid);
      inputStatus.textContent=!r.valid?'Introduce precios enteros entre 0 y 100000 para las lecturas que se realizan.':inside?'Se realizan tres lecturas, una dentro de cada iteración. Cada precio ingresado reemplaza al anterior.':'Se realiza una sola lectura antes del ciclo. Los tres recorridos utilizan el mismo precio; los demás campos no se solicitan.';
    }
    inputs.forEach(input=>input.addEventListener('input',renderForInputs));
    forInputMode.addEventListener('change',renderForInputs);
    $('#for-input-reset').addEventListener('click',()=>{forInputMode.value='inside';[1200,3500,800].forEach((n,i)=>inputs[i].value=String(n));renderForInputs();});
    renderForInputs();
  }
  // Illustrate a pre-check loop. The two deliberately nonterminating modes
  // are paused after four complete iterations, without simulating a normal exit.
  function buildWhileTrace(start,mode){
    const frames=[];
    let pending=null,iterations=0,checks=0,output=[];
    function add(line,title,detail,condition,status,kind=''){
      frames.push({line,title,detail,condition,status,kind,pending,iterations,checks,output:[...output]});
    }
    add(null,'Preparado','El algoritmo está listo para comenzar.','Todavía no se evalúa la condición.','Avanza para seguir la ejecución.');
    pending=start;
    add('init','Inicializar pendientes','Se asigna la cantidad inicial de solicitudes.','pendientes <- '+pending,'El estado inicial está preparado.');
    while(true){
      const go=pending>0;checks++;
      add('check','Comprobar condición',go?'La condición es verdadera: se ingresa al cuerpo.':'La condición es falsa: no se ejecuta otra iteración.',pending+' > 0 → '+(go?'Verdadero':'Falso'),go?'Corresponde ejecutar la iteración '+(iterations+1)+'.':'Se permite salir del ciclo.');
      if(!go){
        output.push('Proceso finalizado.');
        add('after','Continuar después de FinMientras','La ejecución alcanza el mensaje que está fuera del ciclo.','Escribir "Proceso finalizado.";',iterations===0?'La condición inicial fue falsa: el cuerpo no se ejecutó.':'Se completaron '+iterations+' '+(iterations===1?'iteración.':'iteraciones.'),'complete');
        break;
      }
      if(mode!=='minus'&&iterations>=4){
        add('check','Demostración detenida',mode==='none'?'La variable no cambió: sigue siendo positiva. El algoritmo volvería a repetir el cuerpo.':'La variable aumentó en cada iteración y continúa siendo positiva. El algoritmo volvería a repetir el cuerpo.',pending+' > 0 → Verdadero','Ciclo infinito en este ejemplo. El simulador se detuvo después de 4 iteraciones; el algoritmo no llegó a la instrucción final.','paused');
        break;
      }
      output.push('Procesar solicitud.');
      add('body','Ejecutar el cuerpo','Se muestra el mensaje de procesamiento de una solicitud.','Escribir "Procesar solicitud.";', 'Iteración '+(iterations+1)+' en curso.');
      if(mode!=='none'){
        const previous=pending,delta=mode==='minus'?-1:1;
        pending+=delta;
        add('update','Actualizar pendientes',delta===-1?'Se reduce una unidad del estado pendiente.':'Se aumenta una unidad: el estado se aleja del límite de salida.','pendientes <- '+previous+(delta===-1?' - 1':' + 1')+' = '+pending,delta===-1?'La variable se aproxima a cero.':'La actualización tiene el sentido contrario al objetivo.');
      }
      iterations++;
      add('return','Volver a la condición',mode==='none'?'No existe una actualización en el cuerpo. El valor de pendientes permanece sin cambios.':'El cuerpo terminó. Se vuelve a comprobar con el valor actualizado.','pendientes = '+pending,mode==='none'?'La condición sigue verdadera porque el valor no cambió.':'Se completó la iteración '+iterations+'.');
    }
    return frames;
  }
  const whileStart=$('#while-start');
  if(whileStart){
    const updateInput=$('#while-update'),prev=$('#while-prev'),next=$('#while-next'),finish=$('#while-finish');
    let whileFrames=[],whilePosition=0;
    function renderWhileTrace(){
      const start=Number(whileStart.value),mode=updateInput.value,f=whileFrames[whilePosition];
      $('#while-start-value').textContent=start;
      $('#while-code-start').textContent=start;
      const hide=mode==='none';
      $('#while-line-update').hidden=hide;
      $('#while-code-update').textContent='    pendientes <- pendientes '+(mode==='plus'?'+':'-')+' 1;';
      $('#while-line-return-num').textContent=hide?'4':'5';
      $('#while-line-after-num').textContent=hide?'5':'6';
      for(const line of ['init','check','body','update','return','after']){
        const el=$('#while-line-'+line),active=f.line===line;
        el.classList.toggle('current',active);
        if(active)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
      }
      $('#while-pending').textContent=f.pending===null?'—':f.pending;
      $('#while-iterations').textContent=f.iterations;
      $('#while-checks').textContent=f.checks;
      $('#while-frame-title').textContent='Paso '+whilePosition+' · '+f.title;
      $('#while-frame-detail').textContent=f.detail;
      $('#while-frame-condition').textContent=f.condition;
      $('#while-output').textContent=f.output.length?f.output.join('\n'):'Todavía no hay salida.';
      const status=$('#while-status');
      status.textContent=f.status;
      status.classList.toggle('good',f.kind==='complete');status.classList.toggle('bad',f.kind==='paused');
      prev.disabled=whilePosition===0;next.disabled=finish.disabled=whilePosition===whileFrames.length-1;
    }
    function resetWhileTrace(){whileFrames=buildWhileTrace(Number(whileStart.value),updateInput.value);whilePosition=0;renderWhileTrace();}
    whileStart.addEventListener('input',resetWhileTrace);updateInput.addEventListener('change',resetWhileTrace);
    prev.addEventListener('click',()=>{if(whilePosition>0){whilePosition--;renderWhileTrace();}});
    next.addEventListener('click',()=>{if(whilePosition<whileFrames.length-1){whilePosition++;renderWhileTrace();}});
    finish.addEventListener('click',()=>{whilePosition=whileFrames.length-1;renderWhileTrace();});
    $('#while-reset').addEventListener('click',resetWhileTrace);
    resetWhileTrace();
  }
  // Model each read and its resulting condition; an invalid value starts
  // one iteration and pauses at the next Leer.
  function initialWhileValidation(){
    return {value:null,reads:0,iterations:0,done:false,output:['Ingrese una cantidad entre 1 y 10:']};
  }
  function advanceWhileValidation(state,value){
    if(state.done)return state;
    const low=value<1,high=value>10,invalid=low||high;
    return {value,reads:state.reads+1,iterations:state.iterations+(invalid?1:0),done:!invalid,low,high,output:[...state.output,'> '+value,invalid?'Cantidad no valida. Ingrese nuevamente:':'Cantidad aceptada: '+value]};
  }
  const whileValForm=$('#while-val-form');
  if(whileValForm){
    const input=$('#while-val-input'),submit=$('#while-val-submit'),status=$('#while-val-status'),terminal=$('#while-val-output');
    let whileValidation=initialWhileValidation();
    const boolText=value=>value?'Verdadero':'Falso';
    function renderWhileValidation(){
      const s=whileValidation,initial=s.reads===0,active=initial?'first':s.done?'after':'read';
      for(const line of ['first','check','body','read','end','after']){
        const el=$('#while-val-line-'+line),current=line===active;
        el.classList.toggle('current',current);
        if(current)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
      }
      $('#while-val-value').textContent=initial?'—':s.value;
      $('#while-val-reads').textContent=s.reads;
      $('#while-val-iterations').textContent=s.iterations;
      $('#while-val-evaluation').textContent=initial?'Esperando la primera lectura':s.done?'Condición falsa · salir del ciclo':'Condición verdadera · repetir la lectura';
      $('#while-val-explanation').textContent=initial?'La condición todavía no puede evaluarse, porque necesitamos recibir un dato.':s.done?'El dato se encuentra dentro del intervalo. La ejecución continúa después de FinMientras.':'El valor está fuera del intervalo. Se inició la iteración '+s.iterations+' y el programa espera un nuevo valor en el Leer interior.';
      $('#while-val-condition').textContent=initial?'cantidad < 1 O cantidad > 10':s.value+' < 1 O '+s.value+' > 10 → '+boolText(s.low)+' O '+boolText(s.high)+' → '+boolText(!s.done);
      terminal.textContent=s.output.join('\n');
      terminal.scrollTop=terminal.scrollHeight;
      status.textContent=initial?'Ingresa un valor para comenzar.':s.done?'Cantidad aceptada. El ciclo finalizó tras '+s.iterations+' '+(s.iterations===1?'iteración.':'iteraciones.'):'Cantidad fuera del intervalo de 1 a 10. Ingresa otra.';
      status.classList.toggle('good',s.done);status.classList.toggle('bad',!initial&&!s.done);
      input.disabled=submit.disabled=s.done;
      input.removeAttribute('aria-invalid');
    }
    whileValForm.addEventListener('submit',event=>{
      event.preventDefault();
      if(whileValidation.done)return;
      const raw=input.value.trim(),value=Number(raw);
      if(raw===''||!Number.isInteger(value)||value < -99999||value > 99999){
        input.setAttribute('aria-invalid','true');status.textContent='Para esta simulación, ingresa un número entero entre -99999 y 99999. La instrucción Leer aún no ha recibido un dato.';status.classList.toggle('bad',true);status.classList.toggle('good',false);return;
      }
      whileValidation=advanceWhileValidation(whileValidation,value);
      if(!whileValidation.done)input.value='';
      renderWhileValidation();
      if(!whileValidation.done)input.focus();
    });
    $('#while-val-reset').addEventListener('click',()=>{whileValidation=initialWhileValidation();input.value='0';renderWhileValidation();});
    renderWhileValidation();
  }
  // Post-check trace: a true Hasta Que condition terminates the cycle.
  // The intentionally reversed condition can stop early or never become true.
  function buildRepeatTrace(start,mode){
    const frames=[];
    let number=null,iterations=0,checks=0,output=[];
    function add(line,title,detail,condition,status,kind=''){
      frames.push({line,title,detail,condition,status,kind,number,iterations,checks,output:[...output]});
    }
    const reverse=mode==='reverse',expression=reverse?'numero <= 3':'numero > 3';
    add(null,'Preparado','El algoritmo está listo para comenzar.','Todavía no se evalúa la condición.','Avanza para seguir la ejecución.');
    number=start;
    add('init','Inicializar numero','Se asigna el valor inicial. Hasta Que aún no se ha evaluado.','numero <- '+number,'El estado inicial está preparado.');
    do{
      add('enter','Ingresar al cuerpo',iterations===0?'Repetir inicia la primera iteración sin comprobar la condición.':'La comprobación anterior fue falsa: corresponde entrar al cuerpo otra vez.','numero = '+number,'Iteración '+(iterations+1)+' en curso.');
      output.push(String(number));
      add('write','Mostrar numero','Escribir utiliza el valor actual de numero.','Escribir '+number+';','Se muestra '+number+' en la consola.');
      const before=number;
      number++;
      iterations++;
      add('update','Actualizar numero','Se suma 1 al valor anterior. El cuerpo de la iteración ya se ejecutó.','numero <- '+before+' + 1 = '+number,'A continuación se comprobará Hasta Que.');
      const stop=reverse?number<=3:number>3;
      checks++;
      const comparison=number+(reverse?' <= 3':' > 3')+' → '+(stop?'Verdadero':'Falso');
      add('check','Comprobar condición de salida',stop?'La condición es verdadera: no se ejecuta otra iteración.':'La condición es falsa: se vuelve al comienzo del cuerpo.',comparison,stop?'Se permite salir del ciclo.':'Corresponde ejecutar otra iteración.');
      if(stop){
        output.push('Fin del ciclo.');
        const normal=!reverse&&start<=3;
        add('after','Continuar después de Hasta Que','La ejecución alcanza el mensaje que está fuera del ciclo.',expression+' → Verdadero',
          normal?'Se completaron '+iterations+' '+(iterations===1?'iteración.':'iteraciones.'):reverse?'La condición invertida hizo salir antes de mostrar todos los números hasta 3.':'El cuerpo se ejecutó una vez, aunque el valor inicial ya superaba 3.',normal?'complete':'notice');
        break;
      }
      if(reverse&&number>3&&iterations>=4){
        add('check','Demostración detenida','numero ya es mayor que 3 y seguirá aumentando. La condición de salida invertida nunca se volvería verdadera.',comparison,'Ciclo infinito en este ejemplo. La demostración se detiene después de 4 iteraciones sin alcanzar el mensaje final.','paused');
        break;
      }
    }while(true);
    return frames;
  }
  const repeatStart=$('#repeat-start');
  if(repeatStart){
    const modeInput=$('#repeat-condition-mode'),prev=$('#repeat-prev'),next=$('#repeat-next'),finish=$('#repeat-finish');
    let repeatFrames=[],repeatPosition=0;
    function renderRepeatTrace(){
      const start=Number(repeatStart.value),mode=modeInput.value,f=repeatFrames[repeatPosition];
      $('#repeat-start-value').textContent=start;
      $('#repeat-code-start').textContent=start;
      $('#repeat-code-condition').textContent=mode==='reverse'?'numero <= 3':'numero > 3';
      for(const line of ['init','enter','write','update','check','after']){
        const el=$('#repeat-line-'+line),active=f.line===line;
        el.classList.toggle('current',active);
        if(active)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
      }
      $('#repeat-number').textContent=f.number===null?'—':f.number;
      $('#repeat-iterations').textContent=f.iterations;
      $('#repeat-checks').textContent=f.checks;
      $('#repeat-frame-title').textContent='Paso '+repeatPosition+' · '+f.title;
      $('#repeat-frame-detail').textContent=f.detail;
      $('#repeat-frame-condition').textContent=f.condition;
      $('#repeat-output').textContent=f.output.length?f.output.join('\n'):'Todavía no hay salida.';
      const status=$('#repeat-status');
      status.textContent=f.status;
      status.classList.toggle('good',f.kind==='complete');
      status.classList.toggle('bad',f.kind==='paused'||f.kind==='notice');
      prev.disabled=repeatPosition===0;next.disabled=finish.disabled=repeatPosition===repeatFrames.length-1;
    }
    function resetRepeatTrace(){repeatFrames=buildRepeatTrace(Number(repeatStart.value),modeInput.value);repeatPosition=0;renderRepeatTrace();}
    repeatStart.addEventListener('input',resetRepeatTrace);modeInput.addEventListener('change',resetRepeatTrace);
    prev.addEventListener('click',()=>{if(repeatPosition>0){repeatPosition--;renderRepeatTrace();}});
    next.addEventListener('click',()=>{if(repeatPosition<repeatFrames.length-1){repeatPosition++;renderRepeatTrace();}});
    finish.addEventListener('click',()=>{repeatPosition=repeatFrames.length-1;renderRepeatTrace();});
    $('#repeat-reset').addEventListener('click',resetRepeatTrace);
    resetRepeatTrace();
  }
  // Parallel simulations share each read. Repetir has already started
  // its first iteration when it pauses for the first input.
  function initialRepeatValidation(){
    return {value:null,reads:0,whileIterations:0,repeatIterations:1,done:false,output:[]};
  }
  function advanceRepeatValidation(state,value){
    if(state.done)return state;
    const low=value<1,high=value>10,invalid=low||high;
    return {value,reads:state.reads+1,whileIterations:state.whileIterations+(invalid?1:0),repeatIterations:state.repeatIterations+(invalid?1:0),done:!invalid,low,high,output:[...state.output,'> '+value,invalid?'Fuera del intervalo: ambos solicitan otro dato.':'Cantidad aceptada: '+value]};
  }
  const repeatValForm=$('#repeat-val-form');
  if(repeatValForm){
    const input=$('#repeat-val-input'),submit=$('#repeat-val-submit'),status=$('#repeat-val-status'),terminal=$('#repeat-val-output');
    let comparison=initialRepeatValidation();
    const boolText=value=>value?'Verdadero':'Falso';
    const highlight=(prefix,lines,active)=>{
      for(const line of lines){
        const el=$(prefix+line),current=line===active;
        el.classList.toggle('current',current);
        if(current)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
      }
    };
    function renderRepeatValidation(){
      const s=comparison,initial=s.reads===0;
      highlight('#repeat-vw-',['first','check','read','end','after'],initial?'first':s.done?'after':'read');
      highlight('#repeat-vr-',['enter','read','check','after'],s.done?'after':'read');
      $('#repeat-vw-state').textContent=initial?'Esperando primera lectura':s.done?'Falso · salir del ciclo':'Verdadero · repetir la lectura';
      $('#repeat-vr-state').textContent=initial?'Esperando primera lectura':s.done?'Verdadero · salir del ciclo':'Falso · repetir la lectura';
      $('#repeat-vw-detail').textContent=initial?'Todavía no ingresa al ciclo.':s.done?'El dato es válido. La ejecución continúa después de FinMientras.':'La cantidad es inválida. Espera en el Leer de la iteración '+s.whileIterations+'.';
      $('#repeat-vr-detail').textContent=initial?'Ya ingresó a la primera iteración.':s.done?'El dato es válido. La ejecución continúa después de Hasta Que.':'La cantidad es inválida. Espera en el Leer de la iteración '+s.repeatIterations+'.';
      $('#repeat-vw-condition').textContent=initial?'cantidad < 1 O cantidad > 10':s.value+' < 1 O '+s.value+' > 10 → '+boolText(s.low)+' O '+boolText(s.high)+' → '+boolText(!s.done);
      $('#repeat-vr-condition').textContent=initial?'cantidad >= 1 Y cantidad <= 10':s.value+' >= 1 Y '+s.value+' <= 10 → '+boolText(!s.low)+' Y '+boolText(!s.high)+' → '+boolText(s.done);
      $('#repeat-vw-count').textContent=s.whileIterations;
      $('#repeat-vr-count').textContent=s.repeatIterations;
      $('#repeat-val-value').textContent=initial?'—':s.value;
      $('#repeat-val-reads').textContent=s.reads;
      $('#repeat-val-checks').textContent=s.reads;
      terminal.textContent=initial?'Esperando un dato…':s.output.join('\n');
      terminal.scrollTop=terminal.scrollHeight;
      status.textContent=initial?'Ingresa un valor para iniciar la comparación.':s.done?'Ambos algoritmos aceptaron el mismo dato y finalizaron la repetición.':'Ambas condiciones producen resultados opuestos, pero los dos algoritmos vuelven a solicitar una cantidad.';
      status.classList.toggle('good',s.done);status.classList.toggle('bad',!initial&&!s.done);
      input.disabled=submit.disabled=s.done;
      input.removeAttribute('aria-invalid');
    }
    repeatValForm.addEventListener('submit',event=>{
      event.preventDefault();
      if(comparison.done)return;
      const raw=input.value.trim(),value=Number(raw);
      if(raw===''||!Number.isInteger(value)||value < -99999||value > 99999){
        input.setAttribute('aria-invalid','true');
        status.textContent='Ingresa un entero entre -99999 y 99999. Los algoritmos todavía esperan una lectura.';
        status.classList.add('bad');status.classList.remove('good');return;
      }
      comparison=advanceRepeatValidation(comparison,value);
      if(!comparison.done)input.value='';
      renderRepeatValidation();
      if(!comparison.done)input.focus();
    });
    $('#repeat-val-reset').addEventListener('click',()=>{comparison=initialRepeatValidation();input.value='0';renderRepeatValidation();});
    renderRepeatValidation();
  }
  // A contador tracks events; an acumulador tracks the sum of the data.
  function buildCounterTrace(values){
    const frames=[];
    let i=null,monto=null,count=null,total=null,history=[];
    const add=(line,title,detail,expression,status,kind='')=>frames.push({line,title,detail,expression,status,kind,i,monto,count,total,history:[...history]});
    add(null,'Preparado','Avanza para observar los cambios de valor.','Todavía no se ejecutan instrucciones.','El programa está listo.');
    count=0;
    add('init-count','Inicializar registros','El contador se inicializa una sola vez antes del ciclo.','registros <- 0','Todavía no se ha leído ningún monto.');
    total=0;
    add('init-total','Inicializar total','El acumulador comienza en cero antes del recorrido.','total <- 0','El estado inicial está preparado.');
    for(i=1;i<=values.length;i++){
      add('enter','Ingresar a la iteración '+i,'Para selecciona la siguiente posición del recorrido. Se conservan los resultados anteriores.','i = '+i,'El cuerpo comienza.');
      monto=values[i-1];
      add('read','Leer monto','El nuevo monto reemplaza solamente el dato actual.','monto <- '+monto,'El contador y el acumulador todavía no cambian.');
      const oldCount=count;
      count++;
      add('count','Actualizar el contador','Se cuenta un registro más, independientemente del monto.','registros <- '+oldCount+' + 1 = '+count,'El contador aumentó en una unidad.');
      const oldTotal=total;
      total+=monto;
      add('add','Actualizar el acumulador','Se suma el monto actual al resultado anterior.','total <- '+oldTotal+' + '+monto+' = '+total,monto===0?'Se sumó cero: el total no cambió.':'El total incorporó el nuevo monto.');
      history.push({i,monto,count,total});
      add('end','Completar iteración '+i,'Se conservan el contador y el acumulador para el siguiente recorrido.','registros = '+count+' · total = '+total,'Se completó la iteración '+i+'.');
    }
    i=null;
    add('after','Mostrar los resultados','El ciclo terminó. Se muestran los resultados globales; el monto aún contiene el último dato leído.','Escribir registros, total;','Registros: '+count+' · Total: '+total,'complete');
    return frames;
  }
  const counterStart=$('#counter-value-1');
  if(counterStart){
    const inputs=[1,2,3,4].map(i=>$('#counter-value-'+i));
    const prev=$('#counter-prev'),next=$('#counter-next'),finish=$('#counter-finish'),status=$('#counter-status'),tbody=$('#counter-history');
    let frames=[],position=0,valid=true;
    const initial=()=>({line:null,title:'Datos pendientes',detail:'Corrige los montos para poder seguir el algoritmo.',expression:'Todavía no se ejecutan instrucciones.',status:'Ingresa cuatro montos enteros entre 0 y 99999.',kind:'invalid',i:null,monto:null,count:null,total:null,history:[]});
    function renderCounterTrace(){
      const f=valid?frames[position]:initial();
      for(const line of ['init-count','init-total','enter','read','count','add','end','after']){
        const e=$('#counter-line-'+line),active=f.line===line;
        e.classList.toggle('current',active);if(active)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current');
      }
      for(const [id,key] of [['counter-i','i'],['counter-monto','monto'],['counter-count','count'],['counter-total','total']])$('#'+id).textContent=f[key]===null?'—':f[key];
      $('#counter-frame-title').textContent='Paso '+position+' · '+f.title;
      $('#counter-frame-detail').textContent=f.detail;
      $('#counter-expression').textContent=f.expression;
      tbody.replaceChildren();
      if(!f.history.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=4;td.textContent='Todavía no hay iteraciones completadas.';tr.append(td);tbody.append(tr);}
      else for(const row of f.history){const tr=document.createElement('tr');for(const key of ['i','monto','count','total']){const td=document.createElement('td');td.textContent=row[key];tr.append(td);}tbody.append(tr);}
      status.textContent=f.status;status.classList.toggle('good',f.kind==='complete');status.classList.toggle('bad',!valid);
      prev.disabled=!valid||position===0;next.disabled=finish.disabled=!valid||position===frames.length-1;
    }
    function resetCounterTrace(){
      const values=inputs.map(e=>e.value.trim()===''?NaN:Number(e.value));
      valid=values.every((v,i)=>{return Number.isInteger(v)&&v>=0&&v<=99999;});
      values.forEach((v,i)=>{if(Number.isInteger(v)&&v>=0&&v<=99999)inputs[i].removeAttribute('aria-invalid');else inputs[i].setAttribute('aria-invalid','true');});
      frames=valid?buildCounterTrace(values):[];position=0;renderCounterTrace();
    }
    inputs.forEach(input=>input.addEventListener('input',resetCounterTrace));
    prev.addEventListener('click',()=>{if(valid&&position>0){position--;renderCounterTrace();}});
    next.addEventListener('click',()=>{if(valid&&position<frames.length-1){position++;renderCounterTrace();}});
    finish.addEventListener('click',()=>{if(valid){position=frames.length-1;renderCounterTrace();}});
    $('#counter-reset').addEventListener('click',resetCounterTrace);
    resetCounterTrace();
  }
  // Compare preserving a global result with resetting it for every item.
  function compareCounterInitialization(values,min){
    let count=0,sum=0;
    return values.map(weight=>{
      const qualifies=weight>=min;
      if(qualifies){count++;sum+=weight;}
      return {weight,qualifies,count,sum,resetCount:qualifies?1:0,resetSum:qualifies?weight:0};
    });
  }
  const counterThreshold=$('#counter-threshold');
  if(counterThreshold){
    const values=[12,7,15,10],table=$('#counter-compare-history');
    function renderCounterInitialization(){
      const min=Number(counterThreshold.value),rows=compareCounterInitialization(values,min),last=rows[rows.length-1];
      $('#counter-threshold-value').textContent=min;
      $$('[data-counter-threshold]').forEach(e=>e.textContent=min);
      table.replaceChildren();
      rows.forEach(row=>{
        const tr=document.createElement('tr');
        const data=[row.weight,row.qualifies?'Sí':'No',row.count,row.sum,row.resetCount,row.resetSum];
        data.forEach((v,i)=>{const td=document.createElement('td');td.textContent=v;if(i===1)td.classList.add(row.qualifies?'counter-qualifies':'counter-not-qualifies');tr.append(td);});
        table.append(tr);
      });
      $('#counter-correct-count').textContent=last.count;$('#counter-correct-sum').textContent=last.sum;
      $('#counter-wrong-count').textContent=last.resetCount;$('#counter-wrong-sum').textContent=last.resetSum;
      const equal=last.count===last.resetCount&&last.sum===last.resetSum,status=$('#counter-init-status');
      status.textContent=equal?'Los resultados coinciden en este caso, pero el reinicio sigue descartando el estado anterior.':'El reinicio dentro del ciclo elimina los resultados anteriores. Solo queda el resultado de la última iteración.';
      status.classList.toggle('bad',!equal);status.classList.remove('good');
    }
    counterThreshold.addEventListener('input',renderCounterInitialization);
    $('#counter-init-reset').addEventListener('click',()=>{counterThreshold.value='10';renderCounterInitialization();});
    renderCounterInitialization();
  }
  // Nested-loop positions: active iterations, emitted pairs and completed rows.
  function buildNestedLoopTrace(rows,cols){
    const frames=[];
    let row=null,col=null,outerCount=0,visited=[],output=[];
    const add=(line,title,detail,expression,status,kind='')=>frames.push({line,title,detail,expression,status,kind,row,col,outerCount,visited:[...visited],output:[...output]});
    add(null,'Preparado','Todavía no se ha iniciado el recorrido.','fila y columna aún no están activas.','Avanza para comenzar.');
    for(let r=1;r<=rows;r++){
      row=r;col=null;
      add('outer','Iniciar fila '+r,'El ciclo externo activa la fila '+r+'. Al llegar al Para interno, la columna volverá a comenzar en 1.','fila = '+r,'El recorrido interno aún no ha comenzado.');
      for(let c=1;c<=cols;c++){
        col=c;
        add('inner',c===1?'Iniciar el ciclo interno':'Avanzar dentro del ciclo interno',c===1?'La variable columna comienza en 1 para esta fila.':'El ciclo interno avanza a la siguiente columna sin cambiar fila.','fila = '+r+' · columna = '+c,'La combinación actual todavía no se ha mostrado.');
        visited.push([r,c]);output.push(r+' - '+c);
        add('write','Mostrar la combinación','Escribir utiliza los dos valores activos de las variables de control.','Escribir '+r+', " - ", '+c+';','Se mostró la combinación ('+r+', '+c+').');
        add('end-inner',c<cols?'Continuar el ciclo interno':'Completar el ciclo interno',c<cols?'Aún hay columnas por visitar en la misma fila.':'Se mostraron todas las columnas de la fila. El ciclo interno termina.','columna = '+c,c<cols?'Se avanzará a la siguiente columna.':'A continuación se alcanzará el FinPara externo.');
      }
      col=null;outerCount++;
      add('end-outer','Completar fila '+r,'El ciclo interno ya terminó. Se alcanzó el cierre del cuerpo exterior.','Filas completadas: '+outerCount,r<rows?'El ciclo externo avanzará a la siguiente fila.':'No quedan filas por recorrer.');
    }
    row=null;col=null;output.push('Recorrido terminado.');
    add('after','Finalizar el recorrido','La instrucción después de ambos ciclos se ejecuta una sola vez.','pares mostrados = '+rows+' × '+cols+' = '+visited.length,'Se completaron '+rows+' filas y se mostraron '+visited.length+' pares.','complete');
    return frames;
  }
  const nestedRows=$('#nested-loop-rows');
  if(nestedRows){
    const nestedCols=$('#nested-loop-cols'),prev=$('#nest-prev'),next=$('#nest-next'),finish=$('#nest-finish');
    const grid=$('#nest-grid'),status=$('#nest-status'),output=$('#nest-output');
    let frames=[],position=0;
    function renderNestedLoop(){
      const rows=Number(nestedRows.value),cols=Number(nestedCols.value),f=frames[position];
      $('#nested-loop-rows-value').textContent=rows;$('#nested-loop-cols-value').textContent=cols;
      $('#nest-code-rows').textContent=rows;$('#nest-code-cols').textContent=cols;
      for(const line of ['outer','inner','write','end-inner','end-outer','after']){
        const e=$('#nest-line-'+line),active=f.line===line;
        e.classList.toggle('current',active);if(active)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current');
      }
      $('#nest-row').textContent=f.row===null?'—':f.row;
      $('#nest-col').textContent=f.col===null?'—':f.col;
      $('#nest-outer-count').textContent=f.outerCount;
      $('#nest-inner-count').textContent=f.visited.length+' / '+rows*cols;
      $('#nest-frame-title').textContent='Paso '+position+' · '+f.title;
      $('#nest-frame-detail').textContent=f.detail;$('#nest-expression').textContent=f.expression;
      grid.style.setProperty('--nest-cols',cols);grid.replaceChildren();
      const seen=new Set(f.visited.map(([r,c])=>r+','+c));
      for(let r=1;r<=rows;r++)for(let c=1;c<=cols;c++){
        const cell=document.createElement('div'),done=seen.has(r+','+c),active=f.row===r&&f.col===c;
        cell.textContent=(done?'✓ ':'')+r+', '+c;cell.classList.toggle('visited',done);cell.classList.toggle('active',active);
        cell.setAttribute('aria-label','Fila '+r+', columna '+c+(done?', mostrada':', aún no mostrada')+(active?', activa':''));
        grid.append(cell);
      }
      output.textContent=f.output.length?f.output.join('\n'):'Todavía no hay salida.';
      output.scrollTop=output.scrollHeight;
      status.textContent=f.status;status.classList.toggle('good',f.kind==='complete');
      prev.disabled=position===0;next.disabled=finish.disabled=position===frames.length-1;
    }
    function resetNestedLoop(){frames=buildNestedLoopTrace(Number(nestedRows.value),Number(nestedCols.value));position=0;renderNestedLoop();}
    nestedRows.addEventListener('input',resetNestedLoop);nestedCols.addEventListener('input',resetNestedLoop);
    prev.addEventListener('click',()=>{if(position>0){position--;renderNestedLoop();}});
    next.addEventListener('click',()=>{if(position<frames.length-1){position++;renderNestedLoop();}});
    finish.addEventListener('click',()=>{position=frames.length-1;renderNestedLoop();});
    $('#nest-reset').addEventListener('click',resetNestedLoop);resetNestedLoop();
  }
  // A daily subtotal resets before each inner loop; the overall total does not.
  function buildNestedTotalsTrace(values,mode){
    const frames=[];
    let day=null,record=null,subtotal=null,total=null,history=[];
    const add=(line,title,detail,expression,status,kind='')=>frames.push({line,title,detail,expression,status,kind,day,record,subtotal,total,history:[...history]});
    add(null,'Preparado','Los datos están listos para ser procesados.','Todavía no se ejecutan instrucciones.','Avanza para comenzar.');
    total=0;
    add('global','Inicializar el total general','Se inicializa antes de ambos ciclos, de modo que pueda conservar el resultado de todos los días.','totalGeneral <- 0','Aún no se procesan días.');
    if(mode==='global'){
      subtotal=0;
      add('init-once','Inicializar subtotal una sola vez','En esta variante, subtotal se inicializa junto con totalGeneral, antes del ciclo externo.','subtotal <- 0','El subtotal no se reiniciará al cambiar de día.');
    }
    for(let d=1;d<=2;d++){
      day=d;record=null;
      add('outer','Comenzar el día '+d,mode==='global'&&d===2?'El subtotal conserva las unidades del día anterior.':'El ciclo externo activa un nuevo día.','dia = '+d,'Aún no se leen registros de este día.');
      if(mode==='group'){
        const old=subtotal;
        subtotal=0;
        add('init-group','Reiniciar el subtotal del día',old===null?'Comienza el primer subtotal en cero.':'Se descarta el subtotal anterior, que ya fue agregado al total general.','subtotal <- 0','El total general conserva su valor.');
      }
      for(let r=1;r<=3;r++){
        record=r;
        const amount=values[(d-1)*3+r-1];
        add('inner','Iniciar registro '+r,'El ciclo interno se encuentra en el registro '+r+' del día '+d+'.','dia = '+d+' · registro = '+r,'El subtotal todavía no cambia.');
        add('read','Leer unidades','Se recibe la cantidad del registro actual.','unidades = '+amount,'La lectura reemplaza el dato actual, no el subtotal.');
        const old=subtotal;subtotal+=amount;
        add('add','Acumular las unidades del día','El dato leído se suma al subtotal que ya existía.','subtotal <- '+old+' + '+amount+' = '+subtotal,'El total general aún no se actualiza.');
        add('end-inner',r===3?'Terminar el ciclo interno':'Completar el registro '+r,r===3?'Ya se procesaron los tres registros del día.':'Aún quedan registros del mismo día.','subtotal = '+subtotal,r===3?'Ahora corresponde mostrar el subtotal.':'Se avanzará al siguiente registro.');
      }
      record=null;
      add('show','Mostrar subtotal del día',mode==='global'&&d===2?'Este subtotal incluye las unidades del día anterior porque no se reinició.':'Se muestra el resultado obtenido al terminar el ciclo interno.','Total del dia: '+subtotal,'El resultado se muestra una vez por día.');
      const oldTotal=total;total+=subtotal;
      add('add-total','Agregar subtotal al total general',mode==='global'&&d===2?'La suma vuelve a incorporar las unidades del primer día que permanecen en subtotal.':'Se incorpora el resultado de un día completo.','totalGeneral <- '+oldTotal+' + '+subtotal+' = '+total,'El resultado general se conserva al cambiar de día.');
      history.push({day:d,subtotal,total});
      add('end-outer','Completar día '+d,'Termina el cuerpo del ciclo externo.','subtotal = '+subtotal+' · totalGeneral = '+total,d===1?'Corresponde comenzar el segundo día.':'Se completaron ambos días.');
    }
    day=null;record=null;
    const expected=values.reduce((sum,v)=>sum+v,0),correct=mode==='group',same=total===expected;
    add('after','Mostrar el total general','El ciclo externo terminó y se alcanza la salida del programa.','Total general: '+total,
      correct?'Resultado correcto: '+total+' unidades en los dos días.':same?'El total coincide ('+total+'), porque el primer subtotal era cero. Sin embargo, la ubicación de la inicialización no conserva subtotales independientes.':'Resultado incorrecto: '+total+' unidades. El total real es '+expected+'; las del primer día se sumaron dos veces.',
      correct?'complete':'notice');
    return frames;
  }
  const nestedAmounts=$('#nest-amount-1');
  if(nestedAmounts){
    const inputs=Array.from({length:6},(_,i)=>$('#nest-amount-'+(i+1))),mode=$('#nest-totals-mode');
    const prev=$('#nt-prev'),next=$('#nt-next'),finish=$('#nt-finish'),status=$('#nt-status'),tbody=$('#nt-history');
    let frames=[],position=0,valid=true;
    const invalidFrame={line:null,title:'Datos pendientes',detail:'Corrige las cantidades para continuar.',expression:'Todavía no se ejecutan instrucciones.',status:'Ingresa seis cantidades enteras entre 0 y 9999.',kind:'invalid',day:null,record:null,subtotal:null,total:null,history:[]};
    function renderNestedTotals(){
      const f=valid?frames[position]:invalidFrame;
      const perGroup=mode.value==='group';
      $('#nt-line-init-group').hidden=!perGroup;$('#nt-line-init-once').hidden=perGroup;$('#nt-num-outer').textContent=perGroup?'2':'3';
      for(const line of ['global','init-once','outer','init-group','inner','read','add','end-inner','show','add-total','end-outer','after']){
        const e=$('#nt-line-'+line),active=f.line===line;
        e.classList.toggle('current',active);if(active)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current');
      }
      for(const [id,key] of [['nt-day','day'],['nt-record','record'],['nt-subtotal','subtotal'],['nt-total','total']])$('#'+id).textContent=f[key]===null?'—':f[key];
      $('#nt-frame-title').textContent='Paso '+position+' · '+f.title;
      $('#nt-frame-detail').textContent=f.detail;$('#nt-expression').textContent=f.expression;
      tbody.replaceChildren();
      if(!f.history.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=3;td.textContent='Todavía no se completan días.';tr.append(td);tbody.append(tr);}
      else for(const row of f.history){const tr=document.createElement('tr');for(const key of ['day','subtotal','total']){const td=document.createElement('td');td.textContent=row[key];tr.append(td);}tbody.append(tr);}
      status.textContent=f.status;status.classList.toggle('good',f.kind==='complete');status.classList.toggle('bad',!valid||f.kind==='notice');
      prev.disabled=!valid||position===0;next.disabled=finish.disabled=!valid||position===frames.length-1;
    }
    function resetNestedTotals(){
      const values=inputs.map(e=>e.value.trim()===''?NaN:Number(e.value));
      const isValid=v=>Number.isInteger(v)&&v>=0&&v<=9999;
      valid=values.every(isValid);
      values.forEach((v,i)=>{if(isValid(v))inputs[i].removeAttribute('aria-invalid');else inputs[i].setAttribute('aria-invalid','true');});
      frames=valid?buildNestedTotalsTrace(values,mode.value):[];position=0;renderNestedTotals();
    }
    inputs.forEach(e=>e.addEventListener('input',resetNestedTotals));mode.addEventListener('change',resetNestedTotals);
    prev.addEventListener('click',()=>{if(valid&&position>0){position--;renderNestedTotals();}});
    next.addEventListener('click',()=>{if(valid&&position<frames.length-1){position++;renderNestedTotals();}});
    finish.addEventListener('click',()=>{if(valid){position=frames.length-1;renderNestedTotals();}});
    $('#nt-reset').addEventListener('click',resetNestedTotals);resetNestedTotals();
  }
  // Chapter 21: menu control and session state are independent.
  const activityMenu='1. Registrar minutos\n2. Consultar resumen\n3. Salir\nSeleccione una opción:';
  function activityMenuStart(){
    return {phase:'menu',line:'menu',option:null,turn:1,count:0,total:0,output:activityMenu,title:'Menú · Mostrar y leer',detail:'El programa está activo. Espera una opción nueva; los acumuladores ya están inicializados.',expression:'cantidad = 0 · total = 0'};
  }
  function activityMenuTransition(state,event,value){
    const f={...state};
    const result=(line,output,title,detail,expression)=>Object.assign(f,{phase:'result',line,output,title,detail,expression});
    if(event==='enter'&&Number.isSafeInteger(value)){
      if(f.phase==='menu'){
        Object.assign(f,{phase:'select',line:'select',option:value,title:'Selección · Elegir un caso',detail:'Se leyó una nueva opción. Al continuar, Segun seleccionará su bloque.',expression:'opcion = '+value,output:'Opción ingresada: '+value});
      }else if(f.phase==='data'){
        if(value>=1&&value<=120){
          const oldCount=f.count,oldTotal=f.total;f.count++;f.total+=value;
          result('register','Minutos ingresados: '+value+'\nRegistro guardado.','Registro · Dato válido','El contador y el acumulador cambian porque la duración cumple la condición.','cantidad <- '+oldCount+' + 1; total <- '+oldTotal+' + '+value);
        }else result('register','Minutos ingresados: '+value+'\nDuración no válida.','Registro · Dato rechazado','La condición de rango es falsa. No se modifica el estado.','cantidad = '+f.count+' · total = '+f.total);
      }
    }else if(event==='next'){
      if(f.phase==='select'){
        if(f.option===1)Object.assign(f,{phase:'data',line:'register',title:'Opción 1 · Leer minutos',detail:'Esta opción solicita la duración del registro. Todavía no modifica el estado.',expression:'Leer minutos;',output:'Ingrese minutos (1 a 120):'});
        else if(f.option===2)result('query',f.count>0?'Registros: '+f.count+'\nTotal de minutos: '+f.total:'No hay registros.','Opción 2 · Consultar resumen',f.count>0?'El programa muestra el estado actual sin modificarlo.':'El programa informa que todavía no se han aceptado registros.','cantidad > 0 → '+(f.count>0?'Verdadero':'Falso'));
        else if(f.option===3)result('exit','Cerrando el programa.','Opción 3 · Solicitar salida','Este caso muestra el mensaje de cierre. Todavía falta comprobar la condición del ciclo.','opcion = 3');
        else result('other','Opción no válida.','De Otro Modo · Opción rechazada','No existe un caso para este valor; el estado se conserva.','opcion = '+f.option);
      }else if(f.phase==='result'){
        Object.assign(f,{phase:'check',line:'check',title:'Hasta Que · Comprobar salida',detail:f.option===3?'La condición es verdadera: se debe salir del ciclo.':'La condición es falsa: el ciclo regresará al menú.',expression:'opcion = 3 → '+(f.option===3?'Verdadero':'Falso')});
      }else if(f.phase==='check'){
        if(f.option===3)Object.assign(f,{phase:'ended',line:'end',title:'Fin · Programa finalizado',detail:'El ciclo terminó. No se muestran más opciones ni se reciben otros datos.',expression:'cantidad = '+f.count+' · total = '+f.total,output:'Programa finalizado.'});
        else Object.assign(f,{phase:'menu',line:'menu',turn:f.turn+1,title:'Menú · Mostrar y leer',detail:'Comienza otra vuelta. El programa conserva el estado y espera una nueva opción.',expression:'cantidad = '+f.count+' · total = '+f.total,output:activityMenu});
      }
    }
    return f;
  }
  const menuSession=$('#sim-menu-session');
  if(menuSession){
    const entry=$('#ms-entry'),input=$('#ms-input'),submit=$('#ms-submit'),next=$('#ms-next'),error=$('#ms-input-error');
    let state=activityMenuStart();
    function renderMenuSession(){
      const f=state,isEntry=f.phase==='menu'||f.phase==='data';
      $('#ms-output').textContent=f.output;$('#ms-phase').textContent=f.title;$('#ms-detail').textContent=f.detail;$('#ms-expression').textContent=f.expression;
      for(const [id,key] of [['ms-option','option'],['ms-turn','turn'],['ms-count','count'],['ms-total','total']])$('#'+id).textContent=f[key]===null?'—':f[key];
      for(const line of ['init','menu','select','register','query','exit','other','check','end']){
        const e=$('#ms-line-'+line),active=f.line===line;
        e.classList.toggle('current',active);if(active)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current');
      }
      entry.hidden=!isEntry;input.disabled=submit.disabled=!isEntry;next.disabled=isEntry||f.phase==='ended';
      $('#ms-label').textContent=f.phase==='data'?'Minutos (entero de 1 a 120)':'Opción (número entero)';
      if(isEntry)input.value=f.phase==='data'?'20':'1';
      error.hidden=true;input.removeAttribute('aria-invalid');
    }
    function acceptMenuInput(){
      const value=input.value.trim()===''?NaN:Number(input.value);
      if(!Number.isSafeInteger(value)){
        error.textContent='El simulador necesita un número entero válido. Esta entrada no llega al algoritmo.';error.hidden=false;input.setAttribute('aria-invalid','true');return;
      }
      state=activityMenuTransition(state,'enter',value);renderMenuSession();next.focus();
    }
    submit.addEventListener('click',acceptMenuInput);input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();acceptMenuInput();}});
    next.addEventListener('click',()=>{state=activityMenuTransition(state,'next');renderMenuSession();if(!entry.hidden)input.focus();else if(next.disabled)$('#ms-reset').focus();});
    $('#ms-reset').addEventListener('click',()=>{state=activityMenuStart();renderMenuSession();input.focus();});renderMenuSession();
  }

  // Same choices, different placement of the initialization.
  function buildMenuMemoryTrace(mode){
    const steps=[{option:1,amount:20,label:'Registrar 20'},{option:2,label:'Consultar'},{option:1,amount:35,label:'Registrar 35'},{option:2,label:'Consultar'},{option:3,label:'Salir'}];
    const frames=[];let count=0,total=0,history=[];
    const resetEach=mode==='each';
    frames.push({count:resetEach?null:0,total:resetEach?null:0,title:'Preparado',detail:'La próxima elección será registrar 20 minutos.',expression:resetEach?'La inicialización se ejecutará al entrar en cada vuelta.':'cantidad = 0 · total = 0',status:'Avanza para comenzar.',history:[]});
    for(const [i,step] of steps.entries()){
      const priorCount=count,priorTotal=total;
      if(resetEach){count=0;total=0;}
      let output,detail,expression;
      if(step.option===1){count++;total+=step.amount;output='Registro guardado.';expression='cantidad = '+count+' · total = '+total;detail='Se acepta el dato de '+step.amount+' minutos y se actualizan las variables.';}
      else if(step.option===2){output=count>0?'Registros: '+count+'; total: '+total:'No hay registros.';expression='cantidad > 0 → '+(count>0?'Verdadero':'Falso');detail='La consulta muestra el estado disponible en esta vuelta.';}
      else{output='Programa finalizado.';expression='opcion = 3 → Verdadero';detail='Se cumple la condición de salida; termina el programa.';}
      if(resetEach&&i>0)detail='Al iniciar la vuelta, cantidad y total pasan de '+priorCount+' y '+priorTotal+' a cero. '+detail;
      history.push({turn:i+1,label:step.label,count,total,output});
      const ended=i===steps.length-1;
      frames.push({count,total,title:'Vuelta '+(i+1)+' · '+step.label,detail,expression,history:[...history],status:ended?(resetEach?'Resultado incorrecto: se perdió el estado de la sesión. Se esperaban 2 registros y 55 minutos.':'Resultado correcto: 2 registros y 55 minutos al finalizar.'):(resetEach?'La inicialización se ejecuta de nuevo al comenzar la próxima vuelta.':'El estado se conserva entre las elecciones.'),kind:ended?(resetEach?'bad':'good'):''});
    }
    return frames;
  }
  const memoryMode=$('#mm-mode');
  if(memoryMode){
    let frames=[],position=0;
    const prev=$('#mm-prev'),next=$('#mm-next'),finish=$('#mm-finish'),status=$('#mm-status');
    function renderMenuMemory(){
      const f=frames[position],each=memoryMode.value==='each';
      $('#mm-before').hidden=each;$('#mm-inside').hidden=!each;$('#mm-repeat-num').textContent=each?'1':'2';
      $('#mm-turn').textContent=position+' / '+(frames.length-1);$('#mm-count').textContent=f.count===null?'—':f.count;$('#mm-total').textContent=f.total===null?'—':f.total;
      $('#mm-title').textContent=f.title;$('#mm-detail').textContent=f.detail;$('#mm-expression').textContent=f.expression;
      const tbody=$('#mm-history');tbody.replaceChildren();
      if(!f.history.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=5;td.textContent='Todavía no se ejecutan operaciones.';tr.append(td);tbody.append(tr);}
      for(const item of f.history){const tr=document.createElement('tr');for(const key of ['turn','label','count','total','output']){const td=document.createElement('td');td.textContent=item[key];tr.append(td);}tbody.append(tr);}
      status.textContent=f.status;status.classList.toggle('good',f.kind==='good');status.classList.toggle('bad',f.kind==='bad');
      prev.disabled=position===0;next.disabled=finish.disabled=position===frames.length-1;
    }
    function resetMenuMemory(){frames=buildMenuMemoryTrace(memoryMode.value);position=0;renderMenuMemory();}
    memoryMode.addEventListener('change',resetMenuMemory);prev.addEventListener('click',()=>{if(position>0){position--;renderMenuMemory();}});
    next.addEventListener('click',()=>{if(position<frames.length-1){position++;renderMenuMemory();}});
    finish.addEventListener('click',()=>{position=frames.length-1;renderMenuMemory();});$('#mm-reset').addEventListener('click',resetMenuMemory);resetMenuMemory();
  }
  // Chapter 22: expected results are defined separately from the implementation under test.
  const suiteCases=[{input:4,expected:48},{input:0,expected:null},{input:1,expected:12},{input:2,expected:24},{input:7,expected:84},{input:8,expected:96},{input:9,expected:null}];
  const suiteConditions={correct:'paquetes >= 1 Y paquetes <= 8',upper:'paquetes >= 1 Y paquetes < 8',lower:'paquetes > 1 Y paquetes <= 8',or:'paquetes >= 1 O paquetes <= 8'};
  function runLabelCase(test,mode){
    const n=test.input;
    const valid=mode==='upper'?n>=1&&n<8:mode==='lower'?n>1&&n<=8:mode==='or'?n>=1||n<=8:n>=1&&n<=8;
    const actual=valid?n*12:null;
    return {input:n,expected:test.expected,actual,pass:actual===test.expected};
  }
  const suiteMode=$('#ts-mode');
  if(suiteMode){
    const caseSelect=$('#ts-case'),status=$('#ts-status'),history=$('#ts-history');
    let results=new Map(),last=null,all=false;
    function showLabelResult(value){return value===null?'Rechazo':value+' etiquetas';}
    function renderSuite(){
      $('#ts-condition').textContent=suiteConditions[suiteMode.value];
      const passed=[...results.values()].filter(r=>r.pass).length,failed=results.size-passed;
      $('#ts-run').textContent=results.size+' / '+suiteCases.length;$('#ts-pass').textContent=passed;$('#ts-fail').textContent=failed;
      history.replaceChildren();
      for(const t of suiteCases){
        const r=results.get(t.input),tr=document.createElement('tr');
        if(r)tr.classList.add(r.pass?'suite-pass':'suite-fail');
        for(const [i,value] of [String(t.input),showLabelResult(t.expected),r?showLabelResult(r.actual):'—',r?(r.pass?'Superada':'No superada'):'Pendiente'].entries()){
          const td=document.createElement('td');td.textContent=value;if(i===3&&r)td.classList.add('suite-verdict');tr.append(td);
        }
        history.append(tr);
      }
      let message='Selecciona una condición y comienza a ejecutar pruebas.',kind='';
      if(all){
        message=failed===0?'Se superaron los 7 casos de prueba. Esto no demuestra por sí solo que no existan otros errores.':failed+' de 7 casos no superados. Revisa las diferencias entre lo esperado y lo obtenido.';
        kind=failed===0?'good':'bad';
      }else if(last){
        message='Caso '+last.input+': '+(last.pass?'prueba superada.':'prueba no superada.')+' Se esperaba '+showLabelResult(last.expected).toLowerCase()+' y se obtuvo '+showLabelResult(last.actual).toLowerCase()+'.';
        kind=last.pass?'good':'bad';
      }
      status.textContent=message;status.classList.toggle('good',kind==='good');status.classList.toggle('bad',kind==='bad');
    }
    function resetSuite(){results=new Map();last=null;all=false;renderSuite();}
    $('#ts-one').addEventListener('click',()=>{const test=suiteCases.find(t=>t.input===Number(caseSelect.value));if(!test)return;last=runLabelCase(test,suiteMode.value);results.set(test.input,last);all=false;renderSuite();});
    $('#ts-all').addEventListener('click',()=>{results=new Map(suiteCases.map(t=>[t.input,runLabelCase(t,suiteMode.value)]));all=true;last=null;renderSuite();});
    $('#ts-reset').addEventListener('click',resetSuite);suiteMode.addEventListener('change',resetSuite);renderSuite();
  }

  // Debugging trace: compare the completed processing of each measurement, not intermediate updates.
  const debugDatasets={mixed:[20,-5,40,0],valid:[10,20,30,40],invalid:[-1,101,-5,120],limits:[0,100,101,-1]};
  function expectedMeasurements(data){
    const accepted=data.filter(n=>n>=0&&n<=100),count=accepted.length,total=accepted.reduce((a,b)=>a+b,0);
    return {count,total,average:count?total/count:null};
  }
  function buildCounterDebugTrace(data,mode){
    const frames=[],expected=expectedMeasurements(data);
    let i=null,measure=null,count=null,total=null,history=[],first=null,result=null,resultReady=false;
    const add=(line,title,detail,expression,status='',kind='')=>frames.push({line,title,detail,expression,status,kind,i,measure,count,total,history:[...history],first,result,resultReady,expected});
    add(null,'Preparado','Todavía no se ha ejecutado el algoritmo.','El estado se inicializará antes del ciclo.','Avanza para comenzar.');
    count=0;total=0;
    add('init','Inicializar variables','El contador y el acumulador se inicializan una sola vez.','cantidad = 0 · total = 0');
    for(let n=0;n<data.length;n++){
      i=n+1;measure=null;
      add('loop','Comenzar la vuelta '+i,'El Para activa un nuevo recorrido; el contador y el total conservan su estado.','i = '+i);
      measure=data[n];
      add('read','Leer la medición','Se recibe el valor de la vuelta actual.','medicion = '+measure);
      if(mode==='bug'){
        const old=count;count++;
        add('before','Incrementar antes de validar','El contador aumenta sin comprobar si la medición es válida.','cantidad <- '+old+' + 1 = '+count);
      }
      const valid=measure>=0&&measure<=100;
      add('if','Comprobar el rango',valid?'La medición cumple ambas condiciones; se ejecutará el cuerpo del Si.':'La medición está fuera del rango; se omitirá el cuerpo del Si.','('+measure+' >= 0) Y ('+measure+' <= 100) → '+(valid?'Verdadero':'Falso'));
      if(valid){
        if(mode==='fixed'){
          const old=count;count++;
          add('inside','Incrementar el contador','El contador aumenta después de confirmar la validez.','cantidad <- '+old+' + 1 = '+count);
        }
        const old=total;total+=measure;
        add('total','Acumular la medición','Solo se agrega el dato aceptado.','total <- '+old+' + '+measure+' = '+total);
      }
      add('close','Cerrar la decisión','Finaliza la selección de instrucciones para esta medición.','cantidad = '+count+' · total = '+total);
      const e=expectedMeasurements(data.slice(0,n+1)),match=e.count===count&&e.total===total;
      if(!match&&first===null)first=i;
      history.push({i,measure,count,total,expectedCount:e.count,expectedTotal:e.total,match,first:!match&&first===i});
      add('check','Comparar el estado de la vuelta '+i,match?'Los dos valores coinciden con el estado esperado al finalizar el procesamiento.':first===i?'Esta es la primera diferencia: el contador incluye un dato que debía ser rechazado.':'La diferencia del contador se arrastra desde la vuelta '+first+'.','cantidad esperada = '+e.count+' · cantidad obtenida = '+count,match?'Estado correcto para esta vuelta.':first===i?'Primera desviación detectada en la vuelta '+i+'.':'El estado sigue siendo incorrecto.',match?'good':'bad');
    }
    i=null;
    add('divide','Evaluar si hay datos válidos',count>0?'El programa cree que dispone de '+count+' registro(s) y realizará la división.':'El contador es cero: se debe evitar la división.','cantidad > 0 → '+(count>0?'Verdadero':'Falso'));
    resultReady=true;
    if(count>0){result=total/count;add('avg','Calcular el promedio','El programa divide el total obtenido por su contador.','promedio <- '+total+' / '+count+' = '+result);}
    else{result=null;add('noavg','Informar que no hay datos válidos','No se intenta realizar la división por cero.','No hay datos validos.');}
    const match=count===expected.count&&total===expected.total&&result===expected.average;
    add('end','Terminar el programa',match?'El estado final y la salida coinciden con los resultados esperados para estos datos.':'El contador incorrecto produjo una salida que no cumple la regla.','cantidad = '+count+' · total = '+total,match?'Resultado correcto para este caso.':('Resultado incorrecto: primera desviación en la vuelta '+first+'.'),match?'good':'bad');
    return frames;
  }
  const debugMode=$('#dc-mode');
  if(debugMode){
    const dataSelect=$('#dc-data'),status=$('#dc-status'),prev=$('#dc-prev'),next=$('#dc-next'),finish=$('#dc-finish'),history=$('#dc-history');
    let frames=[],position=0;
    const showAverage=value=>value===null?'No hay datos válidos':Number.isInteger(value)?String(value):Number(value.toFixed(4)).toLocaleString('es-CL',{maximumFractionDigits:4});
    function renderCounterDebug(){
      const f=frames[position],fix=debugMode.value==='fixed';
      $('#dc-line-before').hidden=fix;$('#dc-line-inside').hidden=!fix;$('#dc-if-num').textContent=fix?'4':'5';
      for(const line of ['init','loop','read','before','if','inside','total','close','check','divide','avg','noavg','end']){
        const e=$('#dc-line-'+line),current=line===f.line;
        e.classList.toggle('current',current);if(current)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current');
      }
      for(const [id,key] of [['dc-i','i'],['dc-measure','measure'],['dc-count','count'],['dc-total','total']])$('#'+id).textContent=f[key]===null?'—':f[key];
      $('#dc-title').textContent='Paso '+position+' · '+f.title;$('#dc-detail').textContent=f.detail;$('#dc-expression').textContent=f.expression;
      $('#dc-expected').textContent=showAverage(f.expected.average);$('#dc-result').textContent=f.resultReady?showAverage(f.result):'—';
      history.replaceChildren();
      if(!f.history.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=4;td.textContent='Todavía no se completa una vuelta.';tr.append(td);history.append(tr);}
      for(const r of f.history){
        const tr=document.createElement('tr');if(!r.match)tr.className='debug-divergent';
        for(const value of ['Vuelta '+r.i+': '+r.measure,r.expectedCount+' / '+r.count,r.expectedTotal+' / '+r.total,r.match?'Coincide':r.first?'Primera desviación':'No coincide']){
          const td=document.createElement('td');td.textContent=value;tr.append(td);
        }
        history.append(tr);
      }
      status.textContent=f.status|| (f.first===null?'Continúa para comprobar el estado de cada vuelta.':'Primera desviación detectada en la vuelta '+f.first+'.');
      const kind=f.kind|| (f.first!==null?'bad':'');
      status.classList.toggle('good',kind==='good');status.classList.toggle('bad',kind==='bad');
      prev.disabled=position===0;next.disabled=finish.disabled=position===frames.length-1;
    }
    function resetCounterDebug(){frames=buildCounterDebugTrace(debugDatasets[dataSelect.value],debugMode.value);position=0;renderCounterDebug();}
    debugMode.addEventListener('change',resetCounterDebug);dataSelect.addEventListener('change',resetCounterDebug);
    prev.addEventListener('click',()=>{if(position>0){position--;renderCounterDebug();}});
    next.addEventListener('click',()=>{if(position<frames.length-1){position++;renderCounterDebug();}});
    finish.addEventListener('click',()=>{position=frames.length-1;renderCounterDebug();});
    $('#dc-reset').addEventListener('click',resetCounterDebug);resetCounterDebug();
  }
  // Compare equivalent output-producing actions in two fixed programs.
  const bridge=$('#sim-python-bridge');
  if(bridge){
    const actions=[
      {title:'Preparado',detail:'Todavía no se han ejecutado las acciones que generan la salida.'},
      {title:'Mostrar el encabezado',detail:'Escribir y print muestran el mismo texto: Registro de materiales.',output:'Registro de materiales'},
      {title:'Identificar el resultado',detail:'Ambas instrucciones añaden un segundo mensaje: Total de piezas:',output:'Total de piezas:'},
      {title:'Calcular y mostrar el total',detail:'Ambos programas evalúan la suma 4 + 3 y muestran 7. La secuencia ha terminado.',output:String(4+3)}
    ];
    let step=0;
    const prev=$('#bridge-prev'),next=$('#bridge-next'),finish=$('#bridge-finish'),reset=$('#bridge-reset'),output=$('#bridge-output');
    function renderBridge(){
      const frame=actions[step];
      $('#bridge-step').textContent='Paso '+step+' de 3 · '+frame.title;
      $('#bridge-detail').textContent=frame.detail;
      $$('.trace-line[data-bridge-step]',bridge).forEach(line=>{
        const active=Number(line.dataset.bridgeStep)===step;
        line.classList.toggle('current',active);
        if(active)line.setAttribute('aria-current','step');else line.removeAttribute('aria-current');
      });
      output.replaceChildren();
      if(step===0){
        const placeholder=document.createElement('span');placeholder.className='terminal-placeholder';placeholder.textContent='Todavía no hay mensajes.';output.append(placeholder);
      }else output.textContent=actions.slice(1,step+1).map(action=>action.output).join('\n');
      prev.disabled=step===0;
      next.disabled=finish.disabled=step===actions.length-1;
      $('#bridge-status').classList.toggle('good',step===actions.length-1);
    }
    prev.addEventListener('click',()=>{if(step>0){step--;renderBridge();}});
    next.addEventListener('click',()=>{if(step<actions.length-1){step++;renderBridge();}});
    finish.addEventListener('click',()=>{step=actions.length-1;renderBridge();});
    reset.addEventListener('click',()=>{step=0;renderBridge();next.focus();});
    renderBridge();
  }
  // Fixed terminal scenarios: clarify where a command belongs without running it.
  const terminalDemo=$('#sim-python-terminal');
  if(terminalDemo){
    const system=$('#pt-system'),scenario=$('#pt-case');
    function renderTerminalDemo(){
      const command=system.value==='win'?'python':'python3';
      const examples={
        version:{title:'Consultar el intérprete',detail:'La terminal solicita la versión de Python disponible.',transcript:'Terminal: '+command+' --version\nPython 3.14.0',explanation:'El comando se escribe en la terminal del sistema y devuelve una versión; no lo escribimos dentro de Python.',kind:'good'},
        interactive:{title:'Probar una instrucción',detail:'El intérprete se inicia y presenta el indicador >>>.',transcript:'Terminal: '+command+'\nPython 3.14.0 (información de inicio)\n>>> print("Hola, mundo")\nHola, mundo\n>>> quit()\nTerminal: ',explanation:'print se escribe en Python. quit() cierra el modo interactivo y devuelve el control a la terminal del sistema.',kind:'good'},
        file:{title:'Ejecutar el archivo',detail:'La terminal está en la carpeta fundamentos-python.',transcript:'Terminal: '+command+' saludo.py\nHola, mundo\nMi primer archivo de Python\nTerminal: ',explanation:'El intérprete lee el archivo guardado y ejecuta sus dos instrucciones en orden. Los mensajes coinciden con el resultado esperado.',kind:'good'},
        missing:{title:'Archivo no encontrado',detail:'La carpeta actual no contiene saludo.py.',transcript:'Terminal: '+command+' saludo.py\nError: no se encuentra el archivo saludo.py',explanation:'Revisa la carpeta actual con '+(system.value==='win'?'dir':'ls')+' y cambia a la carpeta que realmente contiene el archivo, o utiliza su ruta correcta. No es necesario modificar el código.',kind:'bad'},
        'wrong-context':{title:'Comando en un contexto incorrecto',detail:'El indicador >>> muestra que estamos dentro del intérprete de Python.',transcript:'>>> '+command+' saludo.py\nSyntaxError: invalid syntax\n>>> quit()\nTerminal: '+command+' saludo.py\nHola, mundo\nMi primer archivo de Python',explanation:'El comando de ejecución de un archivo pertenece a la terminal del sistema. Sal con quit() y ejecútalo desde la carpeta correcta.',kind:'bad'}
      };
      const frame=examples[scenario.value];
      $('#pt-title').textContent=frame.title;$('#pt-detail').textContent=frame.detail;
      $('#pt-transcript').textContent=frame.transcript;$('#pt-explanation').textContent=frame.explanation;
      $('#pt-status').classList.toggle('good',frame.kind==='good');$('#pt-status').classList.toggle('bad',frame.kind==='bad');
    }
    system.addEventListener('change',renderTerminalDemo);scenario.addEventListener('change',renderTerminalDemo);
    $('#pt-reset').addEventListener('click',()=>{system.value='win';scenario.value='version';renderTerminalDemo();system.focus();});renderTerminalDemo();
  }
  // Explore how indentation affects block membership, output and syntax.
  const indentDemo=$('#sim-python-indent');
  if(indentDemo){
    const condition=$('#pi-condition'),mode=$('#pi-mode');
    function renderIndentDemo(){
      const allowed=condition.value==='true',choice=mode.value;
      const spaces3=choice==='missing'?0:4;
      const spaces4=choice==='inside'?4:choice==='misaligned'?2:0;
      const lines=['print("Inicio")','if '+(allowed?'True':'False')+':',' '.repeat(spaces3)+'print("Preparar material")',' '.repeat(spaces4)+'print("Registrar entrega")','print("Fin")'];
      lines.forEach((line,i)=>$('#pi-line-'+(i+1)+' code').textContent=line);
      const status=$('#pi-status'),output=$('#pi-output');
      let title,detail,note,kind;
      if(choice==='missing'||choice==='misaligned'){
        const missing=choice==='missing';kind='bad';
        title='Error de indentación';
        detail=missing?'La estructura if requiere un bloque indentado. La línea 3 tiene 0 espacios.':'La línea 4 tiene 2 espacios, un nivel que no corresponde al bloque ni al nivel anterior.';
        output.textContent=missing?'IndentationError: expected an indented block':'IndentationError: unindent does not match any outer indentation level';
        note='El archivo contiene un error de sintaxis y no se ejecuta, aunque la condición sea '+(allowed?'True':'False')+'.';
      }else{
        const inside=choice==='inside',result=['Inicio'];
        if(allowed)result.push('Preparar material');
        if(allowed||!inside)result.push('Registrar entrega');
        result.push('Fin');output.textContent=result.join('\n');
        title=inside?'Cumple la regla del problema':allowed?'Coincide en este caso, pero la agrupación es incorrecta':'Código válido con un error lógico';
        detail=inside?'Las dos instrucciones tienen 4 espacios iniciales y pertenecen al mismo bloque.':'La línea 4 tiene 0 espacios: Registrar entrega quedó fuera del bloque.';
        note=inside?(allowed?'Con True ambas acciones se ejecutan. Inicio y Fin están fuera de la decisión.':'Con False ninguna acción del bloque se ejecuta. Inicio y Fin están fuera de la decisión.'):(allowed?'Con True se ven los mismos mensajes, pero Registrar entrega no depende de la condición. Prueba False para detectar la diferencia.':'Con False no se prepara el material, pero aparece Registrar entrega. La solución incumple su regla.');
        kind=inside?'good':'bad';
      }
      $('#pi-title').textContent=title;$('#pi-detail').textContent=detail;$('#pi-note').textContent=note;
      status.classList.toggle('good',kind==='good');status.classList.toggle('bad',kind==='bad');
      // Highlight the instruction whose membership changes; focus remains on the control.
      $('#pi-line-3').classList.toggle('current',choice==='missing');
      $('#pi-line-4').classList.toggle('current',choice!=='inside'&&choice!=='missing');
    }
    condition.addEventListener('change',renderIndentDemo);mode.addEventListener('change',renderIndentDemo);
    $('#pi-reset').addEventListener('click',()=>{condition.value='false';mode.value='inside';renderIndentDemo();condition.focus();});
    renderIndentDemo();
  }
  // Fixed literal examples: show Python's display and type without evaluating user code.
  const pythonTypes=$('#sim-python-types');
  if(pythonTypes){
    const select=$('#pvt-literal');
    const examples={
      integer:{literal:'12',display:'12',type:'int',detail:'El valor 12 es un número entero.'},
      decimal:{literal:'12.0',display:'12.0',type:'float',detail:'El punto decimal determina que este literal represente un float, aunque no tenga una parte fraccionaria distinta de cero.'},
      text:{literal:'"12"',display:'12',type:'str',detail:'Las comillas delimitan una cadena de texto, aunque la salida se vea igual que la del entero 12.'},
      zero_code:{literal:'"0012"',display:'0012',type:'str',detail:'El código es texto y conserva los ceros iniciales.'},
      true:{literal:'True',display:'True',type:'bool',detail:'True sin comillas representa el valor lógico verdadero.'},
      true_text:{literal:'"True"',display:'True',type:'str',detail:'El texto "True" no es un valor booleano, aunque print() muestre los mismos caracteres.'},
      false:{literal:'False',display:'False',type:'bool',detail:'False sin comillas representa el valor lógico falso.'},
      empty:{literal:'""',display:'',type:'str',detail:'La cadena vacía no contiene caracteres. print(dato) deja una línea en blanco antes del tipo.'}
    };
    function renderPythonType(){
      const e=examples[select.value];
      $('#pvt-code').textContent='dato = '+e.literal;
      $('#pvt-output').textContent=e.display+"\n<class '"+e.type+"'>";
      $('#pvt-title').textContent='Tipo: '+e.type;$('#pvt-detail').textContent=e.detail;
    }
    select.addEventListener('change',renderPythonType);
    $('#pvt-reset').addEventListener('click',()=>{select.value='integer';renderPythonType();select.focus();});
    renderPythonType();
  }
  // Trace fixed Python assignments, retaining the difference between initial and current state.
  const pythonVariables=$('#sim-python-variables');
  if(pythonVariables){
    const order=$('#pv-order'),next=$('#pv-next');
    const initial={code:'ejemplares = 8',target:'ejemplares',value:8,label:'Asignación inicial',detail:'El nombre ejemplares queda asociado al entero 8.'};
    const save={code:'cantidad_inicial = ejemplares',target:'inicial',copy:true,label:'Conservar un estado'};
    const returned={code:'ejemplares = ejemplares + 2',target:'ejemplares',delta:2,label:'Registrar devolución'};
    const loaned={code:'ejemplares = ejemplares - 3',target:'ejemplares',delta:-3,label:'Registrar préstamo'};
    const showInitial={code:'print(cantidad_inicial)',read:'inicial',label:'Mostrar la cantidad inicial'};
    const showCurrent={code:'print(ejemplares)',read:'ejemplares',label:'Mostrar la cantidad actual'};
    let step=0;
    function renderPythonVariables(){
      const actions=order.value==='before'?[initial,save,returned,loaned,showInitial,showCurrent]:[initial,returned,loaned,save,showInitial,showCurrent];
      let values={ejemplares:null,inicial:null},output=[],detail='Todavía no se han asignado valores.',label='Preparado para ejecutar';
      actions.forEach((action,i)=>{
        const line=$('#pv-line-'+(i+1));
        $('code',line).textContent=action.code;
        line.classList.toggle('current',i+1===step);
        if(i+1===step)line.setAttribute('aria-current','step');else line.removeAttribute('aria-current');
        if(i>=step)return;
        label='Línea '+(i+1)+' · '+action.label;
        if(action.copy){
          values.inicial=values.ejemplares;
          detail='cantidad_inicial recibe el valor actual de ejemplares: '+values.inicial+'. '+(order.value==='before'?'Conserva el estado de partida.':'Ya se realizaron los movimientos; no conserva el estado de partida.');
        }else if(action.delta!==undefined){
          const previous=values.ejemplares;
          values.ejemplares=previous+action.delta;
          detail='Se evalúa '+previous+(action.delta>0?' + ':' - ')+Math.abs(action.delta)+' = '+values.ejemplares+'. Después se asigna ese resultado a ejemplares.';
        }else if(action.read){
          output.push(String(values[action.read]));
          detail='Se muestra '+values[action.read]+' sin modificar las variables.';
        }else{
          values[action.target]=action.value;detail=action.detail;
        }
      });
      for(const name of ['ejemplares','inicial']){
        const value=values[name];
        $('#pv-'+name).textContent=value===null?'—':String(value);
        $('#pv-'+name+'-state').textContent=value===null?'Sin asignar':'Tipo: int';
        $('#pv-'+name+'-cell').classList.toggle('got-value',value!==null);
      }
      const terminal=$('#pv-output');
      terminal.replaceChildren();
      if(output.length)terminal.textContent=output.join('\n');
      else{const placeholder=document.createElement('span');placeholder.className='terminal-placeholder';placeholder.textContent='Todavía no hay mensajes.';terminal.append(placeholder);}
      const finished=step===actions.length;
      if(finished){
        label='Ejecución finalizada · '+(order.value==='before'?'Resultado correcto':'Error lógico');
        detail+=' '+(order.value==='before'?'Se conservaron los 8 ejemplares iniciales y el estado final es 7.':'La cantidad inicial debía ser 8, pero se guardó 7 después de los movimientos.');
      }
      $('#pv-title').textContent=label;$('#pv-detail').textContent=detail;
      $('#pv-status').classList.toggle('good',finished&&order.value==='before');
      $('#pv-status').classList.toggle('bad',finished&&order.value==='after');
      next.disabled=finished;next.textContent=finished?'Ejecución finalizada':'Siguiente paso';
    }
    next.addEventListener('click',()=>{if(step<6){step++;renderPythonVariables();}});
    order.addEventListener('change',()=>{step=0;renderPythonVariables();});
    $('#pv-reset').addEventListener('click',()=>{step=0;renderPythonVariables();next.focus();});
    renderPythonVariables();
  }

  // Fixed Python input example: retain the submitted line as text without trimming.
  const pythonIO=$('#sim-python-io');
  if(pythonIO){
    const form=$('#pio-form'),input=$('#pio-input');
    const prompts=['Ingrese su nombre: ','Ingrese el código del material: '];
    let state={stage:0,nombre:null,codigo:null,lines:[prompts[0]]};
    function renderPythonIO(){
      const finished=state.stage===2;
      for(let i=1;i<=4;i++){
        const line=$('#pio-line-'+i),current=!finished&&i===state.stage+1;
        line.classList.toggle('current',current);
        line.classList.toggle('visited',finished||i<=state.stage);
        if(current)line.setAttribute('aria-current','step');else line.removeAttribute('aria-current');
      }
      for(const name of ['nombre','codigo']){
        const value=state[name],awaiting=(name==='nombre'&&state.stage===0)||(name==='codigo'&&state.stage===1);
        $('#pio-'+name).textContent=value===null?'—':JSON.stringify(value);
        $('#pio-'+name+'-state').textContent=value===null?(awaiting?'Esperando entrada':'Sin asignar'):'Tipo: str';
        $('#pio-'+name+'-cell').classList.toggle('got-value',value!==null);
      }
      const consoleOut=$('#pio-console');
      consoleOut.textContent=state.lines.join('\n');consoleOut.scrollTop=consoleOut.scrollHeight;
      $('#pio-title').textContent=finished?'Ejecución finalizada':state.stage===0?'Esperando el nombre':'Esperando el código';
      $('#pio-detail').textContent=finished?'Las dos lecturas devolvieron texto y las instrucciones print() mostraron los resultados.':state.stage===0?'El programa está detenido en la primera llamada a input(). Aún no ha asignado ningún valor.':'nombre ya tiene un valor de tipo str. El programa espera completar la segunda lectura.';
      $('#pio-status').classList.toggle('good',finished);
      form.hidden=finished;input.value='';
      $('#pio-label').textContent=state.stage===0?'Nombre de ejemplo':'Código de ejemplo';
      input.placeholder=state.stage===0?'Ejemplo: Camila':'Ejemplo: 0047';
    }
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(state.stage===2)return;
      const value=input.value;
      state.lines[state.lines.length-1]+=value;
      if(state.stage===0){
        state.nombre=value;state.stage=1;state.lines.push(prompts[1]);
      }else{
        state.codigo=value;state.stage=2;
        state.lines.push('Nombre: '+state.nombre,'Código: '+state.codigo);
      }
      renderPythonIO();
      if(state.stage===2)$('#pio-reset').focus();else input.focus();
    });
    $('#pio-reset').addEventListener('click',()=>{
      state={stage:0,nombre:null,codigo:null,lines:[prompts[0]]};renderPythonIO();input.focus();
    });
    renderPythonIO();
  }
  // Precomputed Python outcomes for the eight fixed strings and three treatments.
  const pythonConversion=$('#sim-python-conversion');
  if(pythonConversion){
    const selection=$('#pcv-input'),mode=$('#pcv-mode');
    const cases={"integer":{"raw":"12","values":{"str":{"display":"12","memory":"\"12\""},"int":{"display":"12","memory":"12"},"float":{"display":"12.0","memory":"12.0"}}},"code":{"raw":"0047","values":{"str":{"display":"0047","memory":"\"0047\""},"int":{"display":"47","memory":"47"},"float":{"display":"47.0","memory":"47.0"}}},"negative":{"raw":"-3","values":{"str":{"display":"-3","memory":"\"-3\""},"int":{"display":"-3","memory":"-3"},"float":{"display":"-3.0","memory":"-3.0"}}},"decimal":{"raw":"3.5","values":{"str":{"display":"3.5","memory":"\"3.5\""},"int":{"error":"ValueError: invalid literal for int() with base 10: '3.5'"},"float":{"display":"3.5","memory":"3.5"}}},"spaces":{"raw":" 12 ","values":{"str":{"display":" 12 ","memory":"\" 12 \""},"int":{"display":"12","memory":"12"},"float":{"display":"12.0","memory":"12.0"}}},"comma":{"raw":"3,5","values":{"str":{"display":"3,5","memory":"\"3,5\""},"int":{"error":"ValueError: invalid literal for int() with base 10: '3,5'"},"float":{"error":"ValueError: could not convert string to float: '3,5'"}}},"word":{"raw":"hola","values":{"str":{"display":"hola","memory":"\"hola\""},"int":{"error":"ValueError: invalid literal for int() with base 10: 'hola'"},"float":{"error":"ValueError: could not convert string to float: 'hola'"}}},"empty":{"raw":"","values":{"str":{"display":"","memory":"\"\""},"int":{"error":"ValueError: invalid literal for int() with base 10: ''"},"float":{"error":"ValueError: could not convert string to float: ''"}}}};
    function renderPythonConversion(){
      const chosen=cases[selection.value],type=mode.value,outcome=chosen.values[type];
      const read='input("Dato: ")',expression=type==='str'?read:type+'('+read+')';
      $('#pcv-code').textContent='dato = '+expression;
      $('#pcv-raw').textContent=JSON.stringify(chosen.raw);
      const error=Boolean(outcome.error),terminal=$('#pcv-output');
      terminal.textContent='Dato: '+chosen.raw+'\n'+(error?outcome.error:'Valor: '+outcome.display+"\n<class '"+type+"'>");
      $('#pcv-result').textContent=error?'—':outcome.memory;
      $('#pcv-result-type').textContent=error?'Sin asignar':'Tipo: '+type;
      $('#pcv-result-cell').classList.toggle('got-value',!error);
      $('#pcv-line-1').classList.toggle('current',error);
      $('#pcv-title').textContent=error?'Conversión fallida · ValueError':'Asignación completada';
      $('#pcv-detail').textContent=error?'El texto no representa un valor aceptable para '+type+'(). La asignación no se completa y las instrucciones print() no se ejecutan.':type==='str'?'El dato se conserva como texto. No se realiza ninguna conversión.':'Se obtiene un valor de tipo '+type+'. La conversión correcta no comprueba las reglas del problema.';
      $('#pcv-status').classList.toggle('good',!error);$('#pcv-status').classList.toggle('bad',error);
    }
    selection.addEventListener('change',renderPythonConversion);
    mode.addEventListener('change',renderPythonConversion);
    $('#pcv-reset').addEventListener('click',()=>{selection.value='integer';mode.value='str';renderPythonConversion();selection.focus();});
    renderPythonConversion();
  }

  // Group nonnegative integer quantities, illustrating three independent Python operations.
  const pythonDivision=$('#sim-python-division');
  if(pythonDivision){
    const units=$('#pdiv-units'),capacity=$('#pdiv-capacity');
    function makeDivisionGroup(count,label,remainder=false){
      const group=document.createElement('div'),dots=document.createElement('div'),caption=document.createElement('span');
      group.className='mod-group'+(remainder?' remainder':'');
      dots.className='mod-dots';
      for(let j=0;j<count;j++)dots.append(document.createElement('b'));
      caption.textContent=label;group.append(dots,caption);return group;
    }
    function pythonFloat(value){return Number.isInteger(value)?value.toFixed(1):String(value);}
    function renderPythonDivision(){
      const n=Number(units.value),d=Number(capacity.value),zero=d===0;
      $('#pdiv-units-out').textContent=String(n);$('#pdiv-capacity-out').textContent=String(d);
      $('#pdiv-normal-label').textContent=n+' / '+d+' · División';
      $('#pdiv-floor-label').textContent=n+' // '+d+' · Cajas completas';
      $('#pdiv-mod-label').textContent=n+' % '+d+' · Piezas sobrantes';
      const groups=$('#pdiv-groups'),status=$('#pdiv-status');
      groups.replaceChildren();
      if(zero){
        for(const name of ['normal','floor','mod']){
          $('#pdiv-'+name).textContent='Error';
          $('#pdiv-'+name+'-type').textContent='ZeroDivisionError';
        }
        groups.setAttribute('aria-label','No se puede agrupar con capacidad cero.');
        groups.append(makeDivisionGroup(n,'Sin agrupar',true));
        $('#pdiv-equation').textContent='No hay cociente ni resto definidos para divisor 0.';
        $('#pdiv-title').textContent='División por cero';
        $('#pdiv-detail').textContent='Las tres operaciones producirían un ZeroDivisionError. La capacidad debe ser mayor que cero.';
      }else{
        const q=Math.floor(n/d),r=n%d;
        $('#pdiv-normal').textContent=pythonFloat(n/d);$('#pdiv-normal-type').textContent='float';
        $('#pdiv-floor').textContent=String(q);$('#pdiv-floor-type').textContent='int';
        $('#pdiv-mod').textContent=String(r);$('#pdiv-mod-type').textContent='int';
        groups.setAttribute('aria-label',q+' cajas completas de '+d+' piezas y '+r+' piezas sobrantes.');
        for(let i=0;i<q;i++)groups.append(makeDivisionGroup(d,'Caja '+(i+1)));
        if(r>0)groups.append(makeDivisionGroup(r,'Sobrantes',true));
        if(n===0){const empty=document.createElement('p');empty.className='hint';empty.textContent='No hay piezas que agrupar.';groups.append(empty);}
        $('#pdiv-equation').textContent=n+' = '+q+' * '+d+' + '+r;
        $('#pdiv-title').textContent=q+' '+(q===1?'caja completa':'cajas completas')+' y '+r+' '+(r===1?'pieza sobrante':'piezas sobrantes');
        $('#pdiv-detail').textContent=r===0?'No sobran piezas: el resto es cero.':q===0?'No se puede llenar una caja completa. Todas las piezas quedan sobrantes.':'El cociente cuenta las cajas completas; el resto cuenta las piezas que quedan.';
      }
      status.classList.toggle('good',!zero);status.classList.toggle('bad',zero);
    }
    units.addEventListener('input',renderPythonDivision);capacity.addEventListener('input',renderPythonDivision);
    $('#pdiv-reset').addEventListener('click',()=>{units.value='17';capacity.value='5';renderPythonDivision();units.focus();});
    renderPythonDivision();
  }
  // Explanatory expression states, preserving Python's grouping and numeric result types.
  const pythonPrecedence=$('#sim-python-precedence');
  if(pythonPrecedence){
    const select=$('#ppe-case'),next=$('#ppe-next');
    const examples={
      basic:[['2 + 3 * 4','Identificar la primera operación','La multiplicación tiene prioridad sobre la suma.'],['2 + 12','Multiplicar','3 * 4 = 12.'],['14','Resultado final','2 + 12 = 14 (int).']],
      group:[['(2 + 3) * 4','Resolver la agrupación','Los paréntesis indican que se debe sumar antes de multiplicar.'],['5 * 4','Sumar','2 + 3 = 5.'],['20','Resultado final','5 * 4 = 20 (int).']],
      average:[['(12 + 6 + 9) / 3','Resolver los paréntesis','Las sumas se agrupan de izquierda a derecha.'],['(18 + 9) / 3','Sumar los dos primeros valores','12 + 6 = 18.'],['27 / 3','Completar la suma','18 + 9 = 27.'],['9.0','Resultado final','27 / 3 = 9.0 (float).']],
      division:[['20 / 5 * 2','Identificar la primera operación','División y multiplicación tienen la misma precedencia; se agrupan de izquierda a derecha.'],['4.0 * 2','Dividir','20 / 5 devuelve 4.0, de tipo float.'],['8.0','Resultado final','4.0 * 2 = 8.0 (float).']],
      subtraction:[['18 - 6 - 2','Identificar la primera operación','Las restas se agrupan de izquierda a derecha.'],['12 - 2','Restar los primeros operandos','18 - 6 = 12.'],['10','Resultado final','12 - 2 = 10 (int).']],
      floor_mod:[['17 // 5 * 5 + 17 % 5','Identificar las agrupaciones','Piso, multiplicación y módulo tienen mayor precedencia que la suma. // y * se agrupan de izquierda a derecha.'],['3 * 5 + 17 % 5','Obtener el cociente','17 // 5 = 3.'],['15 + 17 % 5','Multiplicar','3 * 5 = 15. Aún no sumamos porque falta calcular el resto.'],['15 + 2','Obtener el resto','17 % 5 = 2.'],['17','Resultado final','15 + 2 = 17 (int).']],
      power:[['2 ** 3 ** 2','Identificar la agrupación','Las potencias consecutivas se agrupan de derecha a izquierda.'],['2 ** 9','Resolver el exponente','3 ** 2 = 9.'],['512','Resultado final','2 ** 9 = 512 (int).']],
      power_group:[['(2 ** 3) ** 2','Resolver la agrupación','Los paréntesis cambian la agrupación natural de las potencias.'],['8 ** 2','Calcular la primera potencia','2 ** 3 = 8.'],['64','Resultado final','8 ** 2 = 64 (int).']],
      negative:[['-2 ** 2','Identificar la agrupación','El signo negativo a la izquierda no forma parte de la base sin paréntesis.'],['-(4)','Calcular la potencia','2 ** 2 = 4; falta aplicar el signo negativo.'],['-4','Resultado final','El signo negativo se aplica a 4; resultado -4 (int).']],
      negative_group:[['(-2) ** 2','Identificar la base','Los paréntesis indican que la base es -2.'],['(-2) * (-2)','Interpretar la potencia','Elevar al cuadrado equivale a multiplicar la base por sí misma.'],['4','Resultado final','(-2) * (-2) = 4 (int).']]
    };
    let step=0;
    function renderPythonPrecedence(){
      const frames=examples[select.value],frame=frames[step],finished=step===frames.length-1;
      const expr=$('#ppe-expression');
      expr.textContent=frame[0];$('#ppe-title').textContent=frame[1];$('#ppe-detail').textContent=frame[2];
      next.disabled=finished;next.textContent=finished?'Cálculo finalizado':'Siguiente paso';
      $('#ppe-status').classList.toggle('good',finished);expr.parentElement.classList.toggle('complete',finished);
    }
    select.addEventListener('change',()=>{step=0;renderPythonPrecedence();});
    next.addEventListener('click',()=>{if(step<examples[select.value].length-1){step++;renderPythonPrecedence();}});
    $('#ppe-reset').addEventListener('click',()=>{step=0;renderPythonPrecedence();next.focus();});
    renderPythonPrecedence();
  }
  // Chapter 29: evaluate integer comparisons and show the seven values around the limit.
  const pythonRelations=$('#sim-python-relations');
  if(pythonRelations){
    const quantity=$('#prl-quantity'),limit=$('#prl-limit'),op=$('#prl-op');
    const relations={
      gt:{symbol:'>',test:(a,b)=>a>b,rule:b=>'La cantidad debe ser mayor que '+b+'.'},
      ge:{symbol:'>=',test:(a,b)=>a>=b,rule:b=>'La cantidad debe ser al menos '+b+'.'},
      lt:{symbol:'<',test:(a,b)=>a<b,rule:b=>'La cantidad debe ser menor que '+b+'.'},
      le:{symbol:'<=',test:(a,b)=>a<=b,rule:b=>'La cantidad debe ser como máximo '+b+'.'},
      eq:{symbol:'==',test:(a,b)=>a===b,rule:b=>'La cantidad debe ser exactamente '+b+'.'},
      ne:{symbol:'!=',test:(a,b)=>a!==b,rule:b=>'La cantidad debe ser distinta de '+b+'.'}
    };
    const boolText=value=>value?'True':'False';
    function renderPythonRelations(){
      const a=Number(quantity.value),b=Number(limit.value),r=relations[op.value],result=r.test(a,b);
      $('#prl-quantity-out').textContent=String(a);$('#prl-limit-out').textContent=String(b);
      $('#prl-rule').textContent=r.rule(b);
      $('#prl-expression').textContent=a+' '+r.symbol+' '+b;
      $('#prl-result').textContent=boolText(result);
      $('#prl-status').classList.toggle('good',result);
      const relation=a===b?'La cantidad es igual al límite':a<b?'La cantidad es menor que el límite':'La cantidad es mayor que el límite';
      $('#prl-detail').textContent=a===b
        ? relation+' y el operador '+(result?'acepta':'excluye')+' esa igualdad.'
        : relation+'. '+(result?'Se cumple':'No se cumple')+' la relación seleccionada.';
      const strip=$('#prl-strip');strip.replaceChildren();
      for(let value=b-3;value<=b+3;value++){
        const cell=document.createElement('div'),number=document.createElement('strong'),verdict=document.createElement('span');
        const match=r.test(value,b);
        cell.className='boundary-item '+(match?'inside':'outside')+(value===b?' edge':'')+(value===a?' selected':'');
        number.textContent=String(value);verdict.textContent=boolText(match);cell.append(number,verdict);
        if(value===b||value===a){
          const caption=document.createElement('small');
          caption.textContent=value===b&&value===a?'Límite · Actual':value===b?'Límite':'Actual';
          cell.append(caption);
        }
        strip.append(cell);
      }
      $('#prl-band-note').textContent=(Math.abs(a-b)<=3?'La cantidad seleccionada está dentro de los siete valores representados.':'La cantidad seleccionada está fuera de los siete valores representados; su resultado aparece arriba.')+' Los textos True y False indican el resultado, independientemente del color.';
    }
    [quantity,limit].forEach(input=>input.addEventListener('input',renderPythonRelations));
    op.addEventListener('change',renderPythonRelations);
    $('#prl-reset').addEventListener('click',()=>{quantity.value='10';limit.value='10';op.value='ge';renderPythonRelations();quantity.focus();});
    renderPythonRelations();
  }

  // A stored comparison is a value, not an automatic link to its operands.
  const pythonBoolTrace=$('#sim-python-bool-trace');
  if(pythonBoolTrace){
    let step=0,available=null,requested=null,stored=null,output=[];
    const messages=[
      ['Antes de ejecutar','Ninguna de las tres variables tiene aún un valor asignado.'],
      ['Asignar disponibles','Se almacenan 12 cupos disponibles.'],
      ['Asignar solicitados','Se almacenan 10 cupos solicitados. Todavía no se evalúa la comparación.'],
      ['Evaluar y asignar','10 <= 12 produce True. Se almacena el resultado en hay_cupo.'],
      ['Cambiar disponibles','Ahora hay 8 cupos. hay_cupo conserva True porque no se ha vuelto a evaluar la comparación.'],
      ['Mostrar el valor almacenado','print(hay_cupo) muestra True, el resultado guardado en la línea 3, no una nueva comparación.'],
      ['Reevaluar y asignar','10 <= 8 produce False. Se sustituye el resultado anterior por el nuevo valor booleano.'],
      ['Mostrar el resultado actualizado','Se muestra False. El programa ha terminado; ahora hay_cupo representa la nueva disponibilidad.']
    ];
    const next=$('#pbt-next'),lines=$$('[data-bool-line]',pythonBoolTrace);
    function renderPythonBoolTrace(){
      const stale=step===4||step===5,finished=step===7,show=v=>v===null?'—':typeof v==='boolean'?(v?'True':'False'):String(v);
      $('#pbt-available').textContent=show(available);$('#pbt-requested').textContent=show(requested);$('#pbt-bool').textContent=show(stored);
      $('#pbt-bool-caption').textContent=stored===null?'Sin asignar':stale?'Resultado anterior':'bool';
      $('#pbt-bool-cell').classList.toggle('stale-bool',stale);
      const consoleOutput=$('#pbt-output');
      if(output.length)consoleOutput.textContent=output.join('\n');
      else {const placeholder=document.createElement('span');placeholder.className='terminal-placeholder';placeholder.textContent='Todavía no hay salida.';consoleOutput.replaceChildren(placeholder);}
      lines.forEach((line,i)=>{
        const current=i+1===step;
        line.classList.toggle('current',current);line.classList.toggle('visited',i+1<=step);
        if(current)line.setAttribute('aria-current','step');else line.removeAttribute('aria-current');
      });
      $('#pbt-title').textContent=messages[step][0];$('#pbt-detail').textContent=messages[step][1];
      $('#pbt-status').classList.toggle('bad',stale);$('#pbt-status').classList.toggle('good',finished);
      next.disabled=finished;next.textContent=finished?'Programa finalizado':'Ejecutar siguiente línea';
    }
    function advancePythonBoolTrace(){
      if(step>=7)return;
      step++;
      switch(step){
        case 1:available=12;break;
        case 2:requested=10;break;
        case 3:case 6:stored=requested<=available;break;
        case 4:available=8;break;
        case 5:case 7:output.push(stored?'True':'False');break;
      }
      renderPythonBoolTrace();
    }
    next.addEventListener('click',advancePythonBoolTrace);
    $('#pbt-reset').addEventListener('click',()=>{step=0;available=requested=stored=null;output=[];renderPythonBoolTrace();next.focus();});
    renderPythonBoolTrace();
  }
  // Chapter 30: step through equivalent simple and double decisions.
  const pythonConditional=$('#sim-python-conditional');
  if(pythonConditional){
    const mode=$('#pcd-mode'),quantity=$('#pcd-quantity'),next=$('#pcd-next');
    let frames=[],codeLines=[],step=0;
    function buildPythonConditional(){
      const n=Number(quantity.value),simple=mode.value==='simple',condition=n>=10;
      codeLines=simple?[
        'cantidad = '+n,'subtotal = cantidad * 2000','despacho = 2500','if cantidad >= 10:','    despacho = 0',
        'total = subtotal + despacho','print("Total:", total)'
      ]:[
        'cantidad = '+n,'subtotal = cantidad * 2000','if cantidad >= 10:','    despacho = 0','else:',
        '    despacho = 2500','total = subtotal + despacho','print("Total:", total)'
      ];
      const state={quantity:null,subtotal:null,shipping:null,total:null,boolean:null,output:'',used:[],skipped:[],line:0};
      frames=[];
      function save(line,title,detail,changes={},skip=[]){
        Object.assign(state,changes);
        state.line=line;
        if(line)state.used.push(line);
        state.skipped.push(...skip);
        frames.push({...state,used:[...state.used],skipped:[...state.skipped],title,detail});
      }
      save(0,'Antes de ejecutar','Las variables todavía no tienen valores asignados.');
      save(1,'Asignar cantidad','La cantidad del pedido es '+n+'.',{quantity:n});
      save(2,'Calcular subtotal',n+' * 2000 = '+(n*2000)+'.',{subtotal:n*2000});
      if(simple)save(3,'Inicializar costo normal','El costo de despacho es 2500 antes de la decisión.',{shipping:2500});
      const decisionLine=simple?4:3;
      const result=condition?'True':'False';
      const skip=simple?(condition?[]:[5]):(condition?[5,6]:[4]);
      save(decisionLine,'Evaluar la condición',n+' >= 10 produce '+result+'. '+(condition?'Se selecciona el bloque if.':simple?'Se omite el bloque if y se conserva el costo inicial.':'Se selecciona la alternativa else.'),{boolean:condition},skip);
      if(condition)save(simple?5:4,'Aplicar despacho gratuito','Se asigna 0 al costo de despacho.',{shipping:0});
      else if(!simple){
        save(5,'Entrar en la alternativa else','No se realiza otra comparación; esta alternativa corresponde al resultado False.');
        save(6,'Asignar costo normal','Se asigna 2500 al costo de despacho.',{shipping:2500});
      }
      const shipping=condition?0:2500,total=n*2000+shipping;
      save(simple?6:7,'Continuar después de la decisión','subtotal + despacho = '+n*2000+' + '+shipping+' = '+total+'.',{total});
      save(simple?7:8,'Mostrar total','La salida está fuera de la decisión. El programa termina.',{output:'Total: '+total});
      step=0;
      const code=$('#pcd-code');code.replaceChildren();
      codeLines.forEach((instruction,i)=>{
        const row=document.createElement('div'),num=document.createElement('span'),source=document.createElement('code'),marker=document.createElement('span');
        row.className='trace-line';row.dataset.conditionalLine=String(i+1);
        num.className='line-num';num.textContent=String(i+1);
        source.textContent=instruction;marker.className='decision-line-marker';marker.setAttribute('aria-hidden','true');
        row.append(num,source,marker);code.append(row);
      });
      renderPythonConditional();
    }
    function renderPythonConditional(){
      const frame=frames[step],simple=mode.value==='simple',finished=step===frames.length-1;
      $('#pcd-quantity-out').textContent=quantity.value;
      const show=value=>value===null?'—':String(value);
      for(const key of ['quantity','subtotal','shipping','total'])$('#pcd-memory-'+key).textContent=show(frame[key]);
      $('#pcd-boolean').textContent=frame.boolean===null?'Sin evaluar':frame.boolean?'True':'False';
      $('#pcd-false-action').textContent=simple?'Conservar despacho = 2500':'despacho = 2500';
      const trueBranch=$('#pcd-true'),falseBranch=$('#pcd-false');
      trueBranch.classList.toggle('chosen',frame.boolean===true);trueBranch.classList.toggle('not-chosen',frame.boolean===false);
      falseBranch.classList.toggle('chosen',frame.boolean===false);falseBranch.classList.toggle('not-chosen',frame.boolean===true);
      $('#pcd-true-state').textContent=frame.boolean===null?'Pendiente':frame.boolean?'Seleccionada':'Omitida';
      $('#pcd-false-state').textContent=frame.boolean===null?'Pendiente':frame.boolean?'Omitida':simple?'Continuar sin modificar':'Seleccionada';
      $('#pcd-join').classList.toggle('chosen',frame.total!==null);
      $('#pcd-join-state').textContent=frame.total===null?'Pendiente':'Ejecutada';
      $$('[data-conditional-line]',pythonConditional).forEach(row=>{
        const n=Number(row.dataset.conditionalLine),current=n===frame.line,used=frame.used.includes(n),skipped=frame.skipped.includes(n);
        row.classList.toggle('current',current);row.classList.toggle('visited',used);row.classList.toggle('decision-skipped',skipped);
        $('.decision-line-marker',row).textContent=current?'→':used?'✓':skipped?'—':'';
        if(current)row.setAttribute('aria-current','step');else row.removeAttribute('aria-current');
        row.setAttribute('aria-label','Línea '+n+': '+codeLines[n-1]+(current?' — Paso actual':used?' — Recorrida':skipped?' — Omitida':' — Pendiente'));
      });
      const output=$('#pcd-output');
      if(frame.output)output.textContent=frame.output;
      else{const placeholder=document.createElement('span');placeholder.className='terminal-placeholder';placeholder.textContent='Todavía no hay salida.';output.replaceChildren(placeholder);}
      $('#pcd-title').textContent=frame.title;$('#pcd-detail').textContent=frame.detail;
      $('#pcd-status').classList.toggle('good',finished);next.disabled=finished;
      next.textContent=finished?'Programa finalizado':'Avanzar un paso';
    }
    mode.addEventListener('change',buildPythonConditional);quantity.addEventListener('input',buildPythonConditional);
    next.addEventListener('click',()=>{if(step<frames.length-1){step++;renderPythonConditional();}});
    $('#pcd-reset').addEventListener('click',()=>{buildPythonConditional();next.focus();});
    buildPythonConditional();
  }

  // Compare the same withdrawal when a second if observes the changed stock.
  const pythonIndependent=$('#sim-python-independent');
  if(pythonIndependent){
    const stock=$('#pci-stock'),quantity=$('#pci-quantity'),boolText=value=>value?'True':'False';
    function runIndependentDecisions(initial,requested){
      const first=requested<=initial;
      const after=first?initial-requested:initial;
      const second=requested>after;
      const independent=[];
      if(first)independent.push('Retiro realizado');
      if(second)independent.push('Stock insuficiente');
      independent.push('Stock: '+after);
      const double=[first?'Retiro realizado':'Stock insuficiente','Stock: '+after];
      return {first,after,second,independent,double,contradiction:first&&second};
    }
    function renderPythonIndependent(){
      const initial=Number(stock.value),requested=Number(quantity.value),r=runIndependentDecisions(initial,requested);
      $('#pci-stock-out').textContent=String(initial);$('#pci-quantity-out').textContent=String(requested);
      $('#pci-first').textContent=requested+' <= '+initial+' → '+boolText(r.first);
      $('#pci-after-first').textContent=String(r.after);
      $('#pci-second').textContent=requested+' > '+r.after+' → '+boolText(r.second);
      $('#pci-double-first').textContent=requested+' <= '+initial+' → '+boolText(r.first);
      $('#pci-double-stock').textContent=String(r.after);
      $('#pci-double-branch').textContent=r.first?'if · else omitido':'else · bloque if omitido';
      $('#pci-separate-output').textContent=r.independent.join('\n');
      $('#pci-double-output').textContent=r.double.join('\n');
      $('#pci-separate-card').classList.toggle('bad',r.contradiction);
      $('#pci-status').classList.toggle('bad',r.contradiction);
      $('#pci-status').classList.toggle('good',!r.contradiction);
      $('#pci-title').textContent=r.contradiction?'Mensajes contradictorios en los dos if':'Los mensajes coinciden en este caso';
      $('#pci-detail').textContent=r.contradiction?'El stock cambió antes de evaluar la segunda condición. Ambas comparaciones dan True en momentos diferentes.':r.first?'Se realizó el retiro, pero la segunda condición es False con el stock restante. Este caso no permite detectar el error lógico.':'No se modifica el stock porque el retiro no es posible. El segundo if se cumple y ambas versiones muestran el rechazo.';
    }
    [stock,quantity].forEach(input=>input.addEventListener('input',renderPythonIndependent));
    $('#pci-reset').addEventListener('click',()=>{stock.value='12';quantity.value='8';renderPythonIndependent();stock.focus();});
    renderPythonIndependent();
  }
  // Chapter 31: compare orderings and show exactly which alternatives are evaluated.
  const pythonElifOrder=$('#sim-python-elif-order');
  if(pythonElifOrder){
    const order=$('#peo-order'),score=$('#peo-score'),next=$('#peo-next');
    const names={90:'Avanzado',70:'Intermedio',50:'Básico'};
    const expected=n=>n>=90?'Avanzado':n>=70?'Intermedio':n>=50?'Básico':'Inicial';
    const classify=(n,thresholds)=>{
      const chosen=thresholds.findIndex(t=>n>=t);
      return {index:chosen<0?3:chosen,level:chosen<0?'Inicial':names[thresholds[chosen]]};
    };
    let thresholds=[],n=75,states=[],evaluated=0,selected=-1,finished=false;
    function renderElifCode(){
      const code=$('#peo-code');code.replaceChildren();
      const rows=[{text:'puntaje = '+n,css:'visited',message:'Asignada'}];
      thresholds.forEach((t,i)=>{
        const state=states[i],chosen=state==='true';
        rows.push({text:(i===0?'if ':'elif ')+'puntaje >= '+t+':',css:chosen?'current':state==='false'?'visited':state==='skipped'?'decision-skipped':'',message:chosen?'True':state==='false'?'False':state==='skipped'?'No evaluada':'Pendiente'});
        rows.push({text:'    nivel = "'+names[t]+'"',css:chosen?'visited':state==='false'||state==='skipped'?'decision-skipped':'',message:chosen?'Asignada':state==='false'||state==='skipped'?'Omitida':'Pendiente'});
      });
      const last=states[3],chosen=last==='true';
      rows.push({text:'else:',css:chosen?'current':last==='skipped'?'decision-skipped':'',message:chosen?'Seleccionada':last==='skipped'?'Omitida':'Pendiente'});
      rows.push({text:'    nivel = "Inicial"',css:chosen?'visited':last==='skipped'?'decision-skipped':'',message:chosen?'Asignada':last==='skipped'?'Omitida':'Pendiente'});
      rows.push({text:'print(nivel)',css:finished?'current':'',message:finished?'Ejecutada':'Pendiente'});
      rows.forEach((r,i)=>{
        const row=document.createElement('div'),num=document.createElement('span'),source=document.createElement('code');
        row.className='trace-line '+r.css;
        num.className='line-num';num.textContent=String(i+1);source.textContent=r.text;
        row.setAttribute('aria-label','Línea '+(i+1)+': '+r.text+' — '+r.message);
        if(r.css==='current'&&!finished)row.setAttribute('aria-current','step');
        if(finished&&i===rows.length-1)row.setAttribute('aria-current','step');
        if(finished&&i!==rows.length-1&&r.css==='current')row.className='trace-line visited';
        row.append(num,source);code.append(row);
      });
      const branches=$('#peo-branches');branches.replaceChildren();
      states.forEach((state,i)=>{
        const card=document.createElement('div'),expr=document.createElement('code'),verdict=document.createElement('span');
        card.className='elif-branch '+state;
        expr.textContent=i===3?'else:':(i===0?'if ':'elif ')+'puntaje >= '+thresholds[i]+':';
        verdict.textContent=state==='true'?(i===3?'Seleccionada · Inicial':'True · '+names[thresholds[i]]):state==='false'?'False · continuar':state==='skipped'?(i===3?'Omitida':'No evaluada'):'Pendiente';
        card.append(expr,verdict);branches.append(card);
      });
    }
    function renderPythonElifOrder(){
      renderElifCode();
      $('#peo-score-out').textContent=String(n);$('#peo-expected').textContent=expected(n);
      const actual=selected<0?'—':selected===3?'Inicial':names[thresholds[selected]];
      $('#peo-actual').textContent=actual;
      const consoleOutput=$('#peo-output');
      if(finished)consoleOutput.textContent=actual;
      else{const p=document.createElement('span');p.className='terminal-placeholder';p.textContent='Todavía no hay salida.';consoleOutput.replaceChildren(p);}
      const ok=actual===expected(n),status=$('#peo-status');
      status.classList.toggle('good',finished&&ok);status.classList.toggle('bad',selected>=0&&!ok);
      if(finished){
        $('#peo-title').textContent=ok?'Clasificación correcta':'Clasificación incorrecta';
        $('#peo-detail').textContent=ok?'Se ejecutó print(nivel) con la alternativa seleccionada.':'El programa muestra '+actual+', pero la regla exige '+expected(n)+'. Una condición anterior ocultó la alternativa requerida.';
      }else if(selected>=0){
        $('#peo-title').textContent='Alternativa seleccionada: '+actual;
        $('#peo-detail').textContent=(selected===3?'Todas las comparaciones fueron falsas; se asigna el nivel del else.':'La condición '+n+' >= '+thresholds[selected]+' es True; se asigna el nivel. Las alternativas posteriores se omiten.')+(ok?'':' La categoría asignada no coincide con la regla.');
      }else if(evaluated>0){
        $('#peo-title').textContent='Condición falsa';
        $('#peo-detail').textContent=n+' >= '+thresholds[evaluated-1]+' es False. '+(evaluated===3?'No queda ninguna comparación; corresponde else.':'Se puede evaluar la siguiente condición.');
      }else{
        $('#peo-title').textContent='Antes de evaluar';
        $('#peo-detail').textContent='El puntaje está asignado. La evaluación comienza por la primera condición.';
      }
      next.disabled=finished;next.textContent=finished?'Programa finalizado':selected>=0?'Mostrar resultado':evaluated===3?'Seleccionar else':'Evaluar siguiente';
    }
    function restartPythonElifOrder(){
      thresholds=order.value.split(',').map(Number);n=Number(score.value);states=['pending','pending','pending','pending'];evaluated=0;selected=-1;finished=false;
      const hits=[0,0,0,0];let good=0;
      for(let p=0;p<=100;p++){
        const r=classify(p,thresholds);hits[r.index]++;if(r.level===expected(p))good++;
      }
      $('#peo-correct').textContent=String(good);$('#peo-errors').textContent=String(101-good);
      const unreachable=hits.slice(0,3).map((hit,i)=>hit===0?names[thresholds[i]]:null).filter(Boolean);
      $('#peo-unreachable').textContent=unreachable.length?'Alternativas que nunca se seleccionan en la escala de 0 a 100: '+unreachable.join(', ')+'.':'Todas las alternativas pueden seleccionarse para al menos un puntaje.';
      renderPythonElifOrder();
    }
    next.addEventListener('click',()=>{
      if(finished)return;
      if(selected>=0)finished=true;
      else if(evaluated===3){selected=3;states[3]='true';}
      else{
        const i=evaluated++;
        if(n>=thresholds[i]){
          selected=i;states[i]='true';for(let j=i+1;j<4;j++)states[j]='skipped';
        }else states[i]='false';
      }
      renderPythonElifOrder();
    });
    order.addEventListener('change',restartPythonElifOrder);score.addEventListener('input',restartPythonElifOrder);
    $('#peo-reset').addEventListener('click',()=>{restartPythonElifOrder();next.focus();});
    restartPythonElifOrder();
  }

  // Chapter 31: run a boundary test suite against several fixed range classifications.
  const pythonRangeTests=$('#sim-python-range-tests');
  if(pythonRangeTests){
    const variant=$('#prt-variant'),caseSelect=$('#prt-case');
    const cases=[-1,0,1,499,500,501,999,1000,1001,1999,2000,2001];
    const invalid={category:'No válido',fee:0},light={category:'Liviano',fee:1500},medium={category:'Mediano',fee:2500},heavy={category:'Pesado',fee:4000};
    const expected=p=>p<1||p>2000?invalid:p<=500?light:p<=1000?medium:heavy;
    const rule=(expr,test,result)=>({expr,test,result});
    const low=rule('peso < 1',p=>p<1,invalid),l=rule('peso <= 500',p=>p<=500,light),m=rule('peso <= 1000',p=>p<=1000,medium),h=rule('peso <= 2000',p=>p<=2000,heavy),end=rule('',null,invalid);
    const versions={
      correct:[low,l,m,h,end],
      strict:[low,rule('peso < 500',p=>p<500,light),rule('peso < 1000',p=>p<1000,medium),rule('peso < 2000',p=>p<2000,heavy),end],
      broad:[low,m,l,h,end],
      missing:[l,m,h,end],
      unbounded:[low,l,m,rule('',null,heavy)]
    };
    let results=new Map();
    const format=r=>r.category+' · $'+r.fee.toLocaleString('es-CL');
    function execute(p){
      const rules=versions[variant.value],i=rules.findIndex(r=>!r.test||r.test(p)),result=rules[i].result,wanted=expected(p);
      return {i,result,wanted,correct:result.category===wanted.category&&result.fee===wanted.fee};
    }
    function renderRangeCode(){
      const code=$('#prt-code'),selected=results.get(Number(caseSelect.value));code.replaceChildren();let line=0;
      versions[variant.value].forEach((r,i)=>{
        const lines=[r.expr?(i===0?'if ':'elif ')+r.expr+':':'else:','    categoria = "'+r.result.category+'"','    tarifa = '+r.result.fee];
        lines.forEach((text,j)=>{
          const row=document.createElement('div'),num=document.createElement('span'),src=document.createElement('code');
          let note='Pendiente';row.className='trace-line';
          if(selected){
            if(i===selected.i){row.className+=' current';note='Alternativa seleccionada';}
            else if(i<selected.i&&j===0){row.className+=' visited';note='False';}
            else{row.className+=' decision-skipped';note=i>selected.i&&j===0&&r.expr?'No evaluada':'Omitida';}
          }
          num.className='line-num';num.textContent=String(++line);src.textContent=text;
          row.setAttribute('aria-label','Línea '+line+': '+text+' — '+note);row.append(num,src);code.append(row);
        });
      });
    }
    function renderPythonRangeTests(){
      const p=Number(caseSelect.value),selected=results.get(p),status=$('#prt-case-status');
      $('#prt-expected').textContent=format(expected(p));$('#prt-actual').textContent=selected?format(selected.result):'—';
      status.classList.toggle('good',!!selected&&selected.correct);status.classList.toggle('bad',!!selected&&!selected.correct);
      $('#prt-case-title').textContent=selected?(selected.correct?'Resultado correcto':'Resultado incorrecto'):'Sin probar';
      if(selected){
        const r=versions[variant.value][selected.i],header=r.expr?(selected.i===0?'if ':'elif ')+r.expr+':':'else:';
        $('#prt-case-detail').textContent='Se seleccionó '+header+' '+(selected.correct?'Coincide con la regla prevista.':'No coincide con la categoría o la tarifa prevista. Revisa la condición y las anteriores.');
      }else $('#prt-case-detail').textContent='Ejecuta la comparación del caso seleccionado.';
      renderRangeCode();
      const body=$('#prt-results');body.replaceChildren();
      let passed=0,failed=0;
      for(const weight of cases){
        const test=results.get(weight),row=document.createElement('tr');
        if(test){if(test.correct){row.className='suite-pass';passed++;}else{row.className='suite-fail';failed++;}}
        const values=[String(weight),format(expected(weight)),test?format(test.result):'—',test?(test.correct?'Correcto':'Incorrecto'):'Pendiente'];
        values.forEach((v,i)=>{const td=document.createElement('td');td.textContent=v;if(i===3)td.className='suite-verdict';row.append(td);});body.append(row);
      }
      $('#prt-tested').textContent=results.size+'/'+cases.length;
      $('#prt-correct').textContent=String(passed);$('#prt-failed').textContent=String(failed);
      const suite=$('#prt-suite-status');
      suite.classList.toggle('bad',failed>0);suite.classList.toggle('good',results.size===cases.length&&failed===0);
      $('#prt-suite-title').textContent=failed>0?'Se detectaron '+failed+' '+(failed===1?'caso incorrecto':'casos incorrectos'):results.size===cases.length?'Todos los casos de la serie coinciden':results.size?'Pruebas parciales correctas':'Pruebas pendientes';
      $('#prt-suite-detail').textContent=failed>0?'Compara las filas incorrectas con las reglas del problema; las condiciones se evalúan en orden.':results.size===cases.length?'La versión coincide con estos doce casos. Aun así, una serie de pruebas no reemplaza el diseño correcto de las reglas.':results.size?'Faltan '+(cases.length-results.size)+' casos de la serie.':'Los resultados se incorporarán al ejecutar cada caso o la serie completa.';
    }
    variant.addEventListener('change',()=>{results.clear();renderPythonRangeTests();});
    caseSelect.addEventListener('change',renderPythonRangeTests);
    $('#prt-run-one').addEventListener('click',()=>{const p=Number(caseSelect.value);results.set(p,execute(p));renderPythonRangeTests();});
    $('#prt-run-all').addEventListener('click',()=>{for(const p of cases)results.set(p,execute(p));renderPythonRangeTests();});
    $('#prt-reset').addEventListener('click',()=>{variant.value='correct';caseSelect.value='500';results.clear();renderPythonRangeTests();variant.focus();});
    renderPythonRangeTests();
  }
  // Chapter 32: nested branches, logical indentation and guarded state changes.
  // The two pure models here simulate the fixed teaching programs.
  function nestedElseModel(active,cupos,outerElse){
    const lines=['if cuenta_activa:','    if cupos > 0:','        print("Acceso autorizado")',
      outerElse?'else:':'    else:',outerElse?'    print("Sin cupos")':'        print("Sin cupos")','print("Fin de consulta")'];
    const visited=[1],output=[];
    let inner='No evaluada';
    if(active){
      visited.push(2);inner=cupos>0?'True':'False';
      if(cupos>0){visited.push(3);output.push('Acceso autorizado');}
      else if(!outerElse){visited.push(4,5);output.push('Sin cupos');}
    }else if(outerElse){visited.push(4,5);output.push('Sin cupos');}
    visited.push(6);output.push('Fin de consulta');
    return {lines,visited,output,outer:active?'True':'False',inner};
  }
  function nestedReservationModel(initial,quantity){
    const lines=['disponibles = '+initial,'cantidad = '+quantity,'total = 0',
      'if cantidad > 0:','    if cantidad <= disponibles:','        if cantidad >= 4:',
      '            tarifa = 2500','        else:','            tarifa = 3000',
      '        total = cantidad * tarifa','        disponibles = disponibles - cantidad',
      '        print("Reserva confirmada")','    else:','        print("Cupos insuficientes")',
      'else:','    print("Cantidad no válida")','print("Total:", total)','print("Cupos restantes:", disponibles)'];
    let state={stock:initial,qty:quantity,fee:null,total:null,valid:'Pendiente',capacity:'Pendiente',group:'Pendiente',visited:[1,2],skipped:[],output:[],line:2,title:'Datos iniciales asignados',detail:'La siguiente instrucción inicializa total.'};
    const snapshots=[state];
    function step(line,title,detail,change={},skip=[],output=null){
      state={...state,...change,line,title,detail,visited:[...state.visited,line],skipped:[...state.skipped,...skip],output:output===null?[...state.output]:[...state.output,output]};
      snapshots.push(state);
    }
    step(3,'Inicializar el total','El monto comienza en cero. Todavía no sabemos si la reserva será aceptada.',{total:0});
    if(quantity<=0){
      step(4,'Cantidad no válida','La condición exterior es False. Se omite todo su bloque verdadero, incluidas las dos decisiones interiores.',{valid:'False',capacity:'No evaluada',group:'No evaluada'},[5,6,7,8,9,10,11,12,13,14]);
      step(15,'Alternativa exterior','El else exterior corresponde al requisito de cantidad positiva.');
      step(16,'Informar cantidad no válida','Se rechaza la solicitud sin cambiar el total ni los cupos.',{},[],'Cantidad no válida');
    }else{
      step(4,'Cantidad válida','La condición exterior es True. Corresponde comprobar la disponibilidad.',{valid:'True'},[15,16]);
      if(quantity>initial){
        step(5,'Disponibilidad insuficiente','La condición interior es False. No se llega a seleccionar la tarifa ni a modificar los cupos.',{capacity:'False',group:'No evaluada'},[6,7,8,9,10,11,12]);
        step(13,'Alternativa de disponibilidad','Este else pertenece al segundo if, no al exterior.');
        step(14,'Informar cupos insuficientes','La cantidad es válida, pero los cupos no alcanzan. Se conserva el estado inicial.',{},[],'Cupos insuficientes');
      }else{
        step(5,'Disponibilidad suficiente','La segunda condición es True. La reserva puede realizarse y corresponde elegir la tarifa.',{capacity:'True'},[13,14]);
        if(quantity>=4){
          step(6,'Tarifa de grupo','Con cuatro o más personas, la tercera condición es True.',{group:'True'},[8,9]);
          step(7,'Asignar tarifa reducida','La tarifa de grupo es 2500 por persona.',{fee:2500});
        }else{
          step(6,'Tarifa normal','La tercera condición es False; se elige su alternativa.',{group:'False'},[7]);
          step(8,'Alternativa de tarifa','Este else pertenece a la decisión sobre el tamaño del grupo.');
          step(9,'Asignar tarifa normal','La tarifa normal es 3000 por persona.',{fee:3000});
        }
        step(10,'Calcular el total','La instrucción está fuera de la decisión de tarifa, pero dentro del bloque de disponibilidad suficiente.',{total:quantity*state.fee});
        step(11,'Descontar los cupos','Se modifica el estado únicamente porque la reserva puede realizarse.',{stock:initial-quantity});
        step(12,'Confirmar la reserva','Se informa el resultado después de calcular el total y actualizar la disponibilidad.',{},[],'Reserva confirmada');
      }
    }
    step(17,'Mostrar el total','La instrucción se encuentra fuera de todas las decisiones. El total existe en todos los recorridos.',{},[],'Total: '+state.total);
    step(18,'Mostrar cupos restantes','La consulta ha terminado. Las instrucciones finales se ejecutan en cualquier recorrido.',{},[],'Cupos restantes: '+state.stock);
    return {lines,snapshots};
  }
  function renderNestedCode(container,lines,visited=[],skipped=[],current=null){
    container.replaceChildren();
    lines.forEach((source,i)=>{
      const n=i+1,row=document.createElement('div'),num=document.createElement('span'),code=document.createElement('code');
      row.className='trace-line';
      let note='Pendiente';
      if(n===current){row.classList.add('current');note='Actual, ejecutada';}
      else if(visited.includes(n)){row.classList.add('visited');note='Ejecutada';}
      else if(skipped.includes(n)){row.classList.add('decision-skipped');note='Omitida';}
      num.className='line-num';num.textContent=String(n);code.textContent=source;
      row.setAttribute('aria-label','Línea '+n+' — '+note+': '+source.trim());row.append(num,code);container.append(row);
    });
  }
  const nestedElse=$('#sim-python-nested-else');
  if(nestedElse){
    const active=$('#pne-active'),available=$('#pne-available'),status=$('#pne-status');
    function renderNestedElse(run=false){
      const a=nestedElseModel(active.value==='true',Number(available.value),false),b=nestedElseModel(active.value==='true',Number(available.value),true);
      for(const [letter,model] of [['a',a],['b',b]]){
        renderNestedCode($('#pne-code-'+letter),model.lines,run?model.visited:[],run?model.lines.map((_,i)=>i+1).filter(n=>!model.visited.includes(n)):[]);
        $('#pne-'+letter+'-outer').textContent=run?model.outer:'Pendiente';
        $('#pne-'+letter+'-inner').textContent=run?model.inner:'Pendiente';
        $('#pne-output-'+letter).textContent=run?model.output.join('\n'):'Todavía no hay salida.';
      }
      const same=a.output.join('\n')===b.output.join('\n');
      status.classList.toggle('good',run&&same);status.classList.toggle('bad',run&&!same);
      $('#pne-title').textContent=!run?'Sin ejecutar':same?'Las salidas coinciden en este caso':'Las salidas son diferentes';
      $('#pne-detail').textContent=!run?'La condición exterior determina si se llega a la condición interior.':same?'La cuenta activa y los cupos disponibles hacen que ambas versiones autoricen el acceso. Un solo caso no detecta el error.':active.value==='true'?'En A, el else interior informa que no hay cupos. En B, el else exterior queda omitido, porque la cuenta está activa.':'La condición interior no se evalúa en ninguna versión. En B se selecciona el else exterior y se informa erróneamente que no hay cupos.';
    }
    active.addEventListener('change',()=>renderNestedElse());available.addEventListener('change',()=>renderNestedElse());
    $('#pne-run').addEventListener('click',()=>renderNestedElse(true));
    $('#pne-reset').addEventListener('click',()=>{active.value='false';available.value='2';renderNestedElse();active.focus();});
    renderNestedElse();
  }
  const nestedReservation=$('#sim-python-nested-reservation');
  if(nestedReservation){
    const initial=$('#pnr-stock'),qty=$('#pnr-qty'),next=$('#pnr-next'),complete=$('#pnr-complete'),status=$('#pnr-status');
    let model,index;
    function renderNestedReservation(){
      const state=model.snapshots[index],finished=index===model.snapshots.length-1;
      renderNestedCode($('#pnr-code'),model.lines,state.visited,state.skipped,index===0?null:state.line);
      $('#pnr-stock-out').textContent=initial.value;$('#pnr-qty-out').textContent=qty.value;
      for(const key of ['stock','qty','fee','total'])$('#pnr-memory-'+key).textContent=state[key]===null?'—':String(state[key]);
      for(const [id,key] of [['valid','valid'],['stock','capacity'],['fee','group']]){
        const el=$('#pnr-eval-'+id);el.textContent=state[key];el.parentElement.classList.toggle('nested-evaluated-true',state[key]==='True');el.parentElement.classList.toggle('nested-evaluated-omitted',state[key]==='No evaluada');
      }
      $('#pnr-output').textContent=state.output.length?state.output.join('\n'):'Todavía no hay salida.';
      $('#pnr-title').textContent=state.title;$('#pnr-detail').textContent=state.detail;
      status.classList.toggle('good',finished);next.disabled=finished;complete.disabled=finished;
    }
    function resetNestedReservation(){model=nestedReservationModel(Number(initial.value),Number(qty.value));index=0;renderNestedReservation();}
    initial.addEventListener('input',resetNestedReservation);qty.addEventListener('input',resetNestedReservation);
    next.addEventListener('click',()=>{if(index<model.snapshots.length-1){index++;renderNestedReservation();}});
    complete.addEventListener('click',()=>{index=model.snapshots.length-1;renderNestedReservation();});
    $('#pnr-reset').addEventListener('click',resetNestedReservation);
    resetNestedReservation();
  }
  // Chapter 33: boolean operands, short-circuit decisions and grouping.
  function booleanLogicModel(expression,a,b){
    let value,usedB=false,detail='';
    if(expression==='not'){value=!a;detail='not invierte A; B no forma parte de esta expresión.';}
    else if(expression==='demorgan'){
      usedB=a;value=!a||!b;
      detail=usedB?'not A es False. Se evalúa not B.':'not A es True. or ya tiene un resultado verdadero y omite not B.';
    }else{
      const conjunction=expression==='and'||expression==='notAnd';
      usedB=conjunction?a:!a;
      const inner=conjunction?a&&b:a||b;
      value=expression==='notAnd'||expression==='notOr'?!inner:inner;
      detail=usedB?(conjunction?'A es True: and necesita evaluar B.':'A es False: or necesita evaluar B.'):(conjunction?'A es False: and omite B.':'A es True: or omite B.');
      if(expression==='notAnd'||expression==='notOr')detail+=' Después, not invierte el resultado de la expresión agrupada.';
    }
    return {value,usedB,detail};
  }
  function booleanGroupModel(account,card,permit,grouped){
    const accessed=['account'];let value;
    if(grouped){
      if(!account)value=false;
      else{accessed.push('card');if(card)value=true;else{accessed.push('permit');value=permit;}}
    }else{
      let left=false;
      if(account){accessed.push('card');left=card;}
      if(left)value=true;else{accessed.push('permit');value=permit;}
    }
    return {value,accessed};
  }
  const logicText=b=>b?'True':'False';
  function appendLogicRow(body,values,selected,divergent=false){
    const row=document.createElement('tr');
    if(divergent)row.classList.add('logic-divergent');
    if(selected){row.classList.add('logic-selected');row.setAttribute('aria-current','true');}
    values.forEach(value=>{const td=document.createElement('td');td.textContent=value;row.append(td);});body.append(row);
  }
  const pythonLogic=$('#sim-python-logic');
  if(pythonLogic){
    const expr=$('#pl-expression'),a=$('#pl-a'),b=$('#pl-b');
    const expressions={and:'A and B',or:'A or B',not:'not A',notAnd:'not (A and B)',notOr:'not (A or B)',demorgan:'not A or not B'};
    function renderLogic(run=false){
      const x=a.value==='true',y=b.value==='true',type=expr.value,m=booleanLogicModel(type,x,y);
      $('#pl-expression-text').textContent=expressions[type];
      $('#pl-state-a').textContent=run?logicText(x):'Pendiente';
      $('#pl-state-b').textContent=type==='not'?'No participa':run?(m.usedB?logicText(y):'No evaluada'):'Pendiente';
      $('#pl-result').textContent=run?logicText(m.value):'—';
      $('#pl-title').textContent=run?'Resultado: '+logicText(m.value):'Antes de evaluar';
      $('#pl-detail').textContent=run?m.detail:'Selecciona los valores y evalúa la expresión.';
      $('#pl-status').classList.toggle('good',run);
      const body=$('#pl-table');body.replaceChildren();
      for(const aa of [false,true])for(const bb of [false,true]){
        const r=booleanLogicModel(type,aa,bb);
        appendLogicRow(body,[logicText(aa),logicText(bb),logicText(r.value),type==='not'?'No participa':r.usedB?'Sí':'No'],aa===x&&bb===y);
      }
    }
    for(const el of [expr,a,b])el.addEventListener('change',()=>renderLogic());
    $('#pl-run').addEventListener('click',()=>renderLogic(true));
    $('#pl-reset').addEventListener('click',()=>{expr.value='and';a.value='false';b.value='true';renderLogic();expr.focus();});
    renderLogic();
  }
  const pythonLogicGroups=$('#sim-python-logic-groups');
  if(pythonLogicGroups){
    const keys=['account','card','permit'],controls=keys.map(k=>$('#plg-'+k));
    function renderGroups(run=false){
      const values=controls.map(el=>el.value==='true'),[account,card,permit]=values;
      const a=booleanGroupModel(...values,false),b=booleanGroupModel(...values,true);
      for(const [letter,model] of [['a',a],['b',b]]){
        keys.forEach((key,i)=>{$('#plg-'+letter+'-'+key).textContent=run?(model.accessed.includes(key)?logicText(values[i]):'No evaluada'):'Pendiente';});
        $('#plg-'+letter+'-result').textContent=run?(model.value?'True · Autorizado':'False · Rechazado'):'—';
      }
      const same=a.value===b.value;
      $('#plg-status').classList.toggle('good',run&&same);$('#plg-status').classList.toggle('bad',run&&!same);
      $('#plg-title').textContent=!run?'Antes de comparar':same?'Coinciden en este caso':'La versión sin paréntesis autoriza incorrectamente';
      $('#plg-detail').textContent=!run?'Selecciona un caso y compara.':same?'Ambas expresiones producen el mismo resultado con estos valores. Revisa las demás combinaciones para comprobar la regla.':'El permiso se evalúa pese a que la cuenta está deshabilitada. La agrupación correcta omite las alternativas y rechaza.';
      const body=$('#plg-table');body.replaceChildren();
      for(const x of [false,true])for(const y of [false,true])for(const z of [false,true]){
        const r=booleanGroupModel(x,y,z,false),s=booleanGroupModel(x,y,z,true);
        appendLogicRow(body,[logicText(x),logicText(y),logicText(z),logicText(r.value),logicText(s.value),r.value===s.value?'Sí':'No'],x===account&&y===card&&z===permit,r.value!==s.value);
      }
    }
    controls.forEach(el=>el.addEventListener('change',()=>renderGroups()));
    $('#plg-run').addEventListener('click',()=>renderGroups(true));
    $('#plg-reset').addEventListener('click',()=>{controls[0].value='false';controls[1].value='false';controls[2].value='true';renderGroups();controls[0].focus();});
    renderGroups();
  }

  // Chapter 34: integer progressions and decisions within a for loop.
  function pythonIntegerRange(start,stop,step){
    if(step===0)return {values:[],error:'ValueError'};
    const values=[];
    for(let n=start;step>0?n<stop:n>stop;n+=step)values.push(n);
    return {values,error:null};
  }
  const pythonRange=$('#sim-python-range');
  if(pythonRange){
    const keys=['start','stop','step'],controls=keys.map(k=>$('#pyr-'+k)),next=$('#pyr-next'),complete=$('#pyr-complete');
    let model,inputs,index;
    function renderRange(){
      const [start,stop,step]=inputs,values=model.values,err=model.error,done=!err&&index>values.length,count=Math.min(index,values.length),seen=values.slice(0,count),last=count?seen[count-1]:null;
      keys.forEach((key,i)=>{$('#pyr-'+key+'-out').textContent=String(inputs[i]);});
      const expr='range('+[start,stop,step].join(', ')+')',lines=['for numero in '+expr+':','    print(numero)','print("Fin del recorrido")'];
      $('#pyr-expression').textContent=expr;
      renderNestedCode($('#pyr-code'),lines,err?[1]:done?[1,...(count?[2]:[]),3]:count?[1,2]:[],err?[2,3]:done&&!count?[2]:[],err?1:done?3:count?2:null);
      const strip=$('#pyr-numberline');strip.replaceChildren();
      for(let n=Math.min(start,stop);n<=Math.max(start,stop);n++){
        const el=document.createElement('div');el.className='range-node';
        const member=values.includes(n),visited=seen.includes(n);
        if(member)el.classList.add('range-member');if(visited)el.classList.add('range-visited');if(n===last&&!done)el.classList.add('range-current');if(n===stop)el.classList.add('range-stop');
        const label=document.createElement('strong');label.textContent=String(n);el.append(label);
        const kind=document.createElement('small');kind.textContent=n===stop?'Límite':n===last&&!done?'Actual':visited?'Visitado':member?'Por visitar':'Fuera';el.append(kind);strip.append(el);
      }
      const visited=$('#pyr-visited');visited.replaceChildren();
      if(seen.length)seen.forEach(n=>{const el=document.createElement('span');el.textContent=String(n);visited.append(el);});
      else{const el=document.createElement('span');el.className='range-placeholder';el.textContent='Todavía ninguno.';visited.append(el);}
      $('#pyr-iterations').textContent=String(count);$('#pyr-count').textContent=err?'—':String(values.length);$('#pyr-current').textContent=last===null?'—':String(last);
      $('#pyr-output').textContent=err?'ValueError: range() arg 3 must not be zero':seen.length||done?[...seen.map(String),...(done?['Fin del recorrido']:[])].join('\n'):'Todavía no hay salida.';
      $('#pyr-title').textContent=err?'Paso inválido':done?'Recorrido finalizado':count?'Iteración '+count:'Antes de ejecutar';
      $('#pyr-detail').textContent=err?'El paso de range() no puede ser cero. La función produce ValueError antes de que el ciclo comience.':done?'Se agotó la secuencia. Se ejecutó la instrucción común fuera del ciclo.':count?'Se asignó '+last+' a numero y se ejecutó el cuerpo. '+(count===values.length?'No quedan más valores; el siguiente avance terminará el recorrido.':'El próximo valor será '+values[count]+'.'):values.length?'Hay '+values.length+' valores en la secuencia; el primer valor será '+values[0]+'.':'La secuencia está vacía: el cuerpo se omitirá y la ejecución continuará fuera del ciclo.';
      $('#pyr-status').classList.toggle('bad',!!err);$('#pyr-status').classList.toggle('good',done);next.disabled=!!err||done;complete.disabled=!!err||done;
    }
    function resetRange(){inputs=controls.map(el=>Number(el.value));model=pythonIntegerRange(...inputs);index=0;renderRange();}
    controls.forEach(el=>el.addEventListener('input',resetRange));
    next.addEventListener('click',()=>{if(!model.error&&index<=model.values.length){index++;renderRange();}});
    complete.addEventListener('click',()=>{if(!model.error){index=model.values.length+1;renderRange();}});
    $('#pyr-reset').addEventListener('click',resetRange);resetRange();
  }
  function pythonStationModel(quantity,version){
    const form={correct:'range(1, cantidad + 1)',short:'range(1, cantidad)',zero:'range(cantidad)'}[version];
    const lines=['cantidad = '+quantity,'for numero in '+form+':','    if numero % 2 == 0:','        revision = "Revisión completa"','    else:','        revision = "Revisión inicial"','    print("Estación", numero, revision)','print("Etiquetado finalizado")'];
    const expected=pythonIntegerRange(1,quantity+1,1).values;
    const numbers=version==='correct'?expected:version==='short'?pythonIntegerRange(1,quantity,1).values:pythonIntegerRange(0,quantity,1).values;
    let state={num:null,condition:null,revision:null,iterations:0,printed:[],output:[],line:1,visited:[1],skipped:[],title:'Antes del ciclo',detail:'La cantidad ya está asignada; el recorrido todavía no comienza.'};
    const snapshots=[state];
    function add(line,title,detail,changes={},newVisit=false,skip=[],out=null,printed=null){
      state={...state,...changes,line,title,detail,visited:newVisit?[line]:[...state.visited,line],skipped:newVisit?[...skip]:[...state.skipped,...skip],output:out===null?[...state.output]:[...state.output,out],printed:printed===null?[...state.printed]:[...state.printed,printed]};
      snapshots.push(state);
    }
    for(let i=0;i<numbers.length;i++){
      const n=numbers[i],even=n%2===0;
      add(2,'Comenzar iteración '+(i+1),'El for obtiene el siguiente valor de range: '+n+'.',{num:n,condition:null,iterations:i+1},true);
      add(3,'Evaluar la paridad','El resto de '+n+' dividido por 2 es '+n%2+'. La condición es '+logicText(even)+'.',{condition:even},false,even?[5,6]:[4]);
      if(even)add(4,'Asignar revisión completa','Se ejecuta el bloque verdadero.',{revision:'Revisión completa'});
      else{
        add(5,'Seleccionar else','La estación es impar; se selecciona la alternativa falsa.');
        add(6,'Asignar revisión inicial','Se ejecuta el bloque del else.',{revision:'Revisión inicial'});
      }
      add(7,'Imprimir etiqueta','El mensaje está fuera del if, pero dentro del for. Se ejecuta para cada estación.',{},false,[],'Estación '+n+' '+state.revision,n);
    }
    add(2,'Secuencia agotada',numbers.length?'No quedan valores en range. El for termina sin asignar un nuevo número.':'El rango está vacío; ninguna instrucción del cuerpo se ejecuta.',{condition:null},true,[3,4,5,6,7]);
    add(8,'Finalizar el etiquetado','El mensaje común se imprime una sola vez después del ciclo.',{},false,[],'Etiquetado finalizado');
    return {lines,snapshots,expected,numbers};
  }
  const pythonForStations=$('#sim-python-for-stations');
  if(pythonForStations){
    const qty=$('#pfs-qty'),version=$('#pfs-range'),next=$('#pfs-next'),complete=$('#pfs-complete');let model,index;
    function renderStations(){
      const s=model.snapshots[index],done=index===model.snapshots.length-1,ok=done&&s.printed.join(',')===model.expected.join(',');
      $('#pfs-qty-out').textContent=qty.value;
      renderNestedCode($('#pfs-code'),model.lines,s.visited,s.skipped,index===0?null:s.line);
      $('#pfs-num').textContent=s.num===null?'—':String(s.num);$('#pfs-condition').textContent=s.condition===null?'—':logicText(s.condition);$('#pfs-revision').textContent=s.revision===null?'—':s.revision;
      $('#pfs-output').textContent=s.output.length?s.output.join('\n'):'Todavía no hay salida.';
      $('#pfs-title').textContent=s.title;$('#pfs-detail').textContent=s.detail;
      $('#pfs-expected').textContent=model.expected.join(', ')||'Ninguno';$('#pfs-actual').textContent=s.printed.join(', ')||(done?'Ninguno':'—');
      $('#pfs-iterations').textContent=String(s.iterations);$('#pfs-printed').textContent=String(s.printed.length);$('#pfs-count').textContent=String(model.expected.length);
      $('#pfs-verdict').classList.toggle('good',done&&ok);$('#pfs-verdict').classList.toggle('bad',done&&!ok);
      $('#pfs-verdict-title').textContent=!done?'Recorrido pendiente':ok?'Numeración correcta para este caso':'La numeración no coincide';
      $('#pfs-verdict-detail').textContent=!done?'Compara la numeración completa después de ejecutarlo.':ok?'Las etiquetas impresas coinciden con los números esperados. Comprueba también otros valores de cantidad.':s.printed.length===model.expected.length?'La cantidad de etiquetas coincide, pero los números recorridos son incorrectos.':'No se imprimió el número de etiquetas esperado; revisa el límite excluido.';
      next.disabled=done;complete.disabled=done;
    }
    function resetStations(){model=pythonStationModel(Number(qty.value),version.value);index=0;renderStations();}
    qty.addEventListener('input',resetStations);version.addEventListener('change',resetStations);
    next.addEventListener('click',()=>{if(index<model.snapshots.length-1){index++;renderStations();}});
    complete.addEventListener('click',()=>{index=model.snapshots.length-1;renderStations();});
    $('#pfs-reset').addEventListener('click',resetStations);resetStations();
  }
  // Chapter 35: while control, changing state, termination and input validation.
  function pythonWhileNumberModel(start,kind,delta){
    const condition=kind==='positive'?'numero > 0':'numero != 0',answer=n=>kind==='positive'?n>0:n!==0;
    const lines=['numero = '+start,'while '+condition+':','    print(numero)',delta===0?'    # Sin actualización':'    numero = numero '+(delta<0?'-':'+')+' '+Math.abs(delta),'print("Fin:", numero)'];
    let state={number:start,eval:null,iterations:0,checks:0,output:[],line:1,visited:[1],skipped:[],phase:'running',title:'Estado inicial asignado',detail:'La próxima instrucción comprueba la condición.'};
    const snapshots=[state];
    function add(line,title,detail,changes={},fresh=false,skip=[],out=null){
      state={...state,...changes,line,title,detail,visited:fresh?[line]:[...state.visited,line],skipped:fresh?[...skip]:[...state.skipped,...skip],output:out===null?[...state.output]:[...state.output,out]};
      snapshots.push(state);
    }
    while(true){
      const n=state.number,yes=answer(n);
      if(!yes){
        add(2,'Condición falsa','Con numero = '+n+', la condición resulta False. No se ejecuta una nueva iteración.',{eval:false,checks:state.checks+1},true,[3,4]);
        add(5,'Recorrido finalizado','La condición permitió salir del ciclo y se ejecutó la instrucción exterior.',{phase:'done'},false,[],'Fin: '+n);
        break;
      }
      if(state.iterations===12){
        add(2,'Límite de seguridad de la simulación','La condición sigue siendo True después de 12 iteraciones. La herramienta detiene la simulación antes de volver a ejecutar el cuerpo.',{eval:true,checks:state.checks+1,phase:'capped'},true);
        break;
      }
      add(2,'Condición verdadera · iteración '+(state.iterations+1),'Con numero = '+n+', la condición resulta True; se inicia una iteración.',{eval:true,checks:state.checks+1,iterations:state.iterations+1},true,delta===0?[4]:[]);
      add(3,'Mostrar el valor actual','Se imprime '+n+'. La impresión no modifica la variable.',{},false,[],String(n));
      if(delta!==0)add(4,'Actualizar numero','El valor '+n+' cambia a '+(n+delta)+'. La siguiente evaluación comprobará el nuevo estado.',{number:n+delta});
    }
    return {lines,snapshots};
  }
  const pythonWhileTrace=$('#sim-python-while-trace');
  if(pythonWhileTrace){
    const start=$('#pwt-start'),cond=$('#pwt-condition'),update=$('#pwt-update'),next=$('#pwt-next'),complete=$('#pwt-complete');
    let model,index;
    function renderWhileTrace(){
      const s=model.snapshots[index],done=s.phase!=='running';
      $('#pwt-start-out').textContent=start.value;
      renderNestedCode($('#pwt-code'),model.lines,s.visited,s.skipped,index===0?null:s.line);
      $('#pwt-number').textContent=String(s.number);$('#pwt-eval').textContent=s.eval===null?'—':logicText(s.eval);
      $('#pwt-iterations').textContent=String(s.iterations);$('#pwt-checks').textContent=String(s.checks);
      $('#pwt-output').textContent=s.output.length?s.output.join('\n'):'Todavía no hay salida.';
      $('#pwt-title').textContent=s.title;$('#pwt-detail').textContent=s.detail;
      $('#pwt-status').classList.toggle('bad',s.phase==='capped');
      $('#pwt-verdict').classList.toggle('good',s.phase==='done');$('#pwt-verdict').classList.toggle('bad',s.phase==='capped');
      $('#pwt-verdict-title').textContent=s.phase==='done'?'Terminó normalmente':s.phase==='capped'?'La condición no permite terminar':'Recorrido pendiente';
      $('#pwt-verdict-detail').textContent=s.phase==='done'?'Se realizaron '+s.iterations+' iteraciones y '+s.checks+' evaluaciones. El último valor de numero es '+s.number+'.'+(s.number<0?' Se cruzó el límite de cero: revisa si el estado final es admisible para el problema.':''):s.phase==='capped'?(Number(update.value)===0?'El valor utilizado por la condición nunca cambia.':Number(update.value)>0?'El valor positivo sigue aumentando.': 'Con esta disminución y un valor inicial impar, no se llegará exactamente a cero.')+' No se ejecutó el mensaje exterior.':'Comprueba qué ocurre con la condición después de cada actualización.';
      next.disabled=done;complete.disabled=done;
    }
    function resetWhileTrace(){model=pythonWhileNumberModel(Number(start.value),cond.value,Number(update.value));index=0;renderWhileTrace();}
    start.addEventListener('input',resetWhileTrace);cond.addEventListener('change',resetWhileTrace);update.addEventListener('change',resetWhileTrace);
    next.addEventListener('click',()=>{if(index<model.snapshots.length-1){index++;renderWhileTrace();}});
    complete.addEventListener('click',()=>{index=model.snapshots.length-1;renderWhileTrace();});
    $('#pwt-reset').addEventListener('click',resetWhileTrace);resetWhileTrace();
  }
  const pythonWhilePrompt='Seleccione una opción de 1 a 3:';
  function pythonWhileValidationModel(entries){
    const lines=['opcion = int(input("'+pythonWhilePrompt+' "))','while opcion < 1 or opcion > 3:','    print("Opción no válida")','    opcion = int(input("'+pythonWhilePrompt+' "))','print("Opción seleccionada:", opcion)'];
    let state={current:null,reads:0,iterations:0,low:null,high:null,condition:null,done:false,line:null,visited:[],skipped:[],output:[],lines};
    for(const value of entries){
      if(state.done)break;
      const low=value<1,high=low?null:value>3,invalid=low||high===true,readLine=state.reads===0?1:4;
      state={...state,current:value,reads:state.reads+1,iterations:state.iterations+(invalid?1:0),low,high,condition:invalid,done:!invalid,line:invalid?3:5,visited:[readLine,2,invalid?3:5],skipped:invalid?[]:[3,4],output:[...state.output,pythonWhilePrompt+' '+value,invalid?'Opción no válida':'Opción seleccionada: '+value]};
      // The repeated read of an acceptable option occurred in the previous iteration.
      if(readLine===4&&!invalid)state.skipped=[3];
    }
    return state;
  }
  const pythonWhileValidation=$('#sim-python-while-validation');
  if(pythonWhileValidation){
    const value=$('#pwv-value'),enter=$('#pwv-enter');let entries=[];
    function renderWhileValidation(){
      const s=pythonWhileValidationModel(entries);
      renderNestedCode($('#pwv-code'),s.lines,s.visited,s.skipped,s.line);
      $('#pwv-current').textContent=s.current===null?'—':String(s.current);
      $('#pwv-reads').textContent=String(s.reads);$('#pwv-iterations').textContent=String(s.iterations);
      $('#pwv-low').textContent=s.low===null?'—':logicText(s.low);$('#pwv-high').textContent=s.low===true?'No evaluada':s.high===null?'—':logicText(s.high);$('#pwv-condition').textContent=s.condition===null?'—':logicText(s.condition);
      const output=$('#pwv-output');output.textContent=[...s.output,...(s.done?[]:[pythonWhilePrompt])].join('\n');output.scrollTop=output.scrollHeight;
      $('#pwv-title').textContent=s.done?'Opción aceptada':s.reads?'Opción inválida · esperando otra entrada':'Esperando la primera entrada';
      $('#pwv-detail').textContent=s.done?'La condición resultó False. El cuerpo no se ejecutará nuevamente y se informó la opción.':s.reads?'La condición resultó True; se mostró el error y el programa está esperando la lectura interior.':'Todavía no se ha evaluado la condición.';
      $('#pwv-status').classList.toggle('good',s.done);$('#pwv-status').classList.toggle('bad',!s.done&&s.reads>0);
      enter.disabled=s.done;value.disabled=s.done;
    }
    enter.addEventListener('click',()=>{if(!pythonWhileValidationModel(entries).done){entries.push(Number(value.value));renderWhileValidation();}});
    $('#pwv-reset').addEventListener('click',()=>{entries=[];value.value='0';renderWhileValidation();value.focus();});
    renderWhileValidation();
  }

  // Chapter 36: counters, accumulation, initialization and conditional updates.
  function pythonAccumulatorResetModel(values,mode){
    const insideCount=mode==='both'||mode==='count',insideTotal=mode==='both'||mode==='total';
    const lines=[...(!insideCount?['lotes = 0']:[]),...(!insideTotal?['total = 0']:[]),'for registro in range(1, 5):',...(insideCount?['    lotes = 0']:[]),...(insideTotal?['    total = 0']:[]),'    cantidad = int(input("Unidades del lote: "))','    lotes = lotes + 1','    total = total + cantidad','print("Lotes:", lotes)','print("Total:", total)'];
    let count=insideCount?null:0,total=insideTotal?null:0;
    const initial={count,total},rows=[];
    values.forEach((value,i)=>{
      if(insideCount)count=0;if(insideTotal)total=0;
      count=count+1;total=total+value;
      rows.push({record:i+1,value,count,total});
    });
    return {lines,initial,rows,insideCount,insideTotal};
  }
  const pythonAccumulatorReset=$('#sim-python-accumulator-reset');
  if(pythonAccumulatorReset){
    const controls=[1,2,3,4].map(i=>$('#par-q'+i)),mode=$('#par-mode'),next=$('#par-next'),complete=$('#par-complete');let values,a,b,index;
    function renderAccReset(){
      const done=index===values.length,sa=index?a.rows[index-1]:a.initial,sb=index?b.rows[index-1]:b.initial;
      for(const [letter,m,s] of [['a',a,sa],['b',b,sb]]){
        const executed=m.lines.map((_,i)=>i+1).filter(n=>done||index>0&&n<m.lines.length-1||index===0&&n<=Number(!m.insideCount)+Number(!m.insideTotal));
        renderNestedCode($('#par-code-'+letter),m.lines,executed,[],index===0?null:done?m.lines.length:m.lines.length-2);
        $('#par-'+letter+'-count').textContent=s.count===null?'—':String(s.count);
        $('#par-'+letter+'-total').textContent=s.total===null?'—':String(s.total);
        $('#par-'+letter+'-output').textContent=done?'Lotes: '+s.count+'\nTotal: '+s.total:'Todavía no hay salida.';
      }
      const table=$('#par-table');table.replaceChildren();
      values.forEach((v,i)=>{
        const ar=a.rows[i],br=b.rows[i],visible=i<index;
        appendLogicRow(table,[String(i+1),String(v),visible?String(ar.count):'—',visible?String(ar.total):'—',visible?String(br.count):'—',visible?String(br.total):'—'],i===index-1,visible&&(ar.count!==br.count||ar.total!==br.total));
      });
      const same=sa.count===sb.count&&sa.total===sb.total;
      $('#par-title').textContent=!index?'Antes de procesar los lotes':done?same?'Los resultados coinciden para estos datos':'Las inicializaciones producen resultados diferentes':'Lote '+index+' procesado';
      $('#par-detail').textContent=!index?'Las variables inicializadas fuera del ciclo ya tienen valor; las interiores todavía no.':done?same?'En esta combinación, los datos ocultan el error de reinicialización. Cambia los valores para observarlo.':'La versión B reinicia al inicio de cada lote '+(b.insideCount&&b.insideTotal?'ambas variables':b.insideCount?'el contador':'el acumulador')+'. El estado anterior de esa variable se pierde.':'Se agregó '+values[index-1]+' al total de cada versión y se incrementó el contador tras los reinicios que correspondan.';
      $('#par-status').classList.toggle('good',done&&same);$('#par-status').classList.toggle('bad',done&&!same);
      next.disabled=done;complete.disabled=done;
    }
    function resetAccReset(){values=controls.map(el=>Number(el.value));a=pythonAccumulatorResetModel(values,'outside');b=pythonAccumulatorResetModel(values,mode.value);index=0;renderAccReset();}
    controls.forEach(el=>el.addEventListener('change',resetAccReset));mode.addEventListener('change',resetAccReset);
    next.addEventListener('click',()=>{if(index<values.length){index++;renderAccReset();}});complete.addEventListener('click',()=>{index=values.length;renderAccReset();});
    $('#par-reset').addEventListener('click',resetAccReset);resetAccReset();
  }
  function pythonDurationModel(values){
    const lines=['validos = 0','rechazados = 0','total = 0','for registro in range(1, 5):','    minutos = int(input("Minutos registrados: "))','    if minutos >= 1 and minutos <= 60:','        validos = validos + 1','        total = total + minutos','    else:','        rechazados = rechazados + 1','print("Válidos:", validos)','print("Rechazados:", rechazados)','print("Minutos totales:", total)','if validos > 0:','    promedio = total / validos','    print("Promedio:", promedio)','else:','    print("Sin registros válidos")'];
    let state={record:null,minutes:null,valid:null,rejected:null,total:null,average:null,condition:null,output:[],rows:[],line:null,visited:[],skipped:[],title:'Antes de inicializar',detail:'Todavía no se ha ejecutado ninguna asignación.'};
    const snapshots=[state];
    function add(line,title,detail,changes={},fresh=false,skip=[],out=null,row=null){
      state={...state,...changes,line,title,detail,visited:fresh?[line]:[...state.visited,line],skipped:fresh?[...skip]:[...state.skipped,...skip],output:out===null?[...state.output]:[...state.output,out],rows:row===null?[...state.rows]:[...state.rows,row]};
      snapshots.push(state);
    }
    add(1,'Inicializar válidos','Antes del primer registro no hay duraciones válidas.',{valid:0});
    add(2,'Inicializar rechazados','Antes del primer registro tampoco hay duraciones rechazadas.',{rejected:0});
    add(3,'Inicializar total','El acumulador de minutos válidos parte en cero.',{total:0});
    for(let i=0;i<values.length;i++){
      const v=values[i],ok=v>=1&&v<=60;
      add(4,'Iniciar registro '+(i+1),'El for asigna el siguiente número de registro. Las variables de resumen conservan sus valores.',{record:i+1,condition:null},true);
      add(5,'Leer duración','Se asigna '+v+' a minutos. El dato anterior se reemplaza; los resultados acumulados no cambian.',{minutes:v});
      add(6,'Evaluar el rango','La duración es '+(ok?'válida. Se selecciona el bloque verdadero.':'inválida. Se selecciona el else.')+(v<1?' La segunda comparación no se evalúa por cortocircuito.':''),{condition:ok},false,ok?[9,10]:[7,8]);
      if(ok){
        add(7,'Incrementar válidos','Se cuenta un registro aceptado. El total aún no se ha actualizado.',{valid:state.valid+1});
        const total=state.total+v;
        add(8,'Acumular minutos','Se suma el dato actual al total anterior. El registro queda procesado.',{total},false,[],null,{record:i+1,minutes:v,ok,valid:state.valid,rejected:state.rejected,total});
      }else{
        add(9,'Seleccionar else','No se ejecutan las actualizaciones destinadas a duraciones válidas.');
        const rejected=state.rejected+1;
        add(10,'Incrementar rechazados','Se cuenta el rechazo sin cambiar los válidos ni el total.',{rejected},false,[],null,{record:i+1,minutes:v,ok,valid:state.valid,rejected,total:state.total});
      }
    }
    add(4,'Secuencia agotada','Ya se procesaron los cuatro intentos. El ciclo finaliza sin una nueva asignación a registro.',{condition:null},true,[5,6,7,8,9,10]);
    add(11,'Mostrar válidos','Se imprime el contador de registros aceptados.',{},false,[],'Válidos: '+state.valid);
    add(12,'Mostrar rechazados','Se imprime el contador de rechazos.',{},false,[],'Rechazados: '+state.rejected);
    add(13,'Mostrar total','El total contiene únicamente minutos de registros válidos.',{},false,[],'Minutos totales: '+state.total);
    const has=state.valid>0;
    add(14,'Comprobar denominador','La condición validos > 0 es '+logicText(has)+'. '+(has?'Se puede calcular el promedio.':'No se realizará una división entre cero.'),{},false,has?[17,18]:[15,16]);
    if(has){
      add(15,'Calcular promedio','Se divide el total por la cantidad de registros válidos, no por todos los intentos.',{average:state.total/state.valid});
      const text=Number.isInteger(state.average)?state.average.toFixed(1):String(state.average);
      add(16,'Mostrar promedio','Se completó el resumen de la sesión.',{},false,[],'Promedio: '+text);
    }else{
      add(17,'Seleccionar else final','No existen registros válidos; se omite el cálculo.');
      add(18,'Informar ausencia de registros válidos','Se completó el resumen sin asignar promedio.',{},false,[],'Sin registros válidos');
    }
    return {lines,snapshots};
  }
  const pythonCounterTrace=$('#sim-python-counter-trace');
  if(pythonCounterTrace){
    const controls=[1,2,3,4].map(i=>$('#pct-m'+i)),next=$('#pct-next'),complete=$('#pct-complete');let model,index,values;
    function renderCounterTrace(){
      const s=model.snapshots[index],done=index===model.snapshots.length-1;
      renderNestedCode($('#pct-code'),model.lines,s.visited,s.skipped,s.line);
      for(const key of ['record','minutes','valid','rejected','total','average']){
        const val=s[key];$('#pct-'+key).textContent=val===null?'—':key==='average'&&Number.isInteger(val)?val.toFixed(1):String(val);
      }
      $('#pct-condition').textContent=s.condition===null?'Pendiente':logicText(s.condition);
      $('#pct-output').textContent=s.output.length?s.output.join('\n'):'Todavía no hay salida.';
      $('#pct-title').textContent=s.title;$('#pct-detail').textContent=s.detail;
      const table=$('#pct-table');table.replaceChildren();
      values.forEach((v,i)=>{
        const row=s.rows[i];appendLogicRow(table,[String(i+1),String(v),row?logicText(row.ok):'—',row?String(row.valid):'—',row?String(row.rejected):'—',row?String(row.total):'—'],!!row&&i===s.rows.length-1);
      });
      $('#pct-verdict').classList.toggle('good',done);
      $('#pct-verdict-title').textContent=done?'Resumen completado':'Recorrido pendiente';
      $('#pct-verdict-detail').textContent=done?s.valid+' + '+s.rejected+' = '+values.length+' registros procesados. '+(s.valid?'El promedio se calcula con '+s.valid+' registros válidos.':'Sin registros válidos, el total es cero y el promedio no se calcula.'):'Al finalizar, válidos más rechazados debe ser igual a cuatro. Solo los minutos válidos deben contribuir al total.';
      next.disabled=done;complete.disabled=done;
    }
    function resetCounterTrace(){values=controls.map(el=>Number(el.value));model=pythonDurationModel(values);index=0;renderCounterTrace();}
    controls.forEach(el=>el.addEventListener('change',resetCounterTrace));next.addEventListener('click',()=>{if(index<model.snapshots.length-1){index++;renderCounterTrace();}});complete.addEventListener('click',()=>{index=model.snapshots.length-1;renderCounterTrace();});
    $('#pct-reset').addEventListener('click',resetCounterTrace);resetCounterTrace();
  }
  // Chapters 37–38: bounded, pure models for the displayed Python fragments.
  // Each snapshot is independent, including the console and the records.
  function loopFrames(initial){
    let frames=[{...initial,line:null,title:'Preparado',detail:'Todavía no se ha iniciado el recorrido.',visited:[],skipped:[],output:[],done:false}];
    function add(line,title,detail,changes={},message=null,skip=[],fresh=false){
      const s=frames[frames.length-1];
      frames.push({...s,...changes,line,title,detail,visited:fresh?[line]:[...s.visited,line],
        skipped:fresh?[...skip]:[...s.skipped,...skip],output:message===null?s.output:[...s.output,message]});
    }
    return {frames,add,get s(){return frames[frames.length-1];}};
  }
  function pythonNestedGridModel(rows,cols,mode){
    const lines=['for fila in range(1, '+(rows+1)+'):','    print("Fila:", fila)',
      '    for asiento in range(1, '+(mode==='variable'?'fila + 1':cols+1)+'):',
      '        print("Asiento:", fila, asiento)','    print("Fila completada:", fila)','print("Fin")'];
    const m=loopFrames({row:null,col:null,finished:0,pairs:[],active:null});
    const widths=Array.from({length:rows},(_,i)=>mode==='variable'?i+1:cols);
    for(let row=1;row<=rows;row++){
      m.add(1,'Iniciar fila '+row,'El for exterior asigna fila. Asiento todavía conserva su valor anterior si ya había sido asignado.',{row,active:null},null,[],true);
      m.add(2,'Mostrar inicio de fila','Esta instrucción se ejecuta una vez por cada fila.',{},'Fila: '+row);
      for(let col=1;col<=widths[row-1];col++){
        m.add(3,'Asignar asiento '+col,'El recorrido interior avanza sin modificar fila.',{col,active:row+','+col});
        m.add(4,'Mostrar el par','Se imprime la combinación actual.',{pairs:[...m.s.pairs,row+','+col]},'Asiento: '+row+' '+col);
      }
      m.add(3,'Recorrido interior agotado',widths[row-1]?'No queda otro asiento en esta fila. La variable conserva el último valor asignado.':'La secuencia está vacía: no se asigna asiento ni se ejecuta su cuerpo.',{active:null},null,widths[row-1]?[]:[4]);
      m.add(5,'Completar fila','Se ejecuta esta instrucción una vez, incluso si la fila no tiene asientos.',{finished:row},'Fila completada: '+row);
    }
    m.add(1,'Recorrido exterior agotado','No se asigna una nueva fila. Las variables conservan su último valor.',{},null,[2,3,4,5],true);
    m.add(6,'Fin del programa','La salida final se alcanza una sola vez.',{done:true},'Fin');
    return {lines,frames:m.frames,widths};
  }
  function pythonGroupTotalsModel(groups,mode){
    const lines=['total = 0','paquetes_total = 0'];
    const init=()=>lines.push('subtotal = 0');
    const global=mode==='global',globalInit=global?init():null;
    const outer=lines.push('for turno in range(1, 4):');
    const groupInit=global?null:lines.push('    subtotal = 0');
    const readN=lines.push('    paquetes = int(input("Cantidad de paquetes: "))');
    const inner=lines.push('    for paquete in range(1, paquetes + 1):');
    const read=lines.push('        unidades = int(input("Unidades del paquete: "))');
    const sum=lines.push('        subtotal = subtotal + unidades');
    const count=lines.push('        paquetes_total = paquetes_total + 1');
    const show=lines.push('    print("Turno:", turno, "Unidades:", subtotal)');
    const total=lines.push('    total = total + subtotal');
    const showCount=lines.push('print("Paquetes recibidos:", paquetes_total)');
    const showTotal=lines.push('print("Unidades totales:", total)');
    const m=loopFrames({turn:null,item:null,sub:null,total:null,count:null,closed:[],n:null,units:null});
    m.add(1,'Inicializar total','Todavía no hay unidades de turnos cerrados.',{total:0});
    m.add(2,'Inicializar paquetes_total','Todavía no se ha contado ningún paquete.',{count:0});
    if(global)m.add(globalInit,'Inicializar subtotal una vez','No se restablecerá al cambiar de turno.',{sub:0});
    groups.forEach((values,i)=>{
      const turn=i+1;m.add(outer,'Iniciar turno '+turn,'El for exterior asigna turno, pero no reinicia las otras variables.',{turn},null,[],true);
      if(!global)m.add(groupInit,'Reiniciar subtotal','Cada turno debe empezar con cero unidades.',{sub:0});
      m.add(readN,'Leer cantidad de paquetes','El recorrido interior tendrá '+values.length+' iteraciones.',{n:values.length});
      values.forEach((v,j)=>{
        m.add(inner,'Asignar paquete '+(j+1),'El for interior avanza dentro del turno actual.',{item:j+1});
        m.add(read,'Leer unidades','Se lee la cantidad del paquete: '+v+'.',{units:v});
        m.add(sum,'Sumar al subtotal','Se incorpora el dato al subtotal anterior.',{sub:m.s.sub+v});
        m.add(count,'Contar paquete','Un paquete cuenta incluso si contiene cero unidades.',{count:m.s.count+1});
      });
      m.add(inner,'Recorrido interior agotado',values.length?'No quedan paquetes de este turno.':'No hay paquetes; el cuerpo interior no se ejecuta.',{},null,values.length?[]:[read,sum,count]);
      m.add(show,'Mostrar subtotal','Este es el valor que informa el programa, antes de agregarlo al total.',{},'Turno: '+turn+' Unidades: '+m.s.sub);
      const next=m.s.total+m.s.sub;
      m.add(total,'Cerrar turno','Se incorpora el subtotal al total general una vez.',{total:next,closed:[...m.s.closed,{sub:m.s.sub,total:next}]});
    });
    m.add(outer,'Recorrido exterior agotado','Se han cerrado los tres turnos.',{},null,[],true);
    m.add(showCount,'Mostrar paquetes recibidos','El contador global conserva todos los paquetes.',{},'Paquetes recibidos: '+m.s.count);
    m.add(showTotal,'Mostrar unidades totales','Se completa el resumen.',{done:true},'Unidades totales: '+m.s.total);
    return {lines,frames:m.frames,expected:groups.map(v=>v.reduce((a,b)=>a+b,0))};
  }
  function pythonNestedFlowModel(action,scope,target){
    const outer=scope==='outer';
    const lines=['for fila in range(1, 3):','    print("Fila:", fila)'];
    const condOuter=outer?lines.push('    if fila == '+target+':'):null;
    const actOuter=outer?lines.push('        '+action):null;
    const inner=lines.push('    for posicion in range(1, 5):');
    const condInner=outer?null:lines.push('        if posicion == '+target+':');
    const actInner=outer?null:lines.push('            '+action);
    const show=lines.push('        print("Posición:", fila, posicion)');
    const close=lines.push('    print("Fin de fila:", fila)');
    const end=lines.push('print("Fin")');
    const m=loopFrames({row:null,col:null,active:null,pairs:[],attempts:[],hits:0});
    let breakOuter=false;
    for(let row=1;row<=2;row++){
      m.add(1,'Iniciar fila '+row,'El for asigna el siguiente valor de fila.',{row,active:null},null,[],true);
      m.add(2,'Mostrar fila','Se muestra la fila antes de cualquier interrupción.',{},'Fila: '+row);
      if(outer){
        const match=row===target;
        m.add(condOuter,'Comprobar fila',row+' == '+target+' → '+logicText(match),{},null,match?[]:[actOuter]);
        if(match){
          m.add(actOuter,action==='break'?'Salir del exterior':'Omitir esta fila',
            action==='break'?'Se abandona el ciclo exterior; no se alcanza el interior ni el cierre de fila.':'Se vuelve al for exterior sin alcanzar el interior ni el cierre de esta fila.',
            {hits:m.s.hits+1},null,[inner,show,close]);
          if(action==='break'){breakOuter=true;break;}
          continue;
        }
      }
      let breakInner=false;
      for(let col=1;col<=4;col++){
        const key=row+','+col;
        m.add(inner,'Iniciar posición '+col,'El valor exterior se conserva.',{col,active:key,attempts:[...m.s.attempts,key]});
        if(!outer){
          const match=col===target;
          m.add(condInner,'Comprobar posición',col+' == '+target+' → '+logicText(match),{},null,match?[]:[actInner]);
          if(match){
            m.add(actInner,action==='break'?'Salir del interior':'Omitir esta posición',
              action==='break'?'Se abandona el ciclo de posiciones, pero no el de filas.':'Se vuelve al for interior para intentar obtener la próxima posición.',
              {hits:m.s.hits+1},null,[show]);
            if(action==='break'){breakInner=true;break;}
            continue;
          }
        }
        m.add(show,'Mostrar posición','Esta posición alcanza el print.',{pairs:[...m.s.pairs,key]},'Posición: '+row+' '+col);
      }
      if(!breakInner)m.add(inner,'Secuencia interior agotada','No quedan posiciones en esta fila.',{active:null});
      m.add(close,'Cerrar fila',breakInner?'El break interior lleva a la primera instrucción después de su ciclo.':'El recorrido interior terminó normalmente.',{active:null},'Fin de fila: '+row);
    }
    if(!breakOuter)m.add(1,'Secuencia exterior agotada','No quedan filas.',{active:null},null,[],true);
    m.add(end,'Fin del programa','La instrucción exterior a ambos ciclos se alcanza.',{active:null,done:true},'Fin');
    return {lines,frames:m.frames};
  }
  function pythonContinueProgressModel(start,limit,mode){
    const lines=['numero = '+start,'while numero <= '+limit+':'];
    const positive=mode==='positive',correct=mode==='correct';
    const cond=lines.push('    if numero % 2 '+(positive?'!=':'==')+' 0:');
    const advanceInside=correct?lines.push('        numero = numero + 1'):null;
    const cont=positive?null:lines.push('        continue');
    const print=lines.push((positive?'        ':'    ')+'print(numero)');
    const advance=lines.push('    numero = numero + 1');
    const end=lines.push('print("Fin")');
    const m=loopFrames({number:null,cond:null,count:0,updates:0,stopped:false});
    m.add(1,'Inicializar numero','Se establece el primer valor antes del control previo.',{number:start});
    let previous=null;
    while(true){
      const number=m.s.number,ok=number<=limit;
      // A repeated state after executing continue is a proof for these deterministic fragments.
      if(ok&&number===previous){
        m.add(2,'Estado sin progreso detectado','La condición sigue siendo True y numero conserva '+number+'. Se repetiría el mismo camino de forma indefinida. La simulación se detiene antes de iniciar otra vuelta.',{cond:true,stopped:true},null,[],true);
        break;
      }
      m.add(2,'Evaluar condición del while',number+' <= '+limit+' → '+logicText(ok),{cond:ok,count:m.s.count+(ok?1:0)},null,ok?[]:lines.slice(2,-1).map((_,i)=>i+3),true);
      if(!ok){m.add(end,'Finalizar','La condición es falsa; se alcanza el print exterior.',{done:true},'Fin');break;}
      previous=number;
      const match=positive?number%2!==0:number%2===0;
      m.add(cond,'Evaluar paridad','El número '+number+' es '+(number%2===0?'par':'impar')+'. La condición del if es '+logicText(match)+'.',{},null,positive?(match?[]:[print]):(match?[]:(correct?[advanceInside,cont]:[cont])));
      if(positive){
        if(match)m.add(print,'Mostrar impar','Se imprime el número actual.',{},String(number));
      }else if(match){
        if(correct)m.add(advanceInside,'Actualizar antes de continuar','El número avanza antes de abandonar la iteración.',{number:number+1,updates:m.s.updates+1});
        m.add(cont,'Ejecutar continue',correct?'Se vuelve al control con el número ya actualizado.':'Se vuelve al control sin actualizar numero.',{},null,[print,advance]);
        continue;
      }else{
        m.add(print,'Mostrar impar','No se ejecutó continue, por lo que se alcanza esta instrucción.',{},String(number));
      }
      m.add(advance,'Actualizar numero','Se incrementa la variable para la siguiente evaluación.',{number:number+1,updates:m.s.updates+1});
    }
    return {lines,frames:m.frames};
  }
  // Shared rendering and controls; all selectors are scoped by unique prefixes.
  function installLoopFrames(prefix,modelFactory,controls,render){
    const prev=$('#'+prefix+'-prev'),next=$('#'+prefix+'-next'),complete=$('#'+prefix+'-complete');
    let model,index;
    function draw(){
      const s=model.frames[index],last=index===model.frames.length-1;
      renderNestedCode($('#'+prefix+'-code'),model.lines,s.visited,s.skipped,s.line);
      $('#'+prefix+'-title').textContent=s.title;
      $('#'+prefix+'-detail').textContent=s.detail;
      $('#'+prefix+'-output').textContent=s.output.length?s.output.join('\n'):'Todavía no hay salida.';
      prev.disabled=index===0;next.disabled=last;complete.disabled=last;
      render(s,model);
    }
    function reset(){model=modelFactory();index=0;draw();}
    controls.forEach(el=>el.addEventListener('change',reset));
    prev.addEventListener('click',()=>{if(index>0){index--;draw();}});
    next.addEventListener('click',()=>{if(index<model.frames.length-1){index++;draw();}});
    complete.addEventListener('click',()=>{index=model.frames.length-1;draw();});
    $('#'+prefix+'-reset').addEventListener('click',reset);
    reset();
  }
  function loopMemory(prefix,s,keys){
    keys.forEach(key=>{const value=s[key];$('#'+prefix+'-'+key).textContent=value===null?'—':typeof value==='boolean'?logicText(value):String(value);});
  }
  function loopVerdict(prefix,text,good=false,bad=false){
    const el=$('#'+prefix+'-verdict');el.textContent=text;el.classList.toggle('good',good);el.classList.toggle('bad',bad);
  }
  function drawLoopGrid(container,widths,s,flow=false){
    container.replaceChildren();
    const max=Math.max(1,...widths);container.style.setProperty('--nest-cols',max);
    widths.forEach((n,i)=>{
      for(let j=0;j<max;j++){
        const key=(i+1)+','+(j+1),cell=document.createElement('div');
        if(j>=n){
          cell.className='grid-none';cell.textContent=j===0?'Fila '+(i+1)+': vacía':'—';
          cell.setAttribute('aria-label','Fila '+(i+1)+', sin posición '+(j+1));
        }else{
          const reached=s.pairs.includes(key),active=s.active===key,attempt=flow&&s.attempts.includes(key);
          const status=reached?'Mostrada':active?'Activa':attempt?'Alcanzada, omitida':s.done?'No alcanzada':'Pendiente';
          cell.textContent=key+' · '+status;
          if(reached)cell.classList.add('visited');
          if(active)cell.classList.add('active');
          if(!reached&&attempt&&!active)cell.classList.add('flow-omitted');
          cell.setAttribute('aria-label','Fila '+(i+1)+', posición '+(j+1)+': '+status);
        }
        container.append(cell);
      }
    });
  }
  if($('#sim-python-nested-grid')){
    const r=$('#png-rows'),c=$('#png-cols'),mode=$('#png-mode');
    installLoopFrames('png',()=>{c.disabled=mode.value==='variable';return pythonNestedGridModel(Number(r.value),Number(c.value),mode.value);},[r,c,mode],(s,m)=>{
      loopMemory('png',s,['row','col','finished']);$('#png-count').textContent=s.pairs.length;
      drawLoopGrid($('#png-grid'),m.widths,s);
      const expected=m.widths.reduce((a,b)=>a+b,0);
      loopVerdict('png',s.done?'Recorrido completado: '+s.pairs.length+' de '+expected+' posiciones y '+s.finished+' filas.':'Posiciones mostradas: '+s.pairs.length+' de '+expected+'.',s.done);
    });
  }
  if($('#sim-python-group-totals')){
    const fields=[1,2,3].map(i=>['n','a','b'].map(k=>$('#pgt-'+k+i))),mode=$('#pgt-mode');
    installLoopFrames('pgt',()=>pythonGroupTotalsModel(fields.map(([n,a,b])=>{
      const count=Number(n.value);a.disabled=count<1;b.disabled=count<2;return [Number(a.value),Number(b.value)].slice(0,count);
    }),mode.value),[...fields.flat(),mode],(s,m)=>{
      loopMemory('pgt',s,['turn','item','n','units','sub','total','count']);
      const body=$('#pgt-table');body.replaceChildren();
      m.expected.forEach((exp,i)=>{const closed=s.closed[i];appendLogicRow(body,[String(i+1),String(exp),closed?String(closed.sub):'—',closed?String(closed.total):'—'],!!closed&&i===s.closed.length-1);});
      const expected=m.expected.reduce((a,b)=>a+b,0),ok=s.done&&s.total===expected&&s.closed.every((r,i)=>r.sub===m.expected[i]);
      loopVerdict('pgt',s.done?(ok?'Resultados correctos para estas entradas.':'Se detectó arrastre del subtotal entre turnos.')+' Total esperado: '+expected+'. Total mostrado: '+s.total+'.':'Total esperado: '+expected+'. Los subtotales se verifican al cerrar cada turno.',ok,s.done&&!ok);
    });
  }
  if($('#sim-python-flow-nested')){
    const action=$('#pfn-action'),scope=$('#pfn-scope'),target=$('#pfn-target');
    installLoopFrames('pfn',()=>pythonNestedFlowModel(action.value,scope.value,Number(target.value)),[action,scope,target],s=>{
      loopMemory('pfn',s,['row','col','hits']);$('#pfn-count').textContent=s.pairs.length;
      drawLoopGrid($('#pfn-grid'),[4,4],s,true);
      loopVerdict('pfn',s.done?'Recorrido completado: '+s.pairs.length+' pares impresos, '+s.attempts.length+' posiciones alcanzadas y '+s.hits+' activaciones de '+action.value+'.':'Comprueba qué instrucciones se alcanzan después de cada selección.',s.done);
    });
  }
  if($('#sim-python-continue-progress')){
    const mode=$('#pcp-mode'),start=$('#pcp-start'),limit=$('#pcp-limit');
    installLoopFrames('pcp',()=>pythonContinueProgressModel(Number(start.value),Number(limit.value),mode.value),[mode,start,limit],s=>{
      loopMemory('pcp',s,['number','cond','count','updates']);
      loopVerdict('pcp',s.stopped?'Detención de seguridad: el programa real no termina. El mensaje Fin no se ejecutó.':s.done?'Terminó normalmente: '+s.count+' iteraciones y '+s.updates+' actualizaciones.':'Comprueba el valor de numero al volver a la condición.',s.done,s.stopped);
    });
  }
  // Chapters 39–40: simulate the fixed teaching fragments, not arbitrary Python.
  // The available inputs contain only ASCII decimal digits, optional sign,
  // whitespace and (in one example) a single underscore between digits.
  function teachingInteger(text){
    const clean=text.trim();
    return /^[+-]?[0-9]+(?:_[0-9]+)*$/.test(clean)?Number(clean.replaceAll('_','')):null;
  }
  function teachingFloatText(value){
    return Object.is(value,-0)?'-0.0':Number.isInteger(value)?value.toFixed(1):String(value);
  }
  function exceptionPathModel(unitsText,containersText,handler){
    const both=handler==='both';
    const lines=['try:','    unidades = int(input("Unidades: "))','    contenedores = int(input("Contenedores: "))','    promedio = unidades / contenedores',
      'except ValueError:','    print("Ambos datos deben ser enteros")'];
    const zeroHandler=both?lines.push('except ZeroDivisionError:'):null;
    const zeroMessage=both?lines.push('    print("No se puede dividir entre cero")'):null;
    const elseLine=lines.push('else:');
    const success=lines.push('    print("Unidades por contenedor:", promedio)');
    const finallyLine=lines.push('finally:');
    const closure=lines.push('    print("Intento de cálculo finalizado")');
    const next=lines.push('print("Fin del cálculo")');
    const m=loopFrames({unitsvalue:null,containervalue:null,average:null,error:null,handled:false,stopped:false});
    m.add(1,'Entrar en try','Comienza el bloque protegido.');
    const units=teachingInteger(unitsText),containers=teachingInteger(containersText);
    const unitsOK=units!==null;
    m.add(2,unitsOK?'Conversión de unidades completada':'ValueError en unidades',
      unitsOK?'Se asigna '+units+' a unidades.':'La conversión falla antes de asignar unidades; se abandonan las instrucciones restantes del try.',
      unitsOK?{unitsvalue:units}:{error:'ValueError'},null,unitsOK?[]:[3,4]);
    if(unitsOK){
      const containersOK=containers!==null;
      m.add(3,containersOK?'Conversión de contenedores completada':'ValueError en contenedores',
        containersOK?'Se asigna '+containers+' a contenedores.':'La asignación a contenedores no se completa. Unidades conserva su valor.',
        containersOK?{containervalue:containers}:{error:'ValueError'},null,containersOK?[]:[4]);
      if(containersOK){
        const ok=containers!==0;
        m.add(4,ok?'División completada':'ZeroDivisionError en la división',
          ok?'Se asigna el resultado de la división a promedio.':'No es posible dividir por cero; promedio no recibe un valor.',
          ok?{average:units/containers}:{error:'ZeroDivisionError'});
      }
    }
    const error=m.s.error;
    if(error==='ValueError'){
      m.add(5,'Seleccionar except ValueError','Se maneja la excepción de conversión. No se alcanza else.',{handled:true},null,[elseLine,success,...(both?[zeroHandler,zeroMessage]:[])]);
      m.add(6,'Informar el fallo de conversión','El dato no se puede convertir a entero.',{},'Ambos datos deben ser enteros');
    }else if(error==='ZeroDivisionError'){
      if(both){
        m.add(zeroHandler,'Seleccionar except ZeroDivisionError','El segundo manejador coincide con el tipo de excepción.',{handled:true},null,[5,6,elseLine,success]);
        m.add(zeroMessage,'Informar división por cero','La excepción queda manejada.',{},'No se puede dividir entre cero');
      }
    }else{
      m.add(elseLine,'Seleccionar else','El try terminó normalmente; no se ejecuta ningún except.',{},null,[5,6,...(both?[zeroHandler,zeroMessage]:[])]);
      m.add(success,'Mostrar el resultado','Solo se muestra promedio en el recorrido exitoso.',{},'Unidades por contenedor: '+teachingFloatText(m.s.average));
    }
    const unhandled=error!==null&&!m.s.handled;
    m.add(finallyLine,'Entrar en finally',unhandled?'La excepción no coincide con el manejador disponible, pero finally se ejecuta antes de propagarla.':'Se ejecuta el bloque de cierre con independencia del resultado.',{},null,unhandled?[5,6,elseLine,success,next]:[]);
    m.add(closure,'Informar cierre del intento','La acción de cierre no afirma que el cálculo haya funcionado.',{},'Intento de cálculo finalizado');
    if(unhandled)m.add(closure,'Excepción no manejada','Después del finally, ZeroDivisionError se propaga. No se alcanza el print posterior.',{stopped:true},null,[next]);
    else m.add(next,'Continuar después de la estructura','Se alcanza el mensaje final porque no queda una excepción pendiente.',{done:true},'Fin del cálculo');
    return {lines,frames:m.frames};
  }
  function exceptionAttemptsModel(values){
    const lines=['aceptado = False','for intento in range(1, 4):','    try:','        numero = int(input("Ingrese un entero: "))','    except ValueError:',
      '        print("No es un entero")','        continue','    else:','        aceptado = True','        print("Número recibido:", numero)','        break','    finally:',
      '        print("Intento finalizado:", intento)','if not aceptado:','    print("No se obtuvo un entero")','print("Fin de solicitudes")'];
    const m=loopFrames({attempt:null,number:null,accepted:null,closed:0,records:[]});
    m.add(1,'Inicializar aceptado','Todavía no se obtuvo ningún entero.',{accepted:false});
    for(let i=0;i<values.length;i++){
      const attempt=i+1,number=teachingInteger(values[i]),ok=number!==null;
      m.add(2,'Iniciar intento '+attempt,'Se obtiene el siguiente número de intento.',{attempt},null,[],true);
      m.add(3,'Entrar en try','La conversión de esta lectura está protegida.');
      m.add(4,ok?'Conversión completada':'ValueError en la conversión',
        ok?'La entrada se convierte en '+number+'.':'No se obtiene un valor entero; la asignación no se completa.',
        {number:ok?number:m.s.number,records:[...m.s.records,{ok,closed:false}]});
      if(ok){
        m.add(8,'Seleccionar else','El try terminó normalmente.',{},null,[5,6,7]);
        m.add(9,'Marcar aceptación','Se obtuvo un entero.',{accepted:true});
        m.add(10,'Mostrar número','Se muestra el dato convertido.',{},'Número recibido: '+number);
        m.add(11,'Ejecutar break','Se solicita abandonar el for; antes debe ejecutarse finally.');
      }else{
        m.add(5,'Seleccionar except','ValueError se maneja y se omite el else.',{},null,[8,9,10,11]);
        m.add(6,'Mostrar rechazo','Se informa el problema de conversión.',{},'No es un entero');
        m.add(7,'Ejecutar continue','Se solicita volver al for; antes debe ejecutarse finally.');
      }
      m.add(12,'Entrar en finally','El cambio de flujo espera hasta completar el cierre.');
      m.add(13,'Cerrar intento',ok?'Después de este cierre se abandona el ciclo y las entradas restantes no se leen.':'Después de este cierre se vuelve al control del for.',
        {closed:m.s.closed+1,records:m.s.records.map((r,j)=>j===i?{...r,closed:true}:r)},'Intento finalizado: '+attempt);
      if(ok)break;
    }
    if(!m.s.accepted)m.add(2,'Secuencia agotada','No quedan intentos disponibles.',{},null,[],true);
    m.add(14,'Comprobar resultado','not aceptado es '+logicText(!m.s.accepted)+'.',{},null,m.s.accepted?[15]:[]);
    if(!m.s.accepted)m.add(15,'Informar falta de un entero','Se agotaron los intentos sin éxito.',{},'No se obtuvo un entero');
    m.add(16,'Fin de solicitudes','La sesión llega al mensaje exterior.',{done:true},'Fin de solicitudes');
    return {lines,frames:m.frames};
  }
  function validationChainModel(text,stock){
    const lines=['disponibles = '+stock,'try:','    cantidad = int(input("Cantidad (1 a 8): "))','except ValueError:','    print("Ingresa un número entero")',
      'else:','    if cantidad < 1 or cantidad > 8:','        print("Cantidad fuera del intervalo")','    elif cantidad > disponibles:','        print("Cupos insuficientes")','    else:','        print("Cantidad aceptada:", cantidad)'];
    const m=loopFrames({number:null,available:null,conversion:'Pendiente',range:'Pendiente',availability:'Pendiente',accepted:null,reason:null});
    m.add(1,'Inicializar disponibilidad','El programa solo verifica; no modifica los cupos.',{available:stock});
    m.add(2,'Entrar en try','La conversión está protegida por except ValueError.');
    const number=teachingInteger(text),ok=number!==null;
    m.add(3,ok?'Conversión completada':'Conversión rechazada',
      ok?'El texto se convierte al entero '+number+'. Todavía no se ha validado el rango.':'Se produce ValueError; no se asigna cantidad ni se evalúan las reglas numéricas.',
      ok?{number,conversion:'Correcta'}:{conversion:'ValueError',range:'No evaluado',availability:'No evaluada'});
    if(!ok){
      m.add(4,'Seleccionar except','Se elige el manejador de la conversión fallida.',{},null,[6,7,8,9,10,11,12]);
      m.add(5,'Rechazar representación','El dato no se puede convertir a entero.',{done:true,accepted:false,reason:'Conversión'},'Ingresa un número entero');
    }else{
      m.add(6,'Seleccionar else','El try se completó normalmente.',{},null,[4,5]);
      const range=number>=1&&number<=8;
      m.add(7,'Comprobar el intervalo','La condición de rechazo cantidad < 1 or cantidad > 8 es '+logicText(!range)+'.',
        {range:range?'Válido':'Inválido',availability:range?'Pendiente':'No evaluada'},null,range?[8]:[9,10,11,12]);
      if(!range)m.add(8,'Rechazar dominio','La cantidad no pertenece al intervalo permitido.',{done:true,accepted:false,reason:'Intervalo'},'Cantidad fuera del intervalo');
      else{
        const available=number<=stock;
        m.add(9,'Comprobar cupos','La condición de rechazo cantidad > disponibles es '+logicText(!available)+'.',{availability:available?'Suficientes':'Insuficientes'},null,available?[10]:[11,12]);
        if(!available)m.add(10,'Rechazar disponibilidad','La cantidad supera los cupos disponibles.',{done:true,accepted:false,reason:'Disponibilidad'},'Cupos insuficientes');
        else{
          m.add(11,'Seleccionar else final','Se completaron todas las verificaciones.');
          m.add(12,'Aceptar dato','La cantidad es admisible para el estado actual; no se reservan cupos.',{done:true,accepted:true,reason:'Aceptada'},'Cantidad aceptada: '+number);
        }
      }
    }
    return {lines,frames:m.frames};
  }
  function validationReservationsModel(initial,requests){
    const lines=['disponibles = '+initial,'reservas = 0','for solicitud in range(1, 4):',
      '    modalidad = input("Modalidad I o G: ").strip().upper()','    if modalidad != "I" and modalidad != "G":',
      '        print("Modalidad no válida")','        continue','    try:','        cantidad = int(input("Cantidad de personas: "))','    except ValueError:',
      '        print("Ingresa un número entero")','        continue','    if cantidad < 1 or cantidad > 8:','        print("Cantidad fuera del intervalo")','        continue',
      '    if modalidad == "I" and cantidad != 1:','        print("Una reserva individual exige una persona")','        continue',
      '    if modalidad == "G" and cantidad < 3:','        print("Una reserva grupal exige al menos tres personas")','        continue',
      '    if cantidad > disponibles:','        print("Cupos insuficientes")','        continue','    disponibles = disponibles - cantidad',
      '    reservas = reservas + 1','    print("Reserva aceptada:", cantidad)','print("Reservas aceptadas:", reservas)','print("Cupos disponibles:", disponibles)'];
    const m=loopFrames({record:null,mode:null,quantity:null,stockvalue:null,count:null,results:[],reads:0});
    m.add(1,'Inicializar disponibles','Se establece la disponibilidad inicial.',{stockvalue:initial});
    m.add(2,'Inicializar reservas','Todavía no hay reservas aceptadas.',{count:0});
    for(let i=0;i<requests.length;i++){
      const record=i+1,before=m.s.stockvalue,[rawMode,rawNumber]=requests[i],mode=rawMode.trim().toUpperCase();
      // Rejections close the record without writing either global variable.
      function reject(printLine,continueLine,reason,message){
        m.add(printLine,'Informar rechazo',message,{},message);
        m.add(continueLine,'Continuar con otra solicitud','Se conserva el estado global y se vuelve al for.',
          {results:[...m.s.results,{reason,before,after:m.s.stockvalue,count:m.s.count}]},null,Array.from({length:27-continueLine},(_,j)=>continueLine+j+1));
      }
      m.add(3,'Iniciar solicitud '+record,'El estado global conserva los resultados previos.',{record},null,[],true);
      m.add(4,'Leer y normalizar modalidad','Se eliminan espacios exteriores y se transforma a mayúsculas.',{mode});
      const modeOK=mode==='I'||mode==='G';
      m.add(5,'Comprobar modalidad','¿La modalidad es distinta de I y de G? '+logicText(!modeOK)+'.',{},null,modeOK?[6,7]:[]);
      if(!modeOK){reject(6,7,'Modalidad','Modalidad no válida');continue;}
      m.add(8,'Entrar en try','La modalidad es válida; se solicita la cantidad.');
      const quantity=teachingInteger(rawNumber),ok=quantity!==null;
      m.add(9,ok?'Conversión completada':'ValueError en cantidad',
        ok?'Se asigna '+quantity+' a cantidad.':'La asignación falla; no se utiliza un valor anterior de cantidad.',
        {quantity:ok?quantity:m.s.quantity,reads:m.s.reads+1},null,ok?[10,11,12]:[]);
      if(!ok){m.add(10,'Seleccionar except','El fallo de conversión coincide con ValueError.');reject(11,12,'Conversión','Ingresa un número entero');continue;}
      const range=quantity>=1&&quantity<=8;
      m.add(13,'Comprobar intervalo','¿Cantidad fuera de 1 a 8? '+logicText(!range)+'.',{},null,range?[14,15]:[]);
      if(!range){reject(14,15,'Intervalo','Cantidad fuera del intervalo');continue;}
      const invalidIndividual=mode==='I'&&quantity!==1;
      m.add(16,'Comprobar modalidad individual','¿Es I y la cantidad es distinta de 1? '+logicText(invalidIndividual)+'.',{},null,invalidIndividual?[]:[17,18]);
      if(invalidIndividual){reject(17,18,'Individual','Una reserva individual exige una persona');continue;}
      const invalidGroup=mode==='G'&&quantity<3;
      m.add(19,'Comprobar modalidad grupal','¿Es G y la cantidad es menor que 3? '+logicText(invalidGroup)+'.',{},null,invalidGroup?[]:[20,21]);
      if(invalidGroup){reject(20,21,'Grupal','Una reserva grupal exige al menos tres personas');continue;}
      const enough=quantity<=m.s.stockvalue;
      m.add(22,'Comprobar disponibilidad','¿La cantidad supera los cupos restantes? '+logicText(!enough)+'.',{},null,enough?[23,24]:[]);
      if(!enough){reject(23,24,'Cupos insuficientes','Cupos insuficientes');continue;}
      m.add(25,'Descontar cupos','Todas las restricciones se cumplieron; ahora se modifica el estado.',{stockvalue:m.s.stockvalue-quantity});
      m.add(26,'Contar reserva aceptada','Se cuenta una solicitud aceptada, no la cantidad de personas.',{count:m.s.count+1});
      m.add(27,'Cerrar solicitud aceptada','Se informa el resultado y se conserva el estado actualizado.',
        {results:[...m.s.results,{reason:'Aceptada',before,after:m.s.stockvalue,count:m.s.count}]},'Reserva aceptada: '+quantity);
    }
    m.add(3,'Recorrido agotado','Se han procesado las tres solicitudes.',{},null,[],true);
    m.add(28,'Mostrar reservas','Se muestra el número de solicitudes aceptadas.',{},'Reservas aceptadas: '+m.s.count);
    m.add(29,'Mostrar cupos restantes','Se muestra la disponibilidad que quedó después de todos los registros.',{done:true},'Cupos disponibles: '+m.s.stockvalue);
    return {lines,frames:m.frames};
  }
  function validationStatus(id,value){
    const el=$('#'+id);el.textContent=value;
    el.parentElement.classList.toggle('check-pass',['Correcta','Válido','Suficientes'].includes(value));
    el.parentElement.classList.toggle('check-fail',['ValueError','Inválido','Insuficientes'].includes(value));
  }
  if($('#sim-python-exception-path')){
    const units=$('#pep-units'),containers=$('#pep-containers'),handler=$('#pep-handler');
    installLoopFrames('pep',()=>exceptionPathModel(units.value,containers.value,handler.value),[units,containers,handler],s=>{
      loopMemory('pep',s,['unitsvalue','containervalue','error']);
      $('#pep-average').textContent=s.average===null?'—':teachingFloatText(s.average);
      loopVerdict('pep',s.stopped?'Excepción no manejada: '+s.error+'. Finalmente se ejecutó el cierre, pero no el mensaje exterior.':s.done?(s.error?'Excepción manejada: '+s.error+'. Se ejecutó finally y se continuó después de la estructura.':'Cálculo exitoso. Se ejecutaron else, finally y el mensaje exterior.'):'Recorrido pendiente. Observa dónde se interrumpe el try.',s.done&&!s.error,s.stopped);
    });
  }
  if($('#sim-python-exception-attempts')){
    const fields=[1,2,3].map(i=>$('#pea-input'+i));
    installLoopFrames('pea',()=>exceptionAttemptsModel(fields.map(f=>f.value)),fields,s=>{
      loopMemory('pea',s,['attempt','number','accepted','closed']);
      const table=$('#pea-table');table.replaceChildren();
      fields.forEach((el,i)=>{const record=s.records[i];appendLogicRow(table,[String(i+1),JSON.stringify(el.value),record?(record.ok?'Correcta':'ValueError'):(s.done?'No leída':'Pendiente'),record?(record.closed?'Ejecutado':'Pendiente'):(s.done?'No alcanzado':'Pendiente')],!!record&&i===s.records.length-1);});
      loopVerdict('pea',s.done?(s.accepted?'Entero recibido en el intento '+s.attempt+'.':'Se agotaron los intentos sin obtener un entero.')+' Cierres realizados: '+s.closed+'.':'Comprueba que finally se alcance antes de ejecutar el siguiente recorrido o salir.',s.done&&s.accepted);
    });
  }
  if($('#sim-python-validation-chain')){
    const input=$('#pvc-input'),stock=$('#pvc-stock');
    installLoopFrames('pvc',()=>validationChainModel(input.value,Number(stock.value)),[input,stock],s=>{
      loopMemory('pvc',s,['number','available']);
      ['conversion','range','availability'].forEach(k=>validationStatus('pvc-'+k,s[k]));
      loopVerdict('pvc',s.done?(s.accepted?'Dato aceptado. No se modificó la disponibilidad.':'Dato rechazado: '+s.reason+'. No se modificó la disponibilidad.'):'Comprueba el punto exacto en que se acepta o se rechaza la entrada.',s.done&&s.accepted,s.done&&!s.accepted);
    });
  }
  if($('#sim-python-validation-reservations')){
    const stock=$('#pvr-stock'),modes=[1,2,3].map(i=>$('#pvr-mode'+i)),quantities=[1,2,3].map(i=>$('#pvr-qty'+i));
    installLoopFrames('pvr',()=>validationReservationsModel(Number(stock.value),modes.map((m,i)=>[m.value,quantities[i].value])),[stock,...modes,...quantities],s=>{
      loopMemory('pvr',s,['record','quantity','stockvalue','count']);
      $('#pvr-mode').textContent=s.mode===null?'—':JSON.stringify(s.mode);
      const table=$('#pvr-table');table.replaceChildren();
      for(let i=0;i<3;i++){
        const r=s.results[i];
        appendLogicRow(table,[String(i+1),r?r.reason:'Pendiente',r?String(r.before):'—',r?String(r.after):'—',r?String(r.count):'—'],!!r&&i===s.results.length-1);
      }
      loopVerdict('pvr',s.done?'Sesión finalizada. Reservas aceptadas: '+s.count+'. Personas reservadas: '+(Number(stock.value)-s.stockvalue)+'. Cupos disponibles: '+s.stockvalue+'.':'Los cambios de estado se realizan solo al superar todas las verificaciones.',s.done);
    });
  }
  // Chapters 41–42: pure menu transitions and Python string selection models.
  const loanMenuLabels=['1. Retirar equipos','2. Devolver equipos','3. Consultar disponibilidad','4. Salir'];
  function openLoanMenu(s){
    if(s.resetEach){s.available=s.capacity;s.count=0;}
    s.phase='option';
    s.title='Esperando opción';
    s.detail='Selecciona una opción del menú. El código volverá a leer una elección.';
    s.log.push(...loanMenuLabels,'Seleccione una opción: ');
  }
  function initialLoanMenu(resetEach=false){
    const s={capacity:6,available:6,count:0,option:null,value:null,phase:'option',title:'',detail:'',log:[],history:[],completed:0,resetEach};
    openLoanMenu(s);
    return s;
  }
  function loanMenuInput(previous,raw){
    if(previous.phase==='done')return previous;
    const s={...previous,log:[...previous.log],history:[...previous.history]};
    s.log[s.log.length-1]+=raw;
    function summary(){
      s.log.push('Disponibles: '+s.available,'Prestados: '+(s.capacity-s.available),'Movimientos aceptados: '+s.count);
    }
    function complete(reason,quantity=null,done=false){
      const record={option:s.option,quantity,reason,available:s.available,count:s.count};
      s.completed++;
      s.history.push(record);
      s.history=s.history.slice(-20);
      if(done){s.phase='done';s.title='Sesión terminada';s.detail='Se ejecutó break en el menú exterior y se mostró el resumen.';}
      else{openLoanMenu(s);s.detail=reason+'. Se volvió a presentar el menú.';}
    }
    if(s.phase==='option'){
      s.option=raw;
      if(raw==='1'||raw==='2'){
        s.phase='quantity';s.title=raw==='1'?'Esperando cantidad de retiro':'Esperando cantidad de devolución';
        s.detail='Se ejecuta solo esta alternativa. Todavía no se modifica el estado.';
        s.log.push(raw==='1'?'Equipos a retirar: ':'Equipos a devolver: ');
      }else if(raw==='3'){
        summary();complete('Consulta realizada');
      }else if(raw==='4'){
        s.log.push('Fin de sesión');summary();complete('Salida',null,true);
      }else{
        s.log.push('Opción no válida');complete('Opción no válida');
      }
    }else{
      const n=teachingInteger(raw),withdraw=s.option==='1';
      let reason;
      if(n===null){reason='Conversión rechazada';s.log.push('Ingresa un número entero');}
      else{
        s.value=n;
        if(n<=0){reason='Cantidad no positiva';s.log.push('La cantidad debe ser positiva');}
        else if(withdraw&&n>s.available){reason='Disponibilidad insuficiente';s.log.push('No hay suficientes equipos disponibles');}
        else if(!withdraw&&n>s.capacity-s.available){reason='Cantidad prestada insuficiente';s.log.push('No hay tantos equipos prestados');}
        else{
          s.available+=withdraw?-n:n;
          s.count++;
          reason=withdraw?'Retiro aceptado':'Devolución aceptada';
          s.log.push(reason+': '+n);
        }
      }
      complete(reason,raw);
    }
    s.log=s.log.slice(-180);
    return s;
  }
  function loanMenuComparison(withdraw,returned){
    const actions=[['1',String(withdraw)],['3',null],['2',String(returned)],['4',null]];
    function run(reset){
      let s=initialLoanMenu(reset),frames=[{available:reset?null:6,count:reset?null:0,reason:'Preparado'}];
      for(const [option,quantity] of actions){
        s=loanMenuInput(s,option);
        if(quantity!==null)s=loanMenuInput(s,quantity);
        frames.push(s.history.at(-1));
      }
      return frames;
    }
    return {a:run(false),b:run(true),labels:['Retirar '+withdraw,'Consultar','Devolver '+returned,'Salir']};
  }
  function pythonStringSelection(text,mode,index,start,stop,step){
    const chars=Array.from(text),n=chars.length;
    let indices=[],error=null;
    if(mode==='index'){
      const normalized=index<0?index+n:index;
      if(normalized<0||normalized>=n)error='IndexError';
      else indices=[normalized];
    }else if(step===0)error='ValueError';
    else{
      // Omitted negative stop is a sentinel (-1), not an explicit index -1.
      const increment=step===null?1:step;
      function clamp(v,omitted){
        if(v===null)return omitted;
        let x=v<0?v+n:v;
        return increment>0?Math.max(0,Math.min(n,x)):Math.max(-1,Math.min(n-1,x));
      }
      const from=clamp(start,increment>0?0:n-1);
      const to=clamp(stop,increment>0?n:-1);
      for(let i=from;increment>0?i<to:i>to;i+=increment)indices.push(i);
    }
    return {chars,indices,error,result:error?null:indices.map(i=>chars[i]).join('')};
  }
  function stringCodeModel(raw,mode){
    const normalized=mode==='normalized';
    const lines=['entrada = input("Código de equipo: ")',normalized?'codigo = entrada.strip().upper()':'codigo = entrada',
      'if len(codigo) != 6:','    print("El código debe tener seis caracteres")','elif codigo[2] != "-":','    print("Falta el guion en la tercera posición")',
      'else:','    letras = codigo[:2]','    digitos = codigo[3:]',
      normalized?'    if not (letras.isalpha() and letras.isascii()):':'    if not (letras.isalpha() and letras.isascii() and letras.isupper()):',
      normalized?'        print("El prefijo debe contener dos letras ASCII")':'        print("El prefijo debe contener dos letras ASCII mayúsculas")',
      '    elif not (digitos.isdecimal() and digitos.isascii()):','        print("El sufijo debe contener tres dígitos ASCII")',
      '    else:','        print("Código válido:", codigo)'];
    const m=loopFrames({raw:null,value:null,prefix:null,suffix:null,length:'Pendiente',hyphen:'Pendiente',letters:'Pendiente',digits:'Pendiente',accepted:null,reason:null});
    m.add(1,'Leer texto','La entrada original se conserva, incluidos sus espacios.',{raw});
    const value=normalized?raw.trim().toUpperCase():raw,chars=Array.from(value);
    m.add(2,normalized?'Normalizar texto':'Conservar representación exacta',normalized?'Se eliminan espacios exteriores y se aplican mayúsculas.':'No se transforma el texto ingresado.',{value});
    const lengthOK=chars.length===6;
    m.add(3,'Comprobar longitud','len(codigo) es '+chars.length+'. La condición de rechazo es '+logicText(!lengthOK)+'.',
      {length:lengthOK?'Válido':'Inválido',hyphen:lengthOK?'Pendiente':'No evaluado',letters:lengthOK?'Pendiente':'No evaluado',digits:lengthOK?'Pendiente':'No evaluado'},null,lengthOK?[4]:[5,6,7,8,9,10,11,12,13,14,15]);
    if(!lengthOK){
      m.add(4,'Rechazar longitud','No se accede al índice 2 ni se extraen segmentos.',{done:true,accepted:false,reason:'Longitud'},'El código debe tener seis caracteres');
      return {lines,frames:m.frames};
    }
    const hyphenOK=chars[2]==='-';
    m.add(5,'Comprobar separador','Se accede al índice 2 porque la longitud ya está comprobada.',
      {hyphen:hyphenOK?'Válido':'Inválido',letters:hyphenOK?'Pendiente':'No evaluado',digits:hyphenOK?'Pendiente':'No evaluado'},null,hyphenOK?[6]:[7,8,9,10,11,12,13,14,15]);
    if(!hyphenOK){
      m.add(6,'Rechazar separador','El tercer carácter no es el guion requerido.',{done:true,accepted:false,reason:'Guion'},'Falta el guion en la tercera posición');
      return {lines,frames:m.frames};
    }
    m.add(7,'Seleccionar else','La longitud y el separador son correctos.');
    const prefix=chars.slice(0,2).join(''),suffix=chars.slice(3).join('');
    m.add(8,'Extraer prefijo','El corte toma dos puntos de código desde el inicio.',{prefix});
    m.add(9,'Extraer sufijo','Los tres caracteres restantes conservan su representación textual.',{suffix});
    // ASCII letter/digit membership equals the combined Python method checks
    // for the selected normalized or exact inputs.
    const prefixOK=/^[A-Z]{2}$/.test(prefix);
    m.add(10,'Comprobar prefijo','El prefijo '+(prefixOK?'cumple':'no cumple')+' la regla de dos letras ASCII mayúsculas.',
      {letters:prefixOK?'Válido':'Inválido',digits:prefixOK?'Pendiente':'No evaluado'},null,prefixOK?[11]:[12,13,14,15]);
    if(!prefixOK){
      m.add(11,'Rechazar prefijo','La comprobación del sufijo no se alcanza.',{done:true,accepted:false,reason:'Prefijo'},
        normalized?'El prefijo debe contener dos letras ASCII':'El prefijo debe contener dos letras ASCII mayúsculas');
      return {lines,frames:m.frames};
    }
    const suffixOK=/^[0-9]{3}$/.test(suffix);
    m.add(12,'Comprobar sufijo',suffixOK?'Los tres caracteres son dígitos ASCII.':'Al menos un carácter no es un dígito ASCII.',{digits:suffixOK?'Válido':'Inválido'},null,suffixOK?[13]:[14,15]);
    if(!suffixOK){
      m.add(13,'Rechazar sufijo','El formato requerido no se cumple.',{done:true,accepted:false,reason:'Sufijo'},'El sufijo debe contener tres dígitos ASCII');
      return {lines,frames:m.frames};
    }
    m.add(14,'Seleccionar else final','Todas las reglas se han comprobado.');
    m.add(15,'Aceptar código','El resultado conserva el separador y los ceros iniciales.',{done:true,accepted:true,reason:'Aceptada'},'Código válido: '+value);
    return {lines,frames:m.frames};
  }
  if($('#sim-python-menu-session')){
    const option=$('#pms-option'),quantity=$('#pms-quantity'),choose=$('#pms-choose'),read=$('#pms-read');let state=initialLoanMenu();
    function drawMenu(){
      $('#pms-title').textContent=state.title;$('#pms-detail').textContent=state.detail;
      $('#pms-available').textContent=state.available;$('#pms-loaned').textContent=state.capacity-state.available;
      $('#pms-count').textContent=state.count;$('#pms-current').textContent=state.option===null?'—':JSON.stringify(state.option);
      $('#pms-value').textContent=state.value===null?'—':state.value;
      option.disabled=choose.disabled=state.phase!=='option';
      quantity.disabled=read.disabled=state.phase!=='quantity';
      const consoleEl=$('#pms-output');consoleEl.textContent=state.log.join('\n');consoleEl.scrollTop=consoleEl.scrollHeight;
      const inventory=$('#pms-inventory');inventory.replaceChildren();
      for(let i=0;i<state.capacity;i++){
        const cell=document.createElement('div'),available=i<state.available;
        cell.className=available?'equipment-free':'equipment-loaned';
        cell.textContent=available?'Disponible':'Prestado';
        inventory.append(cell);
      }
      const table=$('#pms-history');table.replaceChildren();
      state.history.forEach((r,i)=>appendLogicRow(table,[JSON.stringify(r.option),r.quantity===null?'—':JSON.stringify(r.quantity),r.reason,String(r.available),String(r.count)],i===state.history.length-1));
      loopVerdict('pms',state.phase==='done'?'Sesión terminada. Disponibles: '+state.available+'. Prestados: '+(state.capacity-state.available)+'. Movimientos: '+state.count+'.':'Sesión en curso. Opciones completadas: '+state.completed+'.',state.phase==='done');
    }
    choose.addEventListener('click',()=>{if(state.phase==='option'){state=loanMenuInput(state,option.value);drawMenu();if(state.phase==='quantity')quantity.focus();else if(state.phase==='option')option.focus();}});
    read.addEventListener('click',()=>{if(state.phase==='quantity'){state=loanMenuInput(state,quantity.value);drawMenu();option.focus();}});
    $('#pms-reset').addEventListener('click',()=>{state=initialLoanMenu();option.value='1';quantity.value='3';drawMenu();});
    drawMenu();
  }
  if($('#sim-python-menu-state')){
    const withdraw=$('#pmi-withdraw'),returned=$('#pmi-return'),prev=$('#pmi-prev'),next=$('#pmi-next'),complete=$('#pmi-complete');let model,index;
    function draw(){
      for(const key of ['a','b']){
        const f=model[key][index];$('#pmi-'+key+'-available').textContent=f.available===null?'—':f.available;
        $('#pmi-'+key+'-count').textContent=f.count===null?'—':f.count;$('#pmi-'+key+'-result').textContent=f.reason;
      }
      const table=$('#pmi-table');table.replaceChildren();
      model.labels.forEach((label,i)=>{
        const a=model.a[i+1],b=model.b[i+1],show=i<index;
        appendLogicRow(table,[label,show?String(a.available):'—',show?String(a.count):'—',show?String(b.available):'—',show?String(b.count):'—'],index===i+1);
      });
      const differs=model.a[index].available!==model.b[index].available||model.a[index].count!==model.b[index].count;
      prev.disabled=index===0;next.disabled=complete.disabled=index===4;
      loopVerdict('pmi',index===0?'Comparación pendiente.':index===4?(differs?'Las sesiones terminan con estados distintos. La versión B perdió información.':'El estado final coincide en este caso; revisa igualmente los recorridos, porque B reinicia la memoria.'):(differs?'Después de esta opción los estados difieren.':'Después de esta opción los estados coinciden.'),index===4&&!differs,index>0&&differs);
    }
    function reset(){model=loanMenuComparison(Number(withdraw.value),Number(returned.value));index=0;draw();}
    [withdraw,returned].forEach(el=>el.addEventListener('change',reset));
    prev.addEventListener('click',()=>{if(index>0){index--;draw();}});
    next.addEventListener('click',()=>{if(index<4){index++;draw();}});
    complete.addEventListener('click',()=>{index=4;draw();});$('#pmi-reset').addEventListener('click',reset);reset();
  }
  if($('#sim-python-string-selection')){
    const text=$('#pss-text'),mode=$('#pss-mode'),index=$('#pss-index'),start=$('#pss-start'),stop=$('#pss-stop'),step=$('#pss-step');
    const val=el=>el.value==='omit'?null:Number(el.value);
    function draw(){
      const isIndex=mode.value==='index';index.disabled=!isIndex;[start,stop,step].forEach(el=>el.disabled=isIndex);
      const m=pythonStringSelection(text.value,mode.value,Number(index.value),val(start),val(stop),val(step));
      const expression=isIndex?'texto['+index.value+']':'texto['+(val(start)??'')+':'+(val(stop)??'')+(val(step)===null?'':':'+val(step))+']';
      $('#pss-expression').textContent=expression;$('#pss-length').textContent='Longitud: '+m.chars.length;
      $('#pss-result').textContent=m.error||JSON.stringify(m.result);
      const grid=$('#pss-grid');grid.replaceChildren();
      if(!m.chars.length){const empty=document.createElement('p');empty.textContent='Cadena vacía: no existen índices.';grid.append(empty);}
      else m.chars.forEach((ch,i)=>{
        const cell=document.createElement('div'),top=document.createElement('span'),value=document.createElement('strong'),negative=document.createElement('span'),order=document.createElement('span');
        const position=m.indices.indexOf(i);
        top.textContent=i;value.textContent=ch===' '?'␣':/^\p{Mark}$/u.test(ch)?'◌'+ch:ch;
        negative.textContent=i-m.chars.length;order.textContent=position<0?'No elegido':'Orden '+(position+1);
        cell.className=position<0?'':'text-selected';cell.setAttribute('aria-label','Índice '+i+', índice negativo '+(i-m.chars.length)+', carácter '+(ch===' '?'espacio':ch)+', '+order.textContent);
        cell.append(top,value,negative,order);grid.append(cell);
      });
      loopVerdict('pss',m.error==='IndexError'?'IndexError: el índice no existe para esta longitud.':m.error==='ValueError'?'ValueError: el paso de un corte no puede ser cero.':isIndex?'Índice válido: posición '+m.indices[0]+'.':m.indices.length?'Índices recorridos en orden: '+m.indices.join(', ')+'.':'Corte válido: no selecciona caracteres; devuelve la cadena vacía.',!m.error,!!m.error);
    }
    [text,mode,index,start,stop,step].forEach(el=>el.addEventListener('change',draw));
    $('#pss-reset').addEventListener('click',()=>{text.value='Python';mode.value='index';index.value='0';start.value='1';stop.value='4';step.value='1';draw();});draw();
  }
  if($('#sim-python-string-code')){
    const input=$('#psc-input'),mode=$('#psc-mode');
    installLoopFrames('psc',()=>stringCodeModel(input.value,mode.value),[input,mode],s=>{
      for(const key of ['raw','value','prefix','suffix'])$('#psc-'+key).textContent=s[key]===null?'—':JSON.stringify(s[key]);
      for(const key of ['length','hyphen','letters','digits'])validationStatus('psc-'+key,s[key]);
      loopVerdict('psc',s.done?(s.accepted?'Código admitido: '+JSON.stringify(s.value)+'.':'Código rechazado: '+s.reason+'.'):'Observa qué comprobaciones se alcanzan antes de aceptar el formato.',s.done&&s.accepted,s.done&&!s.accepted);
    });
  }
  // Chapter 43: mutations and object references; chapter 44: list processing.
  const listRepr = values => '['+values.join(', ')+']';
  function listMutationExpression(operation,index,value){
    return ({read:'lista['+index+']',assign:'lista['+index+'] = '+value,append:'lista.append('+value+')',
      insert:'lista.insert('+index+', '+value+')',remove:'lista.remove('+value+')',pop:'lista.pop('+index+')',
      last:'lista.pop()',delete:'del lista['+index+']',clear:'lista.clear()'})[operation];
  }
  function listMutationModel(previous,operation,index,value){
    const list=[...previous],n=list.length,i=index<0?n+index:index,valid=i>=0&&i<n;
    let result='—',error=null,detail='',selected=null;
    if(['read','assign','pop','delete'].includes(operation)&&!valid){
      error='IndexError';detail='El índice no existe. La lista permanece intacta.';
    }else if(operation==='last'&&!n){
      error='IndexError';detail='No hay un último elemento para retirar.';
    }else if(operation==='remove'&&!list.includes(value)){
      error='ValueError';detail='El valor no está presente. La lista permanece intacta.';
    }else if(['append','insert'].includes(operation)&&n>=12){
      error='Límite del recurso';detail='El laboratorio admite hasta 12 elementos; Python no tiene este límite didáctico.';
    }else switch(operation){
      case 'read': result=String(list[i]);selected=i;detail='Se leyó la posición '+i+' sin modificar la lista.';break;
      case 'assign': list[i]=value;selected=i;detail='Se reemplazó la posición '+i+'; la longitud no cambió.';break;
      case 'append': list.push(value);result='None';selected=n;detail='Se agregó un elemento al final.';break;
      case 'insert': {const p=Math.max(0,Math.min(n,i));list.splice(p,0,value);result='None';selected=p;detail='Se insertó en la posición '+p+' y se desplazaron los elementos posteriores.';break;}
      case 'remove': {const p=list.indexOf(value);list.splice(p,1);result='None';detail='Se eliminó la primera coincidencia (posición '+p+').';break;}
      case 'pop': result=String(list.splice(i,1)[0]);detail='Se retiró y devolvió el elemento de la posición '+i+'.';break;
      case 'last': result=String(list.pop());detail='Se retiró y devolvió el último elemento.';break;
      case 'delete': list.splice(i,1);detail='Se eliminó el elemento de la posición '+i+'.';break;
      case 'clear': list.length=0;result='None';detail='Se vació la lista.';break;
    }
    return {list,result:error||result,error,detail,selected,expression:listMutationExpression(operation,index,value)};
  }
  function listCopyModel(mode,action){
    const lines=['original = [18, 21, 19]',mode==='alias'?'copia = original':'copia = original.copy()',
      ({assign:'copia[0] = 25',append:'copia.append(22)',clear:'copia.clear()',rebind:'copia = [99]'})[action],
      'print(original)','print(copia)'];
    const m=loopFrames({original:null,copy:null,originalRef:null,copyRef:null});
    let original=[18,21,19],copy=null,copyRef=mode==='alias'?'A':'B';
    m.add(1,'Crear original','Se crea la lista A y original se refiere a ella.',{original:[...original],originalRef:'A'});
    copy=mode==='alias'?original:[...original];
    m.add(2,'Asignar copia',mode==='alias'?'No se crea otra lista; ambas variables se refieren a A.':'Se crea la lista B con los mismos elementos.',{copy:[...copy],copyRef});
    if(action==='rebind'){copy=[99];copyRef=mode==='alias'?'B':'C';}
    else if(action==='assign')copy[0]=25;
    else if(action==='append')copy.push(22);
    else copy.length=0;
    m.add(3,action==='rebind'?'Reasignar copia':'Modificar lista',action==='rebind'?'copia se refiere ahora a otra lista; original conserva su referencia.':mode==='alias'?'Ambas variables observan la modificación del mismo objeto.':'Solo la lista B cambia; la lista A conserva su contenido.',
      {original:[...original],copy:[...copy],copyRef});
    m.add(4,'Mostrar original','Se imprime la lista a la que original se refiere.',{},listRepr(original));
    m.add(5,'Mostrar copia','Se imprime la lista a la que copia se refiere.',{done:true},listRepr(copy));
    return {lines,frames:m.frames};
  }
  const listSearchData={mixed:[8,3,12,3,5],start:[3,8,3,12],last:[8,12,5,3],single:[3],empty:[]};
  const listProcessingData={mixed:[8,-2,0,12,-1],positive:[4,8,12],zeros:[0,-1,0],invalid:[-8,-2,-1],single:[0],empty:[]};
  function listSearchModel(data,target,mode){
    const first=mode==='first';
    const lines=['solicitudes = '+listRepr(data),'buscado = '+target,first?'posicion = -1':'posiciones = []',
      'for indice in range(len(solicitudes)):','    if solicitudes[indice] == buscado:',
      first?'        posicion = indice':'        posiciones.append(indice)'];
    if(first)lines.push('        break','print("Posición:", posicion)');
    else lines.push('print("Posiciones:", posiciones)');
    const m=loopFrames({data:[],target:null,index:null,value:null,count:0,result:null,active:null,checks:[],selected:[]});
    m.add(1,'Cargar solicitudes','Se crea la colección que se recorrerá.',{data:[...data]});
    m.add(2,'Definir el valor buscado','Se establece el criterio de igualdad.',{target});
    m.add(3,'Inicializar resultado',first?'−1 representa ausencia de una posición encontrada.':'La lista de resultados empieza vacía.',{result:first?-1:[]});
    let stopped=false;
    for(let i=0;i<data.length;i++){
      const v=data[i],match=v===target;
      m.add(4,'Asignar índice '+i,'El for asigna la siguiente posición existente.',{index:i,value:v,active:i},null,[],true);
      m.add(5,'Evaluar igualdad',v+' == '+target+' es '+logicText(match)+'.',{count:m.s.count+1,checks:[...m.s.checks,{i,v,match}]},null,match?[]:first?[6,7]:[6]);
      if(match){
        m.add(6,first?'Guardar índice':'Agregar índice','La posición '+i+' coincide con el valor buscado.',{result:first?i:[...m.s.result,i],selected:[...m.s.selected,i]});
        if(first){m.add(7,'Ejecutar break','La primera coincidencia responde la pregunta. No se examinan las posiciones restantes.',{active:null});stopped=true;break;}
      }
    }
    if(!stopped)m.add(4,'Recorrido agotado','No quedan posiciones por examinar.',{active:null},null,data.length?[]:first?[5,6,7]:[5,6]);
    m.add(lines.length,'Mostrar resultado',first?(m.s.result===-1?'No se encontró el valor; −1 indica ausencia.':'Se encontró la primera posición.'):'La lista contiene todas las posiciones coincidentes.',{done:true,active:null},first?'Posición: '+m.s.result:'Posiciones: '+listRepr(m.s.result));
    return {lines,frames:m.frames,data,first,target};
  }
  function pythonListAverage(total,count){
    const average=total/count;return Number.isInteger(average)?average.toFixed(1):String(average);
  }
  function listProcessingModel(data){
    const lines=['registros = '+listRepr(data),'validos = []','rechazados = 0','total = 0',
      'for cantidad in registros:','    if cantidad >= 0:','        validos.append(cantidad)','        total = total + cantidad',
      '    else:','        rechazados = rechazados + 1','print("Válidos:", validos)','print("Rechazados:", rechazados)',
      'print("Total:", total)','if len(validos) > 0:','    print("Promedio:", total / len(validos))',
      '    print("Máximo:", max(validos))','else:','    print("No hay registros válidos")'];
    const m=loopFrames({data:[],quantity:null,valid:null,rejected:null,total:null,average:null,max:null,active:null,records:[],decision:null});
    m.add(1,'Cargar registros','La lista original se conserva durante todo el análisis.',{data:[...data]});
    m.add(2,'Inicializar lista válida','Todavía no se han aceptado registros.',{valid:[]});
    m.add(3,'Inicializar rechazos','El contador de rechazos comienza en cero.',{rejected:0});
    m.add(4,'Inicializar total','El acumulador comienza en cero.',{total:0});
    for(let i=0;i<data.length;i++){
      const quantity=data[i],accepted=quantity>=0;
      m.add(5,'Leer siguiente cantidad','Se asigna el valor de la posición '+i+'.',{quantity,active:i,decision:null},null,[],true);
      m.add(6,'Evaluar cantidad',quantity+' >= 0 es '+logicText(accepted)+'.',{decision:accepted},null,accepted?[9,10]:[7,8]);
      if(accepted){
        m.add(7,'Registrar válido','El elemento se agrega a validos; el acumulador todavía conserva su valor anterior.',{valid:[...m.s.valid,quantity]});
        const total=m.s.total+quantity;
        m.add(8,'Acumular cantidad','Con esta suma se completa el procesamiento del registro válido.',{total,records:[...m.s.records,{i,quantity,accepted,valid:[...m.s.valid],rejected:m.s.rejected,total}]});
      }else{
        m.add(9,'Seleccionar else','No se agrega el dato ni se incorpora al total.');
        const rejected=m.s.rejected+1;
        m.add(10,'Contar rechazo','Con el incremento se completa el procesamiento de este registro.',{rejected,records:[...m.s.records,{i,quantity,accepted,valid:[...m.s.valid],rejected,total:m.s.total}]});
      }
    }
    m.add(5,'Recorrido agotado','No hay más registros. Los resultados de la clasificación se conservan.',{active:null,decision:null},null,data.length?[]:[6,7,8,9,10]);
    m.add(11,'Mostrar válidos','Se imprime la lista construida.',{},'Válidos: '+listRepr(m.s.valid));
    m.add(12,'Mostrar rechazos','Se imprime el contador.',{},'Rechazados: '+m.s.rejected);
    m.add(13,'Mostrar total','Se imprime la suma de los datos válidos.',{},'Total: '+m.s.total);
    const has=m.s.valid.length>0;
    m.add(14,'Comprobar si existen datos válidos','La longitud de validos es '+m.s.valid.length+'. La condición es '+logicText(has)+'.',{},null,has?[17,18]:[15,16]);
    if(has){
      const average=pythonListAverage(m.s.total,m.s.valid.length);
      m.add(15,'Mostrar promedio','Se divide por el número de registros válidos.',{average},'Promedio: '+average);
      const max=Math.max(...m.s.valid);
      m.add(16,'Mostrar máximo','Existe al menos un elemento válido.',{max,done:true},'Máximo: '+max);
    }else{
      m.add(17,'Seleccionar else','No se calcula promedio ni máximo porque no hay datos válidos.');
      m.add(18,'Informar ausencia de válidos','El total cero no representa un promedio ni un máximo.',{done:true},'No hay registros válidos');
    }
    return {lines,frames:m.frames,data};
  }
  function drawListPositions(container,data,describe){
    container.replaceChildren();
    if(!data.length){const p=document.createElement('p');p.textContent='Lista vacía: no existen posiciones.';container.append(p);return;}
    data.forEach((value,i)=>{
      const {label,style}=describe(i),cell=document.createElement('div'),top=document.createElement('span'),v=document.createElement('strong'),negative=document.createElement('span'),status=document.createElement('span');
      top.textContent='Índice '+i;v.textContent=value;negative.textContent='Negativo '+(i-data.length);status.textContent=label;
      cell.className=style||'';cell.setAttribute('aria-label','Índice '+i+', índice negativo '+(i-data.length)+', valor '+value+', '+label);
      cell.append(top,v,negative,status);container.append(cell);
    });
  }
  if($('#sim-python-list-mutations')){
    const operation=$('#plm-operation'),index=$('#plm-index'),value=$('#plm-value');let list=[18,21,19,21],history=[],last=null;
    function preview(){
      index.disabled=!['read','assign','insert','pop','delete'].includes(operation.value);
      value.disabled=!['assign','append','insert','remove'].includes(operation.value);
      $('#plm-expression').textContent=listMutationExpression(operation.value,Number(index.value),Number(value.value));
    }
    function draw(){
      $('#plm-list').textContent=listRepr(list);$('#plm-length').textContent=list.length;$('#plm-result').textContent=last?last.result:'—';
      drawListPositions($('#plm-grid'),list,i=>({label:last&&last.selected===i?'Posición elegida':'Elemento',style:last&&last.selected===i?'text-selected':''}));
      const tbody=$('#plm-history');tbody.replaceChildren();history.forEach((h,i)=>appendLogicRow(tbody,[h.expression,listRepr(h.before),h.result,listRepr(h.list)],i===history.length-1,!!h.error));
      loopVerdict('plm',last?last.result+(last.error?': ':' · ')+last.detail:'Todavía no se ha aplicado ninguna operación.',!!last&&!last.error,!!last&&!!last.error);
      preview();
    }
    [operation,index,value].forEach(el=>el.addEventListener('change',preview));
    $('#plm-apply').addEventListener('click',()=>{
      const before=[...list];last=listMutationModel(list,operation.value,Number(index.value),Number(value.value));list=last.list;
      history=[...history,{...last,before}].slice(-10);draw();
    });
    $('#plm-reset').addEventListener('click',()=>{list=[18,21,19,21];history=[];last=null;operation.value='read';index.value='0';value.value='21';draw();});draw();
  }
  if($('#sim-python-list-copy')){
    const mode=$('#plc-mode'),action=$('#plc-action');
    installLoopFrames('plc',()=>listCopyModel(mode.value,action.value),[mode,action],s=>{
      for(const key of ['original','copy']){
        $('#plc-'+key).textContent=s[key]===null?'—':listRepr(s[key]);
        $('#plc-'+key+'-ref').textContent=s[key+'Ref']===null?'—':'Lista '+s[key+'Ref'];
      }
      loopVerdict('plc',s.copyRef===null?'Aún no existen ambas referencias.':s.originalRef===s.copyRef?'Ambas variables se refieren al mismo objeto.':'Las variables se refieren a objetos distintos.',s.copyRef!==null&&s.originalRef!==s.copyRef);
    });
  }
  if($('#sim-python-list-search')){
    const data=$('#pls-data'),target=$('#pls-target'),mode=$('#pls-mode');
    installLoopFrames('pls',()=>listSearchModel(listSearchData[data.value],Number(target.value),mode.value),[data,target,mode],(s,m)=>{
      $('#pls-index').textContent=s.index===null?'—':s.index;$('#pls-value').textContent=s.value===null?'—':s.value;
      $('#pls-count').textContent=s.count;$('#pls-result-label').textContent=m.first?'posicion':'posiciones';
      $('#pls-result').textContent=s.result===null?'—':m.first?s.result:listRepr(s.result);
      drawListPositions($('#pls-grid'),s.data,i=>{
        const check=s.checks.find(c=>c.i===i),selected=s.selected.includes(i),active=s.active===i;
        return {label:(active?'Actual · ':'')+(selected?'Guardada':check?check.match?'Coincide':'No coincide':active?'Por comparar':'Sin examinar'),style:active?'list-active':selected?'text-selected':''};
      });
      const tbody=$('#pls-table');tbody.replaceChildren();
      s.data.forEach((v,i)=>{const c=s.checks.find(c=>c.i===i);appendLogicRow(tbody,[i,v,c?logicText(c.match):'—',s.selected.includes(i)?'Posición guardada':c?'Comparado':s.active===i?'Por comparar':s.done?'No examinado':'Pendiente'],s.active===i);});
      loopVerdict('pls',s.done?(m.first?(s.result===-1?'No se encontró el valor.':'Primera posición: '+s.result+'.'):'Posiciones: '+listRepr(s.result)+'.')+' Comparaciones: '+s.count+'.':'Observa cuándo se comprueba la igualdad y se guarda una posición.',s.done);
    });
  }
  if($('#sim-python-list-processing')){
    const data=$('#plp-data');
    installLoopFrames('plp',()=>listProcessingModel(listProcessingData[data.value]),[data],s=>{
      for(const key of ['quantity','rejected','total','average','max'])$('#plp-'+key).textContent=s[key]===null?'—':s[key];
      $('#plp-valid').textContent=s.valid===null?'—':listRepr(s.valid);
      drawListPositions($('#plp-grid'),s.data,i=>{
        const record=s.records.find(r=>r.i===i),active=s.active===i;
        return {label:(active?'Actual · ':'')+(record?(record.accepted?'Válido':'Rechazado'):active?(s.decision===null?'Por evaluar':s.decision?'Aceptado':'Rechazado'):'Pendiente'),style:active?'list-active':record?(record.accepted?'text-selected':'list-rejected'):''};
      });
      const tbody=$('#plp-table');tbody.replaceChildren();
      s.records.forEach(r=>appendLogicRow(tbody,[r.i,r.quantity,r.accepted?'Aceptar':'Rechazar',listRepr(r.valid),r.rejected,r.total],s.active===r.i));
      loopVerdict('plp',s.done?(s.valid.length?'Análisis completo: '+s.valid.length+' válidos, '+s.rejected+' rechazados. Promedio y máximo calculados.':'Análisis completo: no hay datos válidos; no se calcula promedio ni máximo.'):s.active!==null&&s.records.some(r=>r.i===s.active)?'Registro procesado. Válidos + rechazados: '+(s.valid.length+s.rejected)+'.':'La tabla registra el estado una vez completada cada iteración.',s.done);
    });
  }
  // Chapters 45–46: tuples, sets, dictionary operations and grouped counting.
  const tupleRepr=values=>'('+values.join(', ')+(values.length===1?',':'')+')';
  const pySimpleQuote=value=>"'"+value.replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/\n/g,'\\n').replace(/\r/g,'\\r').replace(/\t/g,'\\t')+"'";
  const setRepr=values=>values.length?'{'+values.map(pySimpleQuote).join(', ')+'}':'set()';
  const dictRepr=entries=>'{'+entries.map(([key,value])=>pySimpleQuote(key)+': '+value).join(', ')+'}';
  const tupleOptions={pair:[12,8],triple:[120,80,40],single:[12],duplicate:[12,8,12],empty:[]};
  function tupleOperationModel(data,operation,index){
    let after=[...data],result=null,type=null,error=null,selected=[],detail='',instruction,outputLine;
    const size=data.length,i=index<0?index+size:index,valid=i>=0&&i<size;
    switch(operation){
      case 'read':
        instruction='resultado = datos['+index+']';outputLine='print(resultado)';
        if(!valid){error='IndexError';detail='La posición solicitada no existe.';}
        else{result=String(data[i]);type='int';selected=[i];detail='Se obtiene un elemento de la tupla sin modificarla.';}
        break;
      case 'slice':
        instruction='resultado = datos[0:2]';outputLine='print(resultado)';
        result=tupleRepr(data.slice(0,2));type='tuple';selected=data.slice(0,2).map((_,i)=>i);detail='El corte obtiene una tupla, incluso cuando contiene cero o un elemento.';break;
      case 'assign':
        instruction='datos['+index+'] = 25';outputLine='print(datos)';
        error='TypeError';detail='Una tupla no permite asignar en una posición. Los datos originales permanecen intactos.';break;
      case 'unpack2':
      case 'unpack3':{
        const n=operation==='unpack2'?2:3,names=n===2?'x, y':'x, y, z';
        instruction=names+' = datos';outputLine='print('+names+')';
        if(size!==n){error='ValueError';detail='El número de elementos ('+size+') no coincide con el número de variables ('+n+').';}
        else{result=data.join(' ');type=Array(n).fill('int').join(', ');selected=data.map((_,j)=>j);detail='Cada variable recibe el elemento de su posición. La tupla no cambia.';}
        break;
      }
      case 'concat':
        instruction='datos = datos + (25,)';outputLine='print(datos)';
        after=[...data,25];result=tupleRepr(after);type='tuple';selected=[after.length-1];detail='datos se reasigna a una nueva tupla; anterior conserva la tupla original.';break;
      case 'count':
        instruction='resultado = datos.count(12)';outputLine='print(resultado)';
        selected=data.map((v,j)=>v===12?j:-1).filter(j=>j>=0);result=String(selected.length);type='int';detail='Se cuentan las apariciones de 12. No se modifica ninguna posición.';break;
    }
    return {before:[...data],after,selected,result:error||result,type,error,detail,lines:['datos = '+tupleRepr(data),'anterior = datos',instruction,outputLine]};
  }
  const setCodes=['E01','E02','E03','E04','E05'];
  function setOperationModel(a,b,operation){
    a=[...new Set(a)].sort();b=[...new Set(b)].sort();
    const onlyA=a.filter(x=>!b.includes(x)),common=a.filter(x=>b.includes(x)),onlyB=b.filter(x=>!a.includes(x));
    const expression={union:'A | B',intersect:'A & B',difference:'A - B',reverse:'B - A',symmetric:'A ^ B',subset:'A <= B',proper:'A < B',superset:'A >= B',equal:'A == B',disjoint:'A.isdisjoint(B)'}[operation];
    let result,detail;
    switch(operation){
      case 'union':result=[...onlyA,...common,...onlyB];detail='Miembros que pertenecen al menos a uno de los dos conjuntos.';break;
      case 'intersect':result=common;detail='Miembros que pertenecen a ambos conjuntos.';break;
      case 'difference':result=onlyA;detail='Miembros de A que no pertenecen a B.';break;
      case 'reverse':result=onlyB;detail='Miembros de B que no pertenecen a A.';break;
      case 'symmetric':result=[...onlyA,...onlyB];detail='Miembros que pertenecen exactamente a uno de los conjuntos.';break;
      case 'subset':result=onlyA.length===0;detail=result?'Todos los miembros de A están en B. Incluye el caso A = B.':'Existen miembros de A ausentes de B: '+onlyA.join(', ')+'.';break;
      case 'proper':result=onlyA.length===0&&onlyB.length>0;detail=result?'A está contenido en B y B tiene al menos un miembro adicional.':'A no está contenido en B o ambos conjuntos son iguales.';break;
      case 'superset':result=onlyB.length===0;detail=result?'Todos los miembros de B están en A.':'Existen miembros de B ausentes de A: '+onlyB.join(', ')+'.';break;
      case 'equal':result=onlyA.length===0&&onlyB.length===0;detail=result?'Los dos conjuntos contienen exactamente los mismos miembros.':'Hay miembros exclusivos de al menos uno de los grupos.';break;
      case 'disjoint':result=common.length===0;detail=result?'No comparten ningún miembro.':'Comparten '+common.length+' miembro(s): '+common.join(', ')+'.';break;
    }
    if(Array.isArray(result))result=[...result].sort();
    return {a,b,onlyA,common,onlyB,expression,result,detail};
  }
  function dictOperationExpression(operation,key,value){
    const k=pySimpleQuote(key);
    return ({read:'stock['+k+']',in:k+' in stock',get:'stock.get('+k+')',getDefault:'stock.get('+k+', 0)',assign:'stock['+k+'] = '+value,increment:'stock['+k+'] += '+value,
      setdefault:'stock.setdefault('+k+', '+value+')',pop:'stock.pop('+k+')',popDefault:'stock.pop('+k+', 0)',delete:'del stock['+k+']',last:'stock.popitem()',clear:'stock.clear()'})[operation];
  }
  const initialDict=()=>[['E01',6],['E02',0],['E03',3]];
  function dictOperationModel(previous,operation,key,value){
    const entries=previous.map(([k,v])=>[k,v]),i=entries.findIndex(([k])=>k===key),exists=i!==-1;
    let result='—',error=null,detail='',selected=null;
    if(['read','increment','pop','delete'].includes(operation)&&!exists){error='KeyError';detail='La clave no existe. No se modificó el diccionario.';}
    else if(operation==='last'&&!entries.length){error='KeyError';detail='No hay asociaciones que retirar.';}
    else switch(operation){
      case 'read':result=String(entries[i][1]);detail='Se consultó el valor de la clave existente.';selected=key;break;
      case 'in':result=logicText(exists);detail=exists?'La clave está registrada, independientemente de su valor.':'La clave está ausente.';selected=exists?key:null;break;
      case 'get':case 'getDefault': result=exists?String(entries[i][1]):operation==='get'?'None':'0';detail=exists?'get devolvió el valor asociado.':'get devolvió el predeterminado sin crear la clave.';selected=exists?key:null;break;
      case 'assign':if(exists)entries[i][1]=value;else entries.push([key,value]);selected=key;detail=exists?'Se reemplazó el valor de una clave existente.':'Se agregó una asociación nueva al final.';break;
      case 'increment':entries[i][1]+=value;selected=key;detail='Se sumó el valor indicado a la cantidad anterior.';break;
      case 'setdefault':if(!exists)entries.push([key,value]);selected=key;result=String(exists?entries[i][1]:value);detail=exists?'Se devolvió el valor existente sin modificarlo.':'Se creó la asociación y se devolvió su valor inicial.';break;
      case 'pop':case 'popDefault':if(exists){result=String(entries.splice(i,1)[0][1]);detail='Se eliminó la asociación y se devolvió su valor.';}else{result='0';detail='Se devolvió el predeterminado sin modificar el diccionario.';}break;
      case 'delete':entries.splice(i,1);detail='Se eliminó la asociación de esa clave.';break;
      case 'last':{const [k,v]=entries.pop();result='('+pySimpleQuote(k)+', '+v+')';detail='Se retiró la última asociación en orden de inserción.';break;}
      case 'clear':entries.length=0;result='None';detail='Se eliminaron todas las asociaciones.';break;
    }
    return {entries,result:error||result,error,detail,selected,exists,expression:dictOperationExpression(operation,key,value)};
  }
  const frequencyOptions={mixed:[' e01 ','E02','E01',' ','e02','E03'],same:['E01',' e01 ','e01'],distinct:['E03','E01','E02'],invalid:['',' ','  '],zero:['0',' 0 ',''],empty:[]};
  function dictFrequencyModel(data,mode){
    const explicit=mode==='explicit';
    const lines=['entradas = ['+data.map(pySimpleQuote).join(', ')+']','frecuencias = {}','rechazados = 0','for entrada in entradas:',
      '    codigo = entrada.strip().upper()','    if codigo == "":','        rechazados = rechazados + 1','    else:'];
    if(explicit)lines.push('        if codigo not in frecuencias:','            frecuencias[codigo] = 0','        frecuencias[codigo] = frecuencias[codigo] + 1');
    else lines.push('        frecuencias[codigo] = frecuencias.get(codigo, 0) + 1');
    const printStart=lines.length+1;
    lines.push('print("Frecuencias:", frecuencias)','print("Rechazados:", rechazados)','print("Válidos:", sum(frecuencias.values()))','print("Códigos distintos:", len(frecuencias))');
    const bodyLines=Array.from({length:printStart-5},(_,i)=>i+5);
    const m=loopFrames({raw:null,key:null,exists:null,entries:null,rejected:null,records:[],active:null});
    m.add(1,'Cargar entradas','Se conserva la lista original en orden de llegada.');
    m.add(2,'Inicializar frecuencias','Todavía no hay códigos registrados.',{entries:[]});
    m.add(3,'Inicializar rechazos','El contador comienza en cero.',{rejected:0});
    data.forEach((raw,i)=>{
      m.add(4,'Asignar entrada '+(i+1),'El for obtiene el siguiente texto sin transformarlo.',{raw,exists:null,active:i},null,[],true);
      const key=raw.trim().toUpperCase(),empty=key==='';
      m.add(5,'Normalizar código','Se eliminan espacios exteriores y se aplican mayúsculas.',{key});
      m.add(6,'Comprobar código vacío','La condición de rechazo es '+logicText(empty)+'.',{},null,empty?bodyLines.filter(n=>n>=8):[7]);
      if(empty){
        const rejected=m.s.rejected+1;
        m.add(7,'Contar rechazo','No se crea una clave vacía.',{rejected,records:[...m.s.records,{i,raw,key,accepted:false,entries:m.s.entries,rejected}]});
      }else{
        m.add(8,'Seleccionar else','El código vuelve a representar una solicitud válida.');
        let entries=m.s.entries.map(([k,v])=>[k,v]);const index=entries.findIndex(([k])=>k===key),exists=index!==-1,previous=exists?entries[index][1]:0;
        if(explicit){
          m.add(9,'Comprobar pertenencia',exists?'La clave existe; se conserva su contador.':'La clave no existe; se inicializa su contador.',{exists},null,exists?[10]:[]);
          if(!exists){entries.push([key,0]);m.add(10,'Crear contador inicial','Se crea '+pySimpleQuote(key)+' con valor 0.',{entries:entries.map(([k,v])=>[k,v])});}
        }
        if(exists)entries[index][1]=previous+1;
        else if(explicit)entries[entries.length-1][1]=1;
        else entries.push([key,1]);
        m.add(explicit?11:9,'Incrementar frecuencia','El contador anterior es '+previous+'; se asigna '+(previous+1)+'.'+(!exists&&!explicit?' La asignación crea la clave.':''),
          {entries,exists,records:[...m.s.records,{i,raw,key,accepted:true,entries,rejected:m.s.rejected}]});
      }
    });
    m.add(4,'Recorrido agotado','No quedan entradas por procesar.',{active:null,exists:null},null,data.length?[]:bodyLines);
    m.add(printStart,'Mostrar frecuencias','Se muestra el diccionario agrupado.',{},'Frecuencias: '+dictRepr(m.s.entries));
    m.add(printStart+1,'Mostrar rechazos','Se muestra la cantidad de entradas vacías.',{},'Rechazados: '+m.s.rejected);
    const valid=m.s.entries.reduce((sum,[,v])=>sum+v,0);
    m.add(printStart+2,'Mostrar cantidad válida','Se suman los valores de todas las asociaciones.',{},'Válidos: '+valid);
    m.add(printStart+3,'Mostrar códigos distintos','Se cuentan las claves del diccionario.',{done:true},'Códigos distintos: '+m.s.entries.length);
    return {lines,frames:m.frames,data};
  }
  function drawDictRelations(container,entries,active=null,unassigned=false){
    container.replaceChildren();
    if(unassigned||!entries.length){const p=document.createElement('p');p.textContent=unassigned?'Diccionario aún no creado.':'Diccionario vacío: no hay claves.';container.append(p);return;}
    entries.forEach(([key,value])=>{
      const row=document.createElement('div'),k=document.createElement('strong'),arrow=document.createElement('span'),v=document.createElement('strong');
      k.textContent=pySimpleQuote(key);arrow.textContent='→';arrow.setAttribute('aria-hidden','true');v.textContent=value;
      row.className=key===active?'dict-current':'';row.setAttribute('aria-label','Clave '+key+', valor '+value+(key===active?', clave seleccionada':''));
      row.append(k,arrow,v);container.append(row);
    });
  }
  if($('#sim-python-tuple-operations')){
    const data=$('#pto-data'),operation=$('#pto-operation'),index=$('#pto-index');let model,applied=false;
    function draw(){
      const m=model=tupleOperationModel(tupleOptions[data.value],operation.value,Number(index.value));
      index.disabled=!['read','assign'].includes(operation.value);
      renderNestedCode($('#pto-code'),m.lines,applied?(m.error?[1,2,3]:[1,2,3,4]):[],applied&&m.error?[4]:[],applied?(m.error?3:4):null);
      $('#pto-before').textContent=tupleRepr(m.before);$('#pto-after').textContent=tupleRepr(applied?m.after:m.before);
      drawListPositions($('#pto-grid'),applied?m.after:m.before,i=>({label:applied&&m.selected.includes(i)?'Posición elegida':'Elemento',style:applied&&m.selected.includes(i)?'text-selected':''}));
      $('#pto-output').textContent=applied?m.result:'Todavía no hay salida.';
      $('#pto-type').textContent='Tipo: '+(applied&&!m.error?m.type:'—');
      loopVerdict('pto',applied?(m.error?m.error+': ':'')+m.detail:'Operación pendiente.',applied&&!m.error,applied&&!!m.error);
    }
    [data,operation,index].forEach(el=>el.addEventListener('change',()=>{applied=false;draw();}));
    $('#pto-apply').addEventListener('click',()=>{applied=true;draw();});
    $('#pto-reset').addEventListener('click',()=>{data.value='pair';operation.value='read';index.value='0';applied=false;draw();});draw();
  }
  if($('#sim-python-set-operations')){
    const operation=$('#pso-operation'),a=setCodes.map((_,i)=>$('#pso-a'+(i+1))),b=setCodes.map((_,i)=>$('#pso-b'+(i+1)));
    function draw(){
      const m=setOperationModel(setCodes.filter((_,i)=>a[i].checked),setCodes.filter((_,i)=>b[i].checked),operation.value),isSet=Array.isArray(m.result);
      $('#pso-a').textContent=setRepr(m.a);$('#pso-b').textContent=setRepr(m.b);$('#pso-expression').textContent=m.expression;
      $('#pso-result').textContent=isSet?setRepr(m.result):logicText(m.result);
      for(const [id,values] of [['only-a',m.onlyA],['common',m.common],['only-b',m.onlyB]]){
        const container=$('#pso-'+id+'-members');container.replaceChildren();
        if(!values.length){const p=document.createElement('span');p.className='set-empty';p.textContent='Sin miembros';container.append(p);}
        values.forEach(code=>{const chip=document.createElement('span'),included=isSet&&m.result.includes(code);chip.className='set-chip'+(included?' set-included':'');
          chip.textContent=code+(included?' ✓':'');chip.setAttribute('aria-label',code+(included?', en resultado':''));container.append(chip);});
      }
      const tbody=$('#pso-table');tbody.replaceChildren();
      setCodes.forEach(code=>appendLogicRow(tbody,[code,logicText(m.a.includes(code)),logicText(m.b.includes(code)),isSet?logicText(m.result.includes(code)):'—'],isSet&&m.result.includes(code)));
      loopVerdict('pso',(isSet?'Resultado de '+m.result.length+' miembro(s). ':logicText(m.result)+'. ')+m.detail,isSet||m.result===true,!isSet&&m.result===false);
    }
    [...a,...b,operation].forEach(el=>el.addEventListener('change',draw));
    $('#pso-reset').addEventListener('click',()=>{a.forEach((el,i)=>el.checked=i<4);b.forEach((el,i)=>el.checked=i>=2);operation.value='union';draw();});draw();
  }
  if($('#sim-python-dict-operations')){
    const operation=$('#pdo-operation'),key=$('#pdo-key'),value=$('#pdo-value');let entries=initialDict(),last=null,history=[];
    function preview(){
      key.disabled=['last','clear'].includes(operation.value);value.disabled=!['assign','increment','setdefault'].includes(operation.value);
      $('#pdo-expression').textContent=dictOperationExpression(operation.value,key.value,Number(value.value));
      $('#pdo-presence').textContent=key.disabled?'—':logicText(entries.some(([k])=>k===key.value));
    }
    function draw(){
      drawDictRelations($('#pdo-grid'),entries,last?.selected??null);
      $('#pdo-length').textContent=entries.length;$('#pdo-stock').textContent=dictRepr(entries);
      $('#pdo-output').textContent=last?last.result:'—';
      const tbody=$('#pdo-history');tbody.replaceChildren();
      history.forEach((h,i)=>appendLogicRow(tbody,[h.expression,dictRepr(h.before),h.result,dictRepr(h.entries)],i===history.length-1,!!h.error));
      loopVerdict('pdo',last?(last.error?last.error+': ':'')+last.detail:'Todavía no se ha aplicado una operación.',!!last&&!last.error,!!last&&!!last.error);preview();
    }
    [operation,key,value].forEach(el=>el.addEventListener('change',preview));
    $('#pdo-apply').addEventListener('click',()=>{const before=entries;last=dictOperationModel(entries,operation.value,key.value,Number(value.value));entries=last.entries;history=[...history,{...last,before}].slice(-10);draw();});
    $('#pdo-reset').addEventListener('click',()=>{entries=initialDict();last=null;history=[];operation.value='read';key.value='E02';value.value='2';draw();});draw();
  }
  if($('#sim-python-dict-frequency')){
    const data=$('#pdf-data'),mode=$('#pdf-mode');
    installLoopFrames('pdf',()=>dictFrequencyModel(frequencyOptions[data.value],mode.value),[data,mode],s=>{
      $('#pdf-raw').textContent=s.raw===null?'—':JSON.stringify(s.raw);$('#pdf-key').textContent=s.key===null?'—':JSON.stringify(s.key);
      $('#pdf-exists').textContent=s.exists===null?'—':logicText(s.exists);$('#pdf-rejected').textContent=s.rejected===null?'—':s.rejected;
      drawDictRelations($('#pdf-grid'),s.entries||[],s.active===null?null:s.key,s.entries===null);
      const tbody=$('#pdf-table');tbody.replaceChildren();s.records.forEach(r=>appendLogicRow(tbody,[JSON.stringify(r.raw),JSON.stringify(r.key),r.accepted?'Contar':'Rechazar',dictRepr(r.entries),r.rejected],s.active===r.i));
      const valid=s.entries?.reduce((sum,[,v])=>sum+v,0)??null;
      loopVerdict('pdf',s.done?'Análisis completo: '+valid+' válidos, '+s.rejected+' rechazados y '+s.entries.length+' códigos distintos.':s.active!==null&&s.records.some(r=>r.i===s.active)?'Registro procesado. Válidos + rechazados: '+(valid+s.rejected)+'.':'Observa cuándo se crea o se incrementa una asociación.',s.done);
    });
  }
  // Chapters 47–48: navigating nested collections and following function calls.
  function nestedRepr(value){
    if(value===null)return 'None';
    if(typeof value==='string')return pySimpleQuote(value);
    if(typeof value==='boolean')return logicText(value);
    if(Array.isArray(value))return '['+value.map(nestedRepr).join(', ')+']';
    if(typeof value==='object')return '{'+Object.entries(value).map(([k,v])=>pySimpleQuote(k)+': '+nestedRepr(v)).join(', ')+'}';
    return String(value);
  }
  function nestedType(value){
    return value===null?'NoneType':typeof value==='string'?'str':typeof value==='boolean'?'bool':typeof value==='number'?'int':Array.isArray(value)?'list':'dict';
  }
  function nestedAccessData(mode){
    const records=[{codigo:'E01',nombre:'Proyector',stock:6,historial:[2,1]},{codigo:'E02',nombre:'Cámara',stock:0,historial:[3]},{codigo:'E03',nombre:'Micrófono',stock:3,historial:[]}];
    return mode==='list'?records:Object.fromEntries(records.map(({codigo,...rest})=>[codigo,rest]));
  }
  function nestedAccessModel(mode,outer,field,inner){
    const source=nestedAccessData(mode),name=mode==='list'?'equipos':'catalogo',accesses=[outer,field];
    if(inner!==null)accesses.push(inner);
    const expr=name+accesses.map(key=>'['+nestedRepr(key)+']').join('');
    let actual=source,error=null,result=null,type=null,selected=null,path=name,rows=[];
    for(let j=0;j<accesses.length;j++){
      const key=accesses[j];path+='['+nestedRepr(key)+']';
      if(error){rows.push({level:j+1,path,type:'—',value:'No evaluado',error:null,skipped:true});continue;}
      if(Array.isArray(actual)||typeof actual==='string'){
        const seq=typeof actual==='string'?Array.from(actual):actual;
        if(!Number.isInteger(key))error='TypeError';
        else{
          const i=key<0?key+seq.length:key;
          if(i<0||i>=seq.length)error='IndexError';
          else{actual=seq[i];if(j===0)selected=i;}
        }
      }else if(actual!==null&&typeof actual==='object'){
        if(!Object.prototype.hasOwnProperty.call(actual,String(key)))error='KeyError';
        else{actual=actual[String(key)];if(j===0)selected=key;}
      }else error='TypeError';
      rows.push({level:j+1,path,type:error?'—':nestedType(actual),value:error||nestedRepr(actual),error,skipped:false});
    }
    if(!error){result=nestedRepr(actual);type=nestedType(actual);}
    return {source,expr,rows,selected,error,result,type};
  }
  function drawNestedCards(container,source,selected=null){
    container.replaceChildren();
    const entries=Array.isArray(source)?source.map((v,i)=>[i,v]):Object.entries(source);
    if(!entries.length){const p=document.createElement('p');p.textContent='Colección vacía';container.append(p);return;}
    entries.forEach(([key,record])=>{
      const card=document.createElement('div'),heading=document.createElement('strong'),fields=document.createElement('dl');
      card.className='nested-card'+(key===selected?' nested-card-current':'');heading.className='nested-card-title';
      heading.textContent=(Array.isArray(source)?'Índice '+key:'Clave '+nestedRepr(key))+(key===selected?' · seleccionado':'');
      for(const [field,value] of Object.entries(record)){
        const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=field;dd.textContent=nestedRepr(value);
        fields.append(dt,dd);
      }
      card.append(heading,fields);container.append(card);
    });
  }
  const initialNestedInventory=()=>[
    {codigo:'E01',nombre:'Proyector',stock:6,estado:true},
    {codigo:'E02',nombre:'Cámara',stock:0,estado:false},
    {codigo:'E03',nombre:'Micrófono',stock:3,estado:true}
  ];
  function nestedInventoryModel(operation,rawCode,rawQuantity){
    const lines=['# equipos: catálogo inicial mostrado','operacion = '+nestedRepr(operation),
      'codigo = input("Código: ").strip().upper()','posicion = -1','for indice in range(len(equipos)):',
      '    if equipos[indice]["codigo"] == codigo:','        posicion = indice','        break',
      'if posicion == -1:','    print("Equipo no registrado")','else:','    equipo = equipos[posicion]',
      '    try:','        cantidad = int(input("Cantidad: "))','    except ValueError:','        print("Ingresa un número entero")',
      '    else:','        if cantidad <= 0:','            print("La cantidad debe ser positiva")',
      '        elif operacion == "1" and not equipo["estado"]:','            print("Equipo agotado")',
      '        elif operacion == "1" and cantidad > equipo["stock"]:','            print("Stock insuficiente")',
      '        else:','            if operacion == "1":','                equipo["stock"] = equipo["stock"] - cantidad',
      '            else:','                equipo["stock"] = equipo["stock"] + cantidad',
      '            equipo["estado"] = equipo["stock"] > 0','            print("Operación aceptada")',
      '            print("Stock:", equipo["stock"])','            print("Estado:", equipo["estado"])'];
    const m=loopFrames({records:initialNestedInventory(),key:null,position:null,quantity:null,active:null,accepted:null,reason:null});
    m.add(2,'Seleccionar operación','Se eligió '+(operation==='1'?'retirar':'reponer')+'. El catálogo inicial se conserva.');
    const key=rawCode.trim().toUpperCase();
    m.add(3,'Leer y normalizar código','La entrada '+JSON.stringify(rawCode)+' se normaliza antes de buscar.',{key});
    m.add(4,'Inicializar posición','−1 significa que no se ha encontrado la clave buscada.',{position:-1});
    let position=-1;
    for(let i=0;i<m.s.records.length;i++){
      const match=m.s.records[i].codigo===key;
      m.add(5,'Examinar registro '+i,'El for asigna el índice de la siguiente posición.',{active:i},null,[],true);
      m.add(6,'Comparar el campo codigo',JSON.stringify(m.s.records[i].codigo)+' == '+JSON.stringify(key)+' es '+logicText(match)+'.',{},null,match?[]:[7,8]);
      if(match){position=i;m.add(7,'Guardar posición','El código coincide con el buscado.',{position});m.add(8,'Detener búsqueda','Se encontró el registro único y se ejecuta break.');break;}
    }
    if(position===-1)m.add(5,'Agotar recorrido','Ningún registro tiene el código buscado.',{active:null});
    function reject(line,reason,message,detail){m.add(line,'Rechazar operación',detail,{done:true,accepted:false,reason},message);return {lines,frames:m.frames};}
    m.add(9,'Comprobar resultado de la búsqueda','La condición posicion == -1 es '+logicText(position===-1)+'.',{},null,position===-1?Array.from({length:22},(_,i)=>i+11):[10]);
    if(position===-1)return reject(10,'Código ausente','Equipo no registrado','No se consulta ninguna cantidad ni se modifica el catálogo.');
    m.add(11,'Entrar en else','Hay una posición válida.');
    m.add(12,'Referir al registro','equipo se refiere al diccionario que ya pertenece a la lista.',{active:position});
    const number=teachingInteger(rawQuantity);
    m.add(13,'Iniciar try','Se intenta convertir la cantidad ingresada.');
    m.add(14,'Convertir cantidad',number===null?'La entrada '+JSON.stringify(rawQuantity)+' produce ValueError.':'La entrada se convierte a un entero.',{quantity:number},null,number===null?Array.from({length:16},(_,i)=>i+17):[15,16]);
    if(number===null){m.add(15,'Manejar ValueError','Se omite el else de try.');return reject(16,'Conversión inválida','Ingresa un número entero','El diccionario seleccionado no cambia.');}
    m.add(17,'Entrar en else de try','La conversión se realizó correctamente.');
    m.add(18,'Comprobar positividad','cantidad <= 0 es '+logicText(number<=0)+'.',{},null,number<=0?Array.from({length:13},(_,i)=>i+20):[19]);
    if(number<=0)return reject(19,'Cantidad no positiva','La cantidad debe ser positiva','No se ejecutan las comprobaciones posteriores ni la modificación.');
    const current=m.s.records[position],withdraw=operation==='1',depleted=withdraw&&!current.estado;
    m.add(20,'Comprobar retiro de un equipo agotado',withdraw?'El estado del equipo es '+logicText(current.estado)+'.':'Es reposición; no se exige estado True.',{},null,depleted?Array.from({length:11},(_,i)=>i+22):[21]);
    if(depleted)return reject(21,'Equipo agotado','Equipo agotado','No hay unidades disponibles. El catálogo queda intacto.');
    const insufficient=withdraw&&number>current.stock;
    m.add(22,'Comprobar cantidad disponible',withdraw?'cantidad > stock es '+logicText(insufficient)+'.':'La restricción de stock disponible solo se aplica al retiro.',{},null,insufficient?Array.from({length:9},(_,i)=>i+24):[23]);
    if(insufficient)return reject(23,'Stock insuficiente','Stock insuficiente','No se puede retirar más unidades de las disponibles.');
    m.add(24,'Aceptar condiciones','Se han superado las validaciones.');
    m.add(25,'Elegir cálculo',withdraw?'Se descontarán unidades.':'Se sumarán unidades.',{},null,withdraw?[27,28]:[26]);
    let records=m.s.records.map(r=>({...r}));records[position].stock+=withdraw?-number:number;
    if(!withdraw)m.add(27,'Seleccionar reposición','Se ejecutará el bloque else.');
    m.add(withdraw?26:28,'Modificar stock','Se modifica el diccionario seleccionado; el estado aún conserva su valor anterior.',{records});
    records=records.map(r=>({...r}));records[position].estado=records[position].stock>0;
    m.add(29,'Sincronizar estado','El estado se calcula a partir de la cantidad nueva, de modo que ambos campos quedan coherentes.',{records});
    m.add(30,'Confirmar operación','Las modificaciones ya fueron realizadas.',{accepted:true,reason:'Aceptada'},'Operación aceptada');
    m.add(31,'Mostrar cantidad','Se consulta el campo stock del registro modificado.',{},'Stock: '+records[position].stock);
    m.add(32,'Mostrar estado','Se termina la operación con la regla de coherencia satisfecha.',{done:true},'Estado: '+logicText(records[position].estado));
    return {lines,frames:m.frames};
  }
  function functionFlowModel(count){
    const lines=['def mostrar_separador():','    print("----------------")','def mostrar_encabezado():','    mostrar_separador()','    print("Registro de equipos")','    mostrar_separador()','print("Inicio")','for llamada in range('+count+'):','    mostrar_encabezado()','print("Fin")'];
    const main={name:'Programa principal',caller:null},m=loopFrames({defined:[],stack:[main],headCount:0,lineCount:0,iteration:null});
    m.add(1,'Definir mostrar_separador','Se asocia su nombre con la función. La línea 2 todavía no se ejecuta.',{defined:['mostrar_separador']});
    m.add(3,'Definir mostrar_encabezado','La definición no ejecuta las llamadas ni el print de su cuerpo.',{defined:['mostrar_separador','mostrar_encabezado']});
    m.add(7,'Mostrar inicio','El programa principal comienza su flujo de ejecución.',{},'Inicio');
    for(let i=0;i<count;i++){
      m.add(8,'Iniciar iteración '+(i+1),'El for controla cuántas veces llamará al encabezado.',{iteration:i},null,[],true);
      m.add(9,'Llamar mostrar_encabezado','El programa principal espera la finalización de esta llamada.',{stack:[main,{name:'mostrar_encabezado',caller:9}],headCount:m.s.headCount+1});
      const headStack=m.s.stack;
      function separate(line){
        m.add(line,'Llamar mostrar_separador','mostrar_encabezado queda suspendida en la llamada.',{stack:[...headStack,{name:'mostrar_separador',caller:line}],lineCount:m.s.lineCount+1});
        m.add(2,'Ejecutar cuerpo del separador','Esta instrucción se alcanza al llamar la función, no durante def.',{},'----------------');
        m.add(line,'Regresar a mostrar_encabezado','El separador terminó; se continúa en el bloque que lo llamó.',{stack:headStack});
      }
      separate(4);
      m.add(5,'Mostrar nombre del registro','Se ejecuta la siguiente instrucción del encabezado.',{},'Registro de equipos');
      separate(6);
      m.add(9,'Regresar al programa principal','El encabezado finalizó. El ciclo podrá pasar a otra iteración.',{stack:[main]});
    }
    m.add(8,'Recorrido agotado',count?'No quedan llamadas por realizar.':'range(0) está vacío: ninguna función se llamó.',{},null,count?[]:[9]);
    m.add(10,'Mostrar fin','El programa principal ejecuta su última instrucción.',{done:true,stack:[]},'Fin');
    return {lines,frames:m.frames};
  }
  function functionValidationModel(inputs){
    const lines=['def informar_duracion():','    try:','        minutos = int(input("Minutos (0 a 60): "))','    except ValueError:','        print("Ingresa un número entero")',
      '    else:','        if 0 <= minutos <= 60:','            print("Duración válida:", minutos)','        else:','            print("Duración fuera de rango")',
      'print("Inicio de los registros")','for registro in range(1, 4):','    print("Registro:", registro)','    informar_duracion()','print("Fin de los registros")'];
    const main={name:'Programa principal',caller:null},m=loopFrames({stack:[main],defined:false,record:null,raw:null,minutes:null,conversion:null,rows:[]});
    m.add(1,'Definir informar_duracion','Solo se establece la función; todavía no se solicita una entrada.',{defined:true});
    m.add(11,'Mostrar inicio','Se ejecuta el bloque principal.',{},'Inicio de los registros');
    inputs.forEach((raw,i)=>{
      const record=i+1;
      m.add(12,'Iniciar iteración '+record,'El for asigna registro.',{record},null,[],true);
      m.add(13,'Mostrar registro','Se ejecuta antes de realizar la llamada.',{},'Registro: '+record);
      m.add(14,'Llamar informar_duracion','Cada llamada comienza con sus propios datos de ejecución; minutos todavía no está asignada.',{stack:[main,{name:'informar_duracion',caller:14}],raw:null,minutes:null,conversion:null});
      m.add(2,'Iniciar try','El cuerpo intenta realizar la lectura y conversión.');
      const minutes=teachingInteger(raw);
      m.add(3,'Leer y convertir','Se seleccionó '+JSON.stringify(raw)+'. '+(minutes===null?'La conversión produce ValueError.':'La conversión se realizó correctamente.'),{raw,minutes,conversion:minutes===null?'ValueError':'Correcta'},null,minutes===null?[6,7,8,9,10]:[4,5]);
      let result;
      if(minutes===null){
        m.add(4,'Manejar ValueError','La variable minutos no recibió un valor en esta llamada.');
        result='Ingresa un número entero';m.add(5,'Informar error de conversión','Se muestra el mensaje del except.',{},result);
      }else{
        m.add(6,'Entrar en else de try','La conversión fue válida; ahora se comprueba el intervalo.');
        const valid=minutes>=0&&minutes<=60;
        m.add(7,'Verificar intervalo','0 <= minutos <= 60 es '+logicText(valid)+'.',{},null,valid?[9,10]:[8]);
        if(valid){result='Duración válida: '+minutes;m.add(8,'Mostrar duración válida','Los dos límites se incluyen.',{},result);}
        else{m.add(9,'Seleccionar else','La duración no cumple los límites.');result='Duración fuera de rango';m.add(10,'Informar rechazo','La conversión fue correcta, pero el dato no cumple la regla.',{},result);}
      }
      m.add(14,'Regresar al ciclo principal','Finaliza el cuerpo. La información de esta llamada se conserva solo en la tabla didáctica.',{stack:[main],raw:null,minutes:null,conversion:null,rows:[...m.s.rows,{record,raw,minutes,result}]});
    });
    m.add(12,'Recorrido agotado','Las tres llamadas terminaron; no se solicita otra entrada.');
    m.add(15,'Mostrar fin','El programa principal alcanza su última instrucción.',{done:true,stack:[]},'Fin de los registros');
    return {lines,frames:m.frames};
  }
  function drawFunctionStack(container,stack){
    container.replaceChildren();
    if(!stack.length){const p=document.createElement('p');p.textContent='Programa finalizado. No hay bloques activos.';container.append(p);return;}
    stack.forEach((frame,i)=>{
      const box=document.createElement('div'),name=document.createElement('strong'),detail=document.createElement('span'),active=i===stack.length-1;
      box.className='function-frame'+(active?' function-active':'');name.textContent=frame.name;
      detail.textContent=(active?'En ejecución':'En espera')+(frame.caller!==null?' · llamada desde línea '+frame.caller:'');
      if(i<stack.length-1)detail.textContent+=' · continúa tras línea '+stack[i+1].caller;
      box.append(name,detail);container.append(box);
    });
  }
  if($('#sim-python-nested-access')){
    const mode=$('#pna-model'),index=$('#pna-index'),key=$('#pna-key'),field=$('#pna-field'),inner=$('#pna-inner');let applied=false;
    function draw(){
      index.disabled=mode.value!=='list';key.disabled=mode.value!=='dict';
      const m=nestedAccessModel(mode.value,mode.value==='list'?Number(index.value):key.value,field.value,inner.value==='none'?null:Number(inner.value));
      $('#pna-expression').textContent=m.expr;
      drawNestedCards($('#pna-source'),m.source,applied?m.selected:null);
      const tbody=$('#pna-table');tbody.replaceChildren();
      m.rows.forEach(r=>appendLogicRow(tbody,[r.level,r.path,applied?r.type:'—',applied?r.value:'Pendiente'],applied&&!r.skipped,applied&&!!r.error));
      $('#pna-result').textContent=applied?(m.error||m.result):'—';$('#pna-type').textContent=applied&&!m.error?m.type:'—';
      const fail=m.rows.find(r=>r.error);
      loopVerdict('pna',!applied?'Expresión pendiente.':m.error?m.error+' en el nivel '+fail.level+': '+(m.error==='IndexError'?'la posición no existe.':m.error==='KeyError'?'la clave no existe.':'el valor anterior no admite este acceso.')+' Los accesos posteriores no se ejecutan.':'Todos los accesos son válidos. Se obtuvo un dato de tipo '+m.type+'.',applied&&!m.error,applied&&!!m.error);
    }
    [mode,index,key,field,inner].forEach(el=>el.addEventListener('change',()=>{applied=false;draw();}));
    $('#pna-run').addEventListener('click',()=>{applied=true;draw();});
    $('#pna-reset').addEventListener('click',()=>{mode.value='list';index.value='0';key.value='E01';field.value='stock';inner.value='none';applied=false;draw();});draw();
  }
  if($('#sim-python-nested-inventory')){
    const op=$('#pni-operation'),code=$('#pni-code-input'),quantity=$('#pni-quantity-input');
    installLoopFrames('pni',()=>nestedInventoryModel(op.value,code.value,quantity.value),[op,code,quantity],s=>{
      drawNestedCards($('#pni-grid'),s.records,s.active);
      $('#pni-key').textContent=s.key===null?'—':nestedRepr(s.key);$('#pni-position').textContent=s.position===null?'—':s.position;$('#pni-quantity').textContent=s.quantity===null?'—':s.quantity;
      const coherent=s.records.every(r=>r.estado===(r.stock>0));
      $('#pni-invariant').textContent=coherent?'Coherente':'Actualización pendiente';
      loopVerdict('pni',s.done?(s.accepted?'Operación aceptada. Stock y estado actualizados.':'Operación rechazada: '+s.reason+'. Sin cambios en el catálogo.'):coherent?'El catálogo mantiene la regla stock / estado.':'Stock cambió; aún falta sincronizar el campo estado.',s.done&&s.accepted,s.done&&!s.accepted||!coherent);
    });
  }
  if($('#sim-python-function-flow')){
    const count=$('#pff-count-input');
    installLoopFrames('pff',()=>functionFlowModel(Number(count.value)),[count],s=>{
      const defined=$('#pff-defined');defined.replaceChildren();
      ['mostrar_separador','mostrar_encabezado'].forEach(name=>{
        const div=document.createElement('div'),strong=document.createElement('strong'),span=document.createElement('span');
        strong.textContent=name;span.textContent=s.defined.includes(name)?'Definida':'Sin definir';div.className=s.defined.includes(name)?'defined-ready':'';div.append(strong,span);defined.append(div);
      });
      drawFunctionStack($('#pff-stack'),s.stack);$('#pff-head-count').textContent=s.headCount;$('#pff-line-count').textContent=s.lineCount;
      loopVerdict('pff',s.done?'Programa completo. Encabezado: '+s.headCount+' llamada(s). Separador: '+s.lineCount+' llamada(s).':s.stack.length>1?'Bloque activo: '+s.stack.at(-1).name+'.':'Bloque activo: programa principal.',s.done);
    });
  }
  if($('#sim-python-function-validation')){
    const controls=[1,2,3].map(i=>$('#pfv-input'+i));
    installLoopFrames('pfv',()=>functionValidationModel(controls.map(el=>el.value)),controls,s=>{
      drawFunctionStack($('#pfv-stack'),s.stack);
      $('#pfv-record').textContent=s.record===null?'—':s.record;$('#pfv-raw').textContent=s.raw===null?'—':JSON.stringify(s.raw);$('#pfv-minutes').textContent=s.minutes===null?'—':s.minutes;$('#pfv-conversion').textContent=s.conversion===null?'—':s.conversion;
      const tbody=$('#pfv-table');tbody.replaceChildren();s.rows.forEach((r,i)=>appendLogicRow(tbody,[r.record,JSON.stringify(r.raw),r.minutes===null?'—':r.minutes,r.result],i===s.rows.length-1&&s.stack.length===1));
      loopVerdict('pfv',s.done?'Programa completo: '+s.rows.length+' llamadas finalizadas.':s.stack.length>1?'La función está activa. Observa sus datos de ejecución.':'Programa principal. Llamadas finalizadas: '+s.rows.length+'.',s.done);
    });
  }
  // Chapters 49–50: bounded models of argument binding, returns, name lookup and shared objects.
  // "—" means not assigned; the string "None" is an assigned Python value.
  function scopeBoxes(container,boxes){
    container.replaceChildren();
    boxes.forEach(b=>{
      const div=document.createElement('div'),title=document.createElement('strong'),dl=document.createElement('dl');
      div.className='scope-frame'+(b.active?' scope-active':'');title.textContent=b.title;
      if(b.note){const note=document.createElement('p');note.textContent=b.note;div.append(title,note);}
      else div.append(title);
      Object.entries(b.names).forEach(([k,v])=>{
        const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;dl.append(dt,dd);
      });
      if(Object.keys(b.names).length)div.append(dl);
      container.append(div);
    });
  }
  function argumentBindingModel(a,b,mode){
    const calls={pos:a+', '+b,swap:b+', '+a,keyword:'ocupado='+b+', capacidad='+a,mixed:a+', ocupado='+b,default:String(a),missing:'ocupado='+b,duplicate:a+', capacidad='+b,extra:a+', '+b+', 1',unknown:'capacidad='+a+', uso='+b};
    const lines=['def calcular_restante(capacidad, ocupado=0):','    return capacidad - ocupado','resultado = calcular_restante('+calls[mode]+')','print("Resultado:", resultado)'];
    const m=loopFrames({local:false,capacity:null,occupied:null,returned:null,assigned:null,error:null});
    m.add(1,'Definir la función','Se establece la función y el valor predeterminado ocupado=0.');
    const errors={missing:'Falta el argumento obligatorio capacidad.',duplicate:'Se entregaron dos valores para capacidad.',extra:'Se entregaron tres argumentos posicionales; la función admite hasta dos.',unknown:'uso no es un nombre de parámetro.'};
    if(errors[mode]){
      m.add(3,'Error al asociar argumentos',errors[mode]+' El cuerpo no se ejecuta y resultado no recibe un valor.',{error:'TypeError',done:true},null,[2,4]);
      return {lines,frames:m.frames};
    }
    const cap=mode==='swap'?b:a,occ=mode==='swap'?a:mode==='default'?0:b;
    m.add(3,'Evaluar argumentos','Se evalúan los valores de la llamada antes de entrar al cuerpo.');
    m.add(3,'Vincular parámetros','capacidad recibe '+cap+'; ocupado recibe '+occ+(mode==='default'?' (valor predeterminado).':'.'),{local:true,capacity:cap,occupied:occ});
    const value=cap-occ;
    m.add(2,'Evaluar return','Se calcula '+cap+' - '+occ+' = '+value+' y se termina el cuerpo.',{returned:String(value)});
    m.add(3,'Asignar retorno','La llamada produce '+value+'; resultado se asigna en el ámbito exterior.',{local:false,capacity:null,occupied:null,assigned:String(value)});
    m.add(4,'Mostrar resultado','El valor retornado ya está disponible para quien llamó.',{done:true},'Resultado: '+value);
    return {lines,frames:m.frames};
  }
  function returnPathModel(minutes,mode){
    const returning=mode==='return',printing=mode==='print';
    const lines=['def calcular_segundos(minutos):'];
    if(returning)lines.push('    if minutos < 0 or minutos > 60:','        return None','    return minutos * 60');
    else lines.push('    if 0 <= minutos <= 60:',printing?'        print("Segundos dentro:", minutos * 60)':'        return minutos * 60');
    const call=lines.push('resultado = calcular_segundos('+minutes+')');
    const condition=lines.push('if resultado is None:'),missing=lines.push('    print("Sin valor retornado")'),otherwise=lines.push('else:'),show=lines.push('    print("Segundos:", resultado)');
    const m=loopFrames({minutes:null,valid:null,returned:null,result:null});
    m.add(1,'Definir calcular_segundos','La definición no ejecuta su cuerpo.');
    m.add(call,'Llamar a la función','Se vincula minutos con el argumento '+minutes+'.',{minutes});
    const valid=minutes>=0&&minutes<=60;
    m.add(2,'Evaluar condición','El intervalo válido es 0 a 60, inclusive. La condición escrita es '+logicText(returning?!valid:valid)+'.',{valid},null,returning?(valid?[3]:[4]):(valid?[]:[3]));
    const value=valid?minutes*60:null;
    let returned='None';
    if(returning){
      if(valid){returned=String(value);m.add(4,'Retornar segundos','El cálculo devuelve '+value+'.',{returned});}
      else m.add(3,'Retornar None','La duración incumple el intervalo; se termina la llamada sin ejecutar el cálculo.',{returned});
    }else if(printing&&valid){
      m.add(3,'Imprimir dentro de la función','El cálculo aparece en la consola, pero print no lo devuelve como resultado de calcular_segundos.',{},'Segundos dentro: '+value);
      m.add(call,'Retorno implícito','Se alcanzó el final del cuerpo sin return; la llamada produce None.',{returned});
    }else if(!printing&&valid){returned=String(value);m.add(3,'Retornar segundos','Se devuelve '+value+'.',{returned});}
    else m.add(call,'Retorno implícito','La condición es falsa y se alcanza el fin del cuerpo, sin ejecutar un return explícito.',{returned});
    m.add(call,'Asignar resultado','El espacio local deja de estar activo. resultado recibe '+returned+'.',{minutes:null,result:returned});
    const none=returned==='None';
    m.add(condition,'Comprobar None','resultado is None es '+logicText(none)+'.',{},null,none?[otherwise,show]:[missing]);
    if(none)m.add(missing,'Informar ausencia de valor','No se utiliza None como si fuera un número.',{done:true},'Sin valor retornado');
    else{m.add(otherwise,'Seleccionar else','El resultado es un entero, incluso si es cero.');m.add(show,'Mostrar segundos','El programa utiliza el valor retornado.',{done:true},'Segundos: '+returned);}
    return {lines,frames:m.frames};
  }
  function scopeNameModel(start,delta,mode){
    const lines=['stock = '+start];
    const body=mode==='read'?['def operar():','    print("Dentro:", stock)']:
      mode==='local'?['def operar():','    stock = '+delta,'    print("Dentro:", stock)']:
      mode==='unbound'?['def operar():','    stock = stock + '+delta,'    print("Dentro:", stock)']:
      mode==='global'?['def operar():','    global stock','    stock += '+delta,'    print("Dentro:", stock)']:
      ['def operar(stock, cantidad):','    return stock + cantidad'];
    lines.push(...body);
    const call=lines.push(mode==='return'?'stock = operar(stock, '+delta+')':'operar()'),show=lines.push('print("Fuera:", stock)');
    const m=loopFrames({globalStock:null,local:false,localStock:null,amount:null,returned:null,resolution:'—',error:null});
    m.add(1,'Inicializar stock global','Se asigna '+start+' en el ámbito del módulo.',{globalStock:start,resolution:'Global'});
    m.add(2,'Definir operar','Se define la función; el cuerpo no se ejecuta.');
    m.add(call,'Entrar en la llamada',mode==='return'?'Se evalúan los argumentos y se vinculan los parámetros.':mode==='local'||mode==='unbound'?'La asignación del cuerpo clasifica stock como local, antes de ejecutar el cuerpo.':'La referencia a stock se resolverá en el ámbito global.',
      {local:true,localStock:mode==='return'?start:null,amount:mode==='return'?delta:null,resolution:mode==='return'||mode==='local'||mode==='unbound'?'Local':'Global'});
    if(mode==='unbound'){
      m.add(3,'Lectura local sin asignación','Para calcular la parte derecha, Python intenta leer stock local. No existe un valor local todavía, aunque haya un stock global.',{error:'UnboundLocalError',done:true},null,[4,show]);
      return {lines,frames:m.frames};
    }
    if(mode==='read'){
      m.add(3,'Leer nombre global','No hay una asignación local a stock. Se consulta el valor del módulo.',{},'Dentro: '+start);
    }else if(mode==='local'){
      m.add(3,'Asignar stock local','Se crea una vinculación local con '+delta+'. El global no cambia.',{localStock:delta});
      m.add(4,'Leer stock local','Dentro de la función este nombre oculta al stock global.',{},'Dentro: '+delta);
    }else if(mode==='global'){
      m.add(3,'Declaración global','La declaración indica que stock se resuelve en el módulo; no crea una variable local.');
      m.add(4,'Modificar vinculación global','La asignación se realiza en el ámbito global.',{globalStock:start+delta});
      m.add(5,'Leer stock global','La consulta utiliza el nuevo valor exterior.',{},'Dentro: '+(start+delta));
    }else{
      m.add(3,'Devolver cálculo','Se utilizan los parámetros locales y se entrega '+(start+delta)+'.',{returned:String(start+delta)});
    }
    m.add(call,mode==='return'?'Asignar valor retornado':'Regresar al programa principal',mode==='return'?'La asignación exterior cambia el stock global.':'El ámbito de esa llamada deja de estar activo; el retorno implícito es None.',
      {local:false,localStock:null,amount:null,returned:mode==='return'?String(start+delta):'None',globalStock:mode==='return'||mode==='global'?start+delta:start,resolution:'Global'});
    m.add(show,'Mostrar stock exterior','El programa principal consulta su propio nombre stock.',{done:true},'Fuera: '+m.s.globalStock);
    return {lines,frames:m.frames};
  }
  function scopeObjectModel(base,codigo,mode){
    const value=base==='two'?['E01','E02']:base==='one'?['E01']:[];
    const newValue=JSON.stringify(codigo);
    const mutate=mode==='mutate'||mode==='mutatereturn',copy=mode==='copy';
    const lines=['equipos = '+nestedRepr(value),'def operar(registros, codigo):'];
    if(mutate)lines.push('    registros.append(codigo)');
    else if(copy)lines.push('    registros = registros.copy()','    registros.append(codigo)');
    else lines.push('    registros = [codigo]');
    const inside=lines.push('    print("Dentro:", registros)');
    const ret=copy||mode==='mutatereturn'?lines.push('    return registros'):null;
    const call=lines.push('resultado = operar(equipos, '+newValue+')');
    const out1=lines.push('print("Equipos:", equipos)'),out2=lines.push('print("Resultado:", resultado)');
    const m=loopFrames({objects:{},equipos:null,registros:null,codigo:null,active:false,returned:null,result:null});
    m.add(1,'Crear lista A','El nombre equipos se refiere a la lista original.',{objects:{A:value},equipos:'A'});
    m.add(2,'Definir operar','Se establece el cuerpo de la función.');
    m.add(call,'Vincular parámetros','registros se refiere al mismo objeto A que equipos. codigo recibe la cadena del segundo argumento.',{active:true,registros:'A',codigo});
    if(mutate){
      m.add(3,'Modificar lista A','append cambia el objeto compartido, no la asociación del nombre registros.',{objects:{A:[...value,codigo]}});
    }else if(copy){
      m.add(3,'Crear copia superficial B','registros se reasigna a un nuevo objeto lista; equipos conserva A.',{registros:'B',objects:{A:value,B:[...value]}});
      m.add(4,'Modificar lista B','Se agrega el código a B; la lista A no cambia.',{objects:{A:value,B:[...value,codigo]}});
    }else{
      m.add(3,'Reasignar el parámetro','registros se vincula a una lista nueva B. A no cambia.',{registros:'B',objects:{A:value,B:[codigo]}});
    }
    m.add(inside,'Mostrar lista local','Se consulta el objeto vinculado al parámetro.',{},'Dentro: '+nestedRepr(m.s.objects[m.s.registros]));
    const returned=ret?m.s.registros:'None';
    if(ret)m.add(ret,'Devolver referencia','Se devuelve la referencia al objeto '+returned+'.',{returned});
    const objects=returned==='B'?m.s.objects:{A:m.s.objects.A};
    m.add(call,'Regresar y asignar resultado',ret?'resultado se vincula al objeto '+returned+'. Los nombres locales dejan de estar activos.':'Sin return explícito, resultado recibe None. Si B no tiene otra referencia visible, deja de mostrarse.',
      {active:false,registros:null,codigo:null,returned,result:returned,objects});
    m.add(out1,'Consultar equipos','equipos conserva su referencia al objeto A.',{},'Equipos: '+nestedRepr(m.s.objects.A));
    m.add(out2,'Consultar resultado','resultado '+(returned==='None'?'contiene None.':'se refiere al objeto '+returned+'.'),{done:true},'Resultado: '+(returned==='None'?'None':nestedRepr(m.s.objects[returned])));
    return {lines,frames:m.frames};
  }
  if($('#sim-python-argument-binding')){
    const a=$('#pab-capacity'),b=$('#pab-occupied'),mode=$('#pab-mode');
    installLoopFrames('pab',()=>argumentBindingModel(Number(a.value),Number(b.value),mode.value),[a,b,mode],s=>{
      scopeBoxes($('#pab-bindings'),s.local?[{title:'calcular_restante · ámbito local',active:true,names:{capacidad:s.capacity,ocupado:s.occupied}}]:[{title:'Sin llamada activa',names:{},note:s.error?'Los argumentos no se pudieron asociar.':'Los parámetros no están vinculados en este momento.'}]);
      loopMemory('pab',{result:s.returned,assigned:s.assigned},['result','assigned']);
      loopVerdict('pab',s.error?s.error+': no se ejecutó el cuerpo.':s.done?'La llamada terminó. resultado contiene '+s.assigned+'.':s.local?'Parámetros de la llamada activa.':'Observa la asociación antes de realizar el cálculo.',s.done&&!s.error,!!s.error);
    });
  }
  if($('#sim-python-return-path')){
    const minutes=$('#prtn-minutes-input'),mode=$('#prtn-mode');
    installLoopFrames('prtn',()=>returnPathModel(Number(minutes.value),mode.value),[minutes,mode],s=>{
      loopMemory('prtn',s,['minutes','valid','returned','result']);
      loopVerdict('prtn',s.done?(s.result==='None'?'resultado contiene None: no se recibió un valor numérico.':'resultado contiene '+s.result+': un entero utilizable.'):'Observa qué instrucción produce la salida y cuál devuelve un valor.',s.done&&s.result!=='None');
    });
  }
  if($('#sim-python-scope-names')){
    const start=$('#psn-start'),delta=$('#psn-delta'),mode=$('#psn-mode');
    installLoopFrames('psn',()=>scopeNameModel(Number(start.value),Number(delta.value),mode.value),[start,delta,mode],s=>{
      const boxes=[{title:'Ámbito global · módulo',active:!s.local,names:{stock:s.globalStock===null?'Sin asignar':s.globalStock}}];
      if(s.local){
        const names=s.resolution==='Local'?{stock:s.localStock===null?'Sin asignar':s.localStock}:{};
        if(s.amount!==null)names.cantidad=s.amount;
        boxes.push({title:'Ámbito local · operar',active:true,names,note:s.resolution==='Global'?'No hay un stock local en esta función.':null});
      }
      scopeBoxes($('#psn-bindings'),boxes);loopMemory('psn',s,['returned','resolution']);
      loopVerdict('psn',s.error?s.error+': stock es local y no está vinculado; el programa se detiene.':s.done?'La llamada terminó. Stock exterior: '+s.globalStock+'.':s.local?'La función está activa; observa en qué ámbito se resuelve stock.':'Programa principal.',s.done&&!s.error,!!s.error);
    });
  }
  if($('#sim-python-scope-objects')){
    const base=$('#pscobj-base'),code=$('#pscobj-code-input'),mode=$('#pscobj-mode');
    installLoopFrames('pscobj',()=>scopeObjectModel(base.value,code.value,mode.value),[base,code,mode],s=>{
      const ref=(name)=>name===null?'Sin asignar':name==='None'?'None':'→ objeto '+name;
      const globalNames={equipos:ref(s.equipos),resultado:ref(s.result)};
      const boxes=[{title:'Ámbito global · módulo',active:!s.active,names:globalNames}];
      if(s.active)boxes.push({title:'Ámbito local · operar',active:true,names:{registros:ref(s.registros),codigo:nestedRepr(s.codigo)}});
      Object.entries(s.objects).forEach(([id,arr])=>boxes.push({title:'Objeto lista '+id,active:false,names:{Contenido:nestedRepr(arr)}}));
      scopeBoxes($('#pscobj-bindings'),boxes);
      $('#pscobj-returned').textContent=s.returned===null?'—':ref(s.returned);
      $('#pscobj-relation').textContent=s.result===null?'—':s.result==='None'?'resultado es None':s.result===s.equipos?'Mismo objeto':'Objetos distintos';
      loopVerdict('pscobj',s.done?'La llamada terminó. equipos sigue vinculado a A. '+(s.result==='None'?'resultado contiene None.':s.result==='A'?'resultado también se refiere a A.':'resultado se refiere a B.'):s.active?'La función está activa. Observa las referencias y los contenidos de cada objeto.':'Programa principal.',s.done);
    });
  }
  const modularDefinitions=[["def buscar_taller(talleres, codigo):", "    for taller in talleres:", "        if taller[\"codigo\"] == codigo:", "            return taller", "    return None"], ["def calcular_disponibles(taller):", "    return taller[\"capacidad\"] - taller[\"reservados\"]"], ["def actualizar_reserva(talleres, codigo, cantidad, operacion):", "    taller = buscar_taller(talleres, codigo)", "    if taller is None:", "        return False, \"Taller no encontrado\"", "    if cantidad <= 0:", "        return False, \"Cantidad no positiva\"", "    if operacion == \"reservar\":", "        if cantidad > calcular_disponibles(taller):", "            return False, \"Cupos insuficientes\"", "        taller[\"reservados\"] += cantidad", "    elif operacion == \"liberar\":", "        if cantidad > taller[\"reservados\"]:", "            return False, \"Reservas insuficientes\"", "        taller[\"reservados\"] -= cantidad", "    else:", "        return False, \"Operación desconocida\"", "    return True, \"Movimiento aceptado\""]];
  const modularBase=["talleres = [", "    {\"codigo\": \"T01\", \"capacidad\": 4, \"reservados\": 2},", "    {\"codigo\": \"T02\", \"capacidad\": 3, \"reservados\": 0},", "    {\"codigo\": \"T03\", \"capacidad\": 2, \"reservados\": 2}", "]"];
  // Chapters 51–52: modular design, separate module namespaces, and selected stdlib operations.
  function modularCatalog(){
    return [{codigo:'T01',capacidad:4,reservados:2},{codigo:'T02',capacidad:3,reservados:0},{codigo:'T03',capacidad:2,reservados:2}];
  }
  function modularTotals(records){
    const capacity=records.reduce((total,r)=>total+r.capacidad,0),reserved=records.reduce((total,r)=>total+r.reservados,0);
    return {capacity,reserved,available:capacity-reserved};
  }
  function modularTransition(records,code,quantity,operation){
    const index=records.findIndex(r=>r.codigo===code),calls=['actualizar_reserva','buscar_taller'];
    const reject=reason=>({records,index,calls,accepted:false,reason,available:null});
    if(index<0)return reject('Taller no encontrado');
    const r=records[index];
    if(quantity<=0)return reject('Cantidad no positiva');
    let available=null;
    if(operation==='reservar'){
      calls.push('calcular_disponibles');available=r.capacidad-r.reservados;
      if(quantity>available)return {...reject('Cupos insuficientes'),available};
    }else if(operation==='liberar'){
      if(quantity>r.reservados)return reject('Reservas insuficientes');
    }else return reject('Operación desconocida');
    const changed=records.map((record,i)=>i===index?{...record,reservados:record.reservados+(operation==='reservar'?quantity:-quantity)}:{...record});
    return {records:changed,index,calls,accepted:true,reason:'Movimiento aceptado',available};
  }
  function modularTraceModel(code,quantity,operation){
    const lines=[...modularDefinitions[0],'',...modularDefinitions[1],'',...modularDefinitions[2],'',...modularBase,'',
      'aceptado, mensaje = actualizar_reserva(talleres, '+JSON.stringify(code)+', '+quantity+', '+JSON.stringify(operation)+')','print(aceptado, mensaje)'];
    const line=text=>{const i=lines.indexOf(text);if(i<0)throw Error('Línea no encontrada: '+text);return i+1;};
    const main={name:'Programa principal',caller:null},call=lines.length-1,opFrame={name:'actualizar_reserva',caller:call};
    const findCall=line('    taller = buscar_taller(talleres, codigo)');
    const m=loopFrames({records:[],stack:[main],selected:null,active:null,available:null,returned:null,accepted:null});
    const start=modularCatalog(),result=modularTransition(start,code,quantity,operation);
    m.add(line('def buscar_taller(talleres, codigo):'),'Definir búsqueda','El cuerpo no se ejecuta todavía.');
    m.add(line('def calcular_disponibles(taller):'),'Definir cálculo','Se establece la función que calcula la diferencia.');
    m.add(line('def actualizar_reserva(talleres, codigo, cantidad, operacion):'),'Definir operación','El contrato establece que la cantidad ya es entera.');
    m.add(line('talleres = ['), 'Crear catálogo','El catálogo se inicializa antes de la llamada.',{records:start});
    m.add(call,'Llamar actualizar_reserva','El catálogo se entrega como argumento; la función puede modificarlo si la operación se acepta.',{stack:[main,opFrame]});
    const opStack=m.s.stack;
    m.add(findCall,'Llamar buscar_taller','Se delega la búsqueda a una función auxiliar.',{stack:[...opStack,{name:'buscar_taller',caller:findCall}]});
    for(let i=0;i<start.length;i++){
      m.add(line('    for taller in talleres:'),'Recorrer taller '+start[i].codigo,'El nombre taller en buscar_taller referencia el registro actual.',{active:i},null,[],true);
      const matched=i===result.index;
      m.add(line('        if taller["codigo"] == codigo:'),'Comparar código',start[i].codigo+' == '+code+' → '+logicText(matched),{},null,matched?[]:[line('            return taller')]);
      if(matched){
        m.add(line('            return taller'),'Retornar registro','Se devuelve el propio diccionario de la lista, sin copiarlo.',{selected:start[i].codigo});
        break;
      }
    }
    if(result.index<0)m.add(line('    return None'),'Búsqueda agotada','Ningún código coincide. Se retorna None.',{selected:'None',active:null});
    m.add(findCall,'Regresar de la búsqueda','La variable taller de actualizar_reserva recibe '+(result.index<0?'None':'la referencia al registro '+code)+'.',{stack:opStack,active:result.index<0?null:result.index});
    function finish(row,why){
      const value='('+logicText(result.accepted)+', '+nestedRepr(result.reason)+')';
      m.add(row,'Retornar resultado',why,{returned:value,accepted:result.accepted});
      m.add(call,'Recibir la tupla','El programa desempaqueta la tupla en aceptado y mensaje. El estado del catálogo '+(result.accepted?'ya fue actualizado.':'no fue modificado.'),{stack:[main],active:null});
      m.add(lines.length,'Mostrar respuesta','Se imprime el booleano junto con el mensaje.',{stack:[],done:true},logicText(result.accepted)+' '+result.reason);
      return {lines,frames:m.frames};
    }
    m.add(line('    if taller is None:'),'Comprobar búsqueda','taller is None → '+logicText(result.index<0));
    if(result.index<0)return finish(line('        return False, "Taller no encontrado"'),'No existe un registro; no se accede a sus campos.');
    m.add(line('    if cantidad <= 0:'),'Comprobar cantidad','cantidad <= 0 → '+logicText(quantity<=0));
    if(quantity<=0)return finish(line('        return False, "Cantidad no positiva"'),'La cantidad no cumple la regla. No se modifica la lista.');
    m.add(line('    if operacion == "reservar":'),'Seleccionar reserva','La condición es '+logicText(operation==='reservar')+'.');
    if(operation==='reservar'){
      const check=line('        if cantidad > calcular_disponibles(taller):');
      m.add(check,'Llamar calcular_disponibles','La condición necesita primero el resultado del cálculo.',{stack:[...opStack,{name:'calcular_disponibles',caller:check}]});
      m.add(line('    return taller["capacidad"] - taller["reservados"]'),'Devolver disponibilidad','El cálculo retorna '+result.available+'. No modifica el catálogo.',{available:result.available});
      m.add(check,'Evaluar límite de reserva',quantity+' > '+result.available+' → '+logicText(quantity>result.available),{stack:opStack});
      if(!result.accepted)return finish(line('            return False, "Cupos insuficientes"'),'La solicitud supera los cupos disponibles.');
      m.add(line('        taller["reservados"] += cantidad'),'Actualizar reservas','La modificación afecta al registro original.',{records:result.records});
    }else{
      m.add(line('    elif operacion == "liberar":'),'Seleccionar liberación','La condición es '+logicText(operation==='liberar')+'.');
      if(operation==='liberar'){
        const r=start[result.index];
        m.add(line('        if cantidad > taller["reservados"]:'),'Comprobar reservas existentes',quantity+' > '+r.reservados+' → '+logicText(quantity>r.reservados));
        if(!result.accepted)return finish(line('            return False, "Reservas insuficientes"'),'No se pueden liberar más reservas de las que existen.');
        m.add(line('        taller["reservados"] -= cantidad'),'Liberar reservas','La modificación afecta al diccionario original.',{records:result.records});
      }else{
        m.add(line('    else:'),'Seleccionar else','La operación no es reservar ni liberar.');
        return finish(line('        return False, "Operación desconocida"'),'El movimiento no está contemplado en el contrato.');
      }
    }
    return finish(line('    return True, "Movimiento aceptado"'),'Se devuelve la aceptación después de completar el cambio.');
  }
  function modularSessionStep(records,option,rawCode,rawQty){
    const calls=['mostrar_menu'];let output=[],message='',accepted=null,finished=false,detail=option;
    if(option==='1'||option==='2'){
      const code=rawCode.trim().toUpperCase(),quantity=teachingInteger(rawQty);
      detail=option+' · '+code+' · '+JSON.stringify(rawQty);
      calls.push('leer_cantidad');
      if(quantity===null){message='Ingresa una cantidad entera';output=[message];accepted=false;}
      else{
        const result=modularTransition(records,code,quantity,option==='1'?'reservar':'liberar');
        calls.push(...result.calls);records=result.records;accepted=result.accepted;
        message=(accepted?'Aceptado: ':'Rechazado: ')+result.reason;output=[message];
      }
    }else if(option==='3'||option==='4'){
      calls.push('mostrar_resumen');
      records.forEach(r=>{calls.push('calcular_disponibles');output.push(r.codigo+' Disponibles: '+(r.capacidad-r.reservados));});
      calls.push('resumir');const t=modularTotals(records);
      output.push('Capacidad: '+t.capacity,'Reservados: '+t.reserved,'Disponibles: '+t.available);
      finished=option==='4';if(finished)output.push('Fin');
      message=finished?'Salida':'Consulta';
    }else{message='Opción no válida';output=[message];accepted=false;}
    return {records,calls,output,message,accepted,finished,detail,...modularTotals(records)};
  }
  function modularImportModel(mode,minutes){
    const direct=mode==='direct',alias=mode==='alias'||mode==='wrong',from=mode==='from',repeat=mode==='repeat';
    const moduleCode=['print("Diagnóstico: inicializar")','FACTOR = 60','def a_segundos(minutos):','    return minutos * FACTOR','if __name__ == "__main__":','    print("Prueba directa:", a_segundos('+minutes+'))'];
    const importText=alias?'import conversiones as conv':from?'from conversiones import a_segundos':'import conversiones';
    const called=mode==='alias'?'conv.a_segundos':from?'a_segundos':'conversiones.a_segundos';
    const principalCode=['print("Inicio")',importText,'print("Segundos:", '+called+'('+minutes+'))'];
    if(repeat)principalCode.push('import conversiones','print("Segundos:", conversiones.a_segundos('+minutes+'))');
    principalCode.push('print("Fin")');
    const lines=['# conversiones.py',...moduleCode,'','# principal.py',...principalCode];
    const m=loopFrames({moduleName:null,mainStarted:!direct,factor:null,defined:false,bound:null,loads:0,calls:0,active:direct?'conversiones.py':'principal.py',local:null,error:null});
    function init(){
      m.add(2,'Inicializar conversiones.py','Se ejecuta el print de diagnóstico del nivel superior.',{moduleName:direct?'__main__':'conversiones',active:'conversiones.py',loads:1},'Diagnóstico: inicializar');
      m.add(3,'Asignar FACTOR','El nombre pertenece al ámbito global de este archivo.',{factor:60});
      m.add(4,'Definir a_segundos','Solo se define la función; el cuerpo espera una llamada.',{defined:true});
      m.add(6,'Comprobar __name__','La condición es '+logicText(direct)+'.',{},null,direct?[]:[7]);
    }
    function invoke(caller,message){
      m.add(caller,'Llamar a_segundos','Se vincula minutos con '+minutes+'.',{active:'a_segundos',local:minutes,calls:m.s.calls+1});
      m.add(5,'Evaluar return','FACTOR se resuelve en conversiones.py, con valor 60. Retorna '+minutes*60+'.');
      m.add(caller,'Recibir resultado e imprimir','Regresa el flujo al archivo que llamó a la función.',{active:direct?'conversiones.py':'principal.py',local:null},message+': '+minutes*60);
    }
    if(direct){
      init();invoke(7,'Prueba directa');
      m.add(7,'Fin de ejecución directa','principal.py no se ha ejecutado.',{done:true});
      return {lines,frames:m.frames,moduleCode,principalCode};
    }
    m.add(10,'Mostrar inicio','Comienza la ejecución de principal.py.',{},'Inicio');
    m.add(11,'Importar por primera vez','El módulo aún no está cargado; Python ejecuta sus instrucciones de nivel superior.');
    init();
    const bound=alias?'conv':from?'a_segundos':'conversiones';
    m.add(11,'Vincular nombre en principal.py','El módulo se inicializó. La sentencia vincula '+bound+' en el ámbito de principal.py.',{bound,active:'principal.py',mainStarted:true});
    if(mode==='wrong'){
      m.add(12,'Nombre no disponible','La importación vinculó conv, pero la llamada intenta utilizar conversiones, que no está definido en principal.py.',{done:true,error:'NameError'},null,[13]);
      return {lines,frames:m.frames,moduleCode,principalCode};
    }
    invoke(12,'Segundos');
    if(repeat){
      m.add(13,'Importar nuevamente','Python reutiliza el módulo ya cargado. No vuelve a imprimir el diagnóstico.');
      invoke(14,'Segundos');
    }
    m.add(lines.length,'Mostrar fin','La última instrucción de principal.py se ejecuta.',{done:true},'Fin');
    return {lines,frames:m.frames,moduleCode,principalCode};
  }
  const stdlibExamples={
    randint:{module:'random',name:'randint',rule:'Enteros a y b con a <= b. Los dos límites son inclusivos.',cases:[{label:'1, 6',args:'1, 6',kind:'range',values:[1,6]},{label:'4, 4',args:'4, 4',kind:'range',values:[4,4]},{label:'-2, 2',args:'-2, 2',kind:'range',values:[-2,2]},{label:'6, 1',args:'6, 1',error:'ValueError',possible:'Ningún entero cumple el intervalo.'}]},
    choice:{module:'random',name:'choice',rule:'La secuencia debe contener al menos un elemento. La selección no elimina elementos.',cases:[{label:'Tres códigos',args:'["T01", "T02", "T03"]',kind:'choice',values:['T01','T02','T03']},{label:'Un código',args:'["T01"]',kind:'choice',values:['T01']},{label:'Lista vacía',args:'[]',error:'IndexError',possible:'No hay elementos para seleccionar.'}]},
    ceil:{module:'math',name:'ceil',rule:'Devuelve el menor entero mayor o igual que el argumento numérico.',cases:[{label:'17 / 6',args:'17 / 6',number:17/6},{label:'2.8',args:'2.8',number:2.8},{label:'-2.8',args:'-2.8',number:-2.8},{label:'0',args:'0',number:0}]},
    floor:{module:'math',name:'floor',rule:'Devuelve el mayor entero menor o igual que el argumento numérico.',cases:[{label:'17 / 6',args:'17 / 6',number:17/6},{label:'2.8',args:'2.8',number:2.8},{label:'-2.8',args:'-2.8',number:-2.8},{label:'0',args:'0',number:0}]},
    mean:{module:'statistics',name:'mean',rule:'Calcula la media aritmética de datos numéricos. La colección no debe estar vacía.',cases:[{label:'[10, 20, 60]',args:'[10, 20, 60]',values:[10,20,60]},{label:'[1, 2]',args:'[1, 2]',values:[1,2]},{label:'[0]',args:'[0]',values:[0]},{label:'[]',args:'[]',error:'StatisticsError',possible:'No existe una media para estos datos vacíos.'}]},
    median:{module:'statistics',name:'median',rule:'Ordena conceptualmente los datos y toma el valor central (impar) o la media de los dos centrales (par). Requiere datos.',cases:[{label:'[60, 10, 20]',args:'[60, 10, 20]',values:[60,10,20]},{label:'[1, 3]',args:'[1, 3]',values:[1,3]},{label:'[2, 3]',args:'[2, 3]',values:[2,3]},{label:'[]',args:'[]',error:'StatisticsError',possible:'No existe una mediana para estos datos vacíos.'}]}
  };
  function stdlibModel(key,index,draw=null){
    const d=stdlibExamples[key],c=d.cases[index],expression='import '+d.module+'\nresultado = '+d.module+'.'+d.name+'('+c.args+')';
    let value=null,type=null,possible=c.possible||'';
    if(c.error)return {expression,rule:d.rule,possible,value:c.error,type:'—',error:c.error};
    if(c.kind==='range'){
      const [lo,hi]=c.values;possible='Enteros desde '+lo+' hasta '+hi+(', ambos inclusive.');
      if(draw!==null){value=String(lo+Math.floor(draw*(hi-lo+1)));type='int';}
    }else if(c.kind==='choice'){
      possible=c.values.map(nestedRepr).join(', ');
      if(draw!==null){value=nestedRepr(c.values[Math.floor(draw*c.values.length)]);type='str';}
    }else{
      let n,forceFloat=false;
      if(key==='ceil'||key==='floor')n=key==='ceil'?Math.ceil(c.number):Math.floor(c.number);
      else if(key==='mean')n=c.values.reduce((x,y)=>x+y,0)/c.values.length;
      else{
        const sorted=[...c.values].sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);
        forceFloat=sorted.length%2===0;n=forceFloat?(sorted[mid-1]+sorted[mid])/2:sorted[mid];
      }
      type=forceFloat||!Number.isInteger(n)?'float':'int';value=type==='float'&&Number.isInteger(n)?n.toFixed(1):String(n);
      possible='Resultado determinado por los datos y la regla de la función.';
    }
    return {expression,rule:d.rule,possible,value,type,error:null};
  }
  function drawModularRecords(container,records,active){
    container.replaceChildren();
    records.forEach((r,i)=>{
      const card=document.createElement('div'),title=document.createElement('strong'),dl=document.createElement('dl');
      card.className='nested-card'+(active===i?' nested-card-current':'');title.className='nested-card-title';title.textContent=r.codigo+(active===i?' · registro activo':'');
      Object.entries({capacidad:r.capacidad,reservados:r.reservados,disponibles:r.capacidad-r.reservados}).forEach(([k,v])=>{
        const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;dl.append(dt,dd);
      });
      card.append(title,dl);container.append(card);
    });
  }
  if($('#sim-python-modular-reservation')){
    const code=$('#pmodtrace-code-input'),qty=$('#pmodtrace-qty'),op=$('#pmodtrace-operation');
    installLoopFrames('pmodtrace',()=>modularTraceModel(code.value,Number(qty.value),op.value),[code,qty,op],s=>{
      drawModularRecords($('#pmodtrace-records'),s.records,s.active);
      drawFunctionStack($('#pmodtrace-stack'),s.stack);loopMemory('pmodtrace',s,['selected','available','returned']);
      loopVerdict('pmodtrace',s.done?(s.accepted?'Operación aceptada: se actualizó solo el registro encontrado.':'Operación rechazada: catálogo sin cambios.'):'Observa qué función está activa y cuándo se modifica el catálogo.',s.done&&s.accepted,s.done&&!s.accepted);
    });
  }
  if($('#sim-python-modular-session')){
    const option=$('#pmodsession-option'),code=$('#pmodsession-code-input'),qty=$('#pmodsession-qty'),run=$('#pmodsession-run');
    let records,history,finished,last;
    function render(){
      code.disabled=qty.disabled=finished||!['1','2'].includes(option.value);
      option.disabled=run.disabled=finished;
      drawModularRecords($('#pmodsession-records'),records,null);
      const t=modularTotals(records);loopMemory('pmodsession',t,['reserved','available']);
      $('#pmodsession-output').textContent=last?last.output.join('\n'):'Esperando opción.';
      const calls=$('#pmodsession-calls');calls.replaceChildren();
      (last?last.calls:['mostrar_menu']).forEach((name,i)=>{const el=document.createElement('div');el.textContent=(i+1)+'. '+name+'()';calls.append(el);});
      const body=$('#pmodsession-history');body.replaceChildren();history.forEach((r,i)=>appendLogicRow(body,[r.detail,r.message,r.reserved,r.available],i===history.length-1,r.accepted===false));
      const invariant=records.every(r=>r.reservados>=0&&r.reservados<=r.capacidad);
      loopVerdict('pmodsession',(finished?'Sesión finalizada. ':last?'Opción completada. Puedes volver al menú. ':'Sesión activa. ')+(invariant?'Todos los talleres mantienen 0 ≤ reservados ≤ capacidad.':'Regla incumplida.'),invariant,!invariant);
    }
    function reset(){records=modularCatalog();history=[];finished=false;last=null;option.value='1';code.value='T01';qty.value='2';render();}
    option.addEventListener('change',()=>{code.disabled=qty.disabled=finished||!['1','2'].includes(option.value);});
    run.addEventListener('click',()=>{if(finished)return;last=modularSessionStep(records,option.value,code.value,qty.value);records=last.records;finished=last.finished;history=[...history,last].slice(-20);render();});
    $('#pmodsession-reset').addEventListener('click',reset);reset();
  }
  if($('#sim-python-module-imports')){
    const mode=$('#pmodimport-mode'),minutes=$('#pmodimport-minutes');
    installLoopFrames('pmodimport',()=>modularImportModel(mode.value,Number(minutes.value)),[mode,minutes],s=>{
      const boxes=[];
      if(s.mainStarted){
        const names={__name__:'"__main__"'};if(s.bound)names[s.bound]=s.bound==='a_segundos'?'Función de conversiones':'Módulo conversiones';
        boxes.push({title:'principal.py',active:s.active==='principal.py',names});
      }
      if(s.moduleName!==null){
        const names={__name__:nestedRepr(s.moduleName)};if(s.factor!==null)names.FACTOR=s.factor;if(s.defined)names.a_segundos='Función definida';
        boxes.push({title:'conversiones.py',active:s.active==='conversiones.py',names});
      }
      if(s.local!==null)boxes.push({title:'Ámbito local · a_segundos',active:true,names:{minutos:s.local}});
      if(!boxes.length)boxes.push({title:'Ejecución directa',names:{},note:'Todavía no se ha inicializado conversiones.py.'});
      scopeBoxes($('#pmodimport-bindings'),boxes);loopMemory('pmodimport',s,['loads','calls']);
      loopVerdict('pmodimport',s.error?'NameError: se intentó utilizar un nombre no vinculado en principal.py.':s.done?'Ejecución finalizada. '+s.loads+' inicialización(es) y '+s.calls+' llamada(s).':'Archivo o función activa: '+s.active+'.',s.done&&!s.error,!!s.error);
    });
  }
  if($('#sim-python-stdlib')){
    const fn=$('#pstdlib-function'),cases=$('#pstdlib-case');
    function show(applied=false){
      const data=stdlibModel(fn.value,Number(cases.value),applied?Math.random():null);
      $('#pstdlib-expression').textContent=data.expression;$('#pstdlib-rule').textContent=data.rule;$('#pstdlib-possible').textContent=data.possible;
      $('#pstdlib-result').textContent=applied?data.value:'—';$('#pstdlib-type').textContent=applied?data.type:'—';
      loopVerdict('pstdlib',!applied?'Llamada pendiente.':data.error?'La llamada no devuelve un valor: '+data.error+'.':'La llamada de ejemplo devuelve '+data.value+'.',applied&&!data.error,applied&&!!data.error);
    }
    function setCases(){
      cases.replaceChildren();stdlibExamples[fn.value].cases.forEach((c,i)=>{const el=document.createElement('option');el.value=String(i);el.textContent=c.label;cases.append(el);});show();
    }
    fn.addEventListener('change',setCases);cases.addEventListener('change',()=>show());$('#pstdlib-run').addEventListener('click',()=>show(true));
    $('#pstdlib-reset').addEventListener('click',()=>{fn.value='randint';setCases();});setCases();
  }
  const fileRecordCode=["def resumir_duraciones(ruta):", "    validas = 0", "    rechazadas = 0", "    omitidas = 0", "    total = 0", "    numero = 0", "", "    with open(ruta, \"r\", encoding=\"utf-8\") as archivo:", "        for linea in archivo:", "            numero += 1", "            texto = linea.strip()", "            if texto == \"\":", "                omitidas += 1", "                continue", "", "            partes = texto.split(\";\")", "            if len(partes) != 2:", "                rechazadas += 1", "                print(\"Línea\", numero, \"Formato inválido\")", "                continue", "", "            codigo = partes[0].strip().upper()", "            try:", "                minutos = int(partes[1].strip())", "            except ValueError:", "                rechazadas += 1", "                print(\"Línea\", numero, \"Duración no entera\")", "                continue", "", "            if codigo not in (\"T01\", \"T02\", \"T03\") or not 0 <= minutos <= 60:", "                rechazadas += 1", "                print(\"Línea\", numero, \"Datos fuera de regla\")", "                continue", "", "            validas += 1", "            total += minutos", "", "    return validas, rechazadas, omitidas, total", "", "", "try:", "    validas, rechazadas, omitidas, total = resumir_duraciones(\"duraciones.txt\")", "except FileNotFoundError:", "    print(\"El archivo de duraciones no existe\")", "except UnicodeError:", "    print(\"No fue posible interpretar el texto\")", "except OSError:", "    print(\"No fue posible leer el archivo\")", "else:", "    print(\"Válidas:\", validas)", "    print(\"Rechazadas:\", rechazadas)", "    print(\"Omitidas:\", omitidas)", "    print(\"Total de minutos:\", total)", "    if validas > 0:", "        print(\"Promedio:\", total / validas)", "    else:", "        print(\"Sin duraciones válidas\")"];
  const fileRecordMixed="T01;12\n t02 ;0\nT03;61\nT02;hola\n\nT01;10;extra\nT99;20\nT03;60\n";
  const jsonPersistenceDefinition=["def ejecutar(ruta, operacion, codigo, cantidad):", "    estado, talleres = cargar_catalogo(ruta)", "", "    if operacion == \"crear\":", "        if estado != \"ausente\":", "            print(\"No se reemplaza un archivo existente o inaccesible\")", "            return", "        talleres = [", "            {\"codigo\": \"T01\", \"capacidad\": 4, \"reservados\": 2},", "            {\"codigo\": \"T02\", \"capacidad\": 3, \"reservados\": 0},", "            {\"codigo\": \"T03\", \"capacidad\": 2, \"reservados\": 2}", "        ]", "        if guardar_catalogo(ruta, talleres, \"x\"):", "            print(\"Catálogo inicial guardado\")", "        else:", "            print(\"No se pudo crear el catálogo\")", "        return", "", "    if estado != \"ok\":", "        print(\"Carga rechazada:\", estado)", "        return", "", "    candidato = []", "    for taller in talleres:", "        candidato.append(taller.copy())", "", "    aceptado, mensaje = reservas.actualizar_reserva(", "        candidato, codigo, cantidad, operacion", "    )", "    if not aceptado:", "        print(\"Movimiento rechazado:\", mensaje)", "        return", "", "    if guardar_catalogo(ruta, candidato):", "        talleres = candidato", "        print(\"Guardado confirmado\")", "    else:", "        print(\"Guardado fallido: revisar el archivo\")", "        return", "", "    estado, recuperados = cargar_catalogo(ruta)", "    if estado == \"ok\":", "        capacidad, reservados = reservas.resumir(recuperados)", "        print(\"Disponibles recuperados:\", capacidad - reservados)", "    else:", "        print(\"No se pudo comprobar la recuperación\")"];
  // Chapters 53–54: virtual files, record validation, JSON conversion and persistent state.
  const fileModeSources={lines:'T01\nT02\n',noend:'T01\nT02',empty:'',absent:null};
  function fileModeModel(source,mode,operation){
    const original=fileModeSources[source];
    const lines=['with open("talleres.txt", '+JSON.stringify(mode)+', encoding="utf-8") as archivo:'];
    if(operation==='write')lines.push('    print(archivo.write("T03\\n"))');
    else for(let i=0;i<(operation==='read'?2:3);i++)lines.push('    print(repr(archivo.'+operation+'()))');
    lines.push('print("Bloque terminado")');
    const m=loopFrames({original,file:original,handle:'No abierto',result:null,error:null});
    const absent=original===null;
    if(mode==='r'&&absent||mode==='x'&&!absent){
      const error=mode==='r'?'FileNotFoundError':'FileExistsError';
      m.add(1,'No se pudo abrir',mode==='r'?'El modo r exige que el archivo exista.':'El modo x impide reemplazar un archivo existente.',{error,done:true},null,lines.slice(1).map((_,i)=>i+2));
      return {lines,frames:m.frames};
    }
    let current=mode==='w'||mode==='x'||absent?'':original;
    m.add(1,'Abrir en modo '+mode,mode==='w'?'Se trunca el archivo al abrir, antes de ejecutar el cuerpo.':mode==='x'?'Se crea un archivo nuevo.':mode==='a'?(absent?'Se crea un archivo vacío para añadir.':'Se conserva todo el texto para añadir al final.'):'Se conserva el archivo y la lectura comienza al inicio.',{file:current,handle:'Abierto'});
    if((operation==='write'&&mode==='r')||(operation!=='write'&&mode!=='r')){
      m.add(2,'Operación no permitida','El modo de apertura no permite '+(operation==='write'?'escritura.':'lectura.'),{error:'UnsupportedOperation',result:'UnsupportedOperation'});
      m.add(1,'Salir de with por excepción','El objeto se cierra. Si w truncó el archivo al abrir, su contenido anterior no se recupera.',{handle:'Cerrado',done:true},null,lines.slice(2).map((_,i)=>i+3));
      return {lines,frames:m.frames};
    }
    if(operation==='write'){
      current+='T03\n';
      m.add(2,'Escribir cuatro caracteres','La escritura agrega T03 y un salto de línea; no agrega otro separador de manera automática.',{file:current,result:'4 caracteres'},'4');
    }else{
      let cursor=0;
      for(let i=2;i<lines.length;i++){
        let result;
        if(operation==='read'){result=current.slice(cursor);cursor=current.length;}
        else{const end=current.indexOf('\n',cursor);result=end<0?current.slice(cursor):current.slice(cursor,end+1);cursor+=result.length;}
        m.add(i,'Leer contenido restante',result===''?'Se alcanzó el final: se recibe una cadena vacía.':'Se obtiene el texto '+nestedRepr(result)+'. La posición de lectura avanza.',{result:nestedRepr(result)},nestedRepr(result));
      }
    }
    m.add(1,'Cerrar al salir de with','El bloque termina; se cierra el objeto archivo.',{handle:'Cerrado'});
    m.add(lines.length,'Terminar programa','La última instrucción exterior se ejecuta después del cierre.',{done:true},'Bloque terminado');
    return {lines,frames:m.frames};
  }
  const fileRecordSources={mixed:fileRecordMixed,valid:'T01;0\nT02;30\nT03;60',invalid:'\nT01;-1\nT99;10\nT03;dos\nT02;3;4',empty:'',absent:null};
  function fileRecordModel(source){
    const file=fileRecordSources[source],lines=fileRecordCode;
    function line(text){const i=lines.indexOf(text);if(i<0)throw Error('Línea no encontrada: '+text);return i+1;}
    const m=loopFrames({source:file,number:null,text:null,fields:null,minutes:null,valid:null,rejected:null,omitted:null,total:null,rows:[],error:null,summary:false});
    m.add(1,'Definir resumir_duraciones','Se establece la función de procesamiento.');
    m.add(line('try:'),'Iniciar try','El bloque principal llama a la función y controlará errores del archivo.');
    m.add(line('    validas, rechazadas, omitidas, total = resumir_duraciones("duraciones.txt")'),'Llamar a la función','Se abre un espacio local para procesar este archivo.');
    for(const [name,key] of [['validas','valid'],['rechazadas','rejected'],['omitidas','omitted'],['total','total'],['numero','number']])
      m.add(line('    '+name+' = 0'),'Inicializar '+name,'Cada recorrido comienza con el contador en cero.',{[key]:0});
    const open=line('    with open(ruta, "r", encoding="utf-8") as archivo:');
    if(file===null){
      m.add(open,'Archivo inexistente','La apertura en r produce FileNotFoundError.',{error:'FileNotFoundError'});
      m.add(line('except FileNotFoundError:'),'Manejar error','La función no completa el resumen; el flujo principal ejecuta el except.');
      m.add(line('    print("El archivo de duraciones no existe")'),'Informar ausencia','No se confunde con una colección vacía.',{done:true},'El archivo de duraciones no existe');
      return {lines,frames:m.frames};
    }
    m.add(open,'Abrir archivo','El archivo existe y puede leerse como texto UTF-8.');
    const rawLines=file.match(/[^\n]*\n|[^\n]+$/g)||[];
    for(let i=0;i<rawLines.length;i++){
      const raw=rawLines[i],number=i+1,text=raw.trim();
      m.add(line('        for linea in archivo:'),'Leer línea '+number,'Se obtiene '+nestedRepr(raw)+'.',{text:nestedRepr(raw),fields:null,minutes:null},null,[],true);
      m.add(line('            numero += 1'),'Actualizar número de línea','Se cuenta toda línea del archivo, incluso la vacía.',{number});
      m.add(line('            texto = linea.strip()'),'Limpiar extremos','texto queda como '+nestedRepr(text)+'.');
      m.add(line('            if texto == "":'),'Comprobar línea vacía','La condición es '+logicText(text==='')+'.');
      function row(result){
        return [...m.s.rows,{number,result,valid:m.s.valid,rejected:m.s.rejected,omitted:m.s.omitted,total:m.s.total}];
      }
      if(!text){
        m.add(line('                omitidas += 1'),'Contar línea omitida','No se valida como registro de datos.',{omitted:m.s.omitted+1});
        m.add(line('                omitidas += 1')+1,'Continuar al siguiente registro','La línea vacía no contribuye al total.',{rows:row('Omitida')});
        continue;
      }
      const fields=text.split(';');
      m.add(line('            partes = texto.split(";")'),'Separar campos','Se obtienen '+fields.length+' campos.',{fields:nestedRepr(fields)});
      m.add(line('            if len(partes) != 2:'),'Comprobar cantidad de campos','La condición es '+logicText(fields.length!==2)+'.');
      function reject(message){
        const n=line('                print("Línea", numero, "'+message+'")');
        m.add(n-1,'Contar rechazo','El registro no actualiza válidas ni el total.',{rejected:m.s.rejected+1});
        m.add(n,'Mostrar motivo','Se informa el número de línea y el problema.',{},'Línea '+number+' '+message);
        m.add(n+1,'Continuar recorrido','No se ejecuta el bloque de aceptación.',{rows:row(message)});
      }
      if(fields.length!==2){reject('Formato inválido');continue;}
      const code=fields[0].trim().toUpperCase(),minutes=teachingInteger(fields[1].trim());
      m.add(line('            codigo = partes[0].strip().upper()'),'Normalizar código','El código de esta línea es '+nestedRepr(code)+'.');
      m.add(line('            try:'),'Intentar convertir','La conversión se controla con try/except.');
      m.add(line('                minutos = int(partes[1].strip())'),'Convertir duración',minutes===null?'Se produce ValueError.':'La cadena se convierte en '+minutes+'.',{minutes});
      if(minutes===null){m.add(line('            except ValueError:'),'Manejar ValueError','Se rechaza el dato no convertible.');reject('Duración no entera');continue;}
      const accepted=['T01','T02','T03'].includes(code)&&minutes>=0&&minutes<=60;
      m.add(line('            if codigo not in ("T01", "T02", "T03") or not 0 <= minutos <= 60:'),'Validar datos','El código y la duración '+(accepted?'cumplen':'no cumplen')+' las reglas.');
      if(!accepted){reject('Datos fuera de regla');continue;}
      m.add(line('            validas += 1'),'Contar registro válido','Se acepta la línea.',{valid:m.s.valid+1});
      m.add(line('            total += minutos'),'Acumular duración','Solo se suma una duración válida.',{total:m.s.total+minutes});
      m.add(line('        for linea in archivo:'),'Registro completado','Se prepara la siguiente iteración.',{rows:row('Aceptada')});
    }
    m.add(line('        for linea in archivo:'),'Fin del recorrido','No quedan más líneas por leer; el bloque with se cierra.',{text:null,fields:null,minutes:null});
    m.add(line('    return validas, rechazadas, omitidas, total'),'Devolver indicadores','La lectura completa retorna los cuatro indicadores.',{summary:true});
    m.add(line('    validas, rechazadas, omitidas, total = resumir_duraciones("duraciones.txt")'),'Recibir resumen','Se asignan los valores devueltos en el programa principal.');
    m.add(line('else:'),'Ejecutar else del try','La lectura y el procesamiento se completaron.');
    for(const [label,key] of [['Válidas:','valid'],['Rechazadas:','rejected'],['Omitidas:','omitted'],['Total de minutos:','total']]){
      const varName={valid:'validas',rejected:'rechazadas',omitted:'omitidas',total:'total'}[key];
      m.add(line('    print("'+label+'", '+varName+')'),'Mostrar indicador','Se utiliza el resultado de la función.',{},label+' '+m.s[key]);
    }
    m.add(line('    if validas > 0:'),'Comprobar si existen válidos','Evita dividir entre cero.');
    if(m.s.valid>0){
      const average=m.s.total/m.s.valid,txt=Number.isInteger(average)?average.toFixed(1):String(average);
      m.add(line('        print("Promedio:", total / validas)'),'Mostrar promedio','Solo se divide entre los registros aceptados.',{done:true},'Promedio: '+txt);
    }else m.add(line('        print("Sin duraciones válidas")'),'Informar ausencia de válidos','No se calcula un promedio sin datos válidos.',{done:true},'Sin duraciones válidas');
    return {lines,frames:m.frames};
  }
  const jsonRoundSources={
    record:{expression:'{"nombre": "Fotografía", "activo": True, "observacion": None}',value:{nombre:'Fotografía',activo:true,observacion:null},type:'dict'},
    list:{expression:'[{"codigo": "T01", "reservados": 2}, {"codigo": "T02", "reservados": 0}]',value:[{codigo:'T01',reservados:2},{codigo:'T02',reservados:0}],type:'list'},
    tuple:{expression:'("T01", "T02")',value:['T01','T02'],type:'tuple'},
    keys:{expression:'{3: "tercero"}',value:{'3':'tercero'},type:'dict'},
    set:{expression:'{"T01", "T02"}',value:null,type:'set'}
  };
  function pythonJsonText(value,indent,ascii){
    function compact(x){
      if(Array.isArray(x))return '['+x.map(compact).join(', ')+']';
      if(x!==null&&typeof x==='object')return '{'+Object.entries(x).map(([k,v])=>JSON.stringify(k)+': '+compact(v)).join(', ')+'}';
      return JSON.stringify(x);
    }
    let text=indent===2?JSON.stringify(value,null,2):compact(value);
    if(ascii)text=text.replace(/[\u0080-\uffff]/g,ch=>'\\u'+ch.charCodeAt(0).toString(16).padStart(4,'0'));
    return text;
  }
  function jsonRoundModel(source,indent,ascii){
    const d=jsonRoundSources[source],original=source==='tuple'?"('T01', 'T02')":source==='keys'?"{3: 'tercero'}":source==='set'?"{'T01', 'T02'}":nestedRepr(d.value);
    const lines=['import json','datos = '+d.expression,'texto = json.dumps(datos, ensure_ascii='+logicText(ascii)+(indent===2?', indent=2':'')+')','print(texto)','recuperado = json.loads(texto)','print(repr(recuperado))','print(type(recuperado).__name__)'];
    const m=loopFrames({object:null,json:null,recovered:null,beforeType:null,afterType:null,error:null});
    m.add(1,'Importar json','El módulo permite serializar e interpretar documentos JSON.');
    m.add(2,'Crear objeto en Python','Se establece el valor y su tipo original.',{object:original,beforeType:d.type});
    if(source==='set'){
      m.add(3,'Tipo no serializable','Un conjunto no tiene una representación JSON directa. Se produce TypeError; no se asigna texto.',{error:'TypeError',done:true},null,[4,5,6,7]);
      return {lines,frames:m.frames};
    }
    const text=pythonJsonText(d.value,indent,ascii);
    m.add(3,'Serializar con dumps','Se construye una cadena de texto JSON. '+(source==='tuple'?'La tupla se representa como arreglo.':source==='keys'?'La clave entera se representa como texto.':'La estructura contiene tipos compatibles.'),{json:text});
    m.add(4,'Mostrar texto JSON','La cadena se imprime, pero todavía no se ha interpretado.',{},text);
    const recovered=JSON.parse(text),type=Array.isArray(recovered)?'list':'dict',repr=nestedRepr(recovered);
    m.add(5,'Deserializar con loads','Se crea un valor Python a partir del documento. No se recupera automáticamente la tupla ni la clave entera.',{recovered:repr,afterType:type});
    m.add(6,'Mostrar valor recuperado','La representación vuelve a utilizar las convenciones de Python.',{},repr);
    m.add(7,'Mostrar tipo recuperado','El tipo del valor reconstruido es '+type+'.',{done:true},type);
    return {lines,frames:m.frames};
  }
  function jsonCatalogFixture(source){
    let data=modularCatalog();
    if(source==='absent')return null;
    if(source==='emptydoc')return '';
    if(source==='syntax')return '[{"codigo": "T01",}]';
    if(source==='emptylist')data=[];
    if(source==='root')data={codigo:'T01',capacidad:4,reservados:2};
    if(source==='full')data[0].reservados=4;
    if(source==='bool')data[0].capacidad=true;
    if(source==='over')data[0].reservados=5;
    if(source==='duplicate')data[1].codigo='T01';
    return pythonJsonText(data,2,false)+'\n';
  }
  function validateJsonCatalog(data){
    if(!Array.isArray(data))return false;
    const seen=new Set();
    for(const r of data){
      if(r===null||Array.isArray(r)||typeof r!=='object'||Object.keys(r).sort().join(',')!=='capacidad,codigo,reservados')return false;
      const {codigo,capacidad,reservados}=r;
      if(typeof codigo!=='string'||!/^T[0-9]{2}$/.test(codigo)||seen.has(codigo))return false;
      if(!Number.isInteger(capacidad)||!Number.isInteger(reservados)||capacidad<0||reservados<0||reservados>capacidad)return false;
      seen.add(codigo);
    }
    return true;
  }
  function jsonVirtualLoad(file){
    if(file===null)return {status:'ausente',data:null};
    let data;
    try{data=JSON.parse(file);}catch(e){return {status:'formato_invalido',data:null};}
    if(!validateJsonCatalog(data))return {status:'datos_invalidos',data:null};
    return {status:'ok',data};
  }
  function jsonPersistenceModel(source,operation,code,qty){
    const original=jsonCatalogFixture(source),loaded=jsonVirtualLoad(original);
    const lines=[...jsonPersistenceDefinition,'','ejecutar("talleres.json", '+JSON.stringify(operation)+', '+JSON.stringify(code)+', '+qty+')'];
    const line=text=>{const i=lines.indexOf(text);if(i<0)throw Error('Línea no encontrada: '+text);return i+1;};
    const m=loopFrames({original,file:original,loadStatus:null,candidate:null,saved:null,availability:null,changed:false,accepted:null});
    function ret(n,detail){m.add(n,'Regresar de ejecutar',detail,{done:true});return {lines,frames:m.frames};}
    m.add(1,'Definir coordinador','Las funciones de reservas y almacenamiento se suponen ya importadas.');
    m.add(lines.length,'Llamar ejecutar','Se proporciona la ruta y la operación seleccionada.');
    m.add(line('    estado, talleres = cargar_catalogo(ruta)'),'Cargar catálogo',loaded.status==='ok'?'El documento se interpreta y supera todas las reglas.':loaded.status==='ausente'?'El archivo no existe.':loaded.status==='formato_invalido'?'El documento no se puede interpretar como JSON.':'El JSON se interpreta, pero no cumple el esquema.',{loadStatus:loaded.status});
    m.add(line('    if operacion == "crear":'),'Comprobar creación','La condición es '+logicText(operation==='crear')+'.');
    if(operation==='crear'){
      m.add(line('        if estado != "ausente":'),'Comprobar ausencia','Solo se permite crear cuando el estado es ausente.');
      if(loaded.status!=='ausente'){
        const n=line('            print("No se reemplaza un archivo existente o inaccesible")');
        m.add(n,'Rechazar creación','El archivo no se abre para escritura.',{saved:'No intentado'},'No se reemplaza un archivo existente o inaccesible');
        return ret(n+1,'No se altera el documento inicial.');
      }
      const records=modularCatalog();
      m.add(line('        talleres = ['),'Preparar catálogo inicial','Se construye el catálogo nuevo.',{candidate:records});
      m.add(line('        if guardar_catalogo(ruta, talleres, "x"):'),'Crear sin reemplazar','La validación y serialización se completan; x crea el archivo nuevo.',{file:pythonJsonText(records,2,false)+'\n',saved:'Confirmado',changed:true});
      m.add(line('            print("Catálogo inicial guardado")'),'Confirmar creación','La escritura y su cierre terminaron correctamente.',{},'Catálogo inicial guardado');
      return ret(line('            print("No se pudo crear el catálogo")')+1,'El catálogo nuevo permanece en el archivo.');
    }
    m.add(line('    if estado != "ok":'),'Comprobar carga','Solo un catálogo con estado ok puede recibir movimientos.');
    if(loaded.status!=='ok'){
      const n=line('        print("Carga rechazada:", estado)');
      m.add(n,'Detener movimiento','No se usa un catálogo vacío de reemplazo ni se abre el archivo en w.',{saved:'No intentado'},'Carga rechazada: '+loaded.status);
      return ret(n+1,'El contenido inicial permanece intacto.');
    }
    m.add(line('    candidato = []'),'Preparar candidato','Se construirá una colección independiente de registros planos.',{candidate:[]});
    loaded.data.forEach((r,i)=>{
      m.add(line('    for taller in talleres:'),'Recorrer catálogo','Se considera el registro '+r.codigo+'.',{},null,[],true);
      m.add(line('        candidato.append(taller.copy())'),'Copiar registro','El diccionario copiado puede modificarse sin alterar el original.',{candidate:[...m.s.candidate,{...r}]});
    });
    const result=modularTransition(m.s.candidate,code,qty,operation);
    m.add(line('    aceptado, mensaje = reservas.actualizar_reserva('),'Aplicar regla de negocio','La función '+(result.accepted?'acepta el movimiento y actualiza el candidato.':'rechaza la solicitud sin modificarlo.'),{candidate:result.records,accepted:result.accepted});
    m.add(line('    if not aceptado:'),'Comprobar resultado','El retorno aceptado es '+logicText(result.accepted)+'.');
    if(!result.accepted){
      const n=line('        print("Movimiento rechazado:", mensaje)');
      m.add(n,'Informar rechazo','No se realiza un guardado.',{saved:'No intentado'},'Movimiento rechazado: '+result.reason);
      return ret(n+1,'Se conserva el documento inicial.');
    }
    m.add(line('    if guardar_catalogo(ruta, candidato):'),'Guardar candidato','Se valida el esquema, se serializa el documento completo y se escribe en w. La simulación supone que el cierre es exitoso.',{file:pythonJsonText(result.records,2,false)+'\n',saved:'Confirmado',changed:true});
    m.add(line('        talleres = candidato'),'Adoptar nuevo estado','El candidato se reconoce como la versión guardada.');
    m.add(line('        print("Guardado confirmado")'),'Confirmar guardado','La confirmación ocurre después del cierre.',{},'Guardado confirmado');
    const recovered=jsonVirtualLoad(m.s.file);
    m.add(line('    estado, recuperados = cargar_catalogo(ruta)'),'Recuperar de nuevo','Se abre e interpreta el archivo escrito. Se vuelve a validar.',{loadStatus:recovered.status});
    m.add(line('    if estado == "ok":'),'Comprobar recuperación','La segunda carga se completó correctamente.');
    const totals=modularTotals(recovered.data);
    m.add(line('        capacidad, reservados = reservas.resumir(recuperados)'),'Calcular disponibilidad','El resumen se calcula a partir de los datos recuperados.',{availability:totals.available});
    m.add(line('        print("Disponibles recuperados:", capacidad - reservados)'),'Mostrar resultado recuperado','La comprobación del archivo usa la versión persistida.',{done:true},'Disponibles recuperados: '+totals.available);
    return {lines,frames:m.frames};
  }
  function displayVirtualFile(value,repr=false){
    return value===null?'No existe':repr?nestedRepr(value):value===''?'Archivo vacío (0 caracteres)':value;
  }
  if($('#sim-python-file-modes')){
    const source=$('#pfilemode-initial'),mode=$('#pfilemode-mode'),op=$('#pfilemode-operation');
    installLoopFrames('pfilemode',()=>fileModeModel(source.value,mode.value,op.value),[source,mode,op],s=>{
      $('#pfilemode-initial-view').textContent=displayVirtualFile(s.original,true);
      $('#pfilemode-file-view').textContent=displayVirtualFile(s.file,true);
      loopMemory('pfilemode',s,['handle','result']);
      loopVerdict('pfilemode',s.error?s.error+(s.done?': recorrido terminado.':' : se saldrá del bloque with.'):s.done?'Programa terminado; el contenido final permanece en el archivo virtual.':'Observa el estado del archivo y el modo de apertura.',s.done&&!s.error,!!s.error);
    });
  }
  if($('#sim-python-file-records')){
    const source=$('#pfilerec-source');
    installLoopFrames('pfilerec',()=>fileRecordModel(source.value),[source],s=>{
      $('#pfilerec-source-view').textContent=displayVirtualFile(s.source,true);
      loopMemory('pfilerec',s,['number','text','fields','minutes','valid','rejected','omitted','total']);
      const body=$('#pfilerec-table');body.replaceChildren();
      s.rows.forEach((r,i)=>appendLogicRow(body,[r.number,r.result,r.valid,r.rejected,r.omitted,r.total],i===s.rows.length-1,r.result!=='Aceptada'&&r.result!=='Omitida'));
      loopVerdict('pfilerec',s.error?'FileNotFoundError: no se obtuvo un resumen.':s.done?'Resumen completo: '+s.valid+' válidas, '+s.rejected+' rechazadas y '+s.omitted+' omitidas.':'Los campos y la duración mostrados corresponden únicamente a la línea actual.',s.done&&!s.error,!!s.error);
    });
  }
  if($('#sim-python-json-roundtrip')){
    const source=$('#pjsonround-source'),indent=$('#pjsonround-indent'),ascii=$('#pjsonround-ascii');
    installLoopFrames('pjsonround',()=>jsonRoundModel(source.value,Number(indent.value),ascii.value==='true'),[source,indent,ascii],s=>{
      for(const key of ['object','json','recovered'])$('#pjsonround-'+key).textContent=s[key]===null?'—':s[key];
      $('#pjsonround-before-type').textContent=s.beforeType===null?'—':s.beforeType;
      $('#pjsonround-after-type').textContent=s.afterType===null?'—':s.afterType;
      loopVerdict('pjsonround',s.error?'TypeError: el conjunto no es directamente serializable.':s.done?(source.value==='tuple'?'La tupla se recuperó como lista.':source.value==='keys'?'La clave entera se recuperó como cadena.':'Los tipos y valores de los datos compatibles se recuperaron.'):'Compara el objeto Python con el documento de texto.',s.done&&!s.error,!!s.error);
    });
  }
  if($('#sim-python-json-persistence')){
    const source=$('#pjsonpersist-source'),op=$('#pjsonpersist-operation'),code=$('#pjsonpersist-code-input'),qty=$('#pjsonpersist-qty');
    installLoopFrames('pjsonpersist',()=>jsonPersistenceModel(source.value,op.value,code.value,Number(qty.value)),[source,op,code,qty],s=>{
      $('#pjsonpersist-initial-view').textContent=displayVirtualFile(s.original);
      $('#pjsonpersist-current-view').textContent=displayVirtualFile(s.file);
      $('#pjsonpersist-load-status').textContent=s.loadStatus===null?'—':s.loadStatus;
      $('#pjsonpersist-candidate').textContent=s.candidate===null?'—':s.candidate.length?s.candidate.map(r=>r.codigo+': '+r.reservados).join(' · '):'[]';
      loopMemory('pjsonpersist',s,['saved','availability']);
      loopVerdict('pjsonpersist',s.done?(s.changed?'Guardado confirmado en el archivo virtual.':'No se intentó escribir: el archivo inicial se conserva.'):s.saved==='Confirmado'?'Guardado confirmado.':'Observa cuándo se permite y cuándo se evita la escritura.',s.done&&s.changed,s.done&&!s.changed);
    });
  }
  // Chapters 55–56: debug traces, fixed test expectations and controlled refactoring.
  const debugReserveFunctions={"mutation":"def reservar(taller, cantidad):\n    if cantidad <= 0:\n        return False\n    taller[\"reservados\"] += cantidad\n    if taller[\"reservados\"] > taller[\"capacidad\"]:\n        return False\n    return True","boundary":"def reservar(taller, cantidad):\n    if cantidad <= 0:\n        return False\n    nuevo_total = taller[\"reservados\"] + cantidad\n    if nuevo_total >= taller[\"capacidad\"]:\n        return False\n    taller[\"reservados\"] = nuevo_total\n    return True","fixed":"def reservar(taller, cantidad):\n    if cantidad <= 0:\n        return False\n    nuevo_total = taller[\"reservados\"] + cantidad\n    if nuevo_total > taller[\"capacidad\"]:\n        return False\n    taller[\"reservados\"] = nuevo_total\n    return True"};
  const reservationTests=[["N1","normal","Reserva con espacio",4,1,1,true,2],["N2","normal","Reserva desde cero",4,0,2,true,2],["L1","limite","Cantidad mínima",4,2,1,true,3],["L2","limite","Completar capacidad",4,2,2,true,4],["L3","limite","Un cupo por encima",4,2,3,false,2],["L4","limite","Taller lleno",4,4,1,false,4],["L5","limite","Capacidad cero",0,0,1,false,0],["I1","invalido","Cantidad cero",4,2,0,false,2],["I2","invalido","Cantidad negativa",4,2,-1,false,2]];
  const refactorFunctions={"original":"def resumir_disponibilidad(talleres):\n    a = 0\n    b = 0\n    for t in talleres:\n        a = a + t[\"capacidad\"] - t[\"reservados\"]\n    for t in talleres:\n        if t[\"capacidad\"] - t[\"reservados\"] == 0:\n            b = b + 1\n    return a, b","refactor":"def resumir_disponibilidad(talleres):\n    disponibles = 0\n    completos = 0\n\n    for taller in talleres:\n        cupos_libres = taller[\"capacidad\"] - taller[\"reservados\"]\n        disponibles += cupos_libres\n\n        if cupos_libres == 0:\n            completos += 1\n\n    return disponibles, completos"};
  const refactorCatalogs={"mixed":[{"codigo":"T01","capacidad":4,"reservados":2},{"codigo":"T02","capacidad":3,"reservados":0},{"codigo":"T03","capacidad":2,"reservados":2}],"empty":[],"full":[{"codigo":"T01","capacidad":4,"reservados":4},{"codigo":"T02","capacidad":3,"reservados":3}],"available":[{"codigo":"T01","capacidad":4,"reservados":0},{"codigo":"T02","capacidad":3,"reservados":1}],"zero":[{"codigo":"T01","capacidad":0,"reservados":0}]};
  const duplicateRuleTemplate="def consultar(taller, cantidad):\n    libres = taller[\"capacidad\"] - taller[\"reservados\"]\n    return 1 <= cantidad <= 12345 and cantidad <= libres\n\n\ndef reservar(taller, cantidad):\n    libres = taller[\"capacidad\"] - taller[\"reservados\"]\n    if 1 <= cantidad <= 67890 and cantidad <= libres:\n        taller[\"reservados\"] += cantidad\n        return True\n    return False";
  const sharedRuleTemplate="MAXIMO_POR_SOLICITUD = 12345\n\n\ndef cupos_disponibles(taller):\n    return taller[\"capacidad\"] - taller[\"reservados\"]\n\n\ndef solicitud_valida(taller, cantidad):\n    return (1 <= cantidad <= MAXIMO_POR_SOLICITUD\n            and cantidad <= cupos_disponibles(taller))\n\n\ndef consultar(taller, cantidad):\n    return solicitud_valida(taller, cantidad)\n\n\ndef reservar(taller, cantidad):\n    if not solicitud_valida(taller, cantidad):\n        return False\n    taller[\"reservados\"] += cantidad\n    return True";
  const debugInitialStates={partial:[4,2],empty:[4,0],full:[4,4],zero:[0,0]};
  function expectedReserve(capacity,initial,qty){
    const accepted=qty>0&&qty<=capacity-initial;
    return {accepted,reserved:initial+(accepted?qty:0)};
  }
  function debugReserveModel(variant,capacity,before,qty){
    const lines=(debugReserveFunctions[variant]+'\n\ntaller = {"capacidad": '+capacity+', "reservados": '+before+'}\nresultado = reservar(taller, '+qty+')\nprint("Aceptada:", resultado)\nprint("Reservados:", taller["reservados"])').split('\n');
    const line=t=>{const i=lines.indexOf(t);if(i<0)throw Error('Línea no encontrada: '+t);return i+1;};
    const m=loopFrames({capacity,requested:qty,before,reserved:null,candidate:null,returned:null,expected:expectedReserve(capacity,before,qty)});
    m.add(1,'Definir reservar','Se define la función; su cuerpo todavía no se ejecuta.');
    m.add(lines.length-3,'Crear el diccionario','Se establece el registro inicial.',{reserved:before});
    m.add(lines.length-2,'Llamar a reservar','Se entrega una referencia al diccionario y la cantidad.');
    const invalid=qty<=0;
    m.add(line('    if cantidad <= 0:'),'Comprobar cantidad positiva','cantidad <= 0 → '+logicText(invalid),{},null,invalid?[]:[3]);
    let accepted;
    if(invalid){
      accepted=false;
      m.add(3,'Rechazar cantidad','No se modifica el registro.',{returned:false},null,lines.slice(3,debugReserveFunctions[variant].split('\n').length).map((_,i)=>i+4));
    }else if(variant==='mutation'){
      m.add(line('    taller["reservados"] += cantidad'),'Modificar antes de validar','El diccionario cambia de '+before+' a '+(before+qty)+' antes de comprobar el límite.',{reserved:before+qty});
      const over=m.s.reserved>capacity;
      m.add(line('    if taller["reservados"] > taller["capacidad"]:'),'Comprobar capacidad','La condición es '+logicText(over)+'.',{},null,over?[]:[6]);
      accepted=!over;
      m.add(over?6:7,over?'Rechazar sin revertir':'Aceptar reserva',over?'El retorno False no deshace el cambio ya realizado.':'La modificación respeta la capacidad.',{returned:accepted},null,over?[7]:[]);
    }else{
      m.add(line('    nuevo_total = taller["reservados"] + cantidad'),'Calcular un candidato','La variable local recibe '+(before+qty)+'; el registro sigue intacto.',{candidate:before+qty});
      const op=variant==='boundary'?'>=':'>',over=variant==='boundary'?m.s.candidate>=capacity:m.s.candidate>capacity;
      m.add(line('    if nuevo_total '+op+' taller["capacidad"]:'),'Comprobar el límite',m.s.candidate+' '+op+' '+capacity+' → '+logicText(over),{},null,over?[]:[6]);
      accepted=!over;
      if(over){
        m.add(6,'Rechazar sin modificar',variant==='boundary'&&m.s.candidate===capacity?'El límite exacto fue rechazado incorrectamente.':'El registro conserva su valor anterior.',{returned:false},null,[7,8]);
      }else{
        m.add(7,'Confirmar nuevo total','La asignación ocurre solo después de validar.',{reserved:m.s.candidate});
        m.add(8,'Aceptar reserva','Se devuelve True.',{returned:true});
      }
    }
    m.add(lines.length-2,'Regresar de la función','La llamada recibe '+logicText(accepted)+'; el objeto compartido conserva los cambios realizados.');
    m.add(lines.length-1,'Mostrar retorno','Se muestra el booleano.',{},'Aceptada: '+logicText(accepted));
    m.add(lines.length,'Mostrar estado final','Se comprueba también el diccionario.',{done:true},'Reservados: '+m.s.reserved);
    return {lines,frames:m.frames};
  }
  function debugTestModel(variant,group){
    const tests=reservationTests.filter(test=>group==='all'||test[1]===group);
    return tests.map(([id,kind,name,capacity,initial,qty,accepted,reserved])=>{
      const result=debugReserveModel(variant,capacity,initial,qty).frames.at(-1);
      const returnOK=result.returned===accepted,stateOK=result.reserved===reserved;
      return {id,kind,name,capacity,initial,qty,accepted,reserved,actualAccepted:result.returned,actualReserved:result.reserved,returnOK,stateOK,passed:returnOK&&stateOK};
    });
  }
  const refactorExpected={mixed:[5,1],empty:[0,0],full:[0,2],available:[6,0],zero:[0,1]};
  function refactorModel(dataset){
    const input=refactorCatalogs[dataset],expected=refactorExpected[dataset];
    const original=input.map(record=>({...record})),refactored=input.map(record=>({...record}));
    let a=0,b=0,disponibles=0,completos=0;
    const originalRows=[],refactorRows=[];
    for(const t of original){
      const libres=t.capacidad-t.reservados;
      a+=libres;originalRows.push([1,t.codigo,libres,a,b]);
    }
    for(const t of original){
      const libres=t.capacidad-t.reservados;
      if(libres===0)b++;
      originalRows.push([2,t.codigo,libres,a,b]);
    }
    for(const taller of refactored){
      const libres=taller.capacidad-taller.reservados;
      disponibles+=libres;if(libres===0)completos++;
      refactorRows.push([1,taller.codigo,libres,disponibles,completos]);
    }
    return {input,expected,originalRows,refactorRows,originalResult:[a,b],refactorResult:[disponibles,completos],originalUnchanged:JSON.stringify(original)===JSON.stringify(input),refactorUnchanged:JSON.stringify(refactored)===JSON.stringify(input)};
  }
  function duplicatedRuleCode(limit,change){return duplicateRuleTemplate.replace('12345',String(limit)).replace('67890',String(change==='both'?limit:3));}
  function sharedRuleCode(limit){return sharedRuleTemplate.replace('12345',String(limit));}
  function maintainedRuleModel(limit,avail,qty,change){
    const capacity=8,before=capacity-avail,expected=qty>0&&qty<=limit&&qty<=avail;
    // Separate records reflect the fact that the two implementations run with the same initial data.
    const dup={capacidad:capacity,reservados:before},shared={capacidad:capacity,reservados:before};
    const dConsult=1<=qty&&qty<=limit&&qty<=dup.capacidad-dup.reservados;
    const dAfterConsult=dup.reservados;
    const reserveLimit=change==='both'?limit:3,dReserve=1<=qty&&qty<=reserveLimit&&qty<=dup.capacidad-dup.reservados;
    if(dReserve)dup.reservados+=qty;
    const sValid=t=>1<=qty&&qty<=limit&&qty<=t.capacidad-t.reservados;
    const sConsult=sValid(shared),sAfterConsult=shared.reservados,sReserve=sValid(shared);
    if(sReserve)shared.reservados+=qty;
    const expectedReserved=before+(expected?qty:0);
    const rows=[
      {label:'Regla repetida',consult:dConsult,afterConsult:dAfterConsult,reserve:dReserve,reserved:dup.reservados},
      {label:'Regla compartida',consult:sConsult,afterConsult:sAfterConsult,reserve:sReserve,reserved:shared.reservados}
    ].map(r=>({...r,passed:r.consult===expected&&r.afterConsult===before&&r.reserve===expected&&r.reserved===expectedReserved}));
    return {capacity,before,expected,expectedReserved,rows,duplicate:duplicatedRuleCode(limit,change),shared:sharedRuleCode(limit)};
  }
  const reservePair=(accepted,reserved)=>'('+logicText(accepted)+', '+reserved+')';
  const qualityTuple=values=>'('+values.join(', ')+')';
  if($('#sim-python-debug-reservation')){
    const variant=$('#pdebugreserve-variant'),state=$('#pdebugreserve-state'),qty=$('#pdebugreserve-qty');
    installLoopFrames('pdebugreserve',()=>debugReserveModel(variant.value,...debugInitialStates[state.value],Number(qty.value)),[variant,state,qty],s=>{
      loopMemory('pdebugreserve',s,['capacity','requested','before','reserved','candidate','returned']);
      $('#pdebugreserve-expected').textContent=reservePair(s.expected.accepted,s.expected.reserved);
      $('#pdebugreserve-observed').textContent=s.returned===null?'Pendiente':reservePair(s.returned,s.reserved);
      const returnOK=s.returned===s.expected.accepted,stateOK=s.reserved===s.expected.reserved;
      loopVerdict('pdebugreserve',s.done?(returnOK&&stateOK?'La prueba coincide: retorno y estado correctos.':'Diferencia en '+(!returnOK&&!stateOK?'retorno y estado final':!returnOK?'el retorno':'el estado final')+'.'):'Observa el estado después de cada instrucción.',s.done&&returnOK&&stateOK,s.done&&!(returnOK&&stateOK));
    });
  }
  if($('#sim-python-test-reservation')){
    const variant=$('#ptestreserve-variant'),group=$('#ptestreserve-group');
    function render(run=false){
      const cases=debugTestModel(variant.value,group.value),body=$('#ptestreserve-table');body.replaceChildren();
      $('#ptestreserve-code').textContent=debugReserveFunctions[variant.value];
      const passed=cases.filter(c=>c.passed).length;
      loopMemory('ptestreserve',{count:run?cases.length:0,passed:run?passed:0,failed:run?cases.length-passed:0},['count','passed','failed']);
      cases.forEach(c=>{
        const verdict=c.passed?'OK':!c.returnOK&&!c.stateOK?'Fallo: retorno y estado':!c.returnOK?'Fallo: retorno':'Fallo: estado';
        appendLogicRow(body,[c.id+' · '+c.name,qualityTuple([c.capacity,c.initial]),c.qty,reservePair(c.accepted,c.reserved),run?reservePair(c.actualAccepted,c.actualReserved):'Pendiente',run?verdict:'—'],false,run&&!c.passed);
      });
      loopVerdict('ptestreserve',run?(passed===cases.length?'Todos los casos seleccionados coinciden con lo esperado. Esto no demuestra que el programa sea correcto para todos los casos posibles.':(cases.length-passed)+' caso(s) difieren de las expectativas. Revisa qué parte del resultado no coincide.'):'Selecciona los casos y ejecuta la comparación.',run&&passed===cases.length,run&&passed!==cases.length);
    }
    [variant,group].forEach(el=>el.addEventListener('change',()=>render()));
    $('#ptestreserve-run').addEventListener('click',()=>render(true));$('#ptestreserve-reset').addEventListener('click',()=>render());render();
  }
  if($('#sim-python-refactoring')){
    const dataset=$('#prefactor-dataset');
    function render(run=false){
      const m=refactorModel(dataset.value);
      $('#prefactor-dataset-view').textContent=JSON.stringify(m.input,null,2);
      $('#prefactor-original-code').textContent=refactorFunctions.original;
      $('#prefactor-refactor-code').textContent=refactorFunctions.refactor;
      for(const mode of ['original','refactor']){
        const body=$('#prefactor-'+mode+'-table');body.replaceChildren();
        const rows=m[mode+'Rows'];
        if(run&&rows.length)rows.forEach((row,i)=>appendLogicRow(body,row,i===rows.length-1));
        else appendLogicRow(body,[run?'Sin visitas':'Pendiente','—','—','—','—'],false);
        $('#prefactor-'+mode+'-visits').textContent=run?String(rows.length):'—';
        $('#prefactor-'+mode+'-result').textContent=run?qualityTuple(m[mode+'Result']):'—';
      }
      $('#prefactor-expected').textContent='Resultado esperado: '+qualityTuple(m.expected)+' · Catálogo sin cambios.';
      const ok=JSON.stringify(m.originalResult)===JSON.stringify(m.expected)&&JSON.stringify(m.refactorResult)===JSON.stringify(m.expected)&&m.originalUnchanged&&m.refactorUnchanged;
      loopVerdict('prefactor',run?(ok?'Ambas versiones retornan lo esperado y mantienen el catálogo. Visitas a registros: '+m.originalRows.length+' y '+m.refactorRows.length+'.':'Se detectó una diferencia que requiere investigación.'):'Ejecuta la comparación para observar el recorrido y el retorno.',run&&ok,run&&!ok);
    }
    dataset.addEventListener('change',()=>render());$('#prefactor-run').addEventListener('click',()=>render(true));$('#prefactor-reset').addEventListener('click',()=>render());render();
  }
  if($('#sim-python-maintain-rule')){
    const limit=$('#prulechange-limit'),avail=$('#prulechange-avail'),qty=$('#prulechange-qty'),change=$('#prulechange-change');
    function render(run=false){
      const m=maintainedRuleModel(Number(limit.value),Number(avail.value),Number(qty.value),change.value),body=$('#prulechange-table');
      $('#prulechange-duplicate-code').textContent=m.duplicate;$('#prulechange-shared-code').textContent=m.shared;
      loopMemory('prulechange',{capacity:m.capacity,before:m.before,expected:logicText(m.expected)},['capacity','before','expected']);
      body.replaceChildren();
      m.rows.forEach(r=>appendLogicRow(body,[r.label,run?logicText(r.consult):'Pendiente',run?logicText(r.reserve):'Pendiente',run?r.reserved:'—',run?(r.passed?'Sí':'No'):'—'],false,run&&!r.passed));
      const ok=m.rows.every(r=>r.passed);
      loopVerdict('prulechange',run?(ok?'Ambos diseños coinciden con el requerimiento en este caso. La versión compartida solo necesita cambiar una constante.':'La versión duplicada no aplica uniformemente el requerimiento en este caso. Comprueba las dos condiciones y el estado que resulta.'):'Comprueba si la consulta y la reserva respetan la regla seleccionada.',run&&ok,run&&!ok);
    }
    [limit,avail,qty,change].forEach(el=>el.addEventListener('change',()=>render()));
    $('#prulechange-run').addEventListener('click',()=>render(true));$('#prulechange-reset').addEventListener('click',()=>render());render();
  }

  const finalStartupDefinition="def iniciar_catalogo(ruta):\n    estado, talleres = cargar_catalogo(ruta)\n\n    if estado == \"ok\":\n        print(\"Catálogo recuperado\")\n        return talleres\n\n    if estado != \"ausente\":\n        print(\"Carga rechazada:\", estado)\n        print(\"Revise el archivo; no se reemplazará\")\n        return None\n\n    print(\"No existe el archivo\")\n    decision = input(\"¿Crear catálogo vacío? (s/n): \").strip().lower()\n    while decision not in (\"s\", \"n\"):\n        decision = input(\"Escriba s o n: \").strip().lower()\n\n    if decision == \"n\":\n        print(\"Inicio cancelado\")\n        return None\n\n    talleres = []\n    if guardar_catalogo(ruta, talleres, \"x\"):\n        print(\"Catálogo vacío creado\")\n        return talleres\n\n    print(\"No se pudo crear el catálogo; revise el archivo\")\n    return None";
  const finalStartupFixtures={"valid":"[\n  {\n    \"codigo\": \"T01\",\n    \"capacidad\": 4,\n    \"reservados\": 2\n  },\n  {\n    \"codigo\": \"T02\",\n    \"capacidad\": 3,\n    \"reservados\": 0\n  },\n  {\n    \"codigo\": \"T03\",\n    \"capacidad\": 2,\n    \"reservados\": 2\n  }\n]\n","empty":"[]\n","absent":null,"zerochars":"","syntax":"[{\"codigo\": \"T01\",]","schema":"[{\"codigo\": \"T01\", \"capacidad\": 4, \"reservados\": 5}]\n","duplicate":"[{\"codigo\": \"T01\", \"capacidad\": 4, \"reservados\": 1}, {\"codigo\": \"T01\", \"capacidad\": 2, \"reservados\": 0}]\n","unreadable":null};
  const finalMenuLines=["1. Listar talleres","2. Registrar taller","3. Reservar cupos","4. Liberar reservas","5. Mostrar resumen","6. Salir"];
  // Chapter 57: bounded startup paths and a persistent educational session.
  function finalStartupModel(source,decision,save){
    const original=finalStartupFixtures[source],unreadable=source==='unreadable';
    const loaded=unreadable?{status:'lectura_fallida',data:null}:jsonVirtualLoad(original);
    const lines=(finalStartupDefinition+'\n\nresultado = iniciar_catalogo("talleres.json")').split('\n');
    const line=(text,after=0)=>{const i=lines.indexOf(text,after);if(i<0)throw Error('Línea no encontrada: '+text);return i+1;};
    const m=loopFrames({source,original,file:original,unreadable,load:null,choice:null,returned:null,returnedData:null,menu:null,changed:false});
    m.add(1,'Definir iniciar_catalogo','La definición queda disponible, sin abrir todavía ningún archivo.');
    m.add(lines.length,'Llamar a la función','Se entrega la ruta talleres.json.');
    m.add(line('    estado, talleres = cargar_catalogo(ruta)'),'Cargar y validar','La carga retorna '+loaded.status+'.',{load:loaded.status});
    m.add(line('    if estado == "ok":'),'Comprobar carga válida','La condición es '+logicText(loaded.status==='ok')+'.');
    function finish(n,data,detail){
      m.add(n,'Retornar a la llamada',detail,{returned:data===null?'None':data.length===0?'[]':'Lista de '+data.length+' talleres',returnedData:data});
      m.add(lines.length,'Comprobar el resultado','El programa principal '+(data===null?'se detendría: no hay catálogo disponible.':'podría iniciar el menú incluso si la lista está vacía.'),{menu:data!==null,done:true});
      return {lines,frames:m.frames};
    }
    if(loaded.status==='ok'){
      m.add(line('        print("Catálogo recuperado")'),'Informar recuperación','No es necesario crear ni reemplazar el archivo.',{},'Catálogo recuperado');
      return finish(line('        return talleres'),loaded.data,'La función retorna la lista recuperada.');
    }
    m.add(line('    if estado != "ausente":'),'Distinguir otros fallos','La condición es '+logicText(loaded.status!=='ausente')+'.');
    if(loaded.status!=='ausente'){
      m.add(line('        print("Carga rechazada:", estado)'),'Informar el estado','No se intenta crear ni escribir un archivo.',{},'Carga rechazada: '+loaded.status);
      m.add(line('        print("Revise el archivo; no se reemplazará")'),'Informar revisión','Se conserva el documento inicial si existe.',{},'Revise el archivo; no se reemplazará');
      return finish(line('        return None'),null,'Retorno None: no es posible iniciar el menú.');
    }
    m.add(line('    print("No existe el archivo")'),'Informar ausencia','Solo en este caso se ofrece una creación explícita.',{},'No existe el archivo');
    const first=decision==='retry'?'tal vez':decision;
    m.add(line('    decision = input("¿Crear catálogo vacío? (s/n): ").strip().lower()'),'Solicitar decisión','Se lee y normaliza la respuesta.',{choice:first},'¿Crear catálogo vacío? (s/n): '+first);
    m.add(line('    while decision not in ("s", "n"):'),'Comprobar respuesta','La condición es '+logicText(decision==='retry')+'.');
    if(decision==='retry'){
      m.add(line('        decision = input("Escriba s o n: ").strip().lower()'),'Volver a pedir decisión','La primera respuesta no es válida; se representa una segunda entrada s.',{choice:'s'},'Escriba s o n: s');
      m.add(line('    while decision not in ("s", "n"):'),'Comprobar nueva entrada','Ahora la condición es False.');
    }
    m.add(line('    if decision == "n":'),'Comprobar cancelación','La condición es '+logicText(decision==='n')+'.');
    if(decision==='n'){
      const n=line('        print("Inicio cancelado")');
      m.add(n,'Cancelar inicio','El archivo no se crea.',{},'Inicio cancelado');
      return finish(n+1,null,'El catálogo no se inicializa.');
    }
    m.add(line('    talleres = []'),'Preparar colección inicial','La lista vacía cumple el esquema.');
    const ok=save==='ok';
    m.add(line('    if guardar_catalogo(ruta, talleres, "x"):'),'Intentar crear archivo','El guardado en x '+(ok?'se completa y crea un documento que contiene [].':'falla antes de crear un documento.'),{file:ok?'[]\n':original,changed:ok});
    if(ok){
      const n=line('        print("Catálogo vacío creado")');
      m.add(n,'Confirmar creación','Se informa el guardado exitoso.',{},'Catálogo vacío creado');
      return finish(n+1,[],'El catálogo vacío es válido.');
    }
    const n=line('    print("No se pudo crear el catálogo; revise el archivo")');
    m.add(n,'Informar falla de creación','No se adopta un catálogo como confirmado.',{},'No se pudo crear el catálogo; revise el archivo');
    return finish(n+1,null,'Se termina sin iniciar la sesión.');
  }
  function finalCatalogTransition(records,operation,code,qty){
    const candidate=records.map(record=>({...record})),taller=candidate.find(r=>r.codigo===code);
    let accepted=false,reason;
    if(operation==='registrar'){
      if(!/^T[0-9]{2}$/.test(code))reason='Código inválido';
      else if(taller)reason='El código ya existe';
      else if(qty<0)reason='La capacidad no puede ser negativa';
      else{
        candidate.push({codigo:code,capacidad:qty,reservados:0});
        accepted=true;reason='Taller registrado';
      }
    }else if(operation==='reservar'){
      if(!taller)reason='Taller inexistente';
      else if(qty<1||qty>3)reason='La cantidad debe estar entre 1 y 3';
      else if(qty>taller.capacidad-taller.reservados)reason='Cupos insuficientes';
      else{taller.reservados+=qty;accepted=true;reason='Reserva realizada';}
    }else if(operation==='liberar'){
      if(!taller)reason='Taller inexistente';
      else if(qty<=0)reason='La cantidad debe ser positiva';
      else if(qty>taller.reservados)reason='No hay tantas reservas para liberar';
      else{taller.reservados-=qty;accepted=true;reason='Reservas liberadas';}
    }else reason='Operación no reconocida';
    return {candidate,accepted,reason};
  }
  function finalCatalogTotals(records){
    let capacity=0,reserved=0,full=0;
    for(const taller of records){
      capacity+=taller.capacidad;reserved+=taller.reservados;
      if(taller.capacidad-taller.reservados===0)full++;
    }
    return {capacity,reserved,available:capacity-reserved,full};
  }
  const finalSessionPrompt={
    option:'Opción: ',code:'Código (T y dos dígitos): ',
    registrar:'Capacidad: ',reservar:'Cantidad a reservar: ',liberar:'Cantidad a liberar: '
  };
  function finalSessionStart(file){
    const loaded=jsonVirtualLoad(file);
    if(loaded.status!=='ok')throw Error('El simulador de sesión necesita un catálogo válido.');
    return {records:loaded.data,file,uncertain:false,phase:'option',option:null,operation:null,code:null,last:'Catálogo recuperado',candidate:null,log:['Catálogo recuperado',...finalMenuLines],history:[]};
  }
  function finalSessionInput(previous,raw,save='ok'){
    if(previous.phase==='done'||previous.phase==='halt')return previous;
    const s={...previous,log:[...previous.log],history:[...previous.history]};
    function msg(...items){s.log.push(...items);}
    function entry(prompt){msg(prompt+raw);}
    function finish(result,fileState,data='—',phase='option'){
      s.last=result;s.phase=phase;
      const t=finalCatalogTotals(s.records);
      s.history.push({option:s.option,data,result,records:s.records.length,reserved:t.reserved,fileState});
      s.history=s.history.slice(-20);
      if(phase==='option')msg(...finalMenuLines);
      s.log=s.log.slice(-120);return s;
    }
    function boundLog(){s.log=s.log.slice(-120);return s;}
    if(s.phase==='option'){
      entry(finalSessionPrompt.option);
      s.option=raw.trim();s.operation=null;s.code=null;
      if(s.option==='1'){
        if(!s.records.length)msg('No hay talleres');
        for(const r of s.records)msg(r.codigo+' | Capacidad: '+r.capacidad+' | Reservados: '+r.reservados+' | Disponibles: '+(r.capacidad-r.reservados));
        return finish('Listado','Sin reescritura');
      }
      if(['2','3','4'].includes(s.option)){
        s.operation={'2':'registrar','3':'reservar','4':'liberar'}[s.option];s.phase='code';return boundLog();
      }
      if(s.option==='5'){
        const t=finalCatalogTotals(s.records);
        msg('Talleres: '+s.records.length,'Capacidad total: '+t.capacity,'Reservados: '+t.reserved,'Disponibles: '+t.available,'Completos: '+t.full);
        return finish('Resumen','Sin reescritura');
      }
      if(s.option==='6'){msg('Fin de la sesión');return finish('Fin de la sesión','Sin reescritura','—','done');}
      msg('Opción inválida');return finish('Opción inválida','Sin reescritura');
    }
    if(s.phase==='code'){
      entry(finalSessionPrompt.code);
      const value=raw.trim().toUpperCase();
      if(!/^T[0-9]{2}$/.test(value)){msg('Código inválido. Ejemplo: T01');return boundLog();}
      s.code=value;s.phase='qty';return boundLog();
    }
    entry(finalSessionPrompt[s.operation]);
    const quantity=teachingInteger(raw);
    if(quantity===null){msg('Ingrese un número entero');return boundLog();}
    const result=finalCatalogTransition(s.records,s.operation,s.code,quantity),data=s.code+' · '+quantity;
    s.candidate={records:result.candidate,status:result.accepted?'Regla aceptada':'Regla rechazada'};
    if(!result.accepted){
      msg('Operación rechazada: '+result.reason);
      return finish(result.reason,'Sin reescritura',data);
    }
    if(save==='fail'){
      s.uncertain=true;s.file=null;s.candidate.status='No confirmado por guardado';
      msg('Guardado fallido; revise el archivo antes de continuar');
      return finish('Guardado fallido','Estado incierto',data,'halt');
    }
    s.records=result.candidate;s.file=pythonJsonText(s.records,2,false)+'\n';s.candidate.status='Guardado confirmado';
    msg(result.reason,'Guardado confirmado');
    return finish(result.reason,'Guardado confirmado',data);
  }
  if($('#sim-python-final-startup')){
    const source=$('#pstartfinal-source'),decision=$('#pstartfinal-decision'),save=$('#pstartfinal-save');
    installLoopFrames('pstartfinal',()=>finalStartupModel(source.value,decision.value,save.value),[source,decision,save],s=>{
      const show=value=>s.unreadable?'No se puede leer el contenido':displayVirtualFile(value);
      $('#pstartfinal-initial').textContent=show(s.original);
      $('#pstartfinal-file').textContent=show(s.file);
      loopMemory('pstartfinal',s,['load','choice','returned']);
      $('#pstartfinal-menu').textContent=s.menu===null?'—':s.menu?'Sí':'No';
      loopVerdict('pstartfinal',s.done?(s.menu?'Catálogo válido: la sesión puede iniciarse.':'No se inicia la sesión; revisa el resultado de la carga o creación.'):'Observa la decisión de recuperación y el retorno.',s.done&&s.menu,s.done&&!s.menu);
    });
  }
  if($('#sim-python-final-session')){
    const preset=$('#pfinalsession-preset'),option=$('#pfinalsession-option'),code=$('#pfinalsession-code-input'),qty=$('#pfinalsession-qty'),save=$('#pfinalsession-save'),send=$('#pfinalsession-send'),restart=$('#pfinalsession-restart');
    let state;
    function draw(){
      const s=state,t=finalCatalogTotals(s.records),stopped=s.phase==='done'||s.phase==='halt';
      const prompt=stopped?(s.phase==='halt'?'Sesión detenida por falla de guardado':'Sesión terminada'):s.phase==='qty'?finalSessionPrompt[s.operation]:finalSessionPrompt[s.phase];
      $('#pfinalsession-prompt').textContent=prompt;
      $('#pfinalsession-detail').textContent=stopped?(s.phase==='halt'?' · No se conoce el estado del archivo. Restablece la demostración.':' · Puedes simular una nueva ejecución que recupere el archivo.'):'';
      const pairs=[[option,s.phase==='option'],[code,s.phase==='code'],[qty,s.phase==='qty'],[save,s.phase==='qty']];
      for(const [el,visible] of pairs){el.disabled=!visible;$('#'+el.id+'-control').hidden=!visible;}
      send.disabled=stopped;restart.disabled=s.phase!=='done'||s.uncertain;
      const output=$('#pfinalsession-output');output.textContent=s.log.join('\n')+(stopped?'':'\n'+prompt);output.scrollTop=output.scrollHeight;
      loopMemory('pfinalsession',{records:s.records.length,available:t.available,reserved:t.reserved,last:s.last},['records','available','reserved','last']);
      $('#pfinalsession-candidate').textContent=s.candidate===null?'Todavía no se ha intentado modificar':s.candidate.status+'\n'+pythonJsonText(s.candidate.records,2,false);
      $('#pfinalsession-file').textContent=s.uncertain?'Estado incierto tras falla de guardado':displayVirtualFile(s.file);
      const records=$('#pfinalsession-catalog-table');records.replaceChildren();
      if(!s.records.length)appendLogicRow(records,['Sin talleres','—','—','—'],false);
      else s.records.forEach(r=>appendLogicRow(records,[r.codigo,r.capacidad,r.reservados,r.capacidad-r.reservados],false));
      const history=$('#pfinalsession-history-table');history.replaceChildren();
      if(!s.history.length)appendLogicRow(history,['Sin opciones completadas','—','—','—','—','—'],false);
      else s.history.forEach((r,i)=>appendLogicRow(history,[r.option,r.data,r.result,r.records,r.reserved,r.fileState],i===s.history.length-1,r.fileState==='Estado incierto'));
      loopVerdict('pfinalsession',s.phase==='halt'?'La operación fue válida, pero el guardado falló. El candidato no se confirma; el archivo podría estar incompleto.':s.phase==='done'?'Sesión finalizada. Puedes recuperarla desde el archivo virtual.':'Sesión en curso. La memoria contiene el catálogo recuperado o confirmado.',s.phase==='done',s.phase==='halt');
    }
    function reset(){
      state=finalSessionStart(finalStartupFixtures[preset.value]);option.value='1';code.value=' t01 ';qty.value='2';save.value='ok';draw();
    }
    $('#pfinalsession-reset').addEventListener('click',reset);
    restart.addEventListener('click',()=>{if(state.phase==='done'&&!state.uncertain){state=finalSessionStart(state.file);draw();option.focus();}});
    send.addEventListener('click',()=>{
      if(state.phase==='done'||state.phase==='halt')return;
      const raw=state.phase==='option'?option.value:state.phase==='code'?code.value:qty.value;
      state=finalSessionInput(state,raw,save.value);draw();
      if(state.phase==='option')option.focus();else if(state.phase==='code')code.focus();else if(state.phase==='qty')qty.focus();
    });
    // The preset applies only when the demonstration is explicitly reset.
    reset();
  }

  navigate();
})();
