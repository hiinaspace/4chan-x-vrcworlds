// ==UserScript==
// @name         4chan X VRChat World Links
// @namespace    https://hiina.space/
// @version      0.1.0
// @description  Add VRChat world links to 4chan posts whose filenames contain wrld_<uuid>.
// @match        https://boards.4chan.org/*
// @match        https://boards.4channel.org/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const ADD_SAUCE_LINKS = true;
  const ADD_POST_MENU_LINKS = true;

  const WORLD_ID_RE = /(?:^|[^a-z0-9])(wrld_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?=$|[^a-z0-9])/i;
  const FILE_TEXT_SELECTOR = '.file > .fileText, .file > .fileInfo';
  const POST_SELECTOR = '.post, .postContainer, .opContainer, .replyContainer, .thread';
  const MENU_SELECTOR = '#menu[data-type="post"]';

  function worldUrl(worldId) {
    return `https://vrchat.com/home/world/${worldId.toLowerCase()}`;
  }

  function unique(items) {
    return [...new Set(items)];
  }

  function safeDecodeURIComponent(value) {
    try {
      return decodeURIComponent(value);
    } catch (_) {
      return value;
    }
  }

  function worldIdFromText(value) {
    if (!value) {
      return null;
    }

    for (const candidate of unique([value, safeDecodeURIComponent(value)])) {
      const match = candidate.match(WORLD_ID_RE);
      if (match) {
        return match[1].toLowerCase();
      }
    }

    return null;
  }

  function filenameFromFileText(fileText) {
    const link = fileText.querySelector('a[href]');
    return [
      fileText.getAttribute('title'),
      link && link.getAttribute('title'),
      link && link.textContent,
    ].find((value) => value && value.trim());
  }

  function worldIdsFromFileText(fileText) {
    const filename = filenameFromFileText(fileText);
    const worldId = worldIdFromText(filename);
    return worldId ? [worldId] : [];
  }

  function worldIdsFromPost(post) {
    return unique(
      [...post.querySelectorAll(FILE_TEXT_SELECTOR)].flatMap(worldIdsFromFileText),
    );
  }

  function hasWorldLink(container, worldId, className) {
    const url = worldUrl(worldId);
    return [...container.querySelectorAll(`a.${className}`)].some((link) => link.href === url);
  }

  function makeWorldLink(worldId, className, text) {
    const link = document.createElement('a');
    link.className = className;
    link.href = worldUrl(worldId);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = text;
    link.title = `Open ${worldId} on VRChat`;
    return link;
  }

  function addSauceLinks(fileText) {
    const worldIds = worldIdsFromFileText(fileText);
    for (const [index, worldId] of worldIds.entries()) {
      if (hasWorldLink(fileText, worldId, 'vrc-world-link')) {
        continue;
      }

      const text = worldIds.length === 1 ? 'VRChat' : `VRChat ${index + 1}`;
      const link = makeWorldLink(worldId, 'sauce vrc-world-link', text);
      fileText.append(document.createTextNode(' '), link);
    }
  }

  function scan(root) {
    if (!ADD_SAUCE_LINKS || !root) {
      return;
    }

    const canQuery = root.nodeType === Node.ELEMENT_NODE || root.nodeType === Node.DOCUMENT_NODE;
    if (!canQuery) {
      return;
    }

    if (root.matches && root.matches(FILE_TEXT_SELECTOR)) {
      addSauceLinks(root);
    }

    for (const fileText of root.querySelectorAll(FILE_TEXT_SELECTOR)) {
      addSauceLinks(fileText);
    }
  }

  function focusMenuEntry(event) {
    const menu = event.currentTarget.closest(MENU_SELECTOR);
    if (!menu) {
      return;
    }

    for (const focused of menu.querySelectorAll('.focused')) {
      focused.classList.remove('focused');
    }
    event.currentTarget.classList.add('focused');
  }

  function closeMenuOnPlainClick(event) {
    if (event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }

    document.dispatchEvent(new CustomEvent('CloseMenu', {bubbles: true, cancelable: true}));
  }

  function addPostMenuLinks(menu) {
    if (!ADD_POST_MENU_LINKS || menu.dataset.vrcWorldsProcessed) {
      return;
    }

    menu.dataset.vrcWorldsProcessed = '1';
    const post = menu.closest(POST_SELECTOR);
    if (!post) {
      return;
    }

    const worldIds = worldIdsFromPost(post);
    let added = false;
    for (const [index, worldId] of worldIds.entries()) {
      if (hasWorldLink(menu, worldId, 'vrc-world-menu-link')) {
        continue;
      }

      const text = worldIds.length === 1 ? 'VRChat World' : `VRChat World ${index + 1}`;
      const link = makeWorldLink(worldId, 'entry vrc-world-menu-link', text);
      link.addEventListener('focus', focusMenuEntry, false);
      link.addEventListener('mouseover', focusMenuEntry, false);
      link.addEventListener('click', closeMenuOnPlainClick, false);
      menu.append(link);
      added = true;
    }

    if (added) {
      window.dispatchEvent(new Event('resize'));
    }
  }

  function scanAddedElement(element) {
    if (element.matches(FILE_TEXT_SELECTOR) || element.querySelector(FILE_TEXT_SELECTOR)) {
      scan(element);
    }

    if (element.matches(MENU_SELECTOR)) {
      addPostMenuLinks(element);
    }

    for (const menu of element.querySelectorAll(MENU_SELECTOR)) {
      addPostMenuLinks(menu);
    }
  }

  function observePage() {
    const root = document.body || document.documentElement;
    if (!root) {
      return;
    }

    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            scanAddedElement(node);
          }
        }
      }
    });

    observer.observe(root, {childList: true, subtree: true});
  }

  function init() {
    scan(document);
    observePage();

    document.addEventListener('4chanXInitFinished', () => scan(document), false);
    document.addEventListener('PostsInserted', (event) => scan(event.target || document), false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, {once: true});
  } else {
    init();
  }
}());
