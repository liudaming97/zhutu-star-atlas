const APP_URL = 'https://zhutu-star-atlas.pages.dev/';

function extractPagePayload() {
  const title = (document.querySelector('meta[property="og:title"]')?.content || document.title || '').trim();
  const url = location.href;
  const host = location.hostname.toLowerCase();
  let mainNode = null;
  if (host.includes('xiaohongshu')) {
    mainNode = document.querySelector('#detail-desc, .note-content, .note-scroller, main') || document.body;
  } else if (host.includes('zhihu')) {
    mainNode = document.querySelector('.RichContent-inner, .Post-RichTextContainer, article, main') || document.body;
  } else if (host.includes('reddit')) {
    mainNode = document.querySelector('shreddit-post, [data-test-id="post-content"], main') || document.body;
  } else if (host.includes('weixin.qq.com')) {
    mainNode = document.querySelector('#js_content') || document.body;
  } else {
    mainNode = document.querySelector('article, main, .content, .post-content') || document.body;
  }
  const clone = mainNode.cloneNode(true);
  clone.querySelectorAll('script,style,noscript,nav,footer,aside,iframe,svg').forEach(el => el.remove());
  let text = (clone.innerText || clone.textContent || '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (host.includes('reddit')) {
    const comments = [...document.querySelectorAll('shreddit-comment p, .Comment p')]
      .map(p => (p.innerText || '').trim())
      .filter(s => s.length >= 16)
      .slice(0, 18);
    if (comments.length) text += '\n\n【高赞评论补充】\n' + comments.join('\n');
  }
  if (host.includes('xiaohongshu')) {
    const comments = [...document.querySelectorAll('.comment-item .content, .note-text')]
      .map(el => (el.innerText || '').trim())
      .filter(s => s.length >= 8)
      .slice(0, 14);
    if (comments.length) text += '\n\n【评论区补充】\n' + comments.join('\n');
  }
  return { title, url, text: text.slice(0, 3600) };
}

(async () => {
  const metaEl = document.getElementById('meta');
  const prevEl = document.getElementById('preview');
  const msgEl = document.getElementById('msg');
  let payload = { title: '', url: '', text: '' };
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) throw new Error('未找到当前标签页');
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: extractPagePayload });
    payload = result || payload;
    metaEl.textContent = `${payload.title || '当前页'} · 已提取 ${payload.text.length} 字`;
    prevEl.value = `【来源】${payload.title}\n${payload.url}\n\n${payload.text}`.trim();
  } catch (e) {
    metaEl.textContent = '读取失败：' + (e.message || e);
  }

  document.getElementById('btn-copy').onclick = async () => {
    await navigator.clipboard.writeText(prevEl.value || '');
    msgEl.textContent = '✓ 已复制，切回《铸途星图》粘贴即可';
  };

  document.getElementById('btn-send').onclick = async () => {
    const full = (prevEl.value || '').trim();
    if (!full) return;
    try { await navigator.clipboard.writeText(full); } catch (_) {}
    const packed = encodeURIComponent(full.slice(0, 2600));
    chrome.tabs.create({ url: `${APP_URL}#clip=${packed}` });
    msgEl.textContent = '✓ 已复制并打开《铸途星图》';
  };
})();
