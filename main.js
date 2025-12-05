
    // Simple blog generator app using localStorage
    const $ = id => document.getElementById(id);
    let posts = JSON.parse(localStorage.getItem('ibg_posts') || '[]');
    let currentCoverDataUrl = null;
    let editingId = null;

    // Elements
    const titleEl = $('title');
    const contentEl = $('content');
    const tagsEl = $('tags');
    const previewEl = $('preview');
    const postList = $('postList');
    const postCount = $('postCount');
    const autosaveStatus = $('autosaveStatus');

    function renderPreview(){
      const md = contentEl.value || '';
      const html = marked.parse(md);
      previewEl.innerHTML = DOMPurify.sanitize(html);
    }

    function renderList(filter=''){
      postList.innerHTML = '';
      const filtered = posts.filter(p => (p.title+ ' ' + p.content + ' ' + (p.tags||'')).toLowerCase().includes(filter.toLowerCase()));
      postCount.textContent = filtered.length;
      if(filtered.length === 0){ postList.innerHTML = '<div class="text-sm text-gray-400">No posts yet — create one!</div>'; return }
      filtered.slice().reverse().forEach(post => {
        const el = document.createElement('div');
        el.className = 'p-3 rounded-lg border hover:shadow-sm';
        el.innerHTML = `
          <div class="flex items-start gap-3">
            <div class="flex-1">
              <div class="font-semibold">${escapeHtml(truncate(post.title||'Untitled', 60))}</div>
              <div class="text-xs text-gray-500 mt-1">${new Date(post.createdAt).toLocaleString()} • ${escapeHtml(post.tags||'')}</div>
            </div>
            <div class="flex gap-2">
              <button data-id="${post.id}" class="editBtn px-2 py-1 rounded-md border text-xs">Edit</button>
              <button data-id="${post.id}" class="delBtn px-2 py-1 rounded-md border text-xs text-red-600">Delete</button>
              <button data-id="${post.id}" class="dlBtn px-2 py-1 rounded-md border text-xs">Download</button>
            </div>
          </div>
        `;
        postList.appendChild(el);
      });
    }

    function escapeHtml(str){ return (str||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }
    function truncate(s,n){ return s.length>n? s.slice(0,n-1)+'...': s }

    function savePost(){
      const title = titleEl.value.trim();
      const content = contentEl.value.trim();
      const tags = tagsEl.value.trim();
      if(!title && !content){ alert('Enter a title or some content'); return }
      if(editingId){
        const idx = posts.findIndex(p=>p.id===editingId);
        if(idx>-1){
          posts[idx] = {...posts[idx], title, content, tags, cover: currentCoverDataUrl, updatedAt: Date.now() };
        }
      } else {
        const post = { id: 'p_'+Date.now(), title, content, tags, cover: currentCoverDataUrl, createdAt: Date.now() };
        posts.push(post);
      }
      persist();
      clearEditor();
      renderList($('search').value);
      alert('Saved!');
    }

    function persist(){ localStorage.setItem('ibg_posts', JSON.stringify(posts)); }

    function clearEditor(){ titleEl.value=''; contentEl.value=''; tagsEl.value=''; currentCoverDataUrl=null; $('coverPreviewContainer').innerHTML=''; editingId=null; }

    function loadForEdit(id){
      const post = posts.find(p=>p.id===id); if(!post) return;
      editingId = id; titleEl.value = post.title; contentEl.value = post.content; tagsEl.value = post.tags; currentCoverDataUrl = post.cover || null;
      if(currentCoverDataUrl){ $('coverPreviewContainer').innerHTML = `<img src="${currentCoverDataUrl}" class="rounded-lg mt-2 max-h-40 object-cover w-full" />`; }
      renderPreview(); window.scrollTo({top:0,behavior:'smooth'});
    }

    function deletePost(id){ if(!confirm('Delete this post?')) return; posts = posts.filter(p=>p.id!==id); persist(); renderList($('search').value); }

    function downloadPostAsHTML(id){
      const post = posts.find(p=>p.id===id); if(!post) return;
      const html = generateStandaloneHtml(post);
      const blob = new Blob([html], {type:'text/html'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href=url; a.download = (post.title||'post')+'.html'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    }

    function generateStandaloneHtml(post){
      const contentHtml = DOMPurify.sanitize(marked.parse(post.content||''));
      return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(post.title||'Post')}</title><link href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css" rel="stylesheet"></head><body class="bg-white text-gray-900 p-6"><article class="max-w-3xl mx-auto"><h1 class="text-3xl font-bold mb-4">${escapeHtml(post.title||'Untitled')}</h1>${post.cover?`<img src="${post.cover}" class="w-full rounded-lg mb-4" />`:''}<div class="prose">${contentHtml}</div></article></body></html>`;
    }

    // UI wiring
    $('newPostBtn').addEventListener('click', ()=>{ clearEditor(); window.scrollTo({top:0,behavior:'smooth'}); });
    $('saveBtn').addEventListener('click', savePost);
    $('exportBtn').addEventListener('click', ()=>{
      const data = JSON.stringify(posts, null, 2);
      const blob = new Blob([data], {type:'application/json'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href=url; a.download = 'blog-posts.json'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    });

    $('previewToggle').addEventListener('click', renderPreview);
    $('downloadHtml').addEventListener('click', ()=>{
      const temp = { title: titleEl.value || 'post', content: contentEl.value, tags: tagsEl.value, cover: currentCoverDataUrl };
      const html = generateStandaloneHtml(temp);
      const blob = new Blob([html], {type:'text/html'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href=url; a.download = (temp.title||'post')+'.html'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    });

    $('clearBtn').addEventListener('click', ()=>{ if(confirm('Clear editor?')) clearEditor(); });

    // Search and list actions
    $('search').addEventListener('input', e=> renderList(e.target.value));
    postList.addEventListener('click', e=>{
      if(e.target.classList.contains('editBtn')) loadForEdit(e.target.dataset.id);
      if(e.target.classList.contains('delBtn')) deletePost(e.target.dataset.id);
      if(e.target.classList.contains('dlBtn')) downloadPostAsHTML(e.target.dataset.id);
    });

    // Cover image upload
    $('coverBtn').addEventListener('click', ()=> $('coverInput').click());
    $('coverInput').addEventListener('change', e=>{
      const f = e.target.files[0]; if(!f) return;
      const reader = new FileReader();
      reader.onload = ev => { currentCoverDataUrl = ev.target.result; $('coverPreviewContainer').innerHTML = `<img src="${currentCoverDataUrl}" class="rounded-lg mt-2 max-h-40 object-cover w-full" />`; };
      reader.readAsDataURL(f);
    });

    // Export / Import features
    $('exportAll').addEventListener('click', ()=>{ const a = document.createElement('a'); const blob = new Blob([JSON.stringify(posts,null,2)],{type:'application/json'}); const url = URL.createObjectURL(blob); a.href=url; a.download='ibg_posts.json'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); });
    $('importBtn').addEventListener('click', ()=> $('importFile').click());
    $('importFile').addEventListener('change', e=>{
      const f = e.target.files[0]; if(!f) return; const reader = new FileReader(); reader.onload = ev => { try{ const data = JSON.parse(ev.target.result); if(Array.isArray(data)){ posts = data; persist(); renderList($('search').value); alert('Imported'); } else alert('Invalid format'); }catch(err){ alert('Invalid JSON'); } }; reader.readAsText(f);
    });

    // download single post from list via double click
    postList.addEventListener('dblclick', e=>{
      const node = e.target.closest('[data-id]');
      if(node){ const id = node.dataset.id; downloadPostAsHTML(id); }
    });

    // attach autosave
    let autosaveTimer = null;
    contentEl.addEventListener('input', ()=>{ clearTimeout(autosaveTimer); autosaveTimer = setTimeout(()=>{ renderPreview(); // autosave to draft in localStorage
      const draft = { title: titleEl.value, content: contentEl.value, tags: tagsEl.value, cover: currentCoverDataUrl, updatedAt: Date.now() };
      localStorage.setItem('ibg_draft', JSON.stringify(draft)); autosaveStatus.textContent='on'; }, 700); });

    // load draft if exists
    const draft = JSON.parse(localStorage.getItem('ibg_draft')||'null'); if(draft){ titleEl.value=draft.title||''; contentEl.value=draft.content||''; tagsEl.value=draft.tags||''; currentCoverDataUrl=draft.cover||null; if(currentCoverDataUrl) $('coverPreviewContainer').innerHTML = `<img src="${currentCoverDataUrl}" class="rounded-lg mt-2 max-h-40 object-cover w-full" />`; }

    // initial render
    renderList(); renderPreview();
