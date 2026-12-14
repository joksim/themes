/* =====================================================================
 * FCSE / ФИНКИ reveal.js helper
 *
 *  1. Fragments by default: every list item appears one at a time.
 *     Opt out per list   #+ATTR_HTML: :class nofrag
 *     or per slide       :REVEAL_EXTRA_ATTR: class="nofrag"
 *     or globally        #+REVEAL_HEAD_PREAMBLE: <meta name="finki-fragments" content="off">
 *     Lists that already have fragments (#+ATTR_REVEAL: :frag ...) are left alone.
 *
 *  2. Section breaks: tag a heading  * Recursion   :section:
 *     (or give it :REVEAL_EXTRA_ATTR: class="section-break").
 *     They are numbered automatically ("Section 01", "Section 02", ...).
 *     No number on one break:  :REVEAL_EXTRA_ATTR: class="section-break nonum"
 *     Other label or none:
 *       <meta name="finki-section-label" content="Дел">
 *       <meta name="finki-section-numbers" content="off">
 *
 *  3. Footer on every slide except the title slide and section breaks:
 *     logo mark | faculty | subject · lecture title | n / total
 *     Subject = #+SUBTITLE, lecture = #+TITLE. Override with
 *       <meta name="finki-subject"  content="...">
 *       <meta name="finki-lecture"  content="...">
 *       <meta name="finki-faculty"  content="ФИНКИ">   (default "FCSE")
 *
 * org-re-reveal loads it before Reveal.initialize:
 *   #+REVEAL_EXTRA_SCRIPTS: ("finki/finki.js")
 * ===================================================================== */
(function () {
  'use strict';

  var TITLE_ID = 'sec-title-slide';

  function meta(name) {
    var m = document.querySelector('meta[name="' + name + '"]');
    return m ? m.getAttribute('content') : null;
  }

  function textOf(selector) {
    var el = document.querySelector(selector);
    return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  }

  function leafSlides() {
    var all = document.querySelectorAll('.reveal .slides section');
    return Array.prototype.filter.call(all, function (s) {
      return !s.querySelector('section');
    });
  }

  /* ---------- 1. default fragments ---------- */

  function addFragments(slides) {
    if ((meta('finki-fragments') || '').toLowerCase() === 'off') return;

    slides.forEach(function (slide) {
      if (slide.id === TITLE_ID ||
          slide.id === 'table-of-contents-section' ||
          slide.classList.contains('nofrag') ||
          slide.classList.contains('section-break') ||
          slide.hasAttribute('data-nofrag')) return;

      slide.querySelectorAll('ul, ol').forEach(function (list) {
        if (list.closest('.nofrag, [data-nofrag], aside.notes, .finki-footer, nav, #table-of-contents')) return;
        if (list.classList.contains('fragment')) return;
        var items = Array.prototype.filter.call(list.children, function (c) {
          return c.tagName === 'LI';
        });
        if (items.some(function (li) { return li.classList.contains('fragment'); })) return;
        items.forEach(function (li) { li.classList.add('fragment'); });
      });
    });
  }

  /* ---------- 2. section breaks ---------- */

  function sectionBreaks(slides) {
    var label = meta('finki-section-label');
    if (label === null) label = 'Section';
    var numbers = (meta('finki-section-numbers') || '').toLowerCase() !== 'off';
    var n = 0;

    slides.forEach(function (slide) {
      // org tag  :section:  on the heading
      var tag = slide.querySelector(':scope > h2 .tag .section, :scope > h3 .tag .section');
      if (tag) {
        slide.classList.add('section-break');
        var tagSpan = tag.closest('.tag');
        // org puts non-breaking spaces before the tags
        var prev = tagSpan.previousSibling;
        if (prev && prev.nodeType === 3) prev.textContent = prev.textContent.replace(/[\s\u00a0]+$/, '');
        // drop the whole tag group only if "section" is the only tag
        if (tagSpan.children.length === 1) tagSpan.remove(); else tag.remove();
      }
      if (!slide.classList.contains('section-break')) return;

      n += 1;
      if (!numbers || slide.classList.contains('nonum') ||
          slide.querySelector(':scope > .section-kicker')) return;
      var kicker = document.createElement('p');
      kicker.className = 'section-kicker';
      kicker.textContent = (label ? label + ' ' : '') + (n < 10 ? '0' + n : String(n));
      var heading = slide.querySelector(':scope > h2, :scope > h3');
      if (heading) heading.insertAdjacentElement('afterend', kicker);
      else slide.insertBefore(kicker, slide.firstChild);
    });
  }

  /* ---------- 3. footer ---------- */

  function span(cls, text) {
    var s = document.createElement('span');
    s.className = cls;
    if (text) s.textContent = text;
    return s;
  }

  function addFooters(slides) {
    var faculty = meta('finki-faculty') || 'FCSE';
    var subject = meta('finki-subject') || textOf('#' + TITLE_ID + ' .subtitle');
    var lecture = meta('finki-lecture') || textOf('#' + TITLE_ID + ' .title') ||
                  (document.title || '').trim();
    var total = slides.length;

    slides.forEach(function (slide, i) {
      if (slide.id === TITLE_ID) return;
      if (slide.querySelector(':scope > .finki-footer')) return;

      var f = document.createElement('div');
      f.className = 'finki-footer';
      f.setAttribute('aria-hidden', 'true');
      f.appendChild(span('ff-mark'));
      f.appendChild(span('ff-faculty', faculty));
      f.appendChild(span('ff-subject', subject));
      f.appendChild(span('ff-lecture', lecture));

      var num = span('ff-num', String(i + 1));
      num.appendChild(span('ff-total', ' / ' + total));
      f.appendChild(num);

      slide.appendChild(f);
    });
  }

  function run() {
    var slides = leafSlides();
    if (!slides.length) return false;
    sectionBreaks(slides);
    addFragments(slides);
    addFooters(slides);
    return true;
  }

  // Normal case (org-re-reveal): this file runs after the slides are in
  // the DOM and before Reveal.initialize.
  if (run()) {
    if (window.Reveal && typeof Reveal.isReady === 'function' && Reveal.isReady()) {
      Reveal.sync();
    }
  } else {
    // Loaded in <head>: wait for the DOM, then resync reveal.js.
    document.addEventListener('DOMContentLoaded', function () {
      if (run() && window.Reveal && Reveal.isReady && Reveal.isReady()) Reveal.sync();
    });
  }
})();
