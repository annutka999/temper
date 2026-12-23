/* Russian nonbreaking typography. Applied to original copy and text changed by interactions.
   Never changes input control values, scripts, style, URLs or assets. */
(() => {
  const words = 'а|и|в|во|без|вне|для|до|за|из|изо|к|ко|на|над|надо|о|об|обо|от|ото|по|под|подо|при|про|перед|пред|предо|с|со|у|через|сквозь|между|вокруг|около|возле|после|против|ради|вдоль|вслед|вместо|внутри|среди|вблизи|вопреки|согласно|благодаря|несмотря|не|ни|но|да|чтобы|чтоб|или|из-за|из-под|что|как|если|я';
  const short = new RegExp('(?<![\\p{L}\\p{N}])('+words+')[ \\t]+(?=[^ \\t\\n\\r])','giu');
  const trailing = new RegExp('(?<![\\p{L}\\p{N}])('+words+')[ \\t]+$','iu');
  const enclitic = /[ \t]+(?=(?:же|ли|бы|б)(?![\p{L}]))/giu;
  const unit = /(\d)[ \t]+(?=(?:мм|см|м|ч|мин|сек|с|₽|%|час(?:а|ов)?|минут(?:ы)?)(?![\p{L}]))/gu;
  const ignored = 'script,style,textarea,input,select,option,svg,canvas,pre,code,[contenteditable=true]';
  const nbsp = '\u00a0';
  function fix(node) {
    if (!node.parentElement || node.parentElement.closest(ignored)) return;
    const old = node.nodeValue;
    if (!old || !old.trim()) return;
    let next = old.replace(short, '$1'+nbsp).replace(enclitic, nbsp).replace(unit, '$1'+nbsp).replace(/[ \t\n]+(?=—)/g, nbsp);
    // Whitespace preceding an inline element (e.g. "В <em>подарок</em>").
    // A nonbreaking space at this boundary stays with the inline continuation.
    const sibling = node.nextSibling;
    if (sibling?.nodeType === 1 && /^(EM|STRONG|SPAN|B|I|A|U|SMALL|SUP|SUB)$/.test(sibling.tagName))
      next = next.replace(trailing, '$1'+nbsp);
    if (next !== old) node.nodeValue = next;
  }
  function walk(root) {
    if (root.nodeType === Node.TEXT_NODE) {fix(root); return;}
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
    if (root.nodeType===1 && root.matches(ignored)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let t; while (t=w.nextNode()) fix(t);
  }
  walk(document.body);
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if(record.type==='characterData') fix(record.target);
      else for(const n of record.addedNodes) walk(n);
    }
  });
  observer.observe(document.body,{subtree:true,characterData:true,childList:true});
})();
